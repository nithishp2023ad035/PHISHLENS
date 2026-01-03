import argparse
import json
import sys
from collections import Counter
from math import log2
from pathlib import Path
from urllib.parse import urlparse
import re

import joblib
import numpy as np


def load_model(model_path: Path):
  return joblib.load(model_path)


def top_features(vectorizer, classifier, X, top_n=6):
  feature_names = np.array(vectorizer.get_feature_names_out())
  # coefficients for phishing class (assumes label 1 is phishing)
  phish_coef = classifier.coef_[0]
  values = X.toarray()[0]

  contributions = values * phish_coef
  nonzero_idx = np.nonzero(values)[0]

  if nonzero_idx.size == 0:
    return {'phishing': [], 'safe': []}

  tokens = feature_names[nonzero_idx]
  contribs = contributions[nonzero_idx]

  # Positive contributions push toward phishing; negative toward safe.
  phish_mask = contribs > 0
  safe_mask = contribs < 0

  phish_order = np.argsort(-contribs[phish_mask])  # descending
  safe_order = np.argsort(contribs[safe_mask])     # most negative first

  def build_list(idxs, source_tokens, source_contribs):
    out = []
    for i in idxs:
      out.append({'token': source_tokens[i], 'weight': float(source_contribs[i])})
    return out

  phishing = build_list(phish_order[:top_n], tokens[phish_mask], contribs[phish_mask])
  safe = build_list(safe_order[:top_n], tokens[safe_mask], contribs[safe_mask])
  return {'phishing': phishing, 'safe': safe}


def predict(payload, text: str):
  vectorizer = payload['vectorizer']
  classifier = payload['classifier']
  label_map = payload.get('label_map', {'Safe Email': 0, 'Phishing Email': 1})
  inv_label = {v: k for k, v in label_map.items()}

  X = vectorizer.transform([text])
  probs = classifier.predict_proba(X)[0]
  pred = classifier.predict(X)[0]

  safe_label = inv_label.get(0, 'Safe Email')
  phish_label = inv_label.get(1, 'Phishing Email')

  features = top_features(vectorizer, classifier, X)
  heuristics = run_heuristics(text)

  phish_prob = float(probs[1])
  confidence_bucket = 'high' if phish_prob >= 0.8 else 'medium' if phish_prob >= 0.5 else 'low'
  rationale = []
  if heuristics['indicators']:
    rationale.append(f"Found {len(heuristics['indicators'])} red-flag categories: {', '.join(heuristics['indicators'])}")
  if heuristics['suspiciousDomains'] or heuristics['typoSquatDomains']:
    rationale.append('Suspicious domains detected')
  if heuristics['attachmentRisk']['score'] > 0:
    rationale.append('Potentially risky attachments present')
  if phish_prob >= 0.8:
    rationale.append('Model probability is high for phishing')
  if not rationale:
    rationale.append('Low model risk and few heuristic indicators')

  return {
    'label': inv_label.get(int(pred), 'Unknown'),
    'probabilities': {
      safe_label: float(probs[0]),
      phish_label: phish_prob
    },
    'confidenceBucket': confidence_bucket,
    'topFeatures': features,
    'heuristics': heuristics,
    'rationale': rationale,
    'riskyTokens': [f['token'] for f in features['phishing']],
    'safeTokens': [f['token'] for f in features['safe']]
  }


def shannon_entropy(value: str) -> float:
  if not value:
    return 0.0
  counts = Counter(value)
  total = sum(counts.values())
  return -sum((c / total) * log2(c / total) for c in counts.values())


def attachment_risk(text: str):
  attachments = re.findall(r'\b[\w\-]+\.(pdf|docx?|xlsm?|pptx?|exe|zip|rar|html|htm)\b', text, flags=re.IGNORECASE)
  risky_ext = {'exe', 'zip', 'rar', 'html', 'htm', 'xlsm'}
  score = sum(2 if ext.lower() in risky_ext else 1 for ext in attachments)
  level = 'high' if score >= 4 else 'medium' if score >= 2 else 'low'
  return {'attachments': attachments, 'score': score, 'level': level}


def run_heuristics(text: str):
  lc = text.lower()

  urls = re.findall(r'https?://[^\s)]+', text, flags=re.IGNORECASE)
  parsed = [urlparse(u) for u in urls]

  risky_tlds = {'zip', 'mov', 'xyz', 'top', 'live', 'rest'}
  suspicious_domains = []
  typo_domains = []
  tld_hits = []
  path_entropies = []

  for p in parsed:
    host = p.netloc.lower()
    parts = host.split('.')
    tld = parts[-1] if len(parts) > 1 else ''
    if tld in risky_tlds:
      tld_hits.append({'domain': host, 'tld': tld})
    if any(t in host for t in ['bit.ly', 'tinyurl', 'goo.gl']):
      suspicious_domains.append(host)
    if host.count('-') >= 2 or host.count('.') >= 3:
      suspicious_domains.append(host)
    if any(ch.isdigit() for ch in host) and any(word in host for word in ['micros0ft', 'paypa1', 'g00gle']):
      typo_domains.append(host)
    path_entropies.append(shannon_entropy(p.path))

  money_terms = [w for w in ['payment', 'invoice', 'refund', 'gift card', 'wire', 'crypto'] if w in lc]
  credential_terms = [w for w in ['password', 'login', 'verify account', 'credential', 'ssn'] if w in lc]
  urgency_terms = [w for w in ['urgent', 'immediately', '24 hours', 'asap', 'now'] if w in lc]
  authority_terms = [w for w in ['ceo', 'cfo', 'security team', 'it support', 'hr'] if w in lc]
  safe_cues = [w for w in ['disclaimer', 'unsubscribe', 'privacy policy'] if w in lc]

  exclamations = lc.count('!')

  indicators = []
  if suspicious_domains:
    indicators.append('suspicious domains')
  if typo_domains:
    indicators.append('lookalike domains')
  if money_terms:
    indicators.append('payment or gift card language')
  if credential_terms:
    indicators.append('credential harvesting language')
  if urgency_terms:
    indicators.append('urgency cues')
  if authority_terms:
    indicators.append('authority impersonation')
  if exclamations >= 3:
    indicators.append('heavy punctuation')
  if attachment_risk(text)['score']:
    indicators.append('risky attachments')

  score = len(indicators) + (1 if len(urls) > 2 else 0)
  confidence = 'high' if score >= 5 else 'medium' if score >= 3 else 'low'

  attachment_info = attachment_risk(text)

  return {
    'urlCount': len(urls),
    'suspiciousDomains': list(set(suspicious_domains)),
    'typoSquatDomains': list(set(typo_domains)),
    'tldRisks': tld_hits,
    'pathEntropy': np.mean(path_entropies) if path_entropies else 0,
    'indicators': indicators,
    'moneyTerms': money_terms,
    'credentialTerms': credential_terms,
    'urgencyTerms': urgency_terms,
    'authorityTerms': authority_terms,
    'safeCues': safe_cues,
    'exclamationCount': exclamations,
    'attachmentRisk': attachment_info,
    'redFlagCategories': indicators,
    'confidence': confidence
  }


def main():
  parser = argparse.ArgumentParser(description='Score a single email text with trained model')
  parser.add_argument('--model', type=Path, default=Path('data/phishlens_model.joblib'))
  args = parser.parse_args()

  try:
    payload = json.load(sys.stdin)
  except json.JSONDecodeError:
    print(json.dumps({'error': 'Invalid JSON input'}))
    sys.exit(1)

  text = (payload.get('text') or '').strip()
  if not text:
    print(json.dumps({'error': 'text required'}))
    sys.exit(1)

  model_path = args.model
  if not model_path.exists():
    print(json.dumps({'error': f'Model not found at {model_path}'}))
    sys.exit(1)

  bundle = load_model(model_path)
  result = predict(bundle, text)
  print(json.dumps(result))


if __name__ == '__main__':
  main()

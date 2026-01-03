import { useState } from 'react';
import { scoreEmail } from '../api';

export default function RiskCheck() {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!text.trim()) {
      setError('Please paste an email to analyze.');
      return;
    }

    setLoading(true);
    try {
      const data = await scoreEmail(text);
      setResult(data);
    } catch (err) {
      console.error(err);
      setError('Unable to score this text. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="page-header">
        <div>
          <h1>🔍 Quick Risk Check</h1>
          <p className="muted">Fast ML-based phishing detection. For full incident reporting, use Report Phish.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="risk-form">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste email content here for instant risk assessment..."
          rows={8}
          className="risk-textarea"
        />
        <div className="form-actions">
          <button className="primary" type="submit" disabled={loading}>
            {loading ? '⏳ Analyzing...' : '🚀 Scan Now'}
          </button>
          {text && (
            <button type="button" className="ghost" onClick={() => { setText(''); setResult(null); }}>
              Clear
            </button>
          )}
        </div>
      </form>

      {error && <div className="error">{error}</div>}

      {result && (
        <div className="card result-card scan-result">
          <div className="result-header">
            <h2>Scan Complete</h2>
            <div className={`pill ${result.label === 'Phishing Email' ? 'pill-danger' : 'pill-success'}`}>
              {result.label}
            </div>
          </div>

          <div className="metric-grid">
            <div className="metric-card">
              <div className="metric-icon">⚠️</div>
              <div className="metric-label">Phishing Risk</div>
              <div className="metric-value">{(result.probabilities['Phishing Email'] * 100).toFixed(1)}%</div>
              <div className="metric-bar">
                <div className="metric-fill danger-fill" style={{ width: `${(result.probabilities['Phishing Email'] * 100)}%` }} />
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-icon">✅</div>
              <div className="metric-label">Safe Likelihood</div>
              <div className="metric-value">{(result.probabilities['Safe Email'] * 100).toFixed(1)}%</div>
              <div className="metric-bar">
                <div className="metric-fill success-fill" style={{ width: `${(result.probabilities['Safe Email'] * 100)}%` }} />
              </div>
            </div>
          </div>

          {result.confidenceBucket && (
            <div className="confidence-badge">
              <span className="chip">{result.confidenceBucket} Confidence</span>
            </div>
          )}

          {result.topFeatures && (
            <div className="feature-grid">
              <div className="feature-column">
                <div className="feature-header">
                  <span className="feature-icon">🔴</span>
                  <span className="muted">Phishing Signals</span>
                </div>
                <ul className="feature-list">
                  {(result.topFeatures.phishing || []).slice(0, 5).map((f, idx) => (
                    <li key={`p-${idx}`}>
                      <span className="token">{f.token}</span>
                      <span className="weight pill-sm">{f.weight.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="feature-column">
                <div className="feature-header">
                  <span className="feature-icon">🟢</span>
                  <span className="muted">Safe Signals</span>
                </div>
                <ul className="feature-list">
                  {(result.topFeatures.safe || []).slice(0, 5).map((f, idx) => (
                    <li key={`s-${idx}`}>
                      <span className="token">{f.token}</span>
                      <span className="weight pill-sm">{f.weight.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="scan-footer">
            <p className="muted">💡 Need detailed analysis? Use <strong>Report Phish</strong> for full incident logging and AI assistant guidance.</p>
          </div>

          {result.rationale && (
            <div className="rationale">
              <div className="muted">Why this score</div>
              <ul className="feature-list">
                {result.rationale.map((item, idx) => (
                  <li key={`r-${idx}`}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

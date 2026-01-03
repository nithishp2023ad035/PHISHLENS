import { useState } from 'react';
import { reportPhish } from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../components/Toast';

export default function ReportPhish() {
  const toast = useToast();
  const [text, setText] = useState('');
  const [subject, setSubject] = useState('');
  const [from, setFrom] = useState('');
  const [channel, setChannel] = useState('email');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setResult(null);
    if (!text.trim()) {
      toast.error('Please paste content to analyze.');
      return;
    }
    setLoading(true);
    try {
      const data = await reportPhish(text, channel);
      setResult(data);
      toast.success('Report submitted and analyzed');
    } catch (err) {
      console.error(err);
      toast.error('Unable to process report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="report-phish-page">
      <div className="card">
        <div className="page-header">
          <div>
            <h1>🚨 Report Suspicious Message</h1>
            <p className="muted">Submit suspected phishing attempts for analysis, logging, and team awareness.</p>
          </div>
          <span className="pill pill-danger">Incident Report</span>
        </div>

        <form className="risk-form" onSubmit={submit}>
          <div className="form-row">
            <label>
              <span className="label-text">Channel</span>
              <select value={channel} onChange={(e) => setChannel(e.target.value)}>
                <option value="email">📧 Email</option>
                <option value="sms">📱 SMS</option>
                <option value="chat">💬 Chat/Slack</option>
                <option value="voice">📞 Voice/Voicemail</option>
              </select>
            </label>
          </div>

          {channel === 'email' && (
            <>
              <label>
                <span className="label-text">Subject Line</span>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Urgent: Verify your account"
                />
              </label>
              <label>
                <span className="label-text">Sender Address</span>
                <input
                  type="text"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  placeholder="e.g., support@suspicious-domain.com"
                />
              </label>
            </>
          )}

          <label>
            <span className="label-text">Message Content *</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste the full message content here (remove any PII/sensitive data)..."
              rows={12}
              required
            />
          </label>

          <button className="primary" type="submit" disabled={loading}>
            {loading ? <><LoadingSpinner size="small" /> Analyzing & Logging...</> : '📤 Submit Report'}
          </button>
        </form>
      </div>

      {result && (
        <>
          <div className="card result-card incident-result">
            <div className="result-header">
              <div>
                <h2>📋 Incident Report</h2>
                <p className="muted">Report #{Date.now().toString().slice(-6)}</p>
              </div>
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
              {result.confidenceBucket && (
                <div className="metric-card">
                  <div className="metric-icon">📊</div>
                  <div className="metric-label">Confidence</div>
                  <div className="metric-value">{result.confidenceBucket}</div>
                </div>
              )}
            </div>

            {(result.heuristics || result.assistantHeuristics) && (
              <div className="panel heuristics-panel">
                <div className="panel-header">
                  <h3>🔍 Deep Analysis</h3>
                </div>
                {(() => {
                  const h = result.heuristics || result.assistantHeuristics;
                  return (
                    <>
                      {h.redFlagCategories && h.redFlagCategories.length > 0 && (
                        <div className="heuristic-section">
                          <div className="muted">🚩 Red Flags</div>
                          <div className="chip-list">
                            {h.redFlagCategories.map((flag, i) => (
                              <span key={i} className="chip chip-danger">{flag}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {h.indicators && h.indicators.length > 0 && (
                        <div className="heuristic-section">
                          <div className="muted">💡 Indicators</div>
                          <ul className="indicator-list">
                            {h.indicators.map((ind, i) => (
                              <li key={i}>• {ind}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {(h.domains || h.suspiciousDomains) && (
                        <div className="heuristic-section">
                          <div className="muted">🌐 Domains & URLs</div>
                          <div className="domain-grid">
                            {h.urlCount !== undefined && <div className="domain-stat">URLs: <strong>{h.urlCount}</strong></div>}
                            {h.suspiciousDomains && h.suspiciousDomains.length > 0 && (
                              <div className="domain-list">
                                <span>Suspicious: </span>
                                {h.suspiciousDomains.map((d, i) => (
                                  <code key={i} className="domain-chip chip-warning">{d}</code>
                                ))}
                              </div>
                            )}
                            {h.typoSquatDomains && h.typoSquatDomains.length > 0 && (
                              <div className="domain-list">
                                <span>Typo-squats: </span>
                                {h.typoSquatDomains.map((d, i) => (
                                  <code key={i} className="domain-chip chip-danger">{d}</code>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {h.attachmentRisk !== undefined && (
                        <div className="heuristic-section">
                          <div className="muted">📎 Attachments</div>
                          <span className="chip">
                            Risk: {typeof h.attachmentRisk === 'object' ? 
                              `${h.attachmentRisk.score} (${h.attachmentRisk.level})` : 
                              h.attachmentRisk}
                          </span>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}

            {result.topFeatures && (
              <div className="panel">
                <div className="panel-header">
                  <h3>🤖 ML Features</h3>
                </div>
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
              </div>
            )}

            {result.playbook && (
              <div className="panel playbook-panel">
                <div className="panel-header">
                  <h3>📋 Response Playbook</h3>
                </div>
                <ol className="playbook-list">
                  {result.playbook.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {result.rationale && (
              <div className="panel">
                <div className="panel-header">
                  <h3>💬 Rationale</h3>
                </div>
                <ul className="rationale-list">
                  {result.rationale.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="report-actions">
              <button className="secondary" onClick={() => { setResult(null); setText(''); setSubject(''); setFrom(''); }}>
                📝 New Report
              </button>
              <button className="outline">
                📊 View Audit Log
              </button>
              <button className="outline">
                🔔 Create Alert
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

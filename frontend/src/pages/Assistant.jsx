import { useState } from 'react';
import AssistantPanel from '../components/AssistantPanel';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Assistant() {
  const [emailText, setEmailText] = useState('');
  const [subject, setSubject] = useState('');
  const [from, setFrom] = useState('');
  const [channel, setChannel] = useState('email');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzed, setAnalyzed] = useState(false);

  const handleAnalyze = () => {
    if (!emailText.trim()) return;
    setAnalyzing(true);
    setTimeout(() => {
      setAnalyzing(false);
      setAnalyzed(true);
    }, 500);
  };

  const handleClear = () => {
    setEmailText('');
    setSubject('');
    setFrom('');
    setAnalyzed(false);
  };

  const sampleEmails = [
    {
      title: 'Urgent Account Verification',
      from: 'security@paypa1-verify.com',
      subject: 'URGENT: Your PayPal account will be suspended',
      text: 'Dear valued customer,\n\nWe have detected unusual activity on your account. Click here immediately to verify your identity or your account will be permanently suspended within 24 hours.\n\nVerify Now: http://paypa1-verify.com/secure\n\nThank you,\nPayPal Security Team'
    },
    {
      title: 'Prize Winner Notification',
      from: 'winner@lottery-claim.biz',
      subject: 'Congratulations! You won $1,000,000',
      text: 'Dear Winner,\n\nCongratulations! Your email has been selected as the winner of our international lottery draw. To claim your $1,000,000 prize, please provide:\n\n- Full Name\n- Bank Account Details\n- Social Security Number\n\nReply within 48 hours or prize will be forfeited.\n\nBest regards,\nInternational Lottery Commission'
    },
    {
      title: 'CEO Urgent Request',
      from: 'ceo@company-urgent.net',
      subject: 'URGENT: Wire Transfer Needed',
      text: 'Hi,\n\nI am currently in a meeting and need you to process an urgent wire transfer of $50,000 to our new vendor. I will send you the account details separately. Please handle this immediately and do not discuss with anyone.\n\nThanks,\nCEO'
    }
  ];

  const loadSample = (sample) => {
    setFrom(sample.from);
    setSubject(sample.subject);
    setEmailText(sample.text);
    setAnalyzed(false);
  };

  return (
    <div className="assistant-page">
      <div className="assistant-page-header">
        <div className="header-content">
          <div className="header-icon">🤖</div>
          <div className="header-text">
            <h1>AI Security Copilot</h1>
            <p>Advanced AI-powered email and message analysis with real-time threat detection</p>
          </div>
        </div>
        <div className="header-stats">
          <div className="stat-item">
            <span className="stat-value">98.7%</span>
            <span className="stat-label">Accuracy</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">&lt;2s</span>
            <span className="stat-label">Analysis Time</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">AI + NLP</span>
            <span className="stat-label">Dual Engine</span>
          </div>
        </div>
      </div>

      <div className="assistant-page-grid">
        <div className="assistant-input-section">
          <div className="input-header">
            <h2>📧 Email Analysis</h2>
            <div className="channel-selector">
              <button 
                className={`channel-btn ${channel === 'email' ? 'active' : ''}`}
                onClick={() => setChannel('email')}
              >
                📧 Email
              </button>
              <button 
                className={`channel-btn ${channel === 'sms' ? 'active' : ''}`}
                onClick={() => setChannel('sms')}
              >
                💬 SMS
              </button>
              <button 
                className={`channel-btn ${channel === 'social' ? 'active' : ''}`}
                onClick={() => setChannel('social')}
              >
                🌐 Social
              </button>
            </div>
          </div>

          <div className="form-section">
            <div className="form-group">
              <label htmlFor="from">From</label>
              <input
                id="from"
                type="text"
                placeholder="sender@example.com"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="subject">Subject</label>
              <input
                id="subject"
                type="text"
                placeholder="Email subject line"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="emailText">Message Content</label>
              <textarea
                id="emailText"
                rows={12}
                placeholder="Paste the email content here..."
                value={emailText}
                onChange={(e) => setEmailText(e.target.value)}
                className="form-textarea"
              />
              <small className="char-count">{emailText.length} characters</small>
            </div>

            <div className="action-buttons">
              <button
                onClick={handleAnalyze}
                disabled={!emailText.trim() || analyzing}
                className="btn-primary"
              >
                {analyzing ? (
                  <>
                    <LoadingSpinner size="tiny" /> Analyzing...
                  </>
                ) : (
                  <>🔍 Analyze with AI</>
                )}
              </button>
              <button
                onClick={handleClear}
                className="btn-secondary"
              >
                🗑️ Clear
              </button>
            </div>
          </div>

          <div className="samples-section">
            <h3>📋 Sample Phishing Emails</h3>
            <p>Try analyzing these common phishing examples:</p>
            <div className="sample-grid">
              {sampleEmails.map((sample, idx) => (
                <button
                  key={idx}
                  className="sample-card"
                  onClick={() => loadSample(sample)}
                >
                  <div className="sample-title">{sample.title}</div>
                  <div className="sample-from">{sample.from}</div>
                  <div className="sample-preview">{sample.subject}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="features-info">
            <h3>✨ AI Features</h3>
            <ul className="features-list">
              <li>
                <span className="feature-icon">🔍</span>
                <div>
                  <strong>Explain Risk</strong>
                  <small>Detailed breakdown of why content is suspicious</small>
                </div>
              </li>
              <li>
                <span className="feature-icon">✉️</span>
                <div>
                  <strong>Draft Safe Reply</strong>
                  <small>AI-generated appropriate response templates</small>
                </div>
              </li>
              <li>
                <span className="feature-icon">📚</span>
                <div>
                  <strong>Personalized Lesson</strong>
                  <small>Learn from this specific phishing attempt</small>
                </div>
              </li>
              <li>
                <span className="feature-icon">😠</span>
                <div>
                  <strong>Emotional Analysis</strong>
                  <small>Real-time sentiment and manipulation detection</small>
                </div>
              </li>
              <li>
                <span className="feature-icon">🎭</span>
                <div>
                  <strong>Entity Risks</strong>
                  <small>Identify suspicious organizations and people</small>
                </div>
              </li>
              <li>
                <span className="feature-icon">🚩</span>
                <div>
                  <strong>Red Flags</strong>
                  <small>Comprehensive list of warning indicators</small>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="assistant-analysis-section">
          {analyzed && emailText ? (
            <AssistantPanel 
              text={emailText}
              subject={subject}
              from={from}
              channel={channel}
              context={`From: ${from}\nSubject: ${subject}`}
            />
          ) : (
            <div className="empty-analysis">
              <div className="empty-icon">🤖</div>
              <h3>Ready to Analyze</h3>
              <p>Enter email content and click "Analyze with AI" to begin</p>
              <div className="empty-features">
                <div className="empty-feature">
                  <span>⚡</span>
                  <span>Real-time analysis</span>
                </div>
                <div className="empty-feature">
                  <span>🧠</span>
                  <span>Google Gemini AI</span>
                </div>
                <div className="empty-feature">
                  <span>📊</span>
                  <span>NLP Sentiment</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

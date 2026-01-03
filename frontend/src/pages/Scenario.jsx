import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getNextScenario, submitAttempt } from '../api';
import { useToast } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Scenario() {
  const navigate = useNavigate();
  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startTime, setStartTime] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    loadScenario();
  }, []);

  // Timer effect
  useEffect(() => {
    if (startTime && !feedback) {
      const interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [startTime, feedback]);

  const loadScenario = () => {
    setLoading(true);
    setFeedback(null);
    getNextScenario()
      .then((data) => {
        setScenario(data);
        setStartTime(Date.now());
      })
      .catch((err) => {
        console.error(err);
        toast.error('Failed to load scenario');
      })
      .finally(() => setLoading(false));
  };

  const handleAction = async (action) => {
    if (submitting || feedback) return;
    setSubmitting(true);
    const responseTime = Date.now() - startTime;
    try {
      const result = await submitAttempt(scenario.id, action, responseTime);
      setFeedback(result.feedback);
      if (result.feedback.correct) {
        toast.success(`Correct! +${result.feedback.points} points`);
      } else {
        toast.info(`${result.feedback.points >= 0 ? '+' : ''}${result.feedback.points} points`);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to submit attempt');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="loading">
      <LoadingSpinner size="large" />
      <p>Loading scenario...</p>
    </div>
  );
  if (!scenario) return (
    <div className="error">
      <p>Failed to load scenario</p>
      <button onClick={loadScenario}>Retry</button>
    </div>
  );

  return (
    <div className="scenario-page">
      {!feedback ? (
        <>
          {/* Training Tips Section */}
          <div className="training-tips-card">
            <h3>🎯 Training Tips</h3>
            <div className="tips-grid">
              <div className="tip-item">
                <strong>👤 Check the Sender</strong>
                <p>Look for suspicious email addresses or unusual domains</p>
              </div>
              <div className="tip-item">
                <strong>🔗 Inspect Links</strong>
                <p>Hover over links to see where they really lead</p>
              </div>
              <div className="tip-item">
                <strong>⚠️ Watch for Urgency</strong>
                <p>Phishing often creates false urgency or fear</p>
              </div>
              <div className="tip-item">
                <strong>✍️ Grammar & Spelling</strong>
                <p>Poor writing is a common red flag</p>
              </div>
              <div className="tip-item">
                <strong>📎 Attachments</strong>
                <p>Be cautious with unexpected attachments</p>
              </div>
              <div className="tip-item">
                <strong>💰 Money Requests</strong>
                <p>Legitimate companies rarely ask for payments via email</p>
              </div>
            </div>
          </div>

          {/* Scenario Information Panel */}
          <div className="scenario-info-banner">
            <div className="info-item">
              <span className="info-label">Your Task:</span>
              <span className="info-value">
                {scenario.isSafe 
                  ? "This might be a legitimate email. Decide if it's safe to interact with." 
                  : "Identify if this message is phishing and choose the appropriate action."}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Difficulty:</span>
              <span className={`info-badge ${scenario.difficulty}`}>
                {scenario.difficulty === 'safe' ? 'LEGITIMATE' : scenario.difficulty?.toUpperCase()}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Response Time:</span>
              <span className="info-value">⏱️ {elapsedTime}s</span>
            </div>
          </div>

          <div className="scenario-card">
            <div className="scenario-header">
              <span className={`type-badge ${scenario.type}`}>{scenario.type.toUpperCase()}</span>
              <span className={`diff-badge ${scenario.difficulty}`}>
                {scenario.difficulty === 'safe' ? '✓ SAFE' : scenario.difficulty.toUpperCase()}
              </span>
              {scenario.isSafe && (
                <span className="safe-indicator" style={{
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: 'white',
                  padding: '4px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '700',
                  marginLeft: '8px'
                }}>
                  LEGITIMATE EMAIL
                </span>
              )}
            </div>
            {scenario.type === 'email' ? (
              <div className="email-view">
                <div className="email-meta">
                  <div>
                    <strong>From:</strong> {scenario.from}
                  </div>
                  <div>
                    <strong>Subject:</strong> {scenario.subject}
                  </div>
                </div>
                <div className="email-body">{scenario.body}</div>
              </div>
            ) : (
              <div className="sms-view">
                <div className="sms-meta">
                  <strong>From:</strong> {scenario.from}
                </div>
                <div className="sms-body">{scenario.body}</div>
              </div>
            )}
          </div>
          <div className="action-buttons">
            <button
              className="action-btn click"
              onClick={() => handleAction('click')}
              disabled={submitting}
            >
              Click Link
            </button>
            <button
              className="action-btn ignore"
              onClick={() => handleAction('ignore')}
              disabled={submitting}
            >
              Ignore
            </button>
            <button
              className="action-btn report"
              onClick={() => handleAction('report')}
              disabled={submitting}
            >
              Report as Phishing
            </button>
          </div>
        </>
      ) : (
        <div className="feedback-card">
          <div className={`feedback-header ${feedback.correct ? 'correct' : 'incorrect'}`}>
            <h2>{feedback.correct ? '✓ Correct!' : '✗ Incorrect'}</h2>
            <div className="points">
              {feedback.points > 0 ? '+' : ''}
              {feedback.points} points
            </div>
          </div>
          <div className="feedback-body">
            <p>{feedback.explanation}</p>
            {feedback.microLearning && (
              <div className="micro-learning">
                <div className="muted">Micro-learning (30s)</div>
                <p>{feedback.microLearning}</p>
              </div>
            )}
            <div className="red-flags">
              <h3>Red Flags</h3>
              <ul>
                {feedback.redFlags.map((flag, idx) => (
                  <li key={idx}>{flag}</li>
                ))}
              </ul>
            </div>
            <div className="triggers">
              <h3>Psychology Triggers Used</h3>
              <div className="trigger-tags">
                {feedback.triggers.map((trigger, idx) => (
                  <span key={idx} className="trigger-tag">
                    {trigger}
                  </span>
                ))}
              </div>
            </div>
            {feedback.playbook && (
              <div className="playbook">
                <h3>Playbook Suggestions</h3>
                <ol>
                  {feedback.playbook.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
          <div className="feedback-actions">
            <button onClick={loadScenario}>Next Scenario</button>
            <button className="ghost" onClick={() => navigate('/dashboard')}>
              View Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

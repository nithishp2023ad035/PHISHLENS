import { useState } from 'react';
import { useToast } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { scoreEmail } from '../api';
import axios from 'axios';

const API_BASE = 'http://localhost:4000';

export default function RealEmailAnalysis() {
  const [emailText, setEmailText] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('ml');
  const toast = useToast();

  const handleAnalyze = async () => {
    if (!emailText.trim()) {
      toast.error('Please paste an email to analyze');
      return;
    }

    try {
      setLoading(true);

      // Get ML analysis using authenticated API
      const mlData = await scoreEmail(emailText);

      // Get NLP analysis with auth token
      let nlpData = null;
      try {
        const token = localStorage.getItem('token');
        const nlpResponse = await axios.post(`${API_BASE}/api/google/nlp/analyze`, {
          text: emailText,
        }, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        nlpData = nlpResponse.data;
      } catch (err) {
        console.warn('NLP analysis failed:', err.message);
      }

      // Get Gemini analysis with auth token
      let aiData = null;
      try {
        const token = localStorage.getItem('token');
        const aiResponse = await axios.post(`${API_BASE}/api/google/gemini/analyze`, {
          emailText,
        }, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        aiData = aiResponse.data;
      } catch (err) {
        console.warn('AI analysis failed:', err.message);
      }

      setAnalysis({
        ml: mlData,
        nlp: nlpData,
        ai: aiData,
      });

      toast.success('Email analyzed successfully!');
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error('Failed to analyze email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card analyze-email-page">
      <div className="page-header">
        <div>
          <h1>🔍 Analyze Any Email</h1>
          <p className="muted">Paste an email to analyze it for phishing indicators using AI and ML</p>
        </div>
      </div>

      <div className="analysis-container">
        {/* Input Section */}
        <div className="input-section card">
          <h2>📧 Email Content</h2>
          <textarea
            value={emailText}
            onChange={(e) => setEmailText(e.target.value)}
            placeholder="Paste email content here (including headers, subject, body, etc.)"
            className="email-input-textarea"
            rows={12}
          />
          <button
            onClick={handleAnalyze}
            disabled={loading || !emailText.trim()}
            className="primary btn-large"
          >
            {loading ? '⏳ Analyzing...' : '🚀 Analyze Email'}
          </button>
        </div>

        {/* Results Section */}
        <div className="results-section card">
          {loading && (
            <div className="loading-state">
              <LoadingSpinner size="large" />
              <p>Analyzing email with ML and AI...</p>
            </div>
          )}

          {analysis && !loading && (
            <>
              <h2>📊 Analysis Results</h2>

              {/* Tabs */}
              <div className="tabs">
                <button
                  onClick={() => setActiveTab('ml')}
                  className={`tab-btn ${activeTab === 'ml' ? 'active' : ''}`}
                >
                  🤖 ML Score
                </button>
                {analysis.nlp && (
                  <button
                    onClick={() => setActiveTab('nlp')}
                    className={`tab-btn ${activeTab === 'nlp' ? 'active' : ''}`}
                  >
                    📊 NLP
                  </button>
                )}
                {analysis.ai && (
                  <button
                    onClick={() => setActiveTab('ai')}
                    className={`tab-btn ${activeTab === 'ai' ? 'active' : ''}`}
                  >
                    🧠 AI Assistant
                  </button>
                )}
              </div>

              {/* ML Results */}
              {activeTab === 'ml' && (
                <div className="tab-content">
                  <div className="metric-card">
                    <div className="metric-icon">⚠️</div>
                    <div className="metric-content">
                      <div className="metric-label">Phishing Score</div>
                      <div className="metric-value" style={{
                        color: (analysis.ml.probabilities?.['Phishing Email'] || 0) > 0.7 ? 'var(--danger-600)' : 
                               (analysis.ml.probabilities?.['Phishing Email'] || 0) > 0.4 ? 'var(--warning-600)' : 
                               'var(--success-600)'
                      }}>
                        {((analysis.ml.probabilities?.['Phishing Email'] || 0) * 100).toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  <div className="risk-level-badge">
                    <span className="muted">Confidence:</span>
                    <span className={`pill ${analysis.ml.confidenceBucket === 'high' ? 'pill-danger' : analysis.ml.confidenceBucket === 'medium' ? 'pill-warning' : 'pill-success'}`}>
                      {analysis.ml.confidenceBucket || 'unknown'}
                    </span>
                  </div>

                  <div className="panel">
                    <div className="panel-header">
                      <h3>🏷️ Classification</h3>
                    </div>
                    <div style={{ padding: 'var(--space-md)' }}>
                      <span className={`pill ${analysis.ml.label === 'Phishing Email' ? 'pill-danger' : 'pill-success'}`}>
                        {analysis.ml.label || 'Unknown'}
                      </span>
                    </div>
                  </div>

                  {analysis.ml.riskyTokens && analysis.ml.riskyTokens.length > 0 && (
                    <div className="panel">
                      <div className="panel-header">
                        <h3>🎯 Top Phishing Indicators</h3>
                      </div>
                      <ul className="indicator-list">
                        {analysis.ml.riskyTokens.slice(0, 5).map((token, i) => (
                          <li key={i}>• {token}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {analysis.ml.heuristics?.indicators && analysis.ml.heuristics.indicators.length > 0 && (
                    <div className="panel heuristics-panel">
                      <div className="panel-header">
                        <h3>🔍 Detected Red Flags</h3>
                      </div>
                      <ul className="indicator-list">
                        {analysis.ml.heuristics.indicators.map((indicator, i) => (
                          <li key={i}>
                            <span className="chip chip-warning">{indicator}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* NLP Results */}
              {activeTab === 'nlp' && analysis.nlp && (
                <div className="tab-content">
                  <div className="sentiment-card">
                    <div className="metric-label">Sentiment Analysis</div>
                    <div className="sentiment-result">
                      <span className="chip chip-primary">
                        {analysis.nlp.analysis.sentiment.polarity}
                      </span>
                      <span className="sentiment-score">
                        Score: {analysis.nlp.analysis.sentiment.score.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {analysis.nlp.analysis.suspiciousPatterns?.length > 0 && (
                    <div className="panel heuristics-panel">
                      <div className="panel-header">
                        <h3>🚨 Phishing Patterns Detected</h3>
                      </div>
                      {analysis.nlp.analysis.suspiciousPatterns.map((pattern, i) => (
                        <div key={i} className="pattern-card">
                          <div className="pattern-type">
                            <span className="chip chip-warning">{pattern.type}</span>
                          </div>
                          <div className="pattern-details">
                            <span className="muted">Severity:</span> 
                            <span className={`pill ${pattern.severity === 'high' ? 'pill-danger' : pattern.severity === 'medium' ? 'pill-warning' : ''}`}>
                              {pattern.severity}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* AI Results */}
              {activeTab === 'ai' && analysis.ai && (
                <div className="tab-content">
                  {analysis.ai.analysis?.explanation && (
                    <div className="ai-explanation">
                      <p>{analysis.ai.analysis.explanation}</p>
                    </div>
                  )}
                  {analysis.ai.analysis?.riskLevel && (
                    <div className="panel playbook-panel">
                      <div className="panel-header">
                        <h3>🧠 AI Assessment</h3>
                      </div>
                      <pre className="ai-json-output">
                        {JSON.stringify(analysis.ai.analysis, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {!analysis && !loading && (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <p>Analysis results will appear here</p>
              <small className="muted">Paste an email and click Analyze to get started</small>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

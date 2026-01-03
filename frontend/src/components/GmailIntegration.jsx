import { useState, useContext } from 'react';
import axios from 'axios';
import { useToast } from './Toast';
import { useAuth } from '../AuthContext';

const API_BASE = 'http://localhost:4000';

/**
 * Gmail Integration Component
 * Enables users to connect their Gmail account and analyze real phishing emails
 */
export function GmailIntegration() {
  const [isConnecting, setIsConnecting] = useState(false);
  const [emails, setEmails] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const toast = useToast();

  const handleGmailConnect = async () => {
    try {
      setIsConnecting(true);
      
      // Get auth URL
      const response = await axios.get(`${API_BASE}/api/google/gmail/auth-url`);
      const authUrl = response.data.authUrl;
      
      // Open Gmail auth in popup
      const popup = window.open(authUrl, 'gmail-auth', 'width=600,height=700');
      
      // Listen for token callback
      const handleMessage = async (event) => {
        if (event.data.type === 'GMAIL_TOKEN') {
          popup.close();
          window.removeEventListener('message', handleMessage);
          
          // Fetch user's emails
          await fetchEmails(event.data.token);
          toast.success('Gmail connected successfully!');
        }
      };
      
      window.addEventListener('message', handleMessage);
    } catch (error) {
      console.error('Gmail connection error:', error);
      toast.error('Failed to connect Gmail');
    } finally {
      setIsConnecting(false);
    }
  };

  const fetchEmails = async (token) => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE}/api/google/gmail/emails`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { maxResults: 10 },
      });
      setEmails(response.data.emails);
      toast.success(`Loaded ${response.data.emails.length} emails`);
    } catch (error) {
      console.error('Error fetching emails:', error);
      toast.error('Failed to fetch emails');
    } finally {
      setLoading(false);
    }
  };

  const analyzeEmail = async (email) => {
    try {
      setLoading(true);
      
      // Get ML analysis
      const scoreResponse = await axios.post(`${API_BASE}/api/ml/score`, {
        text: email.body,
      });
      
      // Get NLP analysis
      const nlpResponse = await axios.post(`${API_BASE}/api/google/nlp/analyze`, {
        text: email.body,
      });
      
      // Get Gemini AI analysis
      const aiResponse = await axios.post(`${API_BASE}/api/google/gemini/analyze`, {
        emailText: email.body,
        subject: email.subject,
        from: email.from,
      });

      setAnalysis({
        email,
        ml: scoreResponse.data,
        nlp: nlpResponse.data,
        ai: aiResponse.data,
      });
      
      setSelectedEmail(email);
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error('Failed to analyze email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="gmail-integration">
      <h2>📧 Real Email Analysis</h2>
      <p>Connect your Gmail to analyze real phishing emails from your inbox</p>
      
      {emails.length === 0 ? (
        <button 
          className="btn btn-primary"
          onClick={handleGmailConnect}
          disabled={isConnecting}
        >
          {isConnecting ? 'Connecting...' : 'Connect Gmail'}
        </button>
      ) : (
        <div className="email-list">
          <h3>Your Emails</h3>
          {loading ? (
            <p>Loading...</p>
          ) : (
            <div className="emails-grid">
              {emails.map((email) => (
                <div
                  key={email.id}
                  className="email-card"
                  onClick={() => analyzeEmail(email)}
                >
                  <h4>{email.subject}</h4>
                  <p className="from">{email.from}</p>
                  <div className={`risk-badge risk-${email.riskLevel?.toLowerCase()}`}>
                    {email.riskLevel || 'Analyzing...'}
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedEmail && analysis && (
            <div className="email-analysis">
              <h3>Analysis: {selectedEmail.subject}</h3>
              
              {/* ML Score */}
              <div className="analysis-section">
                <h4>🤖 ML Model Assessment</h4>
                <p>Phishing Score: {analysis.ml.score.toFixed(2)}</p>
                <p>Risk Level: {analysis.ml.risk_level}</p>
              </div>
              
              {/* NLP Analysis */}
              {analysis.nlp.success && (
                <div className="analysis-section">
                  <h4>📊 NLP Analysis</h4>
                  <p>Sentiment: {analysis.nlp.analysis.sentiment.polarity}</p>
                  <p>Risk Indicators: {analysis.nlp.analysis.suspiciousPatterns.length}</p>
                </div>
              )}
              
              {/* AI Insights */}
              {analysis.ai.success && (
                <div className="analysis-section">
                  <h4>🧠 AI Assistant Insights</h4>
                  <div>{JSON.stringify(analysis.ai.analysis)}</div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default GmailIntegration;

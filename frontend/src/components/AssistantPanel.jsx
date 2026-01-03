import { useEffect, useMemo, useState } from 'react';
import { assistAnalyze } from '../api';
import LoadingSpinner from './LoadingSpinner';
import { useToast } from './Toast';
import axios from 'axios';

const QUICK_ACTIONS = [
  { key: 'explain', label: 'Explain why risky', icon: '🔍' },
  { key: 'reply', label: 'Draft a safe reply', icon: '✉️' },
  { key: 'trainingTip', label: 'Personalized lesson', icon: '📚' },
  { key: 'sentiment', label: 'Emotional analysis', icon: '😠' },
  { key: 'entities', label: 'Entity risks', icon: '🎭' },
  { key: 'redFlags', label: 'Red flags summary', icon: '🚩' }
];

export default function AssistantPanel({ text, channel = 'email', context = '', subject = '', from = '' }) {
  const toast = useToast();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionRunning, setActionRunning] = useState('');
  const [messages, setMessages] = useState([]);
  const [realTimeData, setRealTimeData] = useState(null);
  const [expandedMessage, setExpandedMessage] = useState(null);

  const combinedContext = useMemo(() => `${text || ''}\n${context || ''}`.trim(), [text, context]);

  useEffect(() => {
    if (!combinedContext) return;
    setLoading(true);
    setMessages([]);
    
    // Initial Gemini analysis
    assistAnalyze(combinedContext, channel, 'summary')
      .then((data) => {
        setAnalysis(data);
        setMessages([
          { 
            role: 'assistant', 
            content: data.summary, 
            type: 'summary',
            expanded: true
          }
        ]);
      })
      .catch((err) => {
        console.error(err);
        toast.error('Assistant unavailable right now');
      })
      .finally(() => setLoading(false));

    // Real-time NLP sentiment analysis
    if (combinedContext) {
      axios.post('/api/google/nlp/sentiment', { text: combinedContext })
        .then((res) => {
          setRealTimeData((prev) => ({
            ...prev,
            sentiment: res.data.analysis?.sentiment || res.data.sentiment,
            magnitude: res.data.analysis?.magnitude || res.data.magnitude,
          }));
        })
        .catch(() => {});
    }
  }, [combinedContext, channel]);

  const runAction = async (action) => {
    if (!combinedContext) return;
    setActionRunning(action);
    try {
      let result;
      let actionText = '';
      let metadata = {};

      if (action === 'sentiment') {
        // Real-time NLP sentiment analysis
        const res = await axios.post('/api/google/nlp/sentiment', { text: combinedContext });
        result = res.data;
        const sentiment = result.analysis?.sentiment || {};
        actionText = `📊 Sentiment Analysis:\n\n` +
          `Score: ${(sentiment.score || 0).toFixed(2)} (${sentiment.score > 0 ? 'Positive' : sentiment.score < 0 ? 'Negative' : 'Neutral'})\n` +
          `Magnitude: ${(sentiment.magnitude || 0).toFixed(2)}\n\n` +
          `This email uses ${Math.abs(sentiment.score) > 0.5 ? 'strong emotional language' : 'moderate emotional appeals'} to manipulate recipient behavior.`;
        metadata = { sentiment, riskLevel: sentiment.score < -0.3 ? 'high' : 'medium' };

      } else if (action === 'entities') {
        // Entity recognition for domain and name risks
        const res = await axios.post('/api/google/nlp/entities', { text: combinedContext });
        result = res.data;
        const entities = result.analysis?.entities || [];
        const riskyEntities = entities.filter(e => 
          e.type === 'ORGANIZATION' || e.type === 'PERSON' || e.type === 'LOCATION'
        );
        actionText = `🎭 Identified Entities:\n\n`;
        riskyEntities.forEach(e => {
          actionText += `• ${e.name} (${e.type}): Salience ${(e.salience * 100).toFixed(0)}%\n`;
        });
        if (riskyEntities.length === 0) actionText += 'No suspicious entities detected.';
        metadata = { entities: riskyEntities, count: riskyEntities.length };

      } else {
        // Use Gemini for other actions
        const data = await assistAnalyze(combinedContext, channel, action);
        result = data;
        actionText =
          action === 'reply'
            ? data.actions?.reply
            : action === 'trainingTip'
            ? data.actions?.personalizedLesson || data.actions?.trainingTip
            : action === 'redFlags'
            ? (data.actions?.redFlags || []).join('\n• ')
            : data.actions?.explain || data.summary;
      }

      setAnalysis(result);
      setMessages((prev) => [
        ...prev,
        { 
          role: 'user', 
          content: QUICK_ACTIONS.find((a) => a.key === action)?.label || action, 
          type: 'prompt' 
        },
        { 
          role: 'assistant', 
          content: actionText, 
          type: action,
          metadata
        }
      ]);
    } catch (err) {
      console.error(err);
      toast.error('Action failed - check API configuration');
    } finally {
      setActionRunning('');
    }
  };

  return (
    <div className="assistant-panel slide-over">
      <div className="assistant-header">
        <span className="assistant-title">🤖 Security Copilot</span>
        <span className="pill pill-neutral">{channel}</span>
        {loading && <LoadingSpinner size="small" />}
        {analysis && (
          <span className={`pill ${analysis.confidence === 'high' || analysis.riskLevel === 'high' ? 'pill-danger' : 'pill-warning'}`}>
            {analysis.confidence || analysis.riskLevel || 'analyzing...'}
          </span>
        )}
        {realTimeData?.sentiment && (
          <span className="pill pill-info">
            Sentiment: {(realTimeData.sentiment.score > 0 ? '+' : '') + realTimeData.sentiment.score.toFixed(1)}
          </span>
        )}
      </div>

      {analysis && (
        <div className="assistant-body">
          <div className="assistant-section">
            <p className="assistant-summary">{analysis.summary || 'Analyzing email...'}</p>

            {realTimeData?.sentiment && (
              <div className="sentiment-indicator">
                <div className="sentiment-bar">
                  <div 
                    className={`sentiment-fill ${realTimeData.sentiment.score < -0.3 ? 'negative' : realTimeData.sentiment.score > 0.3 ? 'positive' : 'neutral'}`}
                    style={{ width: `${Math.min(Math.abs(realTimeData.sentiment.score) * 100, 100)}%` }}
                  />
                </div>
                <small>Emotional intensity: {(realTimeData.sentiment.magnitude * 100).toFixed(0)}%</small>
              </div>
            )}
          </div>

          <div className="assistant-tags">
            {(analysis.heuristics?.redFlagCategories || analysis.heuristics?.triggers || analysis.indicators || []).slice(0, 8).map((t) => (
              <span key={t} className="badge badge-danger">
                {typeof t === 'string' ? t : t.name || 'unknown'}
              </span>
            ))}
          </div>

          <div className="assistant-actions">
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action.key}
                className={`ghost ${actionRunning === action.key ? 'loading' : ''}`}
                onClick={() => runAction(action.key)}
                disabled={!!actionRunning}
                title={action.label}
              >
                {actionRunning === action.key ? (
                  <>
                    <LoadingSpinner size="tiny" /> Working...
                  </>
                ) : (
                  <>{action.icon} {action.label}</>
                )}
              </button>
            ))}
          </div>

          {messages.length > 1 && (
            <div className="assistant-messages">
              <div className="messages-header">
                <h4>💬 Analysis History</h4>
                <small>{messages.length - 1} actions</small>
              </div>
              {messages.slice(1).map((msg, idx) => (
                <div 
                  key={idx} 
                  className={`message message-${msg.role}`}
                  onClick={() => setExpandedMessage(expandedMessage === idx ? null : idx)}
                >
                  <div className="message-header">
                    <span className="message-type">{msg.type}</span>
                    <span className="message-toggle">
                      {msg.content.length > 100 ? '▼' : ''}
                    </span>
                  </div>
                  <div className={`message-content ${expandedMessage === idx ? 'expanded' : 'collapsed'}`}>
                    {msg.content.substring(0, expandedMessage === idx ? undefined : 100)}
                    {msg.content.length > 100 && expandedMessage !== idx && '...'}
                  </div>
                  {msg.metadata && (
                    <div className="message-metadata">
                      {msg.metadata.riskLevel && (
                        <span className={`badge badge-${msg.metadata.riskLevel}`}>
                          Risk: {msg.metadata.riskLevel}
                        </span>
                      )}
                      {msg.metadata.count && (
                        <span className="badge badge-info">
                          {msg.metadata.count} entities
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!analysis && !loading && (
        <div className="assistant-empty">
          <p>📧 Paste an email to analyze</p>
          <small>Real-time AI + NLP analysis</small>
        </div>
      )}
    </div>
  );
}

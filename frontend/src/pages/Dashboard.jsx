import { useEffect, useState } from 'react';
import { fetchStats } from '../api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '../AuthContext';
import { useToast } from '../components/Toast';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats()
      .then(setStats)
      .catch((err) => {
        console.error(err);
        toast.error('Failed to load dashboard stats');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="dashboard">
        <LoadingSkeleton type="card" count={4} />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="error">
        <p>Failed to load stats</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  const fmt = (val, digits = 1) => (Number.isFinite(val) ? val.toFixed(digits) : '—');

  const successRate = stats.totalAttempts > 0
    ? Math.round((stats.scoreHistory.filter((s) => s.score > 0).length / stats.totalAttempts) * 100)
    : 0;

  const weeklySnapshot = (stats.weekly || []).map((item) => ({
    ...item,
    incorrect: Math.max(0, item.total - item.correct),
    pct: item.total ? Math.round((item.correct / item.total) * 100) : 0
  }));

  const typePerformance = Object.entries(stats.performanceByType || {}).map(([type, data = {}]) => ({
    type,
    correct: data.correct ?? 0,
    incorrect: Math.max(0, (data.total ?? 0) - (data.correct ?? 0)),
    pct: data.total ? Math.round(((data.correct ?? 0) / data.total) * 100) : 0
  }));

  const assistantContext = `Weak triggers: ${(stats.weakTriggers || []).map((t) => t.trigger).join(', ')} | Score: ${stats.awarenessScore} | Attempts: ${stats.totalAttempts}`;

  return (
      <div className="dashboard">
        <div className="dashboard-hero">
          <div className="hero-meta">
            <p className="eyebrow">Awareness Pulse</p>
            <h1>Welcome back, {user?.name || 'analyst'}</h1>
            <p className="sub">Track your training momentum and focus areas at a glance.</p>
            <div className="hero-badges">
              <span className="pill pill-info">{stats.totalAttempts} attempts</span>
              <span className="pill pill-success">{successRate}% success</span>
              <span className="pill pill-neutral">Org avg {fmt(stats.orgAverages?.orgAvg)}</span>
            </div>
          </div>
          <div className="hero-score">
            <div className="score-ring">
              <div className="score-value">{stats.awarenessScore}</div>
              <div className="score-label">Awareness Score</div>
            </div>
            <div className="mini-meta">
              <span>Team avg {fmt(stats.orgAverages?.teamAvg)}</span>
              <span>Last update: {new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <div className="metric-grid">
          <div className="metric-card">
            <div className="metric-label">Total Attempts</div>
            <div className="metric-value">{stats.totalAttempts}</div>
            <div className="metric-foot">Recent focus areas</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Success Rate</div>
            <div className="metric-value">{successRate}%</div>
            <div className="metric-bar">
              <div className="metric-fill" style={{ width: `${successRate}%` }} />
            </div>
            <div className="metric-foot">Higher is better</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Org Avg</div>
            <div className="metric-value">{fmt(stats.orgAverages?.orgAvg)}</div>
            <div className="metric-foot">Benchmark</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Team Avg</div>
            <div className="metric-value">{fmt(stats.orgAverages?.teamAvg)}</div>
            <div className="metric-foot">Peer comparison</div>
          </div>
        </div>

        <div className="panel-grid">
          {stats.scoreHistory.length > 0 && (
            <div className="panel panel-chart">
              <div className="panel-header">
                <div>
                  <p className="eyebrow">Trend</p>
                  <h2>Score Progression</h2>
                </div>
                <span className="pill pill-info">Live</span>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={stats.scoreHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(val) => new Date(val).toLocaleDateString()}
                    stroke="#64748b"
                  />
                  <YAxis stroke="#64748b" />
                  <Tooltip
                    labelFormatter={(val) => new Date(val).toLocaleString()}
                    contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                  />
                  <Line type="monotone" dataKey="score" stroke="#0ea5e9" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {weeklySnapshot.length > 0 && (
            <div className="panel">
              <div className="panel-header">
                <div>
                  <p className="eyebrow">Rhythm</p>
                  <h2>Weekly Snapshot</h2>
                </div>
                <span className="pill pill-success">Streaks</span>
              </div>
              <div className="stacked-list">
                {weeklySnapshot.map((week) => (
                  <div key={week.week} className="list-row">
                    <div>
                      <div className="list-title">Week {week.week}</div>
                      <div className="list-sub">{week.correct} correct • {week.incorrect} incorrect</div>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${week.pct}%` }} />
                    </div>
                    <span className="pill pill-info">{week.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {typePerformance.length > 0 && (
            <div className="panel">
              <div className="panel-header">
                <div>
                  <p className="eyebrow">Channels</p>
                  <h2>Performance by Type</h2>
                </div>
                <span className="pill pill-neutral">Focus</span>
              </div>
              <div className="stacked-list compact">
                {typePerformance.map((row) => (
                  <div key={row.type} className="list-row">
                    <div>
                      <div className="list-title">{row.type}</div>
                      <div className="list-sub">{row.correct} correct • {row.incorrect} incorrect</div>
                    </div>
                    <div className="progress-track subtle">
                      <div className="progress-fill" style={{ width: `${row.pct}%` }} />
                    </div>
                    <span className="pill pill-success">{row.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {stats.weakTriggers.length > 0 && (
            <div className="panel">
              <div className="panel-header">
                <div>
                  <p className="eyebrow">Coaching</p>
                  <h2>Areas to Improve</h2>
                </div>
                <span className="pill pill-danger">Watchlist</span>
              </div>
              <ul className="chip-list">
                {stats.weakTriggers.map((item) => (
                  <li key={item.trigger} className="chip">
                    <span className="chip-label">{item.trigger}</span>
                    <span className="chip-score">{fmt(item.score, 2)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    );
}

import { useEffect, useState } from 'react';
import { approveScenario, createScenario, fetchAdminStats, fetchAllScenarios, fetchAuditLogs, updateScenario } from '../api';
import { useToast } from '../components/Toast';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function Admin() {
  const toast = useToast();
  const [scenarios, setScenarios] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [auditLogs, setAuditLogs] = useState([]);
  const [form, setForm] = useState({
    id: '',
    type: 'email',
    title: '',
    from: '',
    subject: '',
    body: '',
    difficulty: 'medium',
    triggers: '',
    redFlags: '',
    tags: '',
    roleFocus: 'all'
  });

  useEffect(() => {
    Promise.all([fetchAllScenarios(), fetchAdminStats(), fetchAuditLogs()])
      .then(([scenariosData, statsData, auditData]) => {
        setScenarios(scenariosData);
        setStats(statsData);
        setAuditLogs(auditData);
      })
      .catch((err) => {
        console.error(err);
        toast.error('Failed to load admin data');
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleEnabled = async (id, currentState) => {
    try {
      await updateScenario(id, { enabled: !currentState });
      setScenarios((prev) =>
        prev.map((s) => (s.id === id ? { ...s, enabled: !currentState } : s))
      );
      toast.success(`Scenario ${!currentState ? 'enabled' : 'disabled'}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update scenario');
    }
  };

  const changeDifficulty = async (id, newDifficulty) => {
    try {
      await updateScenario(id, { difficulty: newDifficulty });
      setScenarios((prev) =>
        prev.map((s) => (s.id === id ? { ...s, difficulty: newDifficulty } : s))
      );
      toast.success(`Difficulty updated to ${newDifficulty}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update difficulty');
    }
  };

  const approve = async (id) => {
    try {
      await approveScenario(id);
      setScenarios((prev) => prev.map((s) => (s.id === id ? { ...s, status: 'approved', enabled: true } : s)));
      setAuditLogs(await fetchAuditLogs());
      toast.success('Scenario approved successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to approve scenario');
    }
  };

  const submitForm = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        triggers: form.triggers ? form.triggers.split(',').map((t) => t.trim()).filter(Boolean) : [],
        redFlags: form.redFlags ? form.redFlags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        roleFocus: form.roleFocus ? form.roleFocus.split(',').map((t) => t.trim()).filter(Boolean) : ['all']
      };

      const created = await createScenario(payload);
      setScenarios((prev) => [created, ...prev]);
      setAuditLogs(await fetchAuditLogs());
      toast.success('Scenario created successfully');
      setForm({
        id: '',
        type: 'email',
        title: '',
        from: '',
        subject: '',
        body: '',
        difficulty: 'medium',
        triggers: '',
        redFlags: '',
        tags: '',
        roleFocus: 'all'
      });
    } catch (err) {
      console.error(err);
      toast.error('Failed to create scenario');
    }
  };

  if (loading) return (
    <div className="admin-page">
      <LoadingSkeleton type="card" count={3} />
      <LoadingSkeleton type="table" />
    </div>
  );

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1>⚙️ Admin Control Panel</h1>
          <p className="muted">Manage scenarios, monitor activity, and track security awareness</p>
        </div>
      </div>

      <div className="admin-stats">
        <div className="stat-card stat-primary">
          <div className="stat-icon">👥</div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalUsers}</div>
            <div className="stat-label">Total Users</div>
          </div>
        </div>
        <div className="stat-card stat-success">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalAttempts}</div>
            <div className="stat-label">Total Attempts</div>
          </div>
        </div>
        <div className="stat-card stat-warning">
          <div className="stat-icon">⭐</div>
          <div className="stat-content">
            <div className="stat-value">{Math.round(stats.avgAwarenessScore)}</div>
            <div className="stat-label">Avg Score</div>
          </div>
        </div>
      </div>

      <div className="card builder-card">
        <div className="card-header">
          <div className="header-content">
            <h2>🎯 Scenario Builder</h2>
            <p className="muted">Create and configure new phishing training scenarios</p>
          </div>
        </div>
        
        <form className="builder-form" onSubmit={submitForm}>
          <div className="form-section">
            <h3 className="section-title">📋 Basic Information</h3>
            <div className="form-grid-3">
              <div className="form-field">
                <label className="field-label">Scenario ID <span className="required">*</span></label>
                <input 
                  className="field-input" 
                  placeholder="e.g., sc-001"
                  value={form.id} 
                  onChange={(e) => setForm({ ...form, id: e.target.value })} 
                  required 
                />
              </div>
              <div className="form-field">
                <label className="field-label">Type</label>
                <select className="field-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="email">📧 Email</option>
                  <option value="sms">💬 SMS</option>
                </select>
              </div>
              <div className="form-field">
                <label className="field-label">Difficulty</label>
                <select className="field-select" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                  <option value="easy">🟢 Easy</option>
                  <option value="medium">🟡 Medium</option>
                  <option value="hard">🔴 Hard</option>
                </select>
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3 className="section-title">✉️ Content Details</h3>
            <div className="form-grid-2">
              <div className="form-field">
                <label className="field-label">From Address</label>
                <input 
                  className="field-input" 
                  placeholder="sender@example.com"
                  value={form.from} 
                  onChange={(e) => setForm({ ...form, from: e.target.value })} 
                />
              </div>
              <div className="form-field">
                <label className="field-label">Subject Line</label>
                <input 
                  className="field-input" 
                  placeholder="Urgent: Action Required"
                  value={form.subject} 
                  onChange={(e) => setForm({ ...form, subject: e.target.value })} 
                />
              </div>
            </div>
            
            <div className="form-field">
              <label className="field-label">Scenario Title <span className="required">*</span></label>
              <input 
                className="field-input" 
                placeholder="Give this scenario a descriptive name"
                value={form.title} 
                onChange={(e) => setForm({ ...form, title: e.target.value })} 
                required 
              />
            </div>
            
            <div className="form-field">
              <label className="field-label">Message Body <span className="required">*</span></label>
              <textarea 
                className="field-textarea" 
                rows={8} 
                placeholder="Write the phishing scenario content here..."
                value={form.body} 
                onChange={(e) => setForm({ ...form, body: e.target.value })} 
                required 
              />
            </div>
          </div>

          <div className="form-section">
            <h3 className="section-title">🔍 Detection Signals</h3>
            <div className="form-grid-2">
              <div className="form-field">
                <label className="field-label">Triggers <span className="hint">(comma-separated)</span></label>
                <input 
                  className="field-input field-tags" 
                  placeholder="urgency, typos, suspicious-link"
                  value={form.triggers} 
                  onChange={(e) => setForm({ ...form, triggers: e.target.value })} 
                />
                <small className="field-hint">Keywords that indicate phishing patterns</small>
              </div>
              <div className="form-field">
                <label className="field-label">Red Flags <span className="hint">(comma-separated)</span></label>
                <input 
                  className="field-input field-tags" 
                  placeholder="credential-request, unknown-sender"
                  value={form.redFlags} 
                  onChange={(e) => setForm({ ...form, redFlags: e.target.value })} 
                />
                <small className="field-hint">Critical warning signs</small>
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3 className="section-title">🏷️ Classification</h3>
            <div className="form-grid-2">
              <div className="form-field">
                <label className="field-label">Tags <span className="hint">(comma-separated)</span></label>
                <input 
                  className="field-input field-tags" 
                  placeholder="finance, social-engineering, spear-phishing"
                  value={form.tags} 
                  onChange={(e) => setForm({ ...form, tags: e.target.value })} 
                />
              </div>
              <div className="form-field">
                <label className="field-label">Target Roles <span className="hint">(comma-separated)</span></label>
                <input 
                  className="field-input field-tags" 
                  placeholder="all, finance, hr, it"
                  value={form.roleFocus} 
                  onChange={(e) => setForm({ ...form, roleFocus: e.target.value })} 
                />
              </div>
            </div>
          </div>

          <div className="form-actions-bar">
            <button className="primary btn-large" type="submit">
              💾 Save Scenario Draft
            </button>
            <button 
              type="button" 
              className="ghost btn-large"
              onClick={() => setForm({
                id: '', type: 'email', title: '', from: '', subject: '', body: '',
                difficulty: 'medium', triggers: '', redFlags: '', tags: '', roleFocus: 'all'
              })}
            >
              🔄 Reset Form
            </button>
          </div>
        </form>
      </div>

      <div className="card manage-card">
        <div className="card-header">
          <h2>📚 Manage Scenarios</h2>
          <p className="muted">View and control all training scenarios</p>
        </div>
        <div className="table-wrapper">
          <table className="scenarios-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Type</th>
              <th>Title</th>
              <th>Status</th>
              <th>Difficulty</th>
              <th>Enabled</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {scenarios.map((s) => (
              <tr key={s.id}>
                <td>{s.id}</td>
                <td>
                  <span className={`type-badge ${s.type}`}>{s.type}</span>
                </td>
                <td>{s.title}</td>
                <td>{s.status || 'approved'}</td>
                <td>
                  <select
                    value={s.difficulty}
                    onChange={(e) => changeDifficulty(s.id, e.target.value)}
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </td>
                <td>
                  <span className={`status-dot ${s.enabled ? 'on' : 'off'}`} />
                  {s.enabled ? 'Yes' : 'No'}
                </td>
                <td>
                  <button
                    className="btn-sm"
                    onClick={() => toggleEnabled(s.id, s.enabled)}
                  >
                    {s.enabled ? 'Disable' : 'Enable'}
                  </button>
                  <button className="btn-sm" onClick={() => approve(s.id)}>
                    Approve
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          </table>
        </div>
      </div>

      <div className="card activity-card">
        <div className="card-header">
          <h2>📈 Recent Activity</h2>
          <p className="muted">Latest user interactions and scenario attempts</p>
        </div>
        <ul className="activity-list">
          {stats.recentAttempts.map((att, idx) => (
            <li key={idx}>
              <span className={`result ${att.correct ? 'correct' : 'incorrect'}`}>
                {att.correct ? '✓' : '✗'}
              </span>
              <span>{att.scenarioId}</span>
              <span className="action-badge">{att.action}</span>
              <span className="timestamp">{new Date(att.timestamp).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card audit-card">
        <div className="card-header">
          <h2>📝 Audit Log</h2>
          <p className="muted">System events and administrative actions</p>
        </div>
        <ul className="activity-list">
          {auditLogs.map((log) => (
            <li key={log._id}>
              <span className="result correct">•</span>
              <span>{log.action}</span>
              <span className="muted">{log.entityType}:{log.entityId}</span>
              <span className="timestamp">{new Date(log.timestamp).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { MongoClient, ObjectId } from 'mongodb';
import crypto from 'crypto';
import { authMiddleware, adminMiddleware, hashPassword, comparePassword, generateToken } from './auth.js';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import compression from 'compression';
import { scoreEmail } from './ml.js';
import { sampleScenarios } from './scenarios.js';
import { swaggerSpec } from './swagger.js';
import metricsRouter, { recordMetric } from './metrics.js';
import geminiRouter from './routes/gemini.js';
import gmailRouter from './routes/gmail.js';
import nlpRouter from './routes/nlp.js';
import visionEnhancedRouter from './routes/vision-enhanced.js';
import csccEnhancedRouter from './routes/cscc-enhanced.js';
import authFirebaseRouter from './routes/auth-firebase.js';
import { apiLogger, logError } from './middleware/logger.js';
import { cacheMiddleware } from './middleware/cache.js';
import { validate, sanitizeInput, loginValidation, registerValidation } from './middleware/validation.js';

dotenv.config();

function validateEnv() {
  const required = [
    'MONGODB_URI',
    'JWT_SECRET'
  ];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) {
    console.error('Missing required env vars:', missing.join(', '));
    process.exit(1);
  }
  
  // Warn about optional but recommended keys
  const optional = [
    'FIREBASE_PROJECT_ID',
    'FIREBASE_CLIENT_EMAIL', 
    'FIREBASE_PRIVATE_KEY',
    'FIREBASE_API_KEY',
    'GOOGLE_API_KEY',
    'GOOGLE_CLOUD_PROJECT',
    'GEMINI_API_KEY'
  ];
  const missingOptional = optional.filter((k) => !process.env[k]);
  if (missingOptional.length) {
    console.warn('⚠️  Optional features disabled (missing keys):', missingOptional.join(', '));
  }
}

validateEnv();

const app = express();
app.set('trust proxy', 1);

// Middleware setup
app.use(compression());
app.use(apiLogger);
app.use((req, _res, next) => {
  req.id = req.headers['x-request-id'] || crypto.randomUUID();
  req.startTime = Date.now();
  next();
});

const port = process.env.PORT || 4000;
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/phishlens';
const llmProvider = process.env.LLM_PROVIDER || null;
const llmApiKey = process.env.LLM_API_KEY || null;
const slackWebhook = process.env.WEBHOOK_SLACK_URL || null;
const teamsWebhook = process.env.WEBHOOK_TEAMS_URL || null;
const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (!allowedOrigins.length || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
};

const client = new MongoClient(mongoUri, {
  serverSelectionTimeoutMS: 5000
});
let db;

async function initMongo() {
  await client.connect();
  db = client.db();
  console.log(`Connected to MongoDB at ${mongoUri}`);
  
  // Seed scenarios if collection is empty
  const scenarioCount = await db.collection('scenarios').countDocuments();
  if (scenarioCount === 0) {
    await db.collection('scenarios').insertMany(sampleScenarios.map((s) => ({ ...s, status: 'approved' })));
    console.log('Seeded sample scenarios');
  } else {
    await Promise.all(
      sampleScenarios.map((s) => {
        const { enabled, ...rest } = s;
        const status = s.status || 'approved';
        return db.collection('scenarios').updateOne(
          { id: s.id },
          { $set: { ...rest, status }, $setOnInsert: { enabled: enabled ?? true } },
          { upsert: true }
        );
      })
    );
    console.log('Synced sample scenarios');
  }
  
  // Create indexes for performance
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('attempts').createIndex({ userId: 1, timestamp: -1 });
  await db.collection('attempts').createIndex({ scenarioId: 1 });
  await db.collection('scenarios').createIndex({ status: 1 });
  await db.collection('reports').createIndex({ userId: 1, timestamp: -1 });
  await db.collection('reports').createIndex({ status: 1 });

  await ensureAdminUser();
  await ensureDemoUser();
}

async function ensureAdminUser() {
  const adminEmail = 'nithish2k23@gmail.com';
  const adminPassword = 'admin2k23';

  const passwordHash = await hashPassword(adminPassword);
  await db.collection('users').updateOne(
    { email: adminEmail },
    {
      $set: {
        email: adminEmail,
        name: 'Admin',
        passwordHash,
        role: 'admin',
        updatedAt: new Date()
      },
      $setOnInsert: {
        createdAt: new Date(),
        awarenessScore: 0,
        totalAttempts: 0
      }
    },
    { upsert: true }
  );

  console.log('Admin user ensured for', adminEmail);
}

async function ensureDemoUser() {
  const userEmail = 'demo.user@phishlens.local';
  const userPassword = 'demo1234';

  const passwordHash = await hashPassword(userPassword);
  await db.collection('users').updateOne(
    { email: userEmail },
    {
      $set: {
        email: userEmail,
        name: 'Demo User',
        passwordHash,
        role: 'user',
        org: 'default',
        team: 'default',
        updatedAt: new Date()
      },
      $setOnInsert: {
        createdAt: new Date(),
        awarenessScore: 0,
        totalAttempts: 0
      }
    },
    { upsert: true }
  );

  console.log('Demo user ensured for', userEmail);
}

async function logAudit({ actorId, action, entityType, entityId, details }) {
  try {
    await db.collection('auditLogs').insertOne({
      actorId,
      action,
      entityType,
      entityId,
      details,
      timestamp: new Date()
    });
  } catch (err) {
    console.error('Failed to write audit log', err);
  }
}

initMongo().catch((err) => {
  console.error('Failed to connect to MongoDB', err);
  process.exit(1);
});

const limiter = rateLimit({ windowMs: 60 * 1000, max: 100 });

app.use(helmet());
app.use(limiter);
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

function entropy(value = '') {
  if (!value) return 0;
  const counts = {};
  for (const ch of value) counts[ch] = (counts[ch] || 0) + 1;
  const total = value.length;
  return Object.values(counts).reduce((acc, c) => {
    const p = c / total;
    return acc - p * Math.log2(p);
  }, 0);
}

function heuristicRisk(text = '', channel = 'email') {
  const lc = (text || '').toLowerCase();
  const triggers = new Set();
  const urls = (text.match(/https?:\/\/[^\s)]+/gi) || []).slice(0, 25);
  const domains = urls
    .map((u) => {
      try {
        return new URL(u).hostname.toLowerCase();
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  const riskyTlds = new Set(['zip', 'mov', 'top', 'xyz', 'live', 'rest']);
  const suspiciousDomains = new Set();
  const tldRisks = [];
  const pathEntropies = [];
  const typoSquats = new Set();

  urls.forEach((u) => {
    try {
      const parsed = new URL(u);
      const host = parsed.hostname.toLowerCase();
      const parts = host.split('.');
      const tld = parts[parts.length - 1];
      if (riskyTlds.has(tld)) tldRisks.push({ domain: host, tld });
      if (host.includes('bit.ly') || host.includes('tinyurl') || host.split('-').length > 2 || host.split('.').length > 3) {
        suspiciousDomains.add(host);
      }
      if (/g00gle|paypa1|micros0ft|faceb00k/.test(host) || /\d/.test(host)) {
        typoSquats.add(host);
      }
      pathEntropies.push(entropy(parsed.pathname));
    } catch (err) {
      console.error('URL parse failed', err);
    }
  });

  const attachmentMatches = text.match(/\b[\w\-]+\.(pdf|docx?|xlsm?|pptx?|exe|zip|rar|html|htm)\b/gi) || [];
  const riskyExt = new Set(['exe', 'zip', 'rar', 'html', 'htm', 'xlsm']);
  const attachmentScore = attachmentMatches.reduce((acc, item) => {
    const ext = item.split('.').pop()?.toLowerCase() || '';
    return acc + (riskyExt.has(ext) ? 2 : 1);
  }, 0);

  const keywordChecks = [
    { key: 'urgency', match: ['urgent', 'immediately', '24 hours', 'reset now', 'asap'] },
    { key: 'money', match: ['payment', 'invoice', 'gift card', 'refund', 'wire'] },
    { key: 'creds', match: ['password', 'verify account', 'login', 'credential', 'ssn'] },
    { key: 'link', match: ['http://', 'https://', '.exe', 'bit.ly', 'tinyurl'] },
    { key: 'authority', match: ['ceo', 'cfo', 'security team', 'it support', 'hr'] },
    { key: 'smishing', match: ['sms', 'text message', 'mobile'] }
  ];
  keywordChecks.forEach(({ key, match }) => {
    if (match.some((m) => lc.includes(m))) triggers.add(key);
  });

  const redFlagCategories = [];
  if (suspiciousDomains.size) redFlagCategories.push('suspicious domains');
  if (typoSquats.size) redFlagCategories.push('lookalike domains');
  if (attachmentScore > 0) redFlagCategories.push('risky attachments');
  if (urls.length > 3) redFlagCategories.push('heavy link usage');
  if (lc.split('!').length - 1 >= 3) redFlagCategories.push('heavy punctuation');

  const confidenceScore = triggers.size + redFlagCategories.length + Math.min(2, attachmentScore);
  const confidence = confidenceScore >= 5 ? 'high' : confidenceScore >= 3 ? 'medium' : 'low';
  const rationale = [];
  if (confidence === 'high') rationale.push('Multiple phishing indicators present');
  if (suspiciousDomains.size || typoSquats.size) rationale.push('Domains look suspicious or spoofed');
  if (attachmentScore > 0) rationale.push('Potentially risky attachment types mentioned');
  if (!rationale.length) rationale.push('Few explicit phishing indicators detected');

  return {
    channel,
    triggers: Array.from(triggers),
    confidence,
    suspiciousDomains: Array.from(suspiciousDomains),
    typoSquatDomains: Array.from(typoSquats),
    tldRisks,
    pathEntropy: pathEntropies.length ? pathEntropies.reduce((a, b) => a + b, 0) / pathEntropies.length : 0,
    attachments: attachmentMatches,
    attachmentRisk: attachmentScore,
    redFlagCategories,
    safeCues: lc.includes('unsubscribe') ? ['unsubscribe'] : [],
    rationale
  };
}

function buildMicroLearning(triggers = []) {
  if (!Array.isArray(triggers) || triggers.length === 0) {
    return 'Pause before clicking links. Hover to verify domains and confirm with the sender through a trusted channel.';
  }
  const library = {
    urgency: 'Urgency is a classic lure. Take 30 seconds to verify the request with a trusted contact before acting.',
    money: 'Financial asks via email/text are risky. Confirm through an approved payment process before sending funds.',
    creds: 'Never enter credentials after clicking a link. Instead, navigate directly to the site you trust.',
    authority: 'Impersonation of leaders is common. Validate unusual asks with a quick call or chat using a known number.',
    link: 'Before clicking, hover links to confirm the real destination and look for typos or odd TLDs.'
  };
  const first = triggers.find((t) => library[t]);
  return library[first] || 'Slow down and verify the sender, link, and request through trusted channels.';
}

function buildPlaybook(heuristics) {
  const steps = [];
  const hasHighRisk = heuristics.confidence === 'high' || heuristics.attachmentRisk > 1;
  steps.push('Notify your security team with the original message or screenshot.');
  steps.push('Reset credentials or require MFA re-check if any link was clicked or data entered.');
  steps.push('Block the sending domain or URL at the email gateway and report to your SOC.');
  if (hasHighRisk) {
    steps.push('Hunt for similar messages across the org and warn affected cohorts.');
  }
  return steps.slice(0, 3);
}

async function postWebhook(url, payload) {
  if (!url) return { delivered: false, reason: 'no-url' };
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return { delivered: res.ok, status: res.status };
  } catch (err) {
    console.error('Webhook delivery failed', err);
    return { delivered: false, error: err.message };
  }
}

async function maybeSendAlert({ title, text, severity = 'info' }) {
  if (!slackWebhook && !teamsWebhook) return { delivered: false, reason: 'disabled' };
  const payload = { text: `Security alert (${severity}): ${title}\n${text}` };
  const results = [];
  if (slackWebhook) results.push(await postWebhook(slackWebhook, payload));
  if (teamsWebhook) results.push(await postWebhook(teamsWebhook, payload));
  return results;
}

function stripEmailHeaders(raw = '') {
  const parts = raw.split(/\r?\n\r?\n/);
  if (parts.length <= 1) return raw.trim();
  return parts.slice(1).join('\n\n').trim();
}

async function callLLM(prompt, opts = {}) {
  if (!llmApiKey || !llmProvider) return null;
  const provider = (llmProvider || '').toLowerCase();
  try {
    if (provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${llmApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: opts.model || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'You are a concise security awareness coach. Only provide short, actionable, safe guidance about phishing and social engineering. Avoid hallucinations, never encourage risky behavior.' },
            { role: 'user', content: prompt }
          ],
          max_tokens: 200,
          temperature: 0.3
        })
      });
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      return content || null;
    }
    if (provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': llmApiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: opts.model || 'claude-3-haiku-20240307',
          max_tokens: 200,
          messages: [
            { role: 'user', content: prompt }
          ],
          system: 'You are a concise phishing defense coach. Keep answers brief (<=4 bullets), focused on safety. Never output links.'
        })
      });
      const data = await res.json();
      const content = data?.content?.[0]?.text;
      return content || null;
    }
  } catch (err) {
    console.error('LLM call failed', err);
    return null;
  }
  return null;
}

async function buildAssistantCoach({ text = '', channel = 'email', action = 'summary', userId = null }) {
  const heuristics = heuristicRisk(text, channel);
  const weak = [];

  if (userId) {
    const recentAttempts = await db.collection('attempts')
      .find({ userId: new ObjectId(userId), correct: false })
      .sort({ timestamp: -1 })
      .limit(5)
      .toArray();
    recentAttempts.forEach((att) => (att.triggers || []).forEach((t) => weak.push(t)));
  }

  const weakTriggers = Array.from(new Set(weak));
  const baseSummary = heuristics.triggers.length
    ? 'Potential phishing indicators detected.'
    : 'No strong phishing indicators detected; still proceed carefully.';

  const nextSteps = [
    'Hover links to verify the destination domain before clicking.',
    'Confirm unusual requests (payments, credentials) over a trusted channel.',
    'Report suspicious messages to security and wait for confirmation.'
  ];

  const redFlags = heuristics.redFlagCategories?.length ? heuristics.redFlagCategories : heuristics.triggers;
  const playbook = buildPlaybook(heuristics);

  const prompt = `Channel: ${channel}\nTriggers: ${redFlags.join(', ') || 'none'}\nWeak areas: ${weakTriggers.join(', ') || 'none'}\nTask: ${action}. Keep it short (max 4 bullets).`;
  const llmText = await callLLM(prompt, { model: action === 'reply' ? 'gpt-4o-mini' : undefined });

  const actions = {
    explain: llmText || 'This message contains cues attackers use (urgency, domain oddities, or attachment risk). Verify sender and avoid links.',
    reply: llmText || 'Thanks for reaching out. I will verify this request through our official channel and will not click links from unexpected senders.',
    trainingTip: llmText || 'Pause for 30 seconds, inspect the sender domain, hover links, and confirm via phone/chat before acting.',
    redFlags: redFlags.slice(0, 5)
  };

  return {
    channel,
    confidence: heuristics.confidence,
    triggers: heuristics.triggers,
    summary: baseSummary,
    heuristics,
    weakTriggers,
    nextSteps,
    playbook,
    actions,
    llm: { enabled: !!llmApiKey, provider: llmProvider, used: !!llmText }
  };
}

// API Documentation
app.get('/api-docs', (_req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.send(`
<!DOCTYPE html>
<html>
<head>
  <title>PhishLens API Documentation</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = () => {
      SwaggerUIBundle({
        url: '/api-docs.json',
        dom_id: '#swagger-ui',
      });
    };
  </script>
</body>
</html>
  `);
});

app.get('/api-docs.json', (_req, res) => {
  res.json(swaggerSpec);
});

app.post('/api/assist/chat', authMiddleware, async (req, res) => {
  const { text = '', channel = 'email', action = 'summary' } = req.body || {};
  const cleaned = (text || '').trim();
  if (!cleaned) return res.status(400).json({ error: 'text is required' });

  try {
    const result = await buildAssistantCoach({ text: cleaned, channel, action, userId: req.user.userId });
    res.json(result);
  } catch (err) {
    console.error('Assist chat error', err);
    res.status(500).json({ error: 'Assistant unavailable' });
  }
});

app.post('/api/assist/analyze', authMiddleware, async (req, res) => {
  try {
    const { text = '', channel = 'email', message } = req.body || {};
    const baseText = stripEmailHeaders(text || message?.text || '');
    if (!baseText.trim()) return res.status(400).json({ error: 'text is required' });

    const mlResult = await scoreEmail(baseText);
    const heuristics = heuristicRisk(baseText, channel);
    const coach = await buildAssistantCoach({ text: baseText, channel, userId: req.user.userId });
    const playbook = buildPlaybook(heuristics);

    res.json({
      channel,
      summary: coach.summary,
      confidence: coach.confidence,
      confidenceBucket: mlResult.confidenceBucket,
      modelLabel: mlResult.label,
      probabilities: mlResult.probabilities,
      heuristics: { ...mlResult.heuristics, assistant: heuristics },
      rationale: mlResult.rationale,
      riskyTokens: mlResult.riskyTokens,
      safeTokens: mlResult.safeTokens,
      topFeatures: mlResult.topFeatures,
      weakTriggers: coach.weakTriggers,
      playbook,
      nextSteps: coach.nextSteps,
      actions: coach.actions,
      llm: coach.llm
    });
  } catch (err) {
    console.error('Assist analyze error', err);
    res.status(500).json({ error: 'Failed to analyze content' });
  }
});

app.post('/api/assist/webhook', authMiddleware, async (req, res) => {
  try {
    const { payload = {}, provider = 'slack' } = req.body || {};
    const text = payload.text || payload.message || JSON.stringify(payload);
    if (!text) return res.status(400).json({ error: 'payload text required' });

    const coach = await buildAssistantCoach({ text, channel: provider, userId: req.user.userId });
    res.json({ provider, ...coach });
  } catch (err) {
    console.error('Webhook analysis failed', err);
    res.status(500).json({ error: 'Failed to analyze webhook payload' });
  }
});

app.use((req, res, next) => {
  res.on('finish', () => {
    const duration = Date.now() - (req.startTime || Date.now());
    console.log(JSON.stringify({
      level: 'info',
      msg: 'request',
      reqId: req.id,
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      durationMs: duration
    }));
    recordMetric('request', {
      status: res.statusCode,
      endpoint: req.originalUrl,
      duration
    });
  });
  next();
});

// Metrics and docs
app.use('/', metricsRouter);

// Google Cloud API Routes
app.use('/api/google/gemini', geminiRouter);
app.use('/api/google/gmail', gmailRouter);
app.use('/api/google/nlp', nlpRouter);
app.use('/api/google/vision', visionEnhancedRouter);
app.use('/api/google/cscc', csccEnhancedRouter);
app.use('/api/auth/firebase', authFirebaseRouter);

// Auth routes
app.post('/api/auth/register', validate(registerValidation), async (req, res) => {
  try {
    const { email, password, name, org, team } = req.body;
    
    const existing = await db.collection('users').findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    
    const passwordHash = await hashPassword(password);
    const user = {
      email,
      name: sanitizeInput(name || email.split('@')[0]),
      passwordHash,
      role: 'user',
      org: sanitizeInput(org || 'default'),
      team: sanitizeInput(team || 'default'),
      createdAt: new Date(),
      awarenessScore: 0,
      totalAttempts: 0
    };
    
    const result = await db.collection('users').insertOne(user);
    const token = generateToken(result.insertedId.toString(), email, user.role);
    
    res.status(201).json({
      token,
      user: { id: result.insertedId, email: user.email, name: user.name, role: user.role }
    });
  } catch (err) {
    logError('Registration error', err, { email: req.body.email });
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/login', validate(loginValidation), async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await db.collection('users').findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = generateToken(user._id.toString(), user.email, user.role);
    
    res.json({
      token,
      user: { id: user._id, email: user.email, name: user.name, role: user.role }
    });
  } catch (err) {
    console.error('Login error', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const user = await db.collection('users').findOne(
      { _id: new ObjectId(req.user.userId) },
      { projection: { passwordHash: 0 } }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error('Get user error', err);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

app.patch('/api/auth/profile', authMiddleware, async (req, res) => {
  try {
    const { name, org, team } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (org !== undefined) updates.org = org;
    if (team !== undefined) updates.team = team;
    
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No updates provided' });
    }
    
    updates.updatedAt = new Date();
    
    await db.collection('users').updateOne(
      { _id: new ObjectId(req.user.userId) },
      { $set: updates }
    );
    
    await logAudit({
      actorId: req.user.userId,
      action: 'update-profile',
      entityType: 'user',
      entityId: req.user.userId,
      details: updates
    });
    
    res.json({ ok: true });
  } catch (err) {
    console.error('Update profile error', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

app.post('/api/auth/change-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password required' });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    
    const user = await db.collection('users').findOne({ _id: new ObjectId(req.user.userId) });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const valid = await comparePassword(currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    
    const newPasswordHash = await hashPassword(newPassword);
    
    await db.collection('users').updateOne(
      { _id: new ObjectId(req.user.userId) },
      { $set: { passwordHash: newPasswordHash, updatedAt: new Date() } }
    );
    
    await logAudit({
      actorId: req.user.userId,
      action: 'change-password',
      entityType: 'user',
      entityId: req.user.userId,
      details: {}
    });
    
    res.json({ ok: true });
  } catch (err) {
    console.error('Change password error', err);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

app.get('/api/auth/sso/config', async (_req, res) => {
  res.json({
    oktaDomain: process.env.OKTA_DOMAIN || null,
    oktaClientId: process.env.OKTA_CLIENT_ID || null,
    aadTenantId: process.env.AAD_TENANT_ID || null,
    aadClientId: process.env.AAD_CLIENT_ID || null,
    scimBaseUrl: process.env.SCIM_BASE_URL || null,
    scimToken: process.env.SCIM_TOKEN || null
  });
});

// Scenario routes
app.get('/api/scenarios', authMiddleware, cacheMiddleware(), async (req, res) => {
  try {
    const scenarios = await db.collection('scenarios')
      .find({ enabled: true, status: 'approved' })
      .project({ enabled: 0 })
      .toArray();
    res.json(scenarios);
  } catch (err) {
    console.error('Failed to fetch scenarios', err);
    res.status(500).json({ error: 'Failed to fetch scenarios' });
  }
});

app.get('/api/scenarios/:id', authMiddleware, async (req, res) => {
  try {
    const scenario = await db.collection('scenarios').findOne({ id: req.params.id });
    if (!scenario) return res.status(404).json({ error: 'Scenario not found' });
    res.json(scenario);
  } catch (err) {
    console.error('Failed to fetch scenario', err);
    res.status(500).json({ error: 'Failed to fetch scenario' });
  }
});

app.get('/api/scenarios/random/next', authMiddleware, async (req, res) => {
  try {
    const userId = new ObjectId(req.user.userId);
    
    // Get user's recent attempts to find weak triggers
    const recentAttempts = await db.collection('attempts')
      .find({ userId, correct: false })
      .sort({ timestamp: -1 })
      .limit(10)
      .toArray();

    const recentScenarioIds = new Set(
      (
        await db.collection('attempts')
          .find({ userId })
          .sort({ timestamp: -1 })
          .limit(5)
          .project({ scenarioId: 1 })
          .toArray()
      ).map((a) => a.scenarioId)
    );
    
    const weakTriggers = new Set();
    recentAttempts.forEach(attempt => {
      if (attempt.triggers) attempt.triggers.forEach(t => weakTriggers.add(t));
    });
    
    // Try to find a scenario targeting weak triggers
    let scenario;
    if (weakTriggers.size > 0) {
      let targetScenarios = await db.collection('scenarios')
        .find({ enabled: true, status: 'approved', triggers: { $in: Array.from(weakTriggers) } })
        .toArray();

      const filtered = targetScenarios.filter((s) => !recentScenarioIds.has(s.id));
      if (filtered.length > 0) targetScenarios = filtered;

      if (targetScenarios.length > 0) {
        scenario = targetScenarios[Math.floor(Math.random() * targetScenarios.length)];
      }
    }
    
    // Fall back to random scenario
    if (!scenario) {
      let allScenarios = await db.collection('scenarios').find({ enabled: true, status: 'approved' }).toArray();
      const filtered = allScenarios.filter((s) => !recentScenarioIds.has(s.id));
      if (filtered.length > 0) allScenarios = filtered;
      scenario = allScenarios[Math.floor(Math.random() * allScenarios.length)];
    }
    
    res.json(scenario);
  } catch (err) {
    console.error('Failed to get next scenario', err);
    res.status(500).json({ error: 'Failed to get scenario' });
  }
});

// Attempt routes
app.post('/api/attempts', authMiddleware, async (req, res) => {
  try {
    const { scenarioId, action, responseTime } = req.body;
    if (!scenarioId || !action) {
      return res.status(400).json({ error: 'scenarioId and action required' });
    }
    
    const scenario = await db.collection('scenarios').findOne({ id: scenarioId });
    if (!scenario) return res.status(404).json({ error: 'Scenario not found' });
    
    // Evaluate action based on whether the scenario is safe or phishing
    let correct = false;
    let points = 0;
    
    if (scenario.isSafe) {
      // For legitimate emails: click or ignore is correct, reporting is incorrect
      correct = (action === 'click' || action === 'ignore');
      if (correct) {
        points = 5; // Base points for correctly identifying safe email
        if (action === 'ignore' && responseTime && responseTime < 30000) points += 2; // bonus for cautious + quick
      } else if (action === 'report') {
        points = -5; // penalty for false positive (reporting a safe email)
      }
    } else {
      // For phishing emails: report is correct
      correct = action === 'report';
      if (correct) {
        points = scenario.difficulty === 'hard' ? 15 : scenario.difficulty === 'medium' ? 10 : 5;
        if (responseTime && responseTime < 30000) points += 2; // bonus for quick response
      } else if (action === 'click') {
        points = -10; // penalty for clicking phishing link
      }
    }
    
    const attempt = {
      userId: new ObjectId(req.user.userId),
      scenarioId,
      scenarioType: scenario.type,
      action,
      correct,
      points,
      responseTime,
      triggers: scenario.triggers,
      difficulty: scenario.difficulty,
      timestamp: new Date()
    };
    
    const result = await db.collection('attempts').insertOne(attempt);
    
    // Update user stats
    await db.collection('users').updateOne(
      { _id: new ObjectId(req.user.userId) },
      {
        $inc: { awarenessScore: points, totalAttempts: 1 },
        $set: { lastAttempt: new Date() }
      }
    );
    
    // Generate feedback
    let explanation = '';
    if (scenario.isSafe) {
      // Feedback for legitimate email scenarios
      if (correct) {
        explanation = action === 'click'
          ? `Correct! This was a legitimate email. It's safe to interact with it.`
          : `Good! You correctly recognized this as a safe email. Being cautious is smart, but this one was legitimate.`;
      } else {
        explanation = `This was actually a legitimate email, not a phishing attempt. Reporting safe emails can create false positives and waste security team resources.`;
      }
    } else {
      // Feedback for phishing scenarios
      if (correct) {
        explanation = `Great job! You correctly identified this as a phishing attempt. The red flags were: ${scenario.redFlags.join(', ')}.`;
      } else if (action === 'click') {
        explanation = `This was a phishing attempt! You should report suspicious messages. Key red flags: ${scenario.redFlags.join(', ')}.`;
      } else {
        explanation = `This was a phishing attempt. While ignoring is better than clicking, reporting helps protect others. Red flags: ${scenario.redFlags.join(', ')}.`;
      }
    }
    
    const feedback = {
      correct,
      points,
      explanation,
      redFlags: scenario.redFlags || [],
      triggers: scenario.triggers || [],
      microLearning: buildMicroLearning(scenario.triggers || []),
      playbook: buildPlaybook({
        confidence: correct ? 'low' : 'high',
        attachmentRisk: (scenario.redFlags || []).some((r) => r.toLowerCase().includes('attachment')) ? 2 : 0
      })
    };

    if (!correct) {
      await maybeSendAlert({
        title: 'High-risk training miss',
        text: `User ${req.user.email} missed scenario ${scenarioId} (${scenario.triggers.join(', ')})`,
        severity: 'warning'
      });
    }
    
    res.status(201).json({ id: result.insertedId, ...attempt, feedback });
  } catch (err) {
    console.error('Failed to record attempt', err);
    res.status(500).json({ error: 'Failed to record attempt' });
  }
});

app.get('/api/attempts', authMiddleware, async (req, res) => {
  try {
    const attempts = await db.collection('attempts')
      .find({ userId: new ObjectId(req.user.userId) })
      .sort({ timestamp: -1 })
      .limit(50)
      .toArray();
    res.json(attempts);
  } catch (err) {
    console.error('Failed to fetch attempts', err);
    res.status(500).json({ error: 'Failed to fetch attempts' });
  }
});

app.get('/api/stats', authMiddleware, cacheMiddleware(), async (req, res) => {
  try {
    const userId = new ObjectId(req.user.userId);
    const user = await db.collection('users').findOne({ _id: userId });
    
    const attempts = await db.collection('attempts')
      .find({ userId })
      .sort({ timestamp: 1 })
      .toArray();
    
    const scoreHistory = [];
    let runningScore = 0;
    attempts.forEach(att => {
      runningScore += att.points || 0;
      scoreHistory.push({
        date: att.timestamp,
        score: runningScore
      });
    });
    
    const byType = {};
    attempts.forEach(att => {
      if (!byType[att.scenarioType]) byType[att.scenarioType] = { total: 0, correct: 0 };
      byType[att.scenarioType].total++;
      if (att.correct) byType[att.scenarioType].correct++;
    });
    
    const weakTriggers = {};
    attempts.forEach(att => {
      if (!att.correct && att.triggers) {
        att.triggers.forEach(trigger => {
          weakTriggers[trigger] = (weakTriggers[trigger] || 0) + 1;
        });
      }
    });
    
    const org = user.org || 'default';
    const team = user.team || 'default';

    const [orgAgg] = await db.collection('users')
      .aggregate([
        { $match: { org } },
        { $group: { _id: null, avg: { $avg: '$awarenessScore' } } }
      ])
      .toArray();

    const [teamAgg] = await db.collection('users')
      .aggregate([
        { $match: { org, team } },
        { $group: { _id: null, avg: { $avg: '$awarenessScore' } } }
      ])
      .toArray();

    const [globalAgg] = await db.collection('users')
      .aggregate([{ $group: { _id: null, avg: { $avg: '$awarenessScore' } } }])
      .toArray();

    const leaderboard = await db.collection('users')
      .find({}, { projection: { passwordHash: 0 } })
      .sort({ awarenessScore: -1, totalAttempts: -1 })
      .limit(10)
      .toArray();

    // Weekly cohort (last 8 weeks)
    const byWeek = {};
    attempts.forEach((att) => {
      const d = new Date(att.timestamp);
      const weekKey = `${d.getUTCFullYear()}-W${Math.ceil(((d - new Date(Date.UTC(d.getUTCFullYear(),0,1))) / 86400000 + new Date(Date.UTC(d.getUTCFullYear(),0,1)).getUTCDay()+1)/7)}`;
      if (!byWeek[weekKey]) byWeek[weekKey] = { week: weekKey, total: 0, correct: 0 };
      byWeek[weekKey].total += 1;
      if (att.correct) byWeek[weekKey].correct += 1;
    });
    const weekly = Object.values(byWeek)
      .sort((a, b) => (a.week > b.week ? 1 : -1))
      .slice(-8);

    const triggerHeatmap = Object.entries(weakTriggers)
      .sort((a, b) => b[1] - a[1])
      .map(([trigger, count]) => ({ trigger, failures: count }));

    const domainLeaderboard = await db.collection('reports')
      .aggregate([
        { $unwind: { path: '$heuristics.suspiciousDomains', preserveNullAndEmptyArrays: true } },
        { $group: { _id: '$heuristics.suspiciousDomains', count: { $sum: 1 } } },
        { $match: { _id: { $ne: null } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ])
      .toArray();

    const channelBreakdown = await db.collection('reports')
      .aggregate([
        { $group: { _id: '$channel', total: { $sum: 1 } } },
        { $sort: { total: -1 } }
      ])
      .toArray();

    const weeklyDeltas = weekly.length >= 2
      ? weekly.slice(-2).map((w) => w.correct / (w.total || 1))
      : [];
    const weeklyDelta = weeklyDeltas.length === 2 ? (weeklyDeltas[1] - weeklyDeltas[0]) : 0;

    res.json({
      awarenessScore: user.awarenessScore || 0,
      totalAttempts: user.totalAttempts || 0,
      scoreHistory,
      performanceByType: byType,
      weakTriggers: Object.entries(weakTriggers)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([trigger, count]) => ({ trigger, failures: count })),
      riskTrends: triggerHeatmap,
      orgAverages: {
        org,
        team,
        orgAvg: orgAgg?.avg || 0,
        teamAvg: teamAgg?.avg || 0,
        globalAvg: globalAgg?.avg || 0
      },
      leaderboard,
      weekly,
      weeklyDelta,
      domainLeaderboard,
      channelBreakdown,
      goals: {
        awareness: 120,
        successRate: 0.9
      }
    });
  } catch (err) {
    console.error('Failed to fetch stats', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Admin routes
app.get('/api/admin/scenarios', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const scenarios = await db.collection('scenarios').find().toArray();
    res.json(scenarios);
  } catch (err) {
    console.error('Failed to fetch all scenarios', err);
    res.status(500).json({ error: 'Failed to fetch scenarios' });
  }
});

app.post('/api/admin/scenarios', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const {
      id,
      type,
      title,
      from,
      subject,
      body,
      difficulty = 'medium',
      triggers = [],
      redFlags = [],
      tags = [],
      roleFocus = ['all'],
      enabled = false
    } = req.body;

    if (!id || !type || !title || !body) {
      return res.status(400).json({ error: 'id, type, title, and body are required' });
    }

    const scenario = {
      id,
      type,
      title,
      from,
      subject,
      body,
      difficulty,
      triggers,
      redFlags,
      tags,
      roleFocus,
      enabled,
      status: 'draft',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection('scenarios').insertOne(scenario);
    await logAudit({
      actorId: req.user.userId,
      action: 'create-scenario',
      entityType: 'scenario',
      entityId: id,
      details: { title, difficulty, status: 'draft' }
    });

    res.status(201).json(scenario);
  } catch (err) {
    console.error('Failed to create scenario', err);
    res.status(500).json({ error: 'Failed to create scenario' });
  }
});

app.patch('/api/admin/scenarios/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { enabled, difficulty, title, body, from, subject, triggers, redFlags, tags, roleFocus, status } = req.body;
    const update = {};
    if (typeof enabled === 'boolean') update.enabled = enabled;
    if (difficulty) update.difficulty = difficulty;
    if (title) update.title = title;
    if (body) update.body = body;
    if (from) update.from = from;
    if (subject) update.subject = subject;
    if (Array.isArray(triggers)) update.triggers = triggers;
    if (Array.isArray(redFlags)) update.redFlags = redFlags;
    if (Array.isArray(tags)) update.tags = tags;
    if (Array.isArray(roleFocus)) update.roleFocus = roleFocus;
    if (status) update.status = status;
    update.updatedAt = new Date();
    
    const result = await db.collection('scenarios').updateOne(
      { id: req.params.id },
      { $set: update }
    );
    
    if (result.matchedCount === 0) return res.status(404).json({ error: 'Scenario not found' });
    await logAudit({
      actorId: req.user.userId,
      action: 'update-scenario',
      entityType: 'scenario',
      entityId: req.params.id,
      details: update
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to update scenario', err);
    res.status(500).json({ error: 'Failed to update scenario' });
  }
});

app.post('/api/admin/scenarios/:id/approve', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await db.collection('scenarios').updateOne(
      { id: req.params.id },
      { $set: { status: 'approved', enabled: true, updatedAt: new Date() } }
    );
    if (result.matchedCount === 0) return res.status(404).json({ error: 'Scenario not found' });

    await logAudit({
      actorId: req.user.userId,
      action: 'approve-scenario',
      entityType: 'scenario',
      entityId: req.params.id,
      details: { status: 'approved', enabled: true }
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to approve scenario', err);
    res.status(500).json({ error: 'Failed to approve scenario' });
  }
});

app.get('/api/admin/stats', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const totalUsers = await db.collection('users').countDocuments();
    const totalAttempts = await db.collection('attempts').countDocuments();
    
    const recentAttempts = await db.collection('attempts')
      .find()
      .sort({ timestamp: -1 })
      .limit(20)
      .toArray();
    
    const avgScore = await db.collection('users')
      .aggregate([{ $group: { _id: null, avg: { $avg: '$awarenessScore' } } }])
      .toArray();
    
    res.json({
      totalUsers,
      totalAttempts,
      avgAwarenessScore: avgScore[0]?.avg || 0,
      recentAttempts
    });
  } catch (err) {
    console.error('Failed to fetch admin stats', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Campaign management (scheduling placeholder)
app.get('/api/admin/campaigns', authMiddleware, adminMiddleware, async (_req, res) => {
  try {
    const campaigns = await db.collection('campaigns')
      .find()
      .sort({ createdAt: -1 })
      .toArray();
    res.json(campaigns);
  } catch (err) {
    console.error('Failed to fetch campaigns', err);
    res.status(500).json({ error: 'Failed to fetch campaigns' });
  }
});

app.post('/api/admin/campaigns', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, cohort = 'all', role = 'all', scenarioIds = [], startAt, recurrence = 'none', expiresAt } = req.body || {};
    if (!name || !Array.isArray(scenarioIds) || scenarioIds.length === 0) {
      return res.status(400).json({ error: 'name and scenarioIds are required' });
    }

    const campaign = {
      name,
      cohort,
      role,
      scenarioIds,
      startAt: startAt ? new Date(startAt) : new Date(),
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      recurrence,
      status: 'scheduled',
      createdAt: new Date(),
      createdBy: req.user.userId
    };

    await db.collection('campaigns').insertOne(campaign);
    await logAudit({
      actorId: req.user.userId,
      action: 'create-campaign',
      entityType: 'campaign',
      entityId: campaign.name,
      details: campaign
    });

    res.status(201).json(campaign);
  } catch (err) {
    console.error('Failed to create campaign', err);
    res.status(500).json({ error: 'Failed to create campaign' });
  }
});

app.get('/api/admin/audit', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const logs = await db.collection('auditLogs')
      .find()
      .sort({ timestamp: -1 })
      .limit(100)
      .toArray();
    res.json(logs);
  } catch (err) {
    console.error('Failed to fetch audit logs', err);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

app.get('/api/admin/export/audit', authMiddleware, adminMiddleware, async (_req, res) => {
  try {
    const cursor = db.collection('auditLogs').find().sort({ timestamp: -1 });
    res.setHeader('Content-Type', 'application/x-ndjson');
    for await (const doc of cursor) {
      res.write(JSON.stringify(doc) + '\n');
    }
    res.end();
  } catch (err) {
    console.error('Failed to export audit logs', err);
    res.status(500).json({ error: 'Failed to export audit logs' });
  }
});

app.get('/api/admin/export/audit.csv', authMiddleware, adminMiddleware, async (_req, res) => {
  try {
    const docs = await db.collection('auditLogs').find().sort({ timestamp: -1 }).limit(2000).toArray();
    const header = ['timestamp', 'actorId', 'action', 'entityType', 'entityId'];
    const rows = docs.map((d) => [
      d.timestamp?.toISOString?.() || '',
      d.actorId,
      d.action,
      d.entityType,
      d.entityId
    ].join(','));
    res.setHeader('Content-Type', 'text/csv');
    res.write(header.join(',') + '\n');
    res.write(rows.join('\n'));
    res.end();
  } catch (err) {
    console.error('Failed to export audit csv', err);
    res.status(500).json({ error: 'Failed to export audit csv' });
  }
});

app.get('/api/admin/export/attempts', authMiddleware, adminMiddleware, async (_req, res) => {
  try {
    const cursor = db.collection('attempts').find().sort({ timestamp: -1 });
    res.setHeader('Content-Type', 'application/x-ndjson');
    for await (const doc of cursor) {
      res.write(JSON.stringify(doc) + '\n');
    }
    res.end();
  } catch (err) {
    console.error('Failed to export attempts', err);
    res.status(500).json({ error: 'Failed to export attempts' });
  }
});
app.get('/api/admin/export/attempts.csv', authMiddleware, adminMiddleware, async (_req, res) => {
  try {
    const docs = await db.collection('attempts').find().sort({ timestamp: -1 }).limit(2000).toArray();
    const header = ['timestamp', 'userId', 'scenarioId', 'action', 'correct', 'points', 'triggers', 'responseTime'];
    const rows = docs.map((d) => [
      d.timestamp?.toISOString?.() || '',
      d.userId,
      d.scenarioId,
      d.action,
      d.correct,
      d.points,
      Array.isArray(d.triggers) ? d.triggers.join('|') : '',
      d.responseTime || ''
    ].join(','));
    res.setHeader('Content-Type', 'text/csv');
    res.write(header.join(',') + '\n');
    res.write(rows.join('\n'));
    res.end();
  } catch (err) {
    console.error('Failed to export attempts csv', err);
    res.status(500).json({ error: 'Failed to export attempts csv' });
  }
});

app.get('/api/admin/export/users', authMiddleware, adminMiddleware, async (_req, res) => {
  try {
    const cursor = db.collection('users').find({}, { projection: { passwordHash: 0 } }).sort({ createdAt: -1 });
    res.setHeader('Content-Type', 'application/x-ndjson');
    for await (const doc of cursor) {
      res.write(JSON.stringify(doc) + '\n');
    }
    res.end();
  } catch (err) {
    console.error('Failed to export users', err);
    res.status(500).json({ error: 'Failed to export users' });
  }
});

app.post('/api/admin/users/import', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { users } = req.body;
    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ error: 'users array required' });
    }

    const ops = users.map((u) => ({
      updateOne: {
        filter: { email: u.email },
        update: {
          $setOnInsert: { createdAt: new Date() },
          $set: {
            email: u.email,
            name: u.name || (u.email ? u.email.split('@')[0] : 'user'),
            org: u.org || 'default',
            team: u.team || 'default',
            role: u.role || 'user',
            updatedAt: new Date()
          }
        },
        upsert: true
      }
    }));

    await db.collection('users').bulkWrite(ops);
    await logAudit({
      actorId: req.user.userId,
      action: 'import-users',
      entityType: 'user',
      entityId: 'bulk',
      details: { count: users.length }
    });

    res.json({ ok: true, count: users.length });
  } catch (err) {
    console.error('Failed to import users', err);
    res.status(500).json({ error: 'Failed to import users' });
  }
});

app.get('/api/admin/integrations', authMiddleware, adminMiddleware, async (_req, res) => {
  res.json({
    slackWebhook: !!process.env.SLACK_WEBHOOK_URL,
    teamsWebhook: !!process.env.TEAMS_WEBHOOK_URL,
    imap: !!process.env.IMAP_HOST,
    smtp: !!process.env.SMTP_HOST,
    sso: {
      okta: !!process.env.OKTA_DOMAIN,
      aad: !!process.env.AAD_TENANT_ID
    }
  });
});

app.post('/api/admin/webhooks/test', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { payload } = req.body;
    if (!payload) return res.status(400).json({ error: 'payload required' });
    await logAudit({
      actorId: req.user.userId,
      action: 'webhook-test',
      entityType: 'webhook',
      entityId: 'test',
      details: payload
    });
    // Actual delivery is stubbed; replace with fetch to Slack/Teams if URLs are set.
    res.json({ ok: true, delivered: false, reason: 'stubbed' });
  } catch (err) {
    console.error('Webhook test failed', err);
    res.status(500).json({ error: 'Failed to send webhook' });
  }
});

// SCIM placeholder
app.get('/scim/v2/Users', (_req, res) => {
  res.status(501).json({ error: 'SCIM not implemented. Configure SCIM provider and implement mapping.' });
});


app.get('/api/health', async (_req, res) => {
  try {
    await client.db().command({ ping: 1 });
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    console.error('Health check failed', err);
    res.status(503).json({ status: 'degraded', db: 'unreachable' });
  }
});

// ML scoring route
app.post('/api/ml/score', authMiddleware, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'text required' });
    }

    const result = await scoreEmail(text);
    const heuristics = heuristicRisk(text);
    const playbook = buildPlaybook(heuristics);
    res.json({ ...result, assistantHeuristics: heuristics, playbook });
  } catch (err) {
    console.error('ML score error', err);
    res.status(500).json({ error: 'Failed to score text' });
  }
});

// User-reported phish ingestion and scoring
app.post('/api/ingest/report', authMiddleware, async (req, res) => {
  try {
    const { text, channel = 'email' } = req.body || {};
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'text required' });
    }

    const cleaned = stripEmailHeaders(text);
    const result = await scoreEmail(cleaned);
    const heuristics = heuristicRisk(cleaned, channel);
    const playbook = buildPlaybook(heuristics);

    const reportId = new ObjectId();
    await db.collection('reports').insertOne({
      _id: reportId,
      userId: new ObjectId(req.user.userId),
      channel,
      text: cleaned,
      label: result.label,
      probabilities: result.probabilities,
      heuristics,
      createdAt: new Date()
    });

    await logAudit({
      actorId: req.user.userId,
      action: 'report-phish',
      entityType: 'ingest',
      entityId: reportId.toString(),
      details: {
        channel,
        label: result.label,
        probabilities: result.probabilities,
        heuristics
      }
    });

    if (result.label === 'Phishing Email' || heuristics.confidence === 'high') {
      await maybeSendAlert({
        title: 'High-risk report',
        text: `User ${req.user.email || req.user.userId} reported a potential phish (${channel}).`,
        severity: 'high'
      });
    }

    res.json({ source: 'user-report', channel, playbook, ...result, assistantHeuristics: heuristics });
  } catch (err) {
    console.error('Report phish error', err);
    res.status(500).json({ error: 'Failed to process report' });
  }
});

// Ingest raw email (sandbox) and score
app.post('/api/ingest/email', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { raw } = req.body;
    if (!raw || !raw.trim()) {
      return res.status(400).json({ error: 'raw email content required' });
    }

    const result = await scoreEmail(raw);
    await logAudit({
      actorId: req.user.userId,
      action: 'ingest-email-score',
      entityType: 'ingest',
      entityId: new ObjectId().toString(),
      details: { label: result.label, probabilities: result.probabilities }
    });

    res.json({ ...result, source: 'ingest' });
  } catch (err) {
    console.error('Email ingest score error', err);
    res.status(500).json({ error: 'Failed to score email' });
  }
});

const server = app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});

process.on('SIGINT', async () => {
  console.log('Shutting down...');
  await client.close();
  server.close(() => process.exit(0));
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception', err);
  process.exit(1);
});

import { Router } from 'express';
import { getGmailClient, getOAuth2Client } from '../../config/google.js';
import { scoreEmail } from '../ml.js';

const router = Router();

/**
 * GET /api/google/gmail/auth-url
 * Get Gmail OAuth authorization URL
 */
router.get('/auth-url', (req, res) => {
  try {
    const oauth2Client = getOAuth2Client();
    const scopes = [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/userinfo.profile',
      'https://www.googleapis.com/auth/userinfo.email',
    ];

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
    });

    res.json({
      success: true,
      authUrl,
    });
  } catch (error) {
    console.error('Auth URL generation error:', error);
    res.status(500).json({ error: 'Failed to generate auth URL' });
  }
});

/**
 * POST /api/google/gmail/callback
 * Handle Gmail OAuth callback
 */
router.post('/callback', async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'Authorization code required' });
    }

    const oauth2Client = getOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);

    // Store tokens securely (in production, use secure session storage)
    oauth2Client.setCredentials(tokens);

    res.json({
      success: true,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresIn: tokens.expiry_date,
    });
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

/**
 * GET /api/google/gmail/emails
 * Fetch emails from user's Gmail inbox and analyze them
 * Requires: accessToken in Authorization header
 */
router.get('/emails', async (req, res) => {
  try {
    const accessToken = req.headers.authorization?.replace('Bearer ', '');

    if (!accessToken) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const gmail = getGmailClient(accessToken);
    const { maxResults = 10, pageToken = null } = req.query;

    // Fetch emails from inbox
    const emailList = await gmail.users.messages.list({
      userId: 'me',
      q: 'label:INBOX',
      maxResults: parseInt(maxResults),
      pageToken,
    });

    if (!emailList.data.messages) {
      return res.json({
        success: true,
        emails: [],
        pageToken: null,
      });
    }

    // Get full email details and score them
    const emails = [];
    for (const message of emailList.data.messages.slice(0, 5)) {
      const msg = await gmail.users.messages.get({
        userId: 'me',
        id: message.id,
        format: 'full',
      });

      const headers = msg.data.payload.headers;
      const subject = headers.find((h) => h.name === 'Subject')?.value || 'No Subject';
      const from = headers.find((h) => h.name === 'From')?.value || 'Unknown';
      const date = headers.find((h) => h.name === 'Date')?.value || new Date();

      // Extract email body
      let body = '';
      if (msg.data.payload.parts) {
        const textPart = msg.data.payload.parts.find((p) => p.mimeType === 'text/plain');
        body = textPart
          ? Buffer.from(textPart.body.data, 'base64').toString('utf-8')
          : 'Body not available';
      } else {
        body = msg.data.payload.body.data
          ? Buffer.from(msg.data.payload.body.data, 'base64').toString('utf-8')
          : 'Body not available';
      }

      // Score the email
      const score = await scoreEmail(body);

      emails.push({
        id: message.id,
        subject,
        from,
        date,
        snippet: msg.data.snippet,
        body: body.substring(0, 500), // First 500 chars
        phishingScore: score.score,
        riskLevel: score.risk_level,
        topFeatures: score.top_features,
      });
    }

    res.json({
      success: true,
      emails,
      pageToken: emailList.data.nextPageToken || null,
    });
  } catch (error) {
    console.error('Gmail fetch error:', error);
    res.status(500).json({
      error: 'Failed to fetch emails',
      details: error.message,
    });
  }
});

/**
 * GET /api/google/gmail/email/:id
 * Get detailed analysis of a specific email with multi-API enrichment
 * Combines ML scoring, NLP analysis, and Gemini AI insights
 */
router.get('/email/:id', async (req, res) => {
  try {
    const accessToken = req.headers.authorization?.replace('Bearer ', '');
    const { id } = req.params;

    if (!accessToken) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const gmail = getGmailClient(accessToken);
    const msg = await gmail.users.messages.get({
      userId: 'me',
      id,
      format: 'full',
    });

    const headers = msg.data.payload.headers;
    const subject = headers.find((h) => h.name === 'Subject')?.value || 'No Subject';
    const from = headers.find((h) => h.name === 'From')?.value || 'Unknown';
    const replyTo = headers.find((h) => h.name === 'Reply-To')?.value || null;
    const returnPath = headers.find((h) => h.name === 'Return-Path')?.value || null;
    const date = headers.find((h) => h.name === 'Date')?.value || new Date();

    let body = '';
    if (msg.data.payload.parts) {
      const textPart = msg.data.payload.parts.find((p) => p.mimeType === 'text/plain');
      body = textPart
        ? Buffer.from(textPart.body.data, 'base64').toString('utf-8')
        : 'Body not available';
    } else {
      body = msg.data.payload.body.data
        ? Buffer.from(msg.data.payload.body.data, 'base64').toString('utf-8')
        : 'Body not available';
    }

    // Score the email with ML model
    const mlScore = await scoreEmail(body);

    // Extract headers for domain verification
    const senderDomain = extractDomain(from);
    const replyToDomain = replyTo ? extractDomain(replyTo) : null;
    const domainMismatch = replyToDomain && senderDomain !== replyToDomain;

    // Basic risk assessment from headers
    const headerRisks = {
      domainMismatch,
      noReplyTo: !replyTo,
      suspiciousReturnPath: returnPath && detectSuspiciousPath(returnPath),
      multipleRedirects: (from + (replyTo || '')).split('@').length > 3
    };

    res.json({
      success: true,
      email: {
        id,
        headers: {
          subject,
          from,
          replyTo,
          returnPath,
          date,
          senderDomain,
          replyToDomain
        },
        body: body.substring(0, 2000), // Full body for analysis
        fullBody: body,
        mlAnalysis: {
          phishingScore: mlScore.score,
          riskLevel: mlScore.risk_level,
          confidence: mlScore.confidence,
          topFeatures: mlScore.top_features,
          heuristics: mlScore.heuristics
        },
        headerAnalysis: {
          risks: headerRisks,
          domainMismatch,
          authenticity: !Object.values(headerRisks).some(Boolean) ? 'likely-legitimate' : 'suspicious'
        },
        // These can be enriched with NLP/Gemini API calls on frontend
        analysisUrl: `/api/google/nlp/analyze`,
        sentimentUrl: `/api/google/nlp/sentiment`,
        geminiUrl: `/api/google/gemini/analyze`,
        recommendations: generateEmailRecommendations(mlScore.risk_level, headerRisks)
      },
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Gmail detail error:', error);
    res.status(500).json({
      error: 'Failed to fetch email details',
      details: error.message,
    });
  }
});

// Helper Functions

function extractDomain(email) {
  if (!email) return null;
  const match = email.match(/@([^>]+)>/);
  return match ? match[1] : email.split('@')[1] || email;
}

function detectSuspiciousPath(returnPath) {
  const suspicious = [
    'bounce', 'mailer-daemon', 'noreply', 'noreply@', 'do-not-reply',
    'localhost', '127.0.0.1', 'unknown'
  ];
  return suspicious.some(s => returnPath.toLowerCase().includes(s));
}

function generateEmailRecommendations(riskLevel, headerRisks) {
  const recommendations = [];
  
  if (riskLevel === 'high' || riskLevel === 'critical') {
    recommendations.push('⚠️ High risk email - DO NOT click links or download attachments');
    recommendations.push('🔍 Verify sender through official channels before responding');
  } else if (riskLevel === 'medium') {
    recommendations.push('⚠️ Medium risk - Exercise caution with links and attachments');
    recommendations.push('🔍 Hover over links to verify destination before clicking');
  }
  
  if (headerRisks.domainMismatch) {
    recommendations.push('🚩 Sender domain does not match reply-to domain');
  }
  
  if (headerRisks.noReplyTo) {
    recommendations.push('⚠️ No reply-to address found - unusual for legitimate emails');
  }
  
  if (headerRisks.suspiciousReturnPath) {
    recommendations.push('🚩 Unusual return path detected');
  }
  
  return recommendations.length > 0 ? recommendations : ['No major red flags detected'];
}

export default router;

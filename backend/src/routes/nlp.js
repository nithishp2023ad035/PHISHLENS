import { Router } from 'express';
import { getLanguageClient } from '../../config/google.js';

const router = Router();

/**
 * POST /api/google/nlp/analyze
 * Analyze email text for sentiment, entities, and syntax
 */
router.post('/analyze', async (req, res) => {
  try {
    const client = getLanguageClient();
    if (!client) {
      return res.status(503).json({ error: 'Natural Language API not configured' });
    }

    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text required' });
    }

    const document = {
      content: text,
      type: 'PLAIN_TEXT',
    };

    // Run sentiment analysis
    const sentimentResponse = await client.analyzeSentiment({ document });
    const sentiment = sentimentResponse[0].documentSentiment;

    // Run entity analysis
    const entityResponse = await client.analyzeEntities({ document });
    const entities = entityResponse[0].entities;

    // Run syntax analysis
    const syntaxResponse = await client.analyzeSyntax({ document });
    const tokens = syntaxResponse[0].tokens;

    // Extract suspicious entities and patterns
    const suspiciousPatterns = detectPhishingPatterns(text, entities, sentiment);

    res.json({
      success: true,
      analysis: {
        sentiment: {
          score: sentiment.score,
          magnitude: sentiment.magnitude,
          polarity: sentiment.score > 0.1 ? 'positive' : sentiment.score < -0.1 ? 'negative' : 'neutral',
        },
        entities: entities.map((e) => ({
          name: e.name,
          type: e.type,
          salience: e.salience,
          mentions: e.mentions.length,
        })),
        tokenCount: tokens.length,
        suspiciousPatterns,
        phishingRiskIndicators: assessPhishingRisk(sentiment, entities, text),
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('NLP analysis error:', error);
    res.status(500).json({
      error: 'Failed to analyze text',
      details: error.message,
    });
  }
});

/**
 * POST /api/google/nlp/sentiment
 * Real-time sentiment analysis of suspicious emails with emotional triggers
 */
router.post('/sentiment', async (req, res) => {
  try {
    const client = getLanguageClient();
    if (!client) {
      return res.status(503).json({ 
        error: 'Natural Language API not configured',
        mockData: { sentiment: { score: 0, magnitude: 0 } }
      });
    }

    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text required' });
    }

    const document = {
      content: text,
      type: 'PLAIN_TEXT',
    };

    const sentimentResponse = await client.analyzeSentiment({ document });
    const sentiment = sentimentResponse[0].documentSentiment;
    const sentences = sentimentResponse[0].sentences || [];

    // Analyze emotional triggers and manipulation tactics
    const emotionalTriggers = detectEmotionalTriggers(text);
    const urgencyIndicators = detectUrgency(text);
    const fearLanguage = detectFearLanguage(text);

    // High negative sentiment can indicate phishing (urgency, threats, fear)
    const isHighNegative = sentiment.score < -0.3;
    const isHighPositive = sentiment.score > 0.5;
    const hasHighEmotionalMagnitude = sentiment.magnitude > 2.5;

    // Analyze sentence-level sentiment for emotional patterns
    const sentenceSentiments = sentences.map(s => ({
      text: s.text.content,
      sentiment: s.sentiment.score,
      emotionalIntensity: s.sentiment.magnitude
    }));

    res.json({
      success: true,
      analysis: {
        sentiment: {
          score: sentiment.score,
          magnitude: sentiment.magnitude,
          polarity: sentiment.score > 0.1 ? 'positive' : sentiment.score < -0.1 ? 'negative' : 'neutral',
          emotionalIntensity: hasHighEmotionalMagnitude ? 'high' : sentiment.magnitude > 1.5 ? 'medium' : 'low',
        },
        emotionalTriggers,
        urgencyIndicators,
        fearLanguage,
        manipulationRisk: {
          emotional: hasHighEmotionalMagnitude ? 'high' : 'medium',
          urgent: urgencyIndicators.length > 0 ? 'high' : 'low',
          fear: fearLanguage.length > 0 ? 'high' : 'low',
          overallScore: (hasHighEmotionalMagnitude ? 3 : 1) + (urgencyIndicators.length * 2) + (fearLanguage.length * 2)
        },
        sentenceLevelAnalysis: sentenceSentiments,
        riskAssessment: {
          isPhishingLikely: isHighNegative || (hasHighEmotionalMagnitude && urgencyIndicators.length > 0),
          confidenceLevel: isHighNegative && hasHighEmotionalMagnitude ? 'high' : 'medium'
        }
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('NLP sentiment error:', error);
    res.status(500).json({
      error: 'Failed to analyze sentiment',
      details: error.message,
      mockData: { 
        sentiment: { score: 0, magnitude: 0 },
        emotionalTriggers: ['urgent', 'verify', 'confirm']
      }
    });
  }
});

/**
 * POST /api/google/nlp/entities
 * Extract and classify entities from email
 */
/**
 * POST /api/google/nlp/entities
 * Advanced entity recognition for domain/person name impersonation and phishing patterns
 */
router.post('/entities', async (req, res) => {
  try {
    const client = getLanguageClient();
    if (!client) {
      return res.status(503).json({ 
        error: 'Natural Language API not configured',
        mockData: { entities: [] }
      });
    }

    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text required' });
    }

    const document = {
      content: text,
      type: 'PLAIN_TEXT',
    };

    const entityResponse = await client.analyzeEntities({ document });
    const entities = entityResponse[0].entities;

    // Analyze entities for impersonation risks
    const suspiciousOrganizations = entities
      .filter(e => e.type === 'ORGANIZATION')
      .map(e => ({
        name: e.name,
        type: e.type,
        salience: e.salience,
        mentions: e.mentions.length,
        impersonationRisk: detectImpersonationRisk(e.name),
        metadata: e.metadata
      }));

    const suspiciousPeople = entities
      .filter(e => e.type === 'PERSON')
      .map(e => ({
        name: e.name,
        type: e.type,
        salience: e.salience,
        mentions: e.mentions.length,
        legitimacyRisk: detectAuthorityMisuse(e.name),
        metadata: e.metadata
      }));

    const locations = entities
      .filter(e => e.type === 'LOCATION')
      .map(e => ({
        name: e.name,
        type: e.type,
        salience: e.salience,
        mentions: e.mentions.length
      }));

    // Detect domain-related entities
    const domainMentions = extractDomainMentions(text);
    const suspiciousDomains = domainMentions.filter(d => detectDomainRisk(d));

    // Risk assessment
    const riskFactors = {
      impersonation: suspiciousOrganizations.length > 0,
      authorityMisuse: suspiciousPeople.length > 0,
      domainSpoofing: suspiciousDomains.length > 0,
      entityConcentration: entities.length > 10 // Too many entities = confusion tactic
    };

    const overallEntityRisk = Object.values(riskFactors).filter(Boolean).length > 0 ? 'high' : 'medium';

    res.json({
      success: true,
      analysis: {
        entities: {
          total: entities.length,
          organizations: suspiciousOrganizations,
          people: suspiciousPeople,
          locations: locations,
          domains: suspiciousDomains
        },
        riskFactors,
        impersonationIndicators: suspiciousOrganizations.map(o => o.impersonationRisk).filter(Boolean),
        suspiciousDomainPatterns: suspiciousDomains,
        overallEntityRisk,
        recommendations: generateEntityRecommendations(riskFactors),
        potentialTargets: suspiciousOrganizations.map(o => o.name).slice(0, 3),
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('NLP entities error:', error);
    res.status(500).json({
      error: 'Failed to analyze entities',
      details: error.message,
      mockData: { entities: [] }
    });
  }
});

// Helper Functions for Enhanced Analysis

function detectEmotionalTriggers(text) {
  const triggers = [
    { word: 'urgent', weight: 2 },
    { word: 'immediately', weight: 2 },
    { word: 'verify', weight: 1.5 },
    { word: 'confirm', weight: 1.5 },
    { word: 'update', weight: 1 },
    { word: 'act now', weight: 2 },
    { word: 'expire', weight: 2 },
    { word: 'expired', weight: 2 },
  ];

  return triggers.filter(t => text.toLowerCase().includes(t.word));
}

function detectUrgency(text) {
  const urgencyWords = [
    'act now', 'immediately', 'urgent', 'asap', 'limited time',
    'expires', 'expired', 'deadline', 'final notice', 'must verify'
  ];
  return urgencyWords.filter(word => text.toLowerCase().includes(word));
}

function detectFearLanguage(text) {
  const fearWords = [
    'account locked', 'unauthorized', 'suspended', 'confirm identity',
    'unusual activity', 'verify now', 'suspicious', 'risk', 'danger'
  ];
  return fearWords.filter(word => text.toLowerCase().includes(word));
}

function detectImpersonationRisk(orgName) {
  const legitimateOrgs = [
    'apple', 'microsoft', 'google', 'amazon', 'bank', 'paypal', 'facebook',
    'twitter', 'linkedin', 'uber', 'airbnb'
  ];
  
  const lowercaseName = orgName.toLowerCase();
  for (const org of legitimateOrgs) {
    if (lowercaseName.includes(org) && lowercaseName !== org) {
      return `Possible impersonation of ${org}`;
    }
  }
  return null;
}

function detectAuthorityMisuse(personName) {
  const suspiciousTitles = [
    'ceo', 'cfo', 'director', 'manager', 'executive', 'bank officer',
    'security', 'compliance', 'admin', 'support'
  ];
  
  const lowercaseName = personName.toLowerCase();
  for (const title of suspiciousTitles) {
    if (lowercaseName.includes(title)) {
      return `Authority claim: ${title} role mentioned`;
    }
  }
  return null;
}

function extractDomainMentions(text) {
  const domainRegex = /[a-zA-Z0-9-]+\.[a-zA-Z]{2,}/g;
  return (text.match(domainRegex) || []).filter(d => d.length > 4);
}

function detectDomainRisk(domain) {
  const suspiciousPatterns = [
    /verify/i, /login/i, /secure/i, /update/i, /confirm/i,
    /mail-/, /login-/, /security-/
  ];
  
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(domain)) {
      return true;
    }
  }
  return false;
}

function generateEntityRecommendations(riskFactors) {
  const recommendations = [];
  if (riskFactors.impersonation) recommendations.push('Verify sender organization independently');
  if (riskFactors.authorityMisuse) recommendations.push('Check if authority claims match official channels');
  if (riskFactors.domainSpoofing) recommendations.push('Verify domain matches official company website');
  if (riskFactors.entityConcentration) recommendations.push('Email contains too many entities - may be confusion tactic');
  return recommendations.length > 0 ? recommendations : ['Standard phishing checks recommended'];
}

// Helper function to detect phishing patterns
function detectPhishingPatterns(text, entities, sentiment) {
  const patterns = [];

  // Check for urgency language
  const urgencyKeywords = [
    'urgent',
    'immediate',
    'action required',
    'verify',
    'confirm',
    'now',
    'asap',
    'within 24',
    'expires',
    'suspend',
    'lock',
    'alert',
  ];
  const urgencyMatches = urgencyKeywords.filter((keyword) =>
    text.toLowerCase().includes(keyword)
  );
  if (urgencyMatches.length > 0) {
    patterns.push({
      type: 'URGENCY',
      keywords: urgencyMatches,
      severity: urgencyMatches.length > 2 ? 'HIGH' : 'MEDIUM',
    });
  }

  // Check for fear language
  const fearKeywords = [
    'unusual',
    'suspicious',
    'unauthorized',
    'compromised',
    'security',
    'threat',
    'breach',
    'stolen',
    'fraud',
    'steal',
  ];
  const fearMatches = fearKeywords.filter((keyword) =>
    text.toLowerCase().includes(keyword)
  );
  if (fearMatches.length > 0) {
    patterns.push({
      type: 'FEAR',
      keywords: fearMatches,
      severity: fearMatches.length > 3 ? 'HIGH' : 'MEDIUM',
    });
  }

  // Check for requests for sensitive information
  const sensitiveKeywords = [
    'password',
    'credit card',
    'ssn',
    'account number',
    'routing number',
    'bank account',
    'pin',
    'otp',
    'verify your',
    'confirm your',
  ];
  const sensitiveMatches = sensitiveKeywords.filter((keyword) =>
    text.toLowerCase().includes(keyword)
  );
  if (sensitiveMatches.length > 0) {
    patterns.push({
      type: 'CREDENTIAL_HARVEST',
      keywords: sensitiveMatches,
      severity: 'CRITICAL',
    });
  }

  // Check sentiment polarity
  if (sentiment.score < -0.3) {
    patterns.push({
      type: 'NEGATIVE_SENTIMENT',
      score: sentiment.score,
      severity: 'HIGH',
    });
  }

  return patterns;
}

// Helper function to assess phishing risk
function assessPhishingRisk(sentiment, entities, text) {
  let riskScore = 0;

  // Negative sentiment increases risk
  if (sentiment.score < -0.5) riskScore += 30;
  else if (sentiment.score < -0.3) riskScore += 15;

  // Multiple organization mentions can indicate spoofing
  const orgCount = entities.filter((e) => e.type === 'ORGANIZATION').length;
  if (orgCount > 2) riskScore += 20;

  // High sentiment magnitude (strong emotions) is suspicious
  if (sentiment.magnitude > 3) riskScore += 15;

  // Check for action requests
  if (
    text.toLowerCase().includes('click') ||
    text.toLowerCase().includes('verify') ||
    text.toLowerCase().includes('confirm')
  ) {
    riskScore += 10;
  }

  return {
    riskScore: Math.min(riskScore, 100),
    riskLevel: riskScore > 70 ? 'HIGH' : riskScore > 40 ? 'MEDIUM' : 'LOW',
    indicators: [
      sentiment.score < -0.3 ? 'Negative sentiment detected' : null,
      orgCount > 2 ? 'Multiple organizations mentioned' : null,
      sentiment.magnitude > 3 ? 'High emotional intensity' : null,
      text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)?.length > 1
        ? 'Multiple email addresses present'
        : null,
    ].filter(Boolean),
  };
}

export default router;

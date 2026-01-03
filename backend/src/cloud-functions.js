/**
 * Google Cloud Functions for PhishLens
 * Serverless email analysis and scoring
 * Deploy to Google Cloud Functions
 */

import functions from '@google-cloud/functions-framework';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { LanguageServiceClient } from '@google-cloud/language';
import * as tf from '@tensorflow/tfjs';
import * as tf_node from '@tensorflow/tfjs-node';

// Initialize Firebase Admin SDK
initializeApp();
const db = getFirestore();
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const nlpClient = new LanguageServiceClient();

/**
 * Cloud Function 1: Email Analysis Trigger
 * Triggered by Firestore document creation
 * Analyzes new emails and updates risk scores
 */
functions.cloudEvent('analyzeEmailOnCreate', async (cloudEvent) => {
  try {
    const firestore = cloudEvent.data;
    const document = firestore.value;
    const emailId = firestore.value.name.split('/').pop();

    // Extract email data
    const emailData = document.fields;
    const emailText = emailData.content?.stringValue || '';
    const senderEmail = emailData.sender?.stringValue || '';
    const userId = emailData.userId?.stringValue || '';

    if (!emailText || !userId) {
      console.log('Missing required email data');
      return;
    }

    // Run analysis pipeline
    const riskScore = await analyzeEmailComprehensive(emailText, senderEmail);

    // Update Firestore with results
    const emailRef = db.collection('emails').doc(emailId);
    await emailRef.update({
      riskScore,
      analyzedAt: new Date(),
      analysisStatus: 'completed',
    });

    // Update user analysis history
    await db.collection('users').doc(userId).collection('analysisHistory').add({
      emailId,
      riskScore,
      timestamp: new Date(),
      emailPreview: emailText.substring(0, 100),
    });

    console.log(`Email ${emailId} analyzed with risk score: ${riskScore}`);
  } catch (error) {
    console.error('Email analysis error:', error);
    throw error;
  }
});

/**
 * Cloud Function 2: Scheduled Risk Report
 * Generates daily phishing risk reports
 * Triggered on schedule (Cloud Scheduler)
 */
functions.http('generateDailyReport', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Query emails analyzed today
    const emailsSnapshot = await db.collection('emails')
      .where('analyzedAt', '>=', today)
      .get();

    const emails = [];
    const riskMetrics = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      totalAnalyzed: 0,
    };

    emailsSnapshot.forEach(doc => {
      const data = doc.data();
      emails.push(data);
      riskMetrics.totalAnalyzed++;

      const score = data.riskScore || 0;
      if (score >= 0.8) riskMetrics.critical++;
      else if (score >= 0.6) riskMetrics.high++;
      else if (score >= 0.4) riskMetrics.medium++;
      else riskMetrics.low++;
    });

    // Store report
    await db.collection('reports').add({
      date: new Date(),
      metrics: riskMetrics,
      totalEmails: emails.length,
      criticalThreats: emails.filter(e => e.riskScore >= 0.8),
    });

    res.json({
      success: true,
      reportData: {
        date: today,
        metrics: riskMetrics,
        totalEmails: emails.length,
      },
    });
  } catch (error) {
    console.error('Report generation error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Cloud Function 3: Batch Email Analysis
 * Process multiple emails in bulk
 * Triggered by HTTP request
 */
functions.http('batchAnalyzeEmails', async (req, res) => {
  try {
    const { emails, userId } = req.body;

    if (!emails || !Array.isArray(emails)) {
      return res.status(400).json({ error: 'Email array required' });
    }

    const analysisResults = [];
    const batchSize = 5;

    // Process in batches to respect API limits
    for (let i = 0; i < emails.length; i += batchSize) {
      const batch = emails.slice(i, i + batchSize);
      const batchPromises = batch.map(async (email) => {
        try {
          const riskScore = await analyzeEmailComprehensive(
            email.content,
            email.sender
          );

          // Save to Firestore
          const docRef = await db.collection('emails').add({
            userId,
            sender: email.sender,
            subject: email.subject,
            content: email.content,
            riskScore,
            analyzedAt: new Date(),
            batchId: req.body.batchId,
          });

          return {
            emailId: docRef.id,
            sender: email.sender,
            riskScore,
            status: 'analyzed',
          };
        } catch (error) {
          console.error('Error analyzing email:', error);
          return {
            sender: email.sender,
            status: 'failed',
            error: error.message,
          };
        }
      });

      const batchResults = await Promise.all(batchPromises);
      analysisResults.push(...batchResults);
    }

    res.json({
      success: true,
      totalProcessed: emails.length,
      results: analysisResults,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Batch analysis error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Cloud Function 4: Real-time Threat Detection
 * Monitors for emerging phishing patterns
 * Triggered periodically by Cloud Scheduler
 */
functions.http('detectEmergingThreats', async (req, res) => {
  try {
    // Get recent high-risk emails
    const recentEmails = await db.collection('emails')
      .where('riskScore', '>=', 0.7)
      .orderBy('analyzedAt', 'desc')
      .limit(100)
      .get();

    const threatPatterns = new Map();

    // Analyze patterns
    recentEmails.forEach(doc => {
      const email = doc.data();
      const patterns = extractThreatPatterns(email.content);

      patterns.forEach(pattern => {
        const count = threatPatterns.get(pattern) || 0;
        threatPatterns.set(pattern, count + 1);
      });
    });

    // Identify emerging threats (patterns appearing in 5+ emails)
    const emergingThreats = Array.from(threatPatterns.entries())
      .filter(([_, count]) => count >= 5)
      .map(([pattern, count]) => ({
        pattern,
        occurrences: count,
        severity: count >= 10 ? 'critical' : 'high',
      }));

    // Store threat intelligence
    if (emergingThreats.length > 0) {
      await db.collection('threatIntelligence').add({
        detectedAt: new Date(),
        threats: emergingThreats,
        totalAnalyzed: recentEmails.size,
      });
    }

    res.json({
      success: true,
      emergingThreats,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Threat detection error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Cloud Function 5: User Training Recommendation
 * Suggests training scenarios based on user's weak areas
 * Triggered after email analysis
 */
functions.http('generateTrainingRecommendations', async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'User ID required' });
    }

    // Get user's analysis history
    const historySnapshot = await db.collection('users')
      .doc(userId)
      .collection('analysisHistory')
      .orderBy('timestamp', 'desc')
      .limit(50)
      .get();

    const weakAreas = analyzeWeakAreas(historySnapshot);

    // Get relevant training scenarios
    const trainingScenariosRef = await db.collection('scenarios')
      .where('difficulty', 'in', weakAreas.recommendedLevels)
      .limit(10)
      .get();

    const scenarios = trainingScenariosRef.docs.map(doc => doc.data());

    res.json({
      success: true,
      weakAreas,
      recommendations: {
        focusAreas: weakAreas.focusAreas,
        trainingScenarios: scenarios,
        estimatedTimeMinutes: weakAreas.focusAreas.length * 5,
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Training recommendation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Helper Functions

async function analyzeEmailComprehensive(emailText, senderEmail) {
  try {
    // Check basic indicators
    const basicScore = calculateBasicPhishingScore(emailText, senderEmail);

    // Use Gemini for semantic analysis
    const geminiScore = await getGeminiPhishingScore(emailText);

    // Use NLP for sentiment and entity analysis
    const nlpScore = await getNLPPhishingScore(emailText);

    // Calculate weighted average
    const finalScore = (basicScore * 0.3 + geminiScore * 0.4 + nlpScore * 0.3);

    return Math.min(Math.max(finalScore, 0), 1);
  } catch (error) {
    console.error('Comprehensive analysis error:', error);
    return calculateBasicPhishingScore(emailText, senderEmail);
  }
}

function calculateBasicPhishingScore(emailText, senderEmail) {
  let score = 0;

  // Check for phishing indicators
  const phishingKeywords = [
    'verify account', 'confirm identity', 'update payment',
    'unusual activity', 'expired', 'suspended', 'locked'
  ];

  phishingKeywords.forEach(keyword => {
    if (emailText.toLowerCase().includes(keyword)) {
      score += 0.1;
    }
  });

  // Check for suspicious URLs
  const urlPattern = /https?:\/\/[^\s]+/g;
  const urls = emailText.match(urlPattern) || [];
  urls.forEach(url => {
    if (isSuspiciousUrl(url)) {
      score += 0.15;
    }
  });

  // Check sender domain
  if (senderEmail && !isLegitimateEmail(senderEmail)) {
    score += 0.2;
  }

  return Math.min(score, 1);
}

async function getGeminiPhishingScore(emailText) {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

    const prompt = `Analyze this email for phishing indicators and return a risk score from 0 to 1:
    
Email Content:
${emailText}

Respond in JSON format: {"phishingScore": 0.X, "reasoning": "..."}`;

    const result = await model.generateContent(prompt);
    const responseText = await result.response.text();
    
    try {
      const parsed = JSON.parse(responseText);
      return parsed.phishingScore || 0.5;
    } catch {
      return 0.5;
    }
  } catch (error) {
    console.error('Gemini scoring error:', error);
    return 0.5;
  }
}

async function getNLPPhishingScore(emailText) {
  try {
    const document = {
      content: emailText,
      type: 'PLAIN_TEXT',
    };

    const [sentimentResult, entitiesResult] = await Promise.all([
      nlpClient.analyzeSentiment({ document }),
      nlpClient.analyzeEntities({ document }),
    ]);

    let score = 0;

    // Negative sentiment can indicate phishing
    const sentiment = sentimentResult[0].documentSentiment?.score || 0;
    if (sentiment < -0.3) {
      score += 0.2;
    }

    // Check for suspicious entity types
    entitiesResult[0].entities?.forEach(entity => {
      if (['PERSON', 'ORGANIZATION', 'LOCATION'].includes(entity.type)) {
        score += 0.05;
      }
    });

    return Math.min(score, 1);
  } catch (error) {
    console.error('NLP scoring error:', error);
    return 0.5;
  }
}

function extractThreatPatterns(emailText) {
  const patterns = [];

  // Extract common phishing patterns
  const urgencyPatterns = ['urgent', 'immediately', 'act now', 'confirm'];
  const requestPatterns = ['verify', 'confirm', 'update', 'click here'];
  const threatPatterns = ['suspended', 'locked', 'unusual activity', 'unauthorized'];

  urgencyPatterns.forEach(p => {
    if (emailText.toLowerCase().includes(p)) patterns.push(`urgency_${p}`);
  });

  requestPatterns.forEach(p => {
    if (emailText.toLowerCase().includes(p)) patterns.push(`request_${p}`);
  });

  threatPatterns.forEach(p => {
    if (emailText.toLowerCase().includes(p)) patterns.push(`threat_${p}`);
  });

  return patterns;
}

function analyzeWeakAreas(historySnapshot) {
  const areas = {};

  historySnapshot.forEach(doc => {
    const analysis = doc.data();
    if (!analysis.category) return;

    areas[analysis.category] = (areas[analysis.category] || 0) + 1;
  });

  const weakestAreas = Object.entries(areas)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([area]) => area);

  const recommendedLevels = weakestAreas.length > 0 
    ? ['beginner', 'intermediate'] 
    : ['intermediate', 'advanced'];

  return {
    focusAreas: weakestAreas,
    recommendedLevels,
    analysisCount: historySnapshot.size,
  };
}

function isSuspiciousUrl(url) {
  const suspiciousPatterns = [
    /verify/, /login/, /secure/, /account/, /confirm/,
    /payment/, /update/, /mail-/, /login-/
  ];

  return suspiciousPatterns.some(pattern => pattern.test(url));
}

function isLegitimateEmail(email) {
  const legitimateDomains = [
    'gmail.com', 'outlook.com', 'amazon.com', 'google.com',
    'microsoft.com', 'paypal.com', 'apple.com', 'facebook.com'
  ];

  const domain = email.split('@')[1]?.toLowerCase();
  return legitimateDomains.includes(domain);
}

export default {};

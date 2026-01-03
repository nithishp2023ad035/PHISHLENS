import { Router } from 'express';
import { initGemini } from '../../config/google.js';

const router = Router();
const gemini = initGemini();

// Helper function to safely parse JSON responses
const parseGeminiResponse = (text) => {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : null;
  } catch (err) {
    return null;
  }
};

/**
 * POST /api/google/gemini/analyze
 * Analyze email and get AI-powered explanations and feedback
 */
router.post('/analyze', async (req, res) => {
  try {
    if (!gemini) {
      // Return mock response for testing when Gemini is not configured
      return res.json({
        success: true,
        analysis: {
          riskLevel: 'high',
          riskScore: 75,
          indicators: ['Urgent language', 'Suspicious sender', 'Generic greeting'],
          tactics: ['urgency', 'impersonation'],
          realWorldContext: 'Attackers use urgency to bypass critical thinking',
          redFlags: ['Click here immediately', 'Verify your account', 'Unusual sender'],
          recommendations: [
            'Verify sender email address carefully',
            'Do not click suspicious links',
            'Contact IT security team if unsure'
          ],
          lesson: 'Always verify urgent requests through official channels before taking action.',
          psychologyBehind: 'Creates false urgency to pressure quick decisions without verification',
          safetyTip: 'Hover over links to check actual destination before clicking',
          confidence: 'medium'
        },
        timestamp: new Date(),
        mock: true,
        message: 'Using mock analysis - configure GEMINI_API_KEY for AI-powered insights'
      });
    }

    const { emailText, subject, from, difficulty, userProfile } = req.body;

    if (!emailText) {
      return res.status(400).json({ error: 'Email text required' });
    }

    const prompt = `You are an expert cybersecurity trainer and phishing analyst. Analyze this email with detailed educational insights.

CONTEXT:
Subject: ${subject || 'N/A'}
From: ${from || 'N/A'}
Difficulty: ${difficulty || 'intermediate'}
User Experience: ${userProfile?.experience || 'beginner'}

EMAIL CONTENT:
${emailText}

Provide a DETAILED analysis in JSON format with these fields:
{
  "riskLevel": "critical|high|medium|low",
  "riskScore": 0-100,
  "indicators": ["indicator1", "indicator2", ...],
  "tactics": ["urgency", "authority", "fear", "greed", "impersonation", ...],
  "realWorldContext": "Why attackers use this tactic",
  "redFlags": ["flag1", "flag2", ...],
  "recommendations": ["action1", "action2", ...],
  "lesson": "Key educational insight (1-2 sentences)",
  "psychologyBehind": "Explanation of manipulation psychology",
  "safetyTip": "Practical tip to avoid this attack",
  "confidence": "high|medium|low"
}`;

    const model = gemini.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    // Parse JSON response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    const analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : { 
      lesson: responseText,
      riskLevel: 'medium',
      indicators: []
    };

    res.json({
      success: true,
      analysis,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Gemini analysis error:', error);
    res.status(500).json({
      error: 'Failed to analyze email with AI',
      details: error.message,
    });
  }
});

/**
 * POST /api/google/gemini/feedback
 * Generate personalized training feedback based on user action
 */
router.post('/feedback', async (req, res) => {
  try {
    if (!gemini) {
      return res.status(503).json({ error: 'Gemini API not configured' });
    }

    const { emailText, userAction, correct, triggers, redFlags, userProfile, difficulty } = req.body;

    const prompt = `You are a personalized cybersecurity training coach. Generate encouraging, specific feedback.

User Profile: ${userProfile?.experience || 'beginner'} level
Email Difficulty: ${difficulty || 'intermediate'}
User Action: ${userAction}
Result: ${correct ? '✅ CORRECT' : '❌ INCORRECT'}
Triggered Red Flags: ${redFlags?.join(', ') || 'none detected'}

Email analyzed:
${emailText}

Generate feedback in JSON format:
{
  "encouragement": "Motivational message",
  "explanation": "Why this action was ${correct ? 'correct' : 'incorrect'}",
  "keyLearning": "Main lesson from this scenario",
  "nextSteps": ["tip1", "tip2", "tip3"],
  "progressTip": "How to improve phishing detection",
  "relatedTactics": ["tactic1", "tactic2"],
  "scenarioContext": "Real-world example where this matters"
}

Make it conversational, specific, and encouraging. Adapt complexity to user experience level.`;

    const model = gemini.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    const feedback = jsonMatch ? JSON.parse(jsonMatch[0]) : { 
      explanation: responseText,
      encouragement: correct ? '🎉 Great job!' : 'Keep learning!'
    };

    res.json({
      success: true,
      feedback,
      isCorrect: correct,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Gemini feedback error:', error);
    res.status(500).json({
      error: 'Failed to generate feedback',
      details: error.message,
    });
  }
});

/**
 * POST /api/google/gemini/educate
 * Generate personalized educational content and interactive micro-lessons
 * Includes real-world examples, quiz scenarios, and actionable guidance
 */
router.post('/educate', async (req, res) => {
  try {
    if (!gemini) {
      return res.status(503).json({ 
        error: 'Gemini API not configured',
        mockData: { title: 'Phishing Awareness Micro-Lesson' }
      });
    }

    const { topic, difficulty, userBackground, focusArea } = req.body;

    const prompt = `Create an engaging, interactive micro-learning lesson on phishing awareness.

Topic: ${topic || 'phishing basics'}
Difficulty: ${difficulty || 'intermediate'}
User Background: ${userBackground || 'general office worker'}
Focus Area: ${focusArea || 'email security'}

Generate interactive educational content in JSON format:
{
  "title": "Lesson title",
  "duration": "5-10 minutes",
  "keyPoints": ["point1", "point2", "point3", "point4"],
  "realWorldExample": "Concrete example from actual phishing attack on major company",
  "commonMistakes": ["mistake1", "mistake2", "mistake3"],
  "actionableSteps": ["step1", "step2", "step3", "step4"],
  "scenario": "Interactive scenario: user receives suspicious email - what do they do?",
  "quiz": [
    {
      "question": "What's the main red flag here?",
      "options": ["Grammar", "Sender address", "Urgency"],
      "correctAnswer": "Sender address",
      "explanation": "Real companies use verified email domains"
    }
  ],
  "takeaway": "One memorable thing they'll remember",
  "practicalExample": "How this applies to their daily work",
  "relatedLessons": ["lesson_1", "lesson_2"]
}

Make it engaging, practical, role-specific, and memorable.
Return ONLY valid JSON, no markdown.`;

    const model = gemini.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    let lesson = parseGeminiResponse(responseText);

    if (!lesson) {
      lesson = { 
        title: topic || 'Phishing Awareness',
        takeaway: responseText,
        duration: '5-10 minutes'
      };
    }

    res.json({
      success: true,
      lesson,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Gemini education error:', error);
    res.status(500).json({
      error: 'Failed to generate lesson',
      details: error.message,
      mockData: { 
        title: 'Phishing Awareness Micro-Lesson',
        takeaway: 'Mock lesson: Unable to connect to Gemini API',
        duration: '5-10 minutes'
      }
    });
  }
});

export default router;

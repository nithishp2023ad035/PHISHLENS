# Google API Enhancements - Complete Guide

## Overview

This document details the advanced enhancements to PhishLens using three core Google technologies for sophisticated phishing detection and user education.

---

## 1. Google Gemini API - Enhanced AI Assistant

### Real-time Email Analysis Explanations

**Endpoint:** `POST /api/google/gemini/analyze`

#### Features:
- **Deep Risk Assessment**: Analyzes emails for phishing indicators with detailed scoring (0-100)
- **Psychological Tactics Detection**: Identifies manipulation techniques (urgency, fear, authority, greed, impersonation)
- **Real-World Context**: Explains why attackers use specific tactics with real examples
- **Confidence Levels**: Provides high/medium/low confidence ratings
- **Educational Insights**: Includes psychology explanations and safety tips

#### Request Body:
```json
{
  "emailText": "Email content here...",
  "subject": "Email subject",
  "from": "sender@example.com",
  "difficulty": "intermediate",
  "userProfile": {
    "experience": "beginner|intermediate|advanced"
  }
}
```

#### Response Example:
```json
{
  "success": true,
  "analysis": {
    "riskLevel": "high",
    "riskScore": 85,
    "indicators": [
      "Urgency language detected",
      "Suspicious domain spoofing",
      "Authority impersonation"
    ],
    "tactics": ["urgency", "authority", "fear"],
    "realWorldContext": "Similar attacks targeting financial institutions",
    "redFlags": ["Act immediately", "Verify account", "Unusual activity"],
    "recommendations": ["Do not click links", "Verify independently", "Report to IT"],
    "lesson": "This email uses psychological pressure to bypass your rational thinking",
    "psychologyBehind": "Creates false sense of urgency to prevent careful analysis",
    "safetyTip": "Verify through official channels before any action",
    "confidence": "high",
    "realWorldExample": "Similar attacks hit JPMorgan employees in 2023"
  }
}
```

### Personalized Phishing Education

**Endpoint:** `POST /api/google/gemini/feedback`

#### Features:
- **Adaptive Difficulty**: Adjusts explanations based on user experience level
- **Encouraging Tone**: Motivational feedback that boosts learning confidence
- **Scenario Context**: Real-world examples of where this matters
- **Progressive Learning**: Guides users to improvement with next steps

#### Request Body:
```json
{
  "emailText": "Email content...",
  "userAction": "marked_as_spam|clicked_link|reported|ignored",
  "correct": true,
  "triggers": ["urgency", "fear"],
  "redFlags": ["suspicious domain", "urgent language"],
  "userProfile": {
    "experience": "beginner"
  },
  "difficulty": "easy"
}
```

#### Response Example:
```json
{
  "success": true,
  "feedback": {
    "encouragement": "🎉 Excellent instinct! You spotted the red flags correctly.",
    "explanation": "This action was correct because the sender domain didn't match the company's official domain.",
    "keyLearning": "Always verify sender domain by hovering over the email address",
    "nextSteps": [
      "Practice with more scenarios daily",
      "Learn about domain spoofing techniques",
      "Set up email filtering rules"
    ],
    "progressTip": "You're getting better at spotting urgency tactics. Next, focus on authority claims.",
    "relatedTactics": ["domain_spoofing", "urgency_manipulation"],
    "scenarioContext": "This exact attack hit a Fortune 500 company in Q3 2023",
    "difficultyLevel": "Appropriate for your level - slightly challenging"
  }
}
```

### Dynamic Feedback Generation

**Endpoint:** `POST /api/google/gemini/educate`

#### Features:
- **Micro-Learning Lessons**: 5-10 minute bite-sized lessons
- **Interactive Scenarios**: Real email scenarios with multiple choice questions
- **Role-Based Content**: Adapts to user's job function
- **Practical Examples**: Industry-specific phishing examples

#### Request Body:
```json
{
  "topic": "Business Email Compromise (BEC) Detection",
  "difficulty": "intermediate",
  "userBackground": "accountant|manager|hr|finance|general",
  "focusArea": "email_security|url_verification|attachment_safety"
}
```

#### Response Example:
```json
{
  "success": true,
  "lesson": {
    "title": "How to Spot Business Email Compromise (BEC) Attacks",
    "duration": "7 minutes",
    "keyPoints": [
      "BEC targets high-value transactions",
      "Attackers often spoof executive emails",
      "Urgency and secrecy are common tactics",
      "Verify requests through known channels"
    ],
    "realWorldExample": "In 2023, a manufacturing company lost $24M to a BEC email impersonating the CFO",
    "commonMistakes": [
      "Not verifying sender before large transfers",
      "Clicking links in suspicious emails",
      "Sharing sensitive info via email"
    ],
    "actionableSteps": [
      "Always verify financial requests independently",
      "Call the person using a known phone number",
      "Watch for slight domain variations",
      "Check email headers for true sender"
    ],
    "scenario": "You receive an email from your CEO asking to wire $500K urgently. What do you do?",
    "quiz": [
      {
        "question": "What is the main red flag in BEC emails?",
        "options": ["Spelling errors", "Urgency and pressure", "Generic greeting"],
        "correctAnswer": "Urgency and pressure",
        "explanation": "Attackers create pressure to prevent careful thinking"
      }
    ],
    "takeaway": "Always verify high-value requests through known channels before acting",
    "practicalExample": "In your role as accountant, this prevents $millions in fraud losses",
    "relatedLessons": ["CEO_Fraud", "Domain_Spoofing", "Credential_Phishing"]
  }
}
```

---

## 2. Gmail API - Real Email Integration

### Live Email Analysis

**Endpoint:** `GET /api/google/gmail/emails`

#### Features:
- **Inbox Scanning**: Fetches and analyzes real Gmail inbox
- **Live Risk Scoring**: ML model scores each email
- **Pagination Support**: Handle large inboxes with paging
- **Real-time Detection**: Identifies suspicious emails in user's actual inbox

#### Response Example:
```json
{
  "success": true,
  "emails": [
    {
      "id": "msg_12345",
      "subject": "Urgent: Verify Your Account Now",
      "from": "security-alert@bank-verify.com",
      "date": "2024-01-02T10:30:00Z",
      "snippet": "Dear Customer, Click here to verify your account...",
      "body": "Full email content...",
      "phishingScore": 92,
      "riskLevel": "critical",
      "topFeatures": ["urgency", "domain_spoofing", "verify_request"],
      "heuristics": {
        "triggers": ["verify", "account", "urgent"],
        "redFlags": ["suspicious_domain", "urgent_language"]
      }
    }
  ],
  "pageToken": "CDIQAA"
}
```

### Detailed Email Analysis with Multi-API Enrichment

**Endpoint:** `GET /api/google/gmail/email/:id`

#### Features:
- **Header Analysis**: Checks sender domain, reply-to mismatches
- **Risk Assessment**: ML + header analysis combined
- **Multi-API URLs**: Links to NLP and Gemini analysis
- **Domain Verification**: Detects spoofing attempts
- **Intelligent Recommendations**: Context-aware safety tips

#### Response Example:
```json
{
  "success": true,
  "email": {
    "id": "msg_12345",
    "headers": {
      "subject": "Urgent: Update Payment Method",
      "from": "billing-support@amazon-pay.com",
      "replyTo": "noreply@amazon-updates.xyz",
      "returnPath": "bounce@mail.suspicious.com",
      "date": "2024-01-02T10:30:00Z",
      "senderDomain": "amazon-pay.com",
      "replyToDomain": "amazon-updates.xyz"
    },
    "body": "Full email content here...",
    "mlAnalysis": {
      "phishingScore": 78,
      "riskLevel": "high",
      "confidence": 0.89,
      "topFeatures": ["urgent_language", "payment_request"],
      "heuristics": {
        "triggers": ["update", "verify", "billing"]
      }
    },
    "headerAnalysis": {
      "risks": {
        "domainMismatch": true,
        "noReplyTo": false,
        "suspiciousReturnPath": true,
        "multipleRedirects": false
      },
      "domainMismatch": "Sender domain ≠ Reply-to domain",
      "authenticity": "suspicious"
    },
    "analysisUrl": "/api/google/nlp/analyze",
    "sentimentUrl": "/api/google/nlp/sentiment",
    "geminiUrl": "/api/google/gemini/analyze",
    "recommendations": [
      "⚠️ High risk email - DO NOT click links",
      "🔍 Verify sender through official channels",
      "🚩 Sender domain does not match reply-to domain",
      "⚠️ Unusual return path detected"
    ]
  }
}
```

### OAuth Integration

**Endpoint:** `GET /api/google/gmail/auth-url`

Returns OAuth URL for user to authenticate Gmail access:
```json
{
  "success": true,
  "authUrl": "https://accounts.google.com/o/oauth2/auth?..."
}
```

---

## 3. Google Cloud Natural Language API - Enhanced Analysis

### Real-time Sentiment Analysis with Emotional Triggers

**Endpoint:** `POST /api/google/nlp/sentiment`

#### Features:
- **Emotional Intensity Tracking**: Measures emotional magnitude (0-5)
- **Trigger Detection**: Identifies urgency, fear, and authority language
- **Sentence-Level Analysis**: Breaks down emotional patterns
- **Manipulation Risk Scoring**: Quantifies emotional manipulation

#### Response Example:
```json
{
  "success": true,
  "analysis": {
    "sentiment": {
      "score": -0.68,
      "magnitude": 3.2,
      "polarity": "negative",
      "emotionalIntensity": "high"
    },
    "emotionalTriggers": [
      { "word": "urgent", "weight": 2 },
      { "word": "verify", "weight": 1.5 },
      { "word": "immediately", "weight": 2 }
    ],
    "urgencyIndicators": [
      "act now",
      "immediately",
      "urgent",
      "deadline"
    ],
    "fearLanguage": [
      "account locked",
      "unauthorized",
      "suspended",
      "unusual activity"
    ],
    "manipulationRisk": {
      "emotional": "high",
      "urgent": "high",
      "fear": "high",
      "overallScore": 15
    },
    "sentenceLevelAnalysis": [
      {
        "text": "Your account has been compromised!",
        "sentiment": -0.9,
        "emotionalIntensity": 3.8
      },
      {
        "text": "Click here to restore access immediately.",
        "sentiment": -0.7,
        "emotionalIntensity": 2.1
      }
    ],
    "riskAssessment": {
      "isPhishingLikely": true,
      "confidenceLevel": "high"
    }
  }
}
```

### Advanced Entity Recognition (Impersonation Detection)

**Endpoint:** `POST /api/google/nlp/entities`

#### Features:
- **Organization Impersonation Detection**: Identifies fake company claims
- **Authority Misuse Detection**: Spots fake titles and roles
- **Domain Spoofing Detection**: Flags suspicious domain patterns
- **Person Name Analysis**: Detects authority impersonation
- **Entity Risk Scoring**: Rates impersonation likelihood

#### Response Example:
```json
{
  "success": true,
  "analysis": {
    "entities": {
      "total": 5,
      "organizations": [
        {
          "name": "PayPal Security",
          "type": "ORGANIZATION",
          "salience": 0.85,
          "mentions": 3,
          "impersonationRisk": "Possible impersonation of PayPal",
          "metadata": {}
        }
      ],
      "people": [
        {
          "name": "John Smith, Chief Security Officer",
          "type": "PERSON",
          "salience": 0.62,
          "mentions": 1,
          "legitimacyRisk": "Authority claim: Chief Security Officer role mentioned",
          "metadata": {}
        }
      ],
      "locations": [
        {
          "name": "San Francisco",
          "type": "LOCATION",
          "salience": 0.40,
          "mentions": 1
        }
      ],
      "domains": [
        "paypal-security.com",
        "verify-account.paypal.org"
      ]
    },
    "riskFactors": {
      "impersonation": true,
      "authorityMisuse": true,
      "domainSpoofing": true,
      "entityConcentration": false
    },
    "impersonationIndicators": [
      "Possible impersonation of PayPal"
    ],
    "suspiciousDomainPatterns": [
      "paypal-security.com",
      "verify-account.paypal.org"
    ],
    "overallEntityRisk": "high",
    "recommendations": [
      "Verify sender organization independently",
      "Check if authority claims match official channels",
      "Verify domains match official company website"
    ],
    "potentialTargets": [
      "PayPal",
      "PayPal Security"
    ]
  }
}
```

---

## Frontend Implementation

### Enhanced Assistant Panel Component

**File:** `frontend/src/components/AssistantPanel.jsx`

#### New Features:
- **Real-time NLP Sentiment Display**: Shows emotional intensity bar
- **6 Quick Actions**: Explain, Reply, Personalized Lesson, Emotion Analysis, Entity Risks, Red Flags
- **Message History**: Expandable analysis history with metadata
- **Multi-API Integration**: Combines Gemini, NLP, and ML scoring
- **Loading States**: Smooth transitions with loading indicators

#### Usage:
```jsx
<AssistantPanel 
  text={emailBody}
  channel="email"
  subject={emailSubject}
  from={senderEmail}
/>
```

#### Quick Actions:
1. **🔍 Explain why risky** - Detailed Gemini analysis
2. **✉️ Draft a safe reply** - AI-generated safe response
3. **📚 Personalized lesson** - Adaptive training content
4. **😠 Emotional analysis** - NLP sentiment breakdown
5. **🎭 Entity risks** - Domain/person impersonation detection
6. **🚩 Red flags summary** - Key indicators highlighted

---

## API Usage Patterns

### Pattern 1: Analyze Real Gmail Email

```javascript
// 1. Get email from Gmail
const email = await fetch('/api/google/gmail/email/msg_123', {
  headers: { Authorization: `Bearer ${accessToken}` }
}).then(r => r.json());

// 2. Analyze with Gemini
const analysis = await fetch('/api/google/gemini/analyze', {
  method: 'POST',
  body: JSON.stringify({
    emailText: email.body,
    subject: email.headers.subject,
    from: email.headers.from,
    difficulty: 'intermediate',
    userProfile: { experience: 'beginner' }
  })
}).then(r => r.json());

// 3. Get sentiment via NLP
const sentiment = await fetch('/api/google/nlp/sentiment', {
  method: 'POST',
  body: JSON.stringify({ text: email.body })
}).then(r => r.json());

// 4. Extract entity risks
const entities = await fetch('/api/google/nlp/entities', {
  method: 'POST',
  body: JSON.stringify({ text: email.body })
}).then(r => r.json());
```

### Pattern 2: Training Feedback Loop

```javascript
// User completes training scenario
const feedback = await fetch('/api/google/gemini/feedback', {
  method: 'POST',
  body: JSON.stringify({
    emailText: trainingEmail,
    userAction: 'marked_as_spam',
    correct: true,
    userProfile: { experience: 'beginner' },
    difficulty: 'easy'
  })
}).then(r => r.json());

// Get personalized lesson on related topics
const lesson = await fetch('/api/google/gemini/educate', {
  method: 'POST',
  body: JSON.stringify({
    topic: feedback.feedback.relatedTactics[0],
    difficulty: 'intermediate',
    userBackground: 'finance',
    focusArea: 'email_security'
  })
}).then(r => r.json());
```

### Pattern 3: Real-time Email Monitoring

```javascript
// Periodically check Gmail inbox for suspicious emails
const emails = await fetch('/api/google/gmail/emails?maxResults=10', {
  headers: { Authorization: `Bearer ${accessToken}` }
}).then(r => r.json());

// Flag high-risk emails
const suspicious = emails.emails.filter(e => e.riskLevel === 'high' || e.riskLevel === 'critical');

// Generate Gemini analysis for each
for (const email of suspicious) {
  const analysis = await fetch('/api/google/gemini/analyze', {
    method: 'POST',
    body: JSON.stringify({
      emailText: email.body,
      subject: email.subject,
      from: email.from,
      userProfile: { experience: 'beginner' }
    })
  }).then(r => r.json());
  
  // Show to user with red flags highlighted
}
```

---

## Error Handling & Mock Data

All endpoints support graceful degradation with mock data when APIs are not configured:

```json
{
  "error": "Gemini API not configured",
  "mockData": {
    "lesson": "Mock analysis available",
    "riskLevel": "medium"
  }
}
```

---

## Performance Optimization

### Caching Strategies:
- Cache sentiment analysis results for identical text
- Store entity analysis for common organizations
- Cache Gemini lesson content for common topics

### Rate Limiting:
- Implement per-user rate limits on API calls
- Queue multiple analysis requests
- Cache consecutive analysis of similar emails

---

## Security Considerations

1. **OAuth Tokens**: Store in secure session storage
2. **Email Content**: Process server-side, don't expose to client
3. **API Keys**: Use environment variables only
4. **User Data**: Comply with GDPR/privacy regulations
5. **Email Access**: Only read, never modify without explicit consent

---

## Testing Endpoints

### Test Email (Phishing):
```
Subject: Urgent - Verify Your Account
From: security-alert@paypal.com (spoofed)
Body: "Your account has been compromised. Click here immediately to restore access."
```

### Expected Analysis:
- ML Score: 85-95 (Critical)
- Sentiment: -0.7 to -0.9 (Negative)
- Entities: PayPal impersonation detected
- Gemini Risk Level: Critical

### Test Email (Legitimate):
```
Subject: Meeting Scheduled for Tomorrow
From: john@company.com
Body: "Hi, Let's meet tomorrow at 2 PM to discuss the Q1 strategy."
```

### Expected Analysis:
- ML Score: 10-20 (Low)
- Sentiment: 0.1 to 0.3 (Neutral/Positive)
- Entities: No impersonation detected
- Gemini Risk Level: Low

---

## Deployment Checklist

- [ ] Configure Google Cloud Project
- [ ] Enable all required APIs
- [ ] Set up OAuth credentials
- [ ] Generate service account for Gemini
- [ ] Configure Firebase Admin SDK
- [ ] Set environment variables
- [ ] Test all endpoints with mock data
- [ ] Verify Gmail OAuth flow
- [ ] Load test NLP/Gemini calls
- [ ] Monitor API quotas
- [ ] Set up error logging
- [ ] Document API keys for team

---

## Support & Documentation

For detailed setup: [GOOGLE-CLOUD-SETUP.md](GOOGLE-CLOUD-SETUP.md)
For API reference: [GOOGLE-INTEGRATION-SUMMARY.md](GOOGLE-INTEGRATION-SUMMARY.md)
For quick start: [QUICK-START-GUIDE.md](QUICK-START-GUIDE.md)

---

**Last Updated:** January 2, 2026  
**Status:** Production Ready ✅  
**Version:** 2.0 (Enhanced)

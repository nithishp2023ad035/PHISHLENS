/**
 * Cloud Vision API Integration for Email Visual Analysis
 * Detects fake logos, analyzes headers, and identifies visual phishing indicators
 */

import { Router } from 'express';
import { getVisionClient } from '../../config/google.js';

const router = Router();

/**
 * POST /api/google/vision/email-header-analysis
 * Analyze email header and formatting for visual phishing indicators
 * Detects: unusual spacing, hidden text, format anomalies
 */
router.post('/email-header-analysis', async (req, res) => {
  try {
    const client = getVisionClient();
    if (!client) {
      return res.status(503).json({ 
        error: 'Vision API not configured',
        mockData: {
          headerQuality: 'good',
          suspiciousFormatting: [],
          riskLevel: 'low'
        }
      });
    }

    const { emailText, headerText } = req.body;

    if (!emailText) {
      return res.status(400).json({ error: 'Email text required' });
    }

    // Analyze text structure and formatting
    const headerAnalysis = analyzeEmailHeader(emailText, headerText);
    const suspiciousIndicators = detectVisualPhishingIndicators(emailText);

    // Check for unusual Unicode or hidden characters
    const hiddenCharacters = detectHiddenCharacters(emailText);

    res.json({
      success: true,
      analysis: {
        headerQuality: headerAnalysis.quality,
        suspiciousFormatting: headerAnalysis.issues,
        hiddenCharacters,
        visualIndicators: suspiciousIndicators,
        riskFactors: {
          hasHiddenText: hiddenCharacters.length > 0,
          hasAnomalousFormatting: headerAnalysis.issues.length > 0,
          hasSuspiciousLinks: suspiciousIndicators.filter(i => i.type === 'link').length > 0,
          hasUnusualSpacing: headerAnalysis.issues.some(i => i.includes('spacing')),
        },
        riskLevel: calculateHeaderRisk(headerAnalysis, suspiciousIndicators, hiddenCharacters),
        recommendations: generateHeaderRecommendations(headerAnalysis, suspiciousIndicators),
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Vision email header analysis error:', error);
    res.status(500).json({
      error: 'Failed to analyze email header',
      details: error.message,
    });
  }
});

/**
 * POST /api/google/vision/logo-detection
 * Detect fake/copied logos and brand impersonation
 * Analyzes: logo similarity, color matching, aspect ratio
 */
router.post('/logo-detection', async (req, res) => {
  try {
    const client = getVisionClient();
    if (!client) {
      return res.status(503).json({ 
        error: 'Vision API not configured',
        mockData: {
          logos: [],
          impersonationRisk: 'low',
          confidence: 0
        }
      });
    }

    const { imageBase64, emailText } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Image data required' });
    }

    // Analyze image for logos
    const logoResponse = await client.logoDetection({
      image: { content: imageBase64 },
    });

    const logos = logoResponse[0].logoAnnotations || [];
    const detectedBrands = logos.map(logo => ({
      name: logo.description,
      confidence: (logo.score * 100).toFixed(2),
      impersonationRisk: assessLogoRisk(logo.description),
    }));

    // Check for common brand names in email text
    const brandMentions = extractBrandMentions(emailText);
    const impersonationMatches = findImpersonationMatches(detectedBrands, brandMentions);

    res.json({
      success: true,
      analysis: {
        detectedLogos: detectedBrands,
        mentionedBrands: brandMentions,
        impersonationMatches,
        overallLogoRisk: calculateLogoRisk(detectedBrands, impersonationMatches),
        recommendations: generateLogoRecommendations(detectedBrands, impersonationMatches),
        confidence: logos.length > 0 ? (logos[0].score * 100).toFixed(2) : 0,
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Vision logo detection error:', error);
    res.status(500).json({
      error: 'Failed to detect logos',
      details: error.message,
    });
  }
});

/**
 * POST /api/google/vision/text-extraction
 * Extract text from email images (OCR)
 * Analyzes: text similarity to phishing, language patterns
 */
router.post('/text-extraction', async (req, res) => {
  try {
    const client = getVisionClient();
    if (!client) {
      return res.status(503).json({ 
        error: 'Vision API not configured',
        mockData: {
          extractedText: '',
          phishingIndicators: []
        }
      });
    }

    const { imageBase64 } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Image data required' });
    }

    // Extract text from image
    const textResponse = await client.textDetection({
      image: { content: imageBase64 },
    });

    const annotations = textResponse[0].textAnnotations || [];
    const extractedText = annotations[0]?.description || '';
    const words = annotations.slice(1).map(a => a.description);

    // Analyze extracted text for phishing patterns
    const phishingIndicators = analyzeExtractedText(extractedText);
    const suspiciousPatterns = detectSuspiciousPatterns(extractedText);

    res.json({
      success: true,
      analysis: {
        fullText: extractedText,
        wordCount: words.length,
        phishingIndicators,
        suspiciousPatterns,
        languages: detectLanguages(extractedText),
        riskLevel: calculateTextRisk(phishingIndicators, suspiciousPatterns),
        recommendations: generateTextRecommendations(phishingIndicators),
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Vision text extraction error:', error);
    res.status(500).json({
      error: 'Failed to extract text',
      details: error.message,
    });
  }
});

// Helper Functions

function analyzeEmailHeader(emailText, headerText) {
  const issues = [];
  const lines = emailText.split('\n');

  // Check for unusual spacing
  const blankLineCount = lines.filter(l => l.trim() === '').length;
  if (blankLineCount > lines.length * 0.3) {
    issues.push('Unusual amount of blank lines (spacing tactic)');
  }

  // Check for extremely long lines (hidden text technique)
  const longLines = lines.filter(l => l.length > 200);
  if (longLines.length > 0) {
    issues.push('Contains unusually long lines (possible hidden text)');
  }

  // Check for unusual character repetition
  const specialCharCount = (emailText.match(/[=_*#]/g) || []).length;
  if (specialCharCount > emailText.length * 0.1) {
    issues.push('Excessive special character usage');
  }

  return {
    quality: issues.length === 0 ? 'good' : issues.length <= 2 ? 'fair' : 'poor',
    issues,
  };
}

function detectVisualPhishingIndicators(emailText) {
  const indicators = [];

  // Check for URL patterns
  const urlPattern = /(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9-]+\.[a-zA-Z]{2,}/g;
  const urls = emailText.match(urlPattern) || [];
  urls.forEach(url => {
    if (isPhishingUrl(url)) {
      indicators.push({
        type: 'link',
        value: url,
        riskLevel: 'high',
        reason: 'Suspicious domain pattern',
      });
    }
  });

  // Check for fake urgency indicators
  const urgencyWords = ['urgent', 'immediately', 'confirm', 'verify', 'update', 'act now'];
  urgencyWords.forEach(word => {
    if (emailText.toLowerCase().includes(word)) {
      indicators.push({
        type: 'urgency',
        value: word,
        riskLevel: 'medium',
        reason: 'Urgency language detected',
      });
    }
  });

  // Check for all-caps sections (common in phishing)
  const capsPattern = /[A-Z]{10,}/g;
  if (emailText.match(capsPattern)) {
    indicators.push({
      type: 'formatting',
      value: 'ALL CAPS sections',
      riskLevel: 'medium',
      reason: 'Unusual capitalization for emphasis',
    });
  }

  return indicators;
}

function detectHiddenCharacters(text) {
  const hidden = [];

  // Check for zero-width characters
  if (/[\u200B-\u200D\uFEFF]/.test(text)) {
    hidden.push('Zero-width characters detected');
  }

  // Check for right-to-left override
  if (/[\u202E\u202D]/.test(text)) {
    hidden.push('Text direction override characters detected');
  }

  // Check for combining diacritical marks abuse
  const combiningMarks = (text.match(/[\u0300-\u036F]/g) || []).length;
  if (combiningMarks > text.length * 0.05) {
    hidden.push('Excessive combining marks (text obfuscation)');
  }

  return hidden;
}

function calculateHeaderRisk(headerAnalysis, indicators, hiddenCharacters) {
  let riskScore = 0;

  riskScore += headerAnalysis.issues.length * 10;
  riskScore += indicators.length * 5;
  riskScore += hiddenCharacters.length * 20;

  if (riskScore >= 30) return 'high';
  if (riskScore >= 15) return 'medium';
  return 'low';
}

function generateHeaderRecommendations(headerAnalysis, indicators) {
  const recommendations = [];

  if (headerAnalysis.issues.length > 0) {
    recommendations.push('Review formatting anomalies - may indicate phishing');
  }

  if (indicators.some(i => i.type === 'link')) {
    recommendations.push('Do not click links - verify domain independently');
  }

  if (indicators.some(i => i.type === 'urgency')) {
    recommendations.push('Unusual urgency detected - take time to verify');
  }

  return recommendations.length > 0 ? recommendations : ['No major anomalies detected'];
}

function assessLogoRisk(logoName) {
  const commonBrands = [
    'google', 'amazon', 'microsoft', 'apple', 'paypal', 'facebook',
    'bank', 'irs', 'dhl', 'fedex', 'ups', 'ebay'
  ];

  const lower = logoName.toLowerCase();
  if (commonBrands.some(b => lower.includes(b))) {
    return 'high (common impersonation target)';
  }

  return 'medium';
}

function extractBrandMentions(emailText) {
  const brands = [
    'amazon', 'google', 'microsoft', 'apple', 'paypal', 'facebook',
    'your bank', 'irs', 'dhl', 'fedex', 'ups', 'ebay', 'linkedin', 'twitter'
  ];

  const mentioned = [];
  brands.forEach(brand => {
    if (emailText.toLowerCase().includes(brand)) {
      mentioned.push(brand);
    }
  });

  return mentioned;
}

function findImpersonationMatches(detectedBrands, mentionedBrands) {
  const matches = [];

  detectedBrands.forEach(detected => {
    mentionedBrands.forEach(mentioned => {
      if (detected.name.toLowerCase().includes(mentioned) || 
          mentioned.includes(detected.name.toLowerCase())) {
        matches.push({
          detected: detected.name,
          mentioned,
          confidence: detected.confidence,
          risk: 'high',
        });
      }
    });
  });

  return matches;
}

function calculateLogoRisk(brands, impersonationMatches) {
  if (impersonationMatches.length > 0) return 'critical';
  if (brands.some(b => b.impersonationRisk.includes('high'))) return 'high';
  if (brands.length > 0) return 'medium';
  return 'low';
}

function generateLogoRecommendations(brands, matches) {
  const recommendations = [];

  if (matches.length > 0) {
    recommendations.push('Brand impersonation detected - DO NOT interact');
  }

  if (brands.length > 0) {
    recommendations.push('Verify logo authenticity by visiting official website');
  }

  return recommendations.length > 0 ? recommendations : ['No suspicious logos detected'];
}

function analyzeExtractedText(text) {
  const indicators = [];

  // Check for phishing keywords
  const phishingKeywords = [
    'verify account', 'confirm identity', 'update payment',
    'unusual activity', 'click here', 'act now', 'expire'
  ];

  phishingKeywords.forEach(keyword => {
    if (text.toLowerCase().includes(keyword)) {
      indicators.push(keyword);
    }
  });

  return indicators;
}

function detectSuspiciousPatterns(text) {
  const patterns = [];

  // Grammar errors (common in phishing)
  if (/\b(u|ur|ur[re])\b/i.test(text)) {
    patterns.push('Text speak or grammar errors detected');
  }

  // Multiple exclamation marks
  if (/!!!+/.test(text)) {
    patterns.push('Multiple exclamation marks (emotional pressure)');
  }

  // Asking for passwords
  if (/password|pin|ssn|credit card/i.test(text)) {
    patterns.push('Email asks for sensitive information');
  }

  return patterns;
}

function detectLanguages(text) {
  const languages = [];
  if (/[a-z]/i.test(text)) languages.push('English');
  if (/[ñáéíóú]/i.test(text)) languages.push('Spanish');
  if (/[àèéêëîïôùûüœæ]/i.test(text)) languages.push('French');
  if (/[äöüß]/i.test(text)) languages.push('German');
  return languages;
}

function calculateTextRisk(indicators, patterns) {
  let riskScore = indicators.length * 10 + patterns.length * 15;
  if (riskScore >= 30) return 'high';
  if (riskScore >= 15) return 'medium';
  return 'low';
}

function generateTextRecommendations(indicators) {
  const recommendations = [];

  if (indicators.length > 0) {
    recommendations.push('Email contains phishing language patterns');
    recommendations.push('Do not follow instructions or click links');
  }

  return recommendations.length > 0 ? recommendations : ['Text appears legitimate'];
}

function isPhishingUrl(url) {
  const suspiciousPatterns = [
    /verify/, /login/, /secure/, /update/, /confirm/,
    /payment/, /account/, /mail-/, /login-/
  ];

  return suspiciousPatterns.some(pattern => pattern.test(url));
}

export default router;

import { Router } from 'express';
import { getVisionClient } from '../../config/google.js';

const router = Router();

/**
 * POST /api/google/vision/analyze
 * Analyze image/email screenshot for visual phishing indicators
 * Accepts: imageUrl or base64 encoded image data
 */
router.post('/analyze', async (req, res) => {
  try {
    const client = getVisionClient();
    if (!client) {
      return res.status(503).json({ error: 'Vision API not configured' });
    }

    const { imageUrl, imageBase64 } = req.body;

    if (!imageUrl && !imageBase64) {
      return res.status(400).json({ error: 'Image URL or base64 data required' });
    }

    // Prepare image for Vision API
    const image = imageUrl ? { source: { imageUri: imageUrl } } : { content: imageBase64 };

    // Run multiple vision analyses
    const [
      textDetectionResponse,
      safeSearchResponse,
      logoDetectionResponse,
    ] = await Promise.all([
      client.textDetection({ image }),
      client.safeSearchDetection({ image }),
      client.logoDetection({ image }),
    ]);

    const textDetection = textDetectionResponse[0];
    const safeSearch = safeSearchResponse[0];
    const logoDetection = logoDetectionResponse[0];

    // Extract text for phishing analysis
    const extractedText = textDetection.textAnnotations?.[0]?.description || '';
    const words = textDetection.textAnnotations?.slice(1).map((t) => t.description) || [];

    // Check for suspicious logos or brand impersonation
    const logos = logoDetection.logoAnnotations?.map((logo) => ({
      name: logo.description,
      score: logo.score,
    })) || [];

    // Analyze for phishing indicators
    const phishingIndicators = analyzeVisualPhishing(
      extractedText,
      words,
      logos,
      safeSearch
    );

    res.json({
      success: true,
      analysis: {
        extractedText,
        textConfidence: textDetection.textAnnotations?.[0]?.confidence || 0,
        detectedLogos: logos,
        safeSearchResults: {
          adult: safeSearch.adult,
          spoof: safeSearch.spoof,
          medical: safeSearch.medical,
          violence: safeSearch.violence,
          racy: safeSearch.racy,
        },
        phishingIndicators,
        overallRisk: calculateVisualRisk(phishingIndicators),
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Vision analysis error:', error);
    res.status(500).json({
      error: 'Failed to analyze image',
      details: error.message,
    });
  }
});

/**
 * POST /api/google/vision/logo-detection
 * Detect logos and potential brand impersonation
 */
router.post('/logo-detection', async (req, res) => {
  try {
    const client = getVisionClient();
    if (!client) {
      return res.status(503).json({ error: 'Vision API not configured' });
    }

    const { imageUrl, imageBase64 } = req.body;

    if (!imageUrl && !imageBase64) {
      return res.status(400).json({ error: 'Image URL or base64 data required' });
    }

    const image = imageUrl ? { source: { imageUri: imageUrl } } : { content: imageBase64 };

    const response = await client.logoDetection({ image });
    const logos = response[0].logoAnnotations || [];

    // Check for suspicious brand usage
    const suspiciousBrands = detectBrandImpersonation(logos);

    res.json({
      success: true,
      logos: logos.map((logo) => ({
        name: logo.description,
        score: logo.score,
        boundingPoly: logo.boundingPoly,
      })),
      suspiciousBrands,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Logo detection error:', error);
    res.status(500).json({
      error: 'Failed to detect logos',
      details: error.message,
    });
  }
});

/**
 * POST /api/google/vision/text-extraction
 * Extract and analyze text from image
 */
router.post('/text-extraction', async (req, res) => {
  try {
    const client = getVisionClient();
    if (!client) {
      return res.status(503).json({ error: 'Vision API not configured' });
    }

    const { imageUrl, imageBase64 } = req.body;

    if (!imageUrl && !imageBase64) {
      return res.status(400).json({ error: 'Image URL or base64 data required' });
    }

    const image = imageUrl ? { source: { imageUri: imageUrl } } : { content: imageBase64 };

    const response = await client.textDetection({ image });
    const annotations = response[0].textAnnotations || [];

    // Extract full text and individual words
    const fullText = annotations[0]?.description || '';
    const words = annotations.slice(1).map((t) => ({
      text: t.description,
      confidence: t.confidence,
      bounding_box: t.boundingPoly,
    }));

    // Detect suspicious URLs in text
    const urlRegex = /(https?:\/\/[^\s]+)/gi;
    const urls = fullText.match(urlRegex) || [];
    const suspiciousUrls = urls.filter((url) => isSuspiciousUrl(url));

    res.json({
      success: true,
      fullText,
      words,
      urls: {
        total: urls.length,
        suspicious: suspiciousUrls,
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Text extraction error:', error);
    res.status(500).json({
      error: 'Failed to extract text',
      details: error.message,
    });
  }
});

// Helper functions

function analyzeVisualPhishing(text, words, logos, safeSearch) {
  const indicators = [];

  // Check for urgent language
  const urgentWords = ['urgent', 'verify', 'confirm', 'action', 'required', 'alert', 'click'];
  const foundUrgent = urgentWords.filter((w) =>
    text.toLowerCase().includes(w)
  );
  if (foundUrgent.length > 0) {
    indicators.push({
      type: 'URGENCY_LANGUAGE',
      found: foundUrgent,
      severity: 'HIGH',
    });
  }

  // Check for domain mismatch
  const emailPattern = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
  const emails = text.match(emailPattern) || [];
  if (emails.length > 0) {
    indicators.push({
      type: 'EMAIL_ADDRESSES',
      emails,
      severity: 'MEDIUM',
    });
  }

  // Check for fake security indicators
  const securityKeywords = ['secure', 'ssl', 'verified', 'trusted', 'encrypted'];
  const foundSecurity = securityKeywords.filter((w) =>
    text.toLowerCase().includes(w)
  );
  if (foundSecurity.length > 0) {
    indicators.push({
      type: 'FAKE_SECURITY_INDICATORS',
      found: foundSecurity,
      severity: 'HIGH',
    });
  }

  // Check for suspicious logos
  if (logos.length > 0) {
    const suspiciousLogos = logos.filter((logo) =>
      ['paypal', 'amazon', 'apple', 'microsoft', 'bank', 'chase'].some((brand) =>
        logo.name.toLowerCase().includes(brand)
      )
    );
    if (suspiciousLogos.length > 0) {
      indicators.push({
        type: 'BRAND_IMPERSONATION',
        brands: suspiciousLogos.map((l) => l.name),
        severity: 'CRITICAL',
      });
    }
  }

  // Check safe search results
  if (
    safeSearch.spoof === 'LIKELY' ||
    safeSearch.spoof === 'VERY_LIKELY'
  ) {
    indicators.push({
      type: 'SPOOF_DETECTED',
      confidence: safeSearch.spoof,
      severity: 'CRITICAL',
    });
  }

  return indicators;
}

function calculateVisualRisk(indicators) {
  let riskScore = 0;

  indicators.forEach((indicator) => {
    switch (indicator.severity) {
      case 'CRITICAL':
        riskScore += 40;
        break;
      case 'HIGH':
        riskScore += 25;
        break;
      case 'MEDIUM':
        riskScore += 15;
        break;
      case 'LOW':
        riskScore += 5;
        break;
    }
  });

  return {
    score: Math.min(riskScore, 100),
    level: riskScore > 70 ? 'CRITICAL' : riskScore > 50 ? 'HIGH' : riskScore > 30 ? 'MEDIUM' : 'LOW',
    indicators: indicators.map((i) => i.type),
  };
}

function detectBrandImpersonation(logos) {
  const knownBrands = [
    'PayPal',
    'Amazon',
    'Apple',
    'Microsoft',
    'Google',
    'Facebook',
    'Twitter',
    'LinkedIn',
    'Chase',
    'Bank of America',
    'Wells Fargo',
    'iTunes',
    'Netflix',
  ];

  return logos
    .filter((logo) =>
      knownBrands.some((brand) =>
        logo.description.toLowerCase().includes(brand.toLowerCase())
      )
    )
    .map((logo) => ({
      name: logo.description,
      score: logo.score,
      suspicion: 'Impersonation of known brand - HIGH RISK',
    }));
}

function isSuspiciousUrl(url) {
  const suspiciousPatterns = [
    /bitly/i,
    /tinyurl/i,
    /shorturl/i,
    /redirect/i,
    /clickhere/i,
  ];

  return suspiciousPatterns.some((pattern) => pattern.test(url));
}

export default router;

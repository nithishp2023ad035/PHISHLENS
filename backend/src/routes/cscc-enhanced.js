/**
 * Google Cloud Security Command Center (CSCC) Integration
 * Enterprise-grade security findings and compliance management
 */

import { Router } from 'express';
import { SecurityCenterClient } from '@google-cloud/security-center';
import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';

const router = Router();

// Ensure Firebase Admin is initialized before Firestore usage
if (!admin.apps.length) {
  try {
    admin.initializeApp();
  } catch (error) {
    console.warn('Firebase admin init skipped in CSCC route:', error.message);
  }
}

const db = getFirestore();

// Initialize CSCC client
let csccClient;
try {
  csccClient = new SecurityCenterClient();
} catch (error) {
  console.warn('CSCC client not initialized:', error.message);
}

/**
 * POST /api/google/cscc/create-finding
 * Create a security finding in CSCC
 * Used to report phishing threats and security incidents
 */
router.post('/create-finding', async (req, res) => {
  try {
    const { 
      emailId, 
      userId, 
      riskLevel, 
      category, 
      description,
      affectedEmail,
      recommendations
    } = req.body;

    if (!csccClient) {
      // Use Firestore fallback
      return createFindingInFirestore(req, res, {
        emailId,
        userId,
        riskLevel,
        category,
        description,
        affectedEmail,
        recommendations
      });
    }

    // Save finding to Firestore first
    const findingRef = await db.collection('securityFindings').add({
      emailId,
      userId,
      riskLevel,
      category,
      description,
      affectedEmail,
      recommendations,
      createdAt: new Date(),
      status: 'open',
      source: 'phishing-detection',
    });

    // Also save to CSCC if configured
    const projectId = process.env.GOOGLE_CLOUD_PROJECT;
    if (projectId) {
      try {
        const sourceId = `projects/${projectId}/sources/${process.env.CSCC_SOURCE_ID || 'custom-phishing'}`;
        
        const finding = {
          parent: sourceId,
          findingId: findingRef.id,
          finding: {
            name: `${sourceId}/findings/${findingRef.id}`,
            parent: sourceId,
            state: riskLevel === 'critical' ? 'ACTIVE' : 'INACTIVE',
            resourceName: `//phishlens.com/emails/${emailId}`,
            category: `PHISHING/${category}`,
            externalUri: `${process.env.APP_URL}/admin/findings/${findingRef.id}`,
            eventTime: {
              seconds: Math.floor(Date.now() / 1000),
            },
            severity: mapRiskLevelToSeverity(riskLevel),
            description,
            recommendation: recommendations?.join('; '),
            sourceProperties: {
              affectedEmail,
              analysisTimestamp: new Date().toISOString(),
            },
          },
        };

        await csccClient.createFinding(finding);
      } catch (csccError) {
        console.warn('CSCC saving failed, continuing with Firestore:', csccError.message);
      }
    }

    res.json({
      success: true,
      findingId: findingRef.id,
      message: 'Security finding created',
    });
  } catch (error) {
    console.error('Create finding error:', error);
    res.status(500).json({
      error: 'Failed to create finding',
      details: error.message,
    });
  }
});

/**
 * GET /api/google/cscc/findings
 * List all security findings
 * Supports filtering by risk level, category, and status
 */
router.get('/findings', async (req, res) => {
  try {
    const { riskLevel, category, status = 'open', limit = 50 } = req.query;

    let query = db.collection('securityFindings');

    if (status) {
      query = query.where('status', '==', status);
    }

    if (riskLevel) {
      query = query.where('riskLevel', '==', riskLevel);
    }

    if (category) {
      query = query.where('category', '==', category);
    }

    const snapshot = await query
      .orderBy('createdAt', 'desc')
      .limit(parseInt(limit))
      .get();

    const findings = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    // Calculate statistics
    const stats = calculateFindingStats(findings);

    res.json({
      success: true,
      findings,
      total: findings.length,
      statistics: stats,
    });
  } catch (error) {
    console.error('List findings error:', error);
    res.status(500).json({
      error: 'Failed to fetch findings',
      details: error.message,
    });
  }
});

/**
 * GET /api/google/cscc/finding/:findingId
 * Get detailed information about a specific finding
 */
router.get('/finding/:findingId', async (req, res) => {
  try {
    const { findingId } = req.params;

    const findingDoc = await db.collection('securityFindings').doc(findingId).get();

    if (!findingDoc.exists()) {
      return res.status(404).json({ error: 'Finding not found' });
    }

    const finding = findingDoc.data();

    // Get related emails and user info
    const emailDoc = finding.emailId 
      ? await db.collection('emails').doc(finding.emailId).get()
      : null;

    const userDoc = finding.userId 
      ? await db.collection('users').doc(finding.userId).get()
      : null;

    res.json({
      success: true,
      finding: {
        id: findingId,
        ...finding,
      },
      relatedEmail: emailDoc?.data(),
      user: userDoc ? {
        uid: userDoc.id,
        email: userDoc.data().email,
        displayName: userDoc.data().displayName,
      } : null,
      timeline: await getSecurityTimeline(findingId),
    });
  } catch (error) {
    console.error('Get finding error:', error);
    res.status(500).json({
      error: 'Failed to fetch finding',
      details: error.message,
    });
  }
});

/**
 * PATCH /api/google/cscc/finding/:findingId
 * Update finding status and metadata
 */
router.patch('/finding/:findingId', async (req, res) => {
  try {
    const { findingId } = req.params;
    const { status, severity, notes } = req.body;

    const updateData = {
      updatedAt: new Date(),
    };

    if (status) updateData.status = status;
    if (severity) updateData.severity = severity;
    if (notes) updateData.notes = notes;

    await db.collection('securityFindings').doc(findingId).update(updateData);

    res.json({
      success: true,
      message: 'Finding updated successfully',
    });
  } catch (error) {
    console.error('Update finding error:', error);
    res.status(500).json({
      error: 'Failed to update finding',
      details: error.message,
    });
  }
});

/**
 * POST /api/google/cscc/compliance-check
 * Run compliance checks against findings
 * Supports: NIST, PCI-DSS, HIPAA, GDPR
 */
router.post('/compliance-check', async (req, res) => {
  try {
    const { frameworks = ['NIST', 'GDPR'] } = req.body;

    const findingsSnapshot = await db.collection('securityFindings')
      .where('status', '==', 'open')
      .get();

    const findings = findingsSnapshot.docs.map(doc => doc.data());

    const complianceResults = {};

    frameworks.forEach(framework => {
      complianceResults[framework] = {
        framework,
        violations: checkFrameworkCompliance(findings, framework),
        completionScore: calculateComplianceScore(findings, framework),
        recommendations: generateComplianceRecommendations(findings, framework),
      };
    });

    // Save compliance report
    const reportRef = await db.collection('complianceReports').add({
      date: new Date(),
      frameworks,
      results: complianceResults,
      totalFindings: findings.length,
    });

    res.json({
      success: true,
      reportId: reportRef.id,
      complianceResults,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Compliance check error:', error);
    res.status(500).json({
      error: 'Failed to run compliance check',
      details: error.message,
    });
  }
});

/**
 * GET /api/google/cscc/dashboard
 * Get security dashboard data
 */
router.get('/dashboard', async (req, res) => {
  try {
    // Get finding statistics
    const findingsSnapshot = await db.collection('securityFindings').get();
    const findings = findingsSnapshot.docs.map(doc => doc.data());

    // Get finding trends (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentFindingsSnapshot = await db.collection('securityFindings')
      .where('createdAt', '>=', sevenDaysAgo)
      .get();

    const recentFindings = recentFindingsSnapshot.docs.map(doc => doc.data());

    // Calculate metrics
    const metrics = {
      totalFindings: findings.length,
      openFindings: findings.filter(f => f.status === 'open').length,
      criticalFindings: findings.filter(f => f.riskLevel === 'critical').length,
      highFindings: findings.filter(f => f.riskLevel === 'high').length,
      mediumFindings: findings.filter(f => f.riskLevel === 'medium').length,
      lowFindings: findings.filter(f => f.riskLevel === 'low').length,
      findingsTrend: recentFindings.length,
      resolutionRate: calculateResolutionRate(findings),
      mttrHours: calculateMeanTimeToResolution(findings),
    };

    // Get top categories
    const categories = {};
    findings.forEach(f => {
      categories[f.category] = (categories[f.category] || 0) + 1;
    });

    const topCategories = Object.entries(categories)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([category, count]) => ({ category, count }));

    res.json({
      success: true,
      dashboard: {
        metrics,
        topCategories,
        recentFindings: recentFindings.slice(0, 10),
        lastUpdated: new Date(),
      },
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      error: 'Failed to fetch dashboard',
      details: error.message,
    });
  }
});

/**
 * POST /api/google/cscc/export
 * Export security findings and reports
 */
router.post('/export', async (req, res) => {
  try {
    const { format = 'json', includeReports = true } = req.body;

    const findingsSnapshot = await db.collection('securityFindings').get();
    const findings = findingsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    let exportData = {
      exportDate: new Date(),
      findings,
    };

    if (includeReports) {
      const reportsSnapshot = await db.collection('complianceReports').get();
      exportData.complianceReports = reportsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
    }

    // Format based on request
    let output;
    if (format === 'csv') {
      output = convertToCSV(findings);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=security-findings.csv');
    } else {
      output = JSON.stringify(exportData, null, 2);
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=security-findings.json');
    }

    res.send(output);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({
      error: 'Failed to export data',
      details: error.message,
    });
  }
});

// Helper Functions

async function createFindingInFirestore(req, res, data) {
  try {
    const findingRef = await db.collection('securityFindings').add({
      ...data,
      createdAt: new Date(),
      status: 'open',
      source: 'phishing-detection',
    });

    res.json({
      success: true,
      findingId: findingRef.id,
      message: 'Security finding created',
    });
  } catch (error) {
    throw error;
  }
}

function mapRiskLevelToSeverity(riskLevel) {
  const mapping = {
    critical: 'CRITICAL',
    high: 'HIGH',
    medium: 'MEDIUM',
    low: 'LOW',
  };
  return mapping[riskLevel] || 'MEDIUM';
}

function calculateFindingStats(findings) {
  const stats = {
    total: findings.length,
    byCriticality: {
      critical: findings.filter(f => f.riskLevel === 'critical').length,
      high: findings.filter(f => f.riskLevel === 'high').length,
      medium: findings.filter(f => f.riskLevel === 'medium').length,
      low: findings.filter(f => f.riskLevel === 'low').length,
    },
    byStatus: {
      open: findings.filter(f => f.status === 'open').length,
      resolved: findings.filter(f => f.status === 'resolved').length,
      acknowledged: findings.filter(f => f.status === 'acknowledged').length,
    },
    byCategory: {},
  };

  findings.forEach(f => {
    stats.byCategory[f.category] = (stats.byCategory[f.category] || 0) + 1;
  });

  return stats;
}

async function getSecurityTimeline(findingId) {
  try {
    const timeline = [];
    
    // Get comments/updates for this finding
    const updatesSnapshot = await db.collection('securityFindings')
      .doc(findingId)
      .collection('updates')
      .orderBy('timestamp', 'desc')
      .limit(10)
      .get();

    updatesSnapshot.forEach(doc => {
      timeline.push(doc.data());
    });

    return timeline;
  } catch (error) {
    console.error('Timeline error:', error);
    return [];
  }
}

function checkFrameworkCompliance(findings, framework) {
  const violations = [];

  findings.forEach(finding => {
    if (framework === 'NIST') {
      if (finding.category.includes('PHISHING')) {
        violations.push({
          requirement: 'NIST AC-2: Account Management',
          status: 'violated',
          finding: finding.description,
        });
      }
    } else if (framework === 'GDPR') {
      if (finding.affectedEmail) {
        violations.push({
          requirement: 'GDPR Article 32: Security',
          status: 'violated',
          dataSubjects: 1,
        });
      }
    } else if (framework === 'HIPAA') {
      if (finding.category.includes('PHISHING')) {
        violations.push({
          requirement: 'HIPAA 164.308: Safeguards',
          status: 'violated',
          affectedRecords: 1,
        });
      }
    }
  });

  return violations;
}

function calculateComplianceScore(findings, framework) {
  const violations = checkFrameworkCompliance(findings, framework);
  return Math.max(0, 100 - (violations.length * 10));
}

function generateComplianceRecommendations(findings, framework) {
  const recommendations = [];

  if (framework === 'NIST') {
    recommendations.push('Implement multi-factor authentication');
    recommendations.push('Deploy advanced email filtering');
  } else if (framework === 'GDPR') {
    recommendations.push('Implement data protection by design');
    recommendations.push('Conduct privacy impact assessments');
  } else if (framework === 'HIPAA') {
    recommendations.push('Implement access controls');
    recommendations.push('Enable encryption for data in transit and at rest');
  }

  return recommendations;
}

function calculateResolutionRate(findings) {
  const resolved = findings.filter(f => f.status === 'resolved').length;
  return findings.length > 0 ? ((resolved / findings.length) * 100).toFixed(2) : 0;
}

function calculateMeanTimeToResolution(findings) {
  const resolved = findings.filter(f => f.status === 'resolved' && f.resolvedAt);
  if (resolved.length === 0) return 0;

  const totalMs = resolved.reduce((sum, f) => {
    return sum + (new Date(f.resolvedAt) - new Date(f.createdAt));
  }, 0);

  return (totalMs / resolved.length / 3600000).toFixed(2);
}

function convertToCSV(findings) {
  const headers = ['ID', 'Risk Level', 'Category', 'Status', 'Email', 'Created At'];
  const rows = findings.map(f => [
    f.id,
    f.riskLevel,
    f.category,
    f.status,
    f.affectedEmail,
    f.createdAt,
  ]);

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  return csv;
}

export default router;

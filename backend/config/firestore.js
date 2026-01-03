/**
 * Firebase Firestore Database Models and Operations
 * Replaces MongoDB with Firestore for modern serverless infrastructure
 */

import admin from './firebase.js';

const db = admin.firestore();

// Collection references
export const collections = {
  users: db.collection('users'),
  emails: db.collection('emails'),
  scenarios: db.collection('scenarios'),
  analysisHistory: db.collection('analysisHistory'),
  securityFindings: db.collection('securityFindings'),
  trainingProgress: db.collection('trainingProgress'),
  settings: db.collection('settings'),
};

/**
 * USER OPERATIONS
 */

export const createOrUpdateUser = async (uid, userData) => {
  try {
    const userRef = collections.users.doc(uid);
    const data = {
      ...userData,
      uid,
      createdAt: userData.createdAt || admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await userRef.set(data, { merge: true });
    return data;
  } catch (error) {
    console.error('Error creating user:', error);
    throw error;
  }
};

export const getUser = async (uid) => {
  try {
    const doc = await collections.users.doc(uid).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  } catch (error) {
    console.error('Error fetching user:', error);
    throw error;
  }
};

export const getUserByEmail = async (email) => {
  try {
    const snapshot = await collections.users.where('email', '==', email).limit(1).get();
    return snapshot.empty ? null : { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
  } catch (error) {
    console.error('Error fetching user by email:', error);
    throw error;
  }
};

/**
 * EMAIL ANALYSIS HISTORY
 */

export const saveEmailAnalysis = async (uid, emailData) => {
  try {
    const docRef = await collections.analysisHistory.add({
      uid,
      subject: emailData.subject,
      from: emailData.from,
      body: emailData.body,
      mlScore: emailData.mlScore,
      riskLevel: emailData.riskLevel,
      sentiment: emailData.sentiment,
      entities: emailData.entities,
      geminiAnalysis: emailData.geminiAnalysis,
      visionAnalysis: emailData.visionAnalysis,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      userAction: null, // Will be updated when user responds
    });
    return { id: docRef.id, ...emailData };
  } catch (error) {
    console.error('Error saving email analysis:', error);
    throw error;
  }
};

export const getUserAnalysisHistory = async (uid, limit = 50) => {
  try {
    const snapshot = await collections.analysisHistory
      .where('uid', '==', uid)
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();
    
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error fetching analysis history:', error);
    throw error;
  }
};

export const updateEmailAnalysisWithUserAction = async (analysisId, userAction, correct) => {
  try {
    await collections.analysisHistory.doc(analysisId).update({
      userAction,
      correct,
      responseTime: admin.firestore.FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.error('Error updating analysis:', error);
    throw error;
  }
};

/**
 * TRAINING PROGRESS
 */

export const updateTrainingProgress = async (uid, progressData) => {
  try {
    const progressRef = collections.trainingProgress.doc(uid);
    const data = {
      uid,
      ...progressData,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await progressRef.set(data, { merge: true });
    return data;
  } catch (error) {
    console.error('Error updating training progress:', error);
    throw error;
  }
};

export const getTrainingProgress = async (uid) => {
  try {
    const doc = await collections.trainingProgress.doc(uid).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  } catch (error) {
    console.error('Error fetching training progress:', error);
    throw error;
  }
};

/**
 * SECURITY FINDINGS
 */

export const saveSecurityFinding = async (uid, findingData) => {
  try {
    const docRef = await collections.securityFindings.add({
      uid,
      ...findingData,
      severity: findingData.severity || 'medium',
      resolved: false,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { id: docRef.id, ...findingData };
  } catch (error) {
    console.error('Error saving security finding:', error);
    throw error;
  }
};

export const getSecurityFindings = async (uid) => {
  try {
    const snapshot = await collections.securityFindings
      .where('uid', '==', uid)
      .where('resolved', '==', false)
      .orderBy('timestamp', 'desc')
      .get();
    
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error fetching security findings:', error);
    throw error;
  }
};

/**
 * SCENARIOS (Training data)
 */

export const getScenarios = async (difficulty = null) => {
  try {
    let query = collections.scenarios;
    if (difficulty) {
      query = query.where('difficulty', '==', difficulty);
    }
    const snapshot = await query.get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error fetching scenarios:', error);
    throw error;
  }
};

export const saveScenario = async (scenarioData) => {
  try {
    const docRef = await collections.scenarios.add({
      ...scenarioData,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { id: docRef.id, ...scenarioData };
  } catch (error) {
    console.error('Error saving scenario:', error);
    throw error;
  }
};

/**
 * BATCH OPERATIONS
 */

export const getUserStats = async (uid) => {
  try {
    const [analysisHistory, trainingProgress, securityFindings] = await Promise.all([
      getUserAnalysisHistory(uid, 100),
      getTrainingProgress(uid),
      getSecurityFindings(uid),
    ]);

    const totalAnalyzed = analysisHistory.length;
    const correctAnswers = analysisHistory.filter(a => a.correct === true).length;
    const accuracy = totalAnalyzed > 0 ? ((correctAnswers / totalAnalyzed) * 100).toFixed(2) : 0;

    return {
      totalAnalyzed,
      correctAnswers,
      accuracy: parseFloat(accuracy),
      trainingProgress: trainingProgress || { completedLessons: 0, currentLevel: 'beginner' },
      activeFindings: securityFindings.length,
      recentAnalyses: analysisHistory.slice(0, 5),
    };
  } catch (error) {
    console.error('Error getting user stats:', error);
    throw error;
  }
};

export const deleteUserData = async (uid) => {
  try {
    const batch = db.batch();

    // Delete user document
    batch.delete(collections.users.doc(uid));

    // Delete all user's analysis history
    const analysisSnapshot = await collections.analysisHistory.where('uid', '==', uid).get();
    analysisSnapshot.docs.forEach(doc => batch.delete(doc.ref));

    // Delete training progress
    batch.delete(collections.trainingProgress.doc(uid));

    // Delete security findings
    const findingsSnapshot = await collections.securityFindings.where('uid', '==', uid).get();
    findingsSnapshot.docs.forEach(doc => batch.delete(doc.ref));

    await batch.commit();
    return { success: true, message: 'User data deleted' };
  } catch (error) {
    console.error('Error deleting user data:', error);
    throw error;
  }
};

export default db;

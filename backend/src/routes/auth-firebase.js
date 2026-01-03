/**
 * Firebase Authentication with Google Sign-In
 * Handles OAuth flow, JWT token generation, and user session management
 */

import { Router } from 'express';
import { auth, db } from '../../config/firebase.js';
import { signInWithCredential, GoogleAuthProvider } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

const router = Router();

/**
 * POST /api/auth/firebase/google-signin
 * Handle Google OAuth callback and create Firebase user session
 */
router.post('/google-signin', async (req, res) => {
  try {
    const { idToken, accessToken, email, displayName, profilePicture } = req.body;

    if (!idToken) {
      return res.status(400).json({ error: 'Google ID token required' });
    }

    // Verify and sign in with Firebase
    const credential = GoogleAuthProvider.credential(idToken);
    const userCredential = await auth.signInWithCredential(credential);
    const user = userCredential.user;

    // Create or update user in Firestore
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    const userData = {
      uid: user.uid,
      email: user.email,
      displayName: displayName || user.displayName,
      profilePicture: profilePicture || user.photoURL,
      lastLogin: new Date(),
      provider: 'google',
      onboardingComplete: userSnap.exists() ? userSnap.data().onboardingComplete : false,
    };

    if (!userSnap.exists()) {
      userData.createdAt = new Date();
      userData.role = 'user';
      userData.riskScores = [];
      userData.analysisHistory = [];
    }

    await setDoc(userRef, userData, { merge: true });

    // Generate custom Firebase token for session
    const customToken = await auth.createCustomToken(user.uid);

    res.json({
      success: true,
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      },
      token: customToken,
      isNewUser: !userSnap.exists(),
    });
  } catch (error) {
    console.error('Firebase Google sign-in error:', error);
    res.status(500).json({
      error: 'Authentication failed',
      details: error.message,
    });
  }
});

/**
 * POST /api/auth/firebase/refresh-token
 * Refresh Firebase ID token
 */
router.post('/refresh-token', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    // Use Firebase SDK to refresh token
    const newTokens = await auth.refreshIdToken(refreshToken);

    res.json({
      success: true,
      idToken: newTokens.idToken,
      refreshToken: newTokens.refreshToken,
      expiresIn: newTokens.expiresIn,
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({
      error: 'Failed to refresh token',
      details: error.message,
    });
  }
});

/**
 * POST /api/auth/firebase/verify-token
 * Verify Firebase ID token and return user info
 */
router.post('/verify-token', async (req, res) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ error: 'ID token required' });
    }

    // Verify token
    const decodedToken = await auth.verifyIdToken(idToken);
    const uid = decodedToken.uid;

    // Get user data from Firestore
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userSnap.data();

    res.json({
      success: true,
      user: {
        uid,
        email: userData.email,
        displayName: userData.displayName,
        photoURL: userData.profilePicture,
        role: userData.role || 'user',
      },
      verified: true,
    });
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(401).json({
      error: 'Invalid or expired token',
      details: error.message,
    });
  }
});

/**
 * GET /api/auth/firebase/user/:uid
 * Get user profile information
 */
router.get('/user/:uid', async (req, res) => {
  try {
    const { uid } = req.params;

    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userSnap.data();

    res.json({
      success: true,
      user: {
        uid,
        email: userData.email,
        displayName: userData.displayName,
        photoURL: userData.profilePicture,
        role: userData.role,
        onboardingComplete: userData.onboardingComplete,
        createdAt: userData.createdAt,
        lastLogin: userData.lastLogin,
      },
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to fetch user',
      details: error.message,
    });
  }
});

/**
 * PUT /api/auth/firebase/user/:uid
 * Update user profile
 */
router.put('/user/:uid', async (req, res) => {
  try {
    const { uid } = req.params;
    const { displayName, photoURL, preferences } = req.body;

    const userRef = doc(db, 'users', uid);
    const updateData = {};

    if (displayName) updateData.displayName = displayName;
    if (photoURL) updateData.profilePicture = photoURL;
    if (preferences) updateData.preferences = preferences;

    await setDoc(userRef, updateData, { merge: true });

    res.json({
      success: true,
      message: 'User profile updated',
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      error: 'Failed to update user',
      details: error.message,
    });
  }
});

/**
 * POST /api/auth/firebase/logout
 * Clear user session
 */
router.post('/logout', async (req, res) => {
  try {
    const { uid } = req.body;

    if (!uid) {
      return res.status(400).json({ error: 'User UID required' });
    }

    // Update last logout time
    const userRef = doc(db, 'users', uid);
    await setDoc(userRef, {
      lastLogout: new Date(),
    }, { merge: true });

    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: 'Failed to logout',
      details: error.message,
    });
  }
});

/**
 * DELETE /api/auth/firebase/user/:uid
 * Delete user account and associated data
 */
router.delete('/user/:uid', async (req, res) => {
  try {
    const { uid } = req.params;

    // Delete user record from Firestore
    const userRef = doc(db, 'users', uid);
    await deleteDoc(userRef);

    // Delete user authentication record
    const firebaseUser = await auth.getUser(uid);
    if (firebaseUser) {
      await auth.deleteUser(uid);
    }

    res.json({
      success: true,
      message: 'User account deleted successfully',
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      error: 'Failed to delete user',
      details: error.message,
    });
  }
});

export default router;

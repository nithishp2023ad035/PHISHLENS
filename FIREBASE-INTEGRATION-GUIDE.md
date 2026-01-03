# Firebase & Google Cloud Integration Guide

## Overview
This guide covers the implementation of Firebase, Google Cloud Functions, Vision API, and Security Command Center (CSCC) for the PhishLens phishing detection platform.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Frontend (React + Vite)                       │
│              Firebase Authentication (Google Sign-In)            │
└────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                    Express.js API Server                         │
│    ┌──────────────┬──────────────┬──────────────┐               │
│    │ Auth Routes  │ Email Routes │ Admin Routes │               │
│    └──────────────┴──────────────┴──────────────┘               │
└────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                   Firebase Cloud Platform                        │
│  ┌────────────┬────────────┬────────────┬────────────┐          │
│  │ Firebase   │  Firestore │   Cloud    │   Cloud    │          │
│  │   Auth     │  Database  │ Functions  │  Storage   │          │
│  └────────────┴────────────┴────────────┴────────────┘          │
│  ┌────────────┬────────────┬────────────┐                       │
│  │   Vision   │     NLP    │   CSCC     │                       │
│  │    API     │    API     │ Integration│                       │
│  └────────────┴────────────┴────────────┘                       │
└────────────────────────────────────────────────────────────────┘
```

## Components Implemented

### 1. Firebase Authentication with Google Sign-In

**File:** `backend/src/routes/auth-firebase.js`

**Features:**
- Google OAuth 2.0 integration
- User session management with Firebase
- Custom token generation for API access
- User profile management
- Account deletion with data privacy

**Endpoints:**
```
POST   /api/auth/firebase/google-signin      - Sign in with Google
POST   /api/auth/firebase/refresh-token      - Refresh authentication token
POST   /api/auth/firebase/verify-token       - Verify token validity
GET    /api/auth/firebase/user/:uid          - Get user profile
PUT    /api/auth/firebase/user/:uid          - Update user profile
POST   /api/auth/firebase/logout             - Logout and clear session
DELETE /api/auth/firebase/user/:uid          - Delete user account
```

**Key Functions:**
- `signInWithCredential()` - Firebase SDK authentication
- `createCustomToken()` - Generate session tokens
- User data persistence in Firestore

---

### 2. Firestore Database Integration

**File:** `backend/config/firestore.js`

**Collections:**
- `users` - User profiles and preferences
- `emails` - Email analysis results
- `scenarios` - Training scenarios
- `analysisHistory` - User analysis history
- `securityFindings` - CSCC findings
- `trainingProgress` - User training progress
- `settings` - System and user settings

**Database Operations:**
```javascript
// Create/Update user
await createOrUpdateUser(uid, userData)

// Save email analysis
await saveEmailAnalysis(uid, emailData)

// Get analysis history
await getUserAnalysisHistory(uid, limit)

// Update training progress
await updateTrainingProgress(uid, progressData)

// Save security findings
await saveSecurityFinding(uid, findingData)

// Get scenarios
await getScenarios(difficulty)

// Get user statistics
await getUserStats(uid)

// Delete user data (GDPR compliant)
await deleteUserData(uid)
```

---

### 3. Cloud Vision API for Email Analysis

**File:** `backend/src/routes/vision-enhanced.js`

**Features:**
- Email header analysis for phishing indicators
- Logo detection and brand impersonation analysis
- OCR text extraction from email images
- Hidden character detection
- Visual formatting anomaly detection

**Endpoints:**
```
POST /api/google/vision/email-header-analysis     - Analyze email structure
POST /api/google/vision/logo-detection            - Detect logo impersonation
POST /api/google/vision/text-extraction           - Extract text from images
```

**Analysis Capabilities:**
- Unusual spacing patterns
- Zero-width character detection
- Logo similarity assessment
- Brand mention extraction
- Text obfuscation detection
- Language identification

**Risk Levels:** Critical, High, Medium, Low

---

### 4. Cloud Security Command Center (CSCC)

**File:** `backend/src/routes/cscc-enhanced.js`

**Features:**
- Security finding creation and tracking
- Enterprise compliance management (NIST, GDPR, HIPAA, PCI-DSS)
- Findings dashboard with statistics
- Security timeline and audit logs
- Export capabilities (JSON, CSV)

**Endpoints:**
```
POST   /api/google/cscc/create-finding       - Create security finding
GET    /api/google/cscc/findings             - List all findings
GET    /api/google/cscc/finding/:id          - Get finding details
PATCH  /api/google/cscc/finding/:id          - Update finding status
POST   /api/google/cscc/compliance-check     - Run compliance check
GET    /api/google/cscc/dashboard            - Get security dashboard
POST   /api/google/cscc/export               - Export findings
```

**Compliance Frameworks:**
- **NIST**: Account management and access controls
- **GDPR**: Data protection and privacy requirements
- **HIPAA**: Healthcare data security safeguards
- **PCI-DSS**: Payment card data protection

---

### 5. Cloud Functions for Serverless Processing

**File:** `backend/src/cloud-functions.js`

**Functions:**

#### Function 1: Email Analysis Trigger
- Triggered when new email is stored in Firestore
- Runs comprehensive phishing analysis
- Updates risk scores
- Stores results in Firestore

#### Function 2: Daily Risk Report
- Scheduled daily execution
- Generates phishing risk metrics
- Creates daily threat summary
- Triggered by Cloud Scheduler

#### Function 3: Batch Email Analysis
- HTTP-triggered bulk processing
- Processes up to 100+ emails
- Batches requests to respect API limits
- Returns individual analysis results

#### Function 4: Threat Detection
- Identifies emerging phishing patterns
- Monitors high-risk emails
- Flags patterns appearing in 5+ emails
- Updates threat intelligence database

#### Function 5: Training Recommendations
- Analyzes user's weak areas
- Suggests relevant scenarios
- Tracks user progress
- Estimates training time

---

## Deployment Guide

### Prerequisites
```bash
# Google Cloud Project setup
gcloud init
gcloud config set project PROJECT_ID

# Enable required APIs
gcloud services enable \
  firestore.googleapis.com \
  cloudfunctions.googleapis.com \
  vision.googleapis.com \
  cloudsecuritycenter.googleapis.com \
  language.googleapis.com \
  cloudscheduler.googleapis.com
```

### Firebase Setup
```bash
# Initialize Firebase
firebase init

# Deploy Firestore rules
firebase deploy --only firestore:rules

# Deploy Cloud Functions
firebase deploy --only functions
```

### Environment Variables
```env
GOOGLE_CLOUD_PROJECT=your-project-id
GOOGLE_API_KEY=your-api-key
FIREBASE_API_KEY=your-firebase-key
FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
FIREBASE_DATABASE_URL=https://your-project.firebaseio.com
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_STORAGE_BUCKET=your-project.appspot.com
FIREBASE_MESSAGING_SENDER_ID=sender-id
FIREBASE_APP_ID=app-id
CSCC_SOURCE_ID=custom-phishing
APP_URL=https://your-app.com
```

### Integration with Backend
```javascript
// Add to backend/src/index.js
import authFirebaseRouter from './routes/auth-firebase.js';
import visionEnhancedRouter from './routes/vision-enhanced.js';
import csccEnhancedRouter from './routes/cscc-enhanced.js';

app.use('/api/auth/firebase', authFirebaseRouter);
app.use('/api/google/vision', visionEnhancedRouter);
app.use('/api/google/cscc', csccEnhancedRouter);
```

---

## Frontend Integration

### Update AuthContext.jsx
```javascript
import { auth, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

const provider = new GoogleAuthProvider();

// Sign in
const result = await signInWithPopup(auth, provider);
const idToken = await result.user.getIdToken();

// API call
const response = await fetch('/api/auth/firebase/google-signin', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ idToken })
});

// Token management
const token = await auth.currentUser.getIdToken();
```

### Update Login Component
```javascript
import GoogleSignInButton from './GoogleSignInButton';

export default function Login() {
  return (
    <div>
      <h1>PhishLens Login</h1>
      <GoogleSignInButton />
    </div>
  );
}
```

---

## Usage Examples

### Example 1: Analyze Email for Phishing
```bash
curl -X POST http://localhost:5000/api/google/vision/email-header-analysis \
  -H "Content-Type: application/json" \
  -d '{
    "emailText": "Dear customer, please verify your account...",
    "headerText": "From: support@amazon.com"
  }'
```

**Response:**
```json
{
  "success": true,
  "analysis": {
    "headerQuality": "fair",
    "suspiciousFormatting": ["Excessive special character usage"],
    "riskLevel": "medium",
    "recommendations": ["Do not click links - verify domain independently"]
  }
}
```

### Example 2: Create Security Finding
```bash
curl -X POST http://localhost:5000/api/google/cscc/create-finding \
  -H "Content-Type: application/json" \
  -d '{
    "emailId": "email-12345",
    "userId": "user-uid",
    "riskLevel": "high",
    "category": "PHISHING_ATTEMPT",
    "description": "Email impersonates Amazon customer service",
    "affectedEmail": "user@example.com",
    "recommendations": ["Delete email", "Report to admin"]
  }'
```

### Example 3: Get Compliance Status
```bash
curl -X POST http://localhost:5000/api/google/cscc/compliance-check \
  -H "Content-Type: application/json" \
  -d '{
    "frameworks": ["NIST", "GDPR", "HIPAA"]
  }'
```

---

## Firestore Security Rules

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only access their own data
    match /users/{uid} {
      allow read, write: if request.auth.uid == uid;
      
      match /analysisHistory/{document=**} {
        allow read, write: if request.auth.uid == uid;
      }
    }
    
    // Admin access for security findings
    match /securityFindings/{document=**} {
      allow read: if request.auth.token.admin == true;
      allow write: if request.auth.token.admin == true;
    }
    
    // Public scenarios (read-only)
    match /scenarios/{document=**} {
      allow read: if request.auth != null;
    }
  }
}
```

---

## Monitoring & Logging

### Cloud Logging Setup
```bash
gcloud logging sinks create phishlens-sink \
  logging.googleapis.com/projects/PROJECT_ID/logs/phishlens \
  --log-filter='resource.type="cloud_function" OR resource.type="cloud_firestore"'
```

### View Function Logs
```bash
gcloud functions logs read email-analyzer --limit 50
```

---

## Troubleshooting

### Issue: Firestore not initializing
**Solution:** Ensure `FIREBASE_PROJECT_ID` is set correctly and service account has proper permissions

### Issue: Vision API returning 403 errors
**Solution:** Verify Vision API is enabled and API key has correct permissions

### Issue: Cloud Functions timeout
**Solution:** Increase timeout in `firebase.json` to 540 seconds

---

## Migration from MongoDB to Firestore

The `firestore.js` module provides drop-in replacements for MongoDB operations:

```javascript
// Before (MongoDB)
const user = await usersCollection.findOne({ _id });

// After (Firestore)
const user = await getUser(uid);
```

Run migration script:
```bash
node backend/scripts/migrate-mongo-to-firestore.js
```

---

## Performance Metrics

- **Email Analysis**: 2-3 seconds per email (all APIs combined)
- **Logo Detection**: 1-2 seconds per image
- **Compliance Check**: 5-10 seconds for 1000+ findings
- **Firestore Queries**: <100ms for indexed queries

---

## Support & Documentation

- [Firebase Documentation](https://firebase.google.com/docs)
- [Cloud Functions Guide](https://cloud.google.com/functions/docs)
- [Vision API Reference](https://cloud.google.com/vision/docs)
- [CSCC API Docs](https://cloud.google.com/security-command-center/docs)


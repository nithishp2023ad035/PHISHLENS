# Google Cloud Integration Setup Guide

## Prerequisites

1. Google Cloud Account (with billing enabled)
2. Node.js 16+ and npm
3. Google Cloud CLI (gcloud)

## Step 1: Create Google Cloud Project

```bash
# Install Google Cloud CLI
# Download from: https://cloud.google.com/sdk/docs/install

# Create new project
gcloud projects create phishlens-hackathon --name="PhishLens Hackathon"

# Set the project as active
gcloud config set project phishlens-hackathon

# Enable billing
gcloud billing projects link phishlens-hackathon --billing-account=[YOUR_BILLING_ACCOUNT_ID]
```

## Step 2: Enable Required APIs

```bash
# Enable all required Google APIs
gcloud services enable \
  generativelanguage.googleapis.com \
  gmail.googleapis.com \
  language.googleapis.com \
  vision.googleapis.com \
  securitycenter.googleapis.com \
  cloudresourcemanager.googleapis.com \
  firebase.googleapis.com
```

## Step 3: Create Service Account for Server-Side Operations

```bash
# Create service account
gcloud iam service-accounts create phishlens-api --display-name="PhishLens API Service"

# Create key
gcloud iam service-accounts keys create /path/to/service-account-key.json \
  --iam-account=phishlens-api@phishlens-hackathon.iam.gserviceaccount.com

# Grant necessary roles
gcloud projects add-iam-policy-binding phishlens-hackathon \
  --member=serviceAccount:phishlens-api@phishlens-hackathon.iam.gserviceaccount.com \
  --role=roles/aiplatform.user

gcloud projects add-iam-policy-binding phishlens-hackathon \
  --member=serviceAccount:phishlens-api@phishlens-hackathon.iam.gserviceaccount.com \
  --role=roles/gmail.gmail

gcloud projects add-iam-policy-binding phishlens-hackathon \
  --member=serviceAccount:phishlens-api@phishlens-hackathon.iam.gserviceaccount.com \
  --role=roles/language.admin

gcloud projects add-iam-policy-binding phishlens-hackathon \
  --member=serviceAccount:phishlens-api@phishlens-hackathon.iam.gserviceaccount.com \
  --role=roles/vision.admin
```

## Step 4: Create Gemini API Key

```bash
# Create unrestricted API key (for Gemini)
gcloud alpha services api-keys create \
  --display-name="PhishLens Gemini Key"
```

Get the key from Google Cloud Console (APIs & Services > Credentials > API Keys)

## Step 5: Create OAuth 2.0 Credentials for Gmail

1. Go to Google Cloud Console
2. APIs & Services > Credentials > Create Credentials > OAuth 2.0 Client ID
3. Application type: Web Application
4. Authorized JavaScript origins: `http://localhost:5174`, `http://localhost:3000`
5. Authorized redirect URIs: 
   - `http://localhost:4000/api/google/callback`
   - `http://localhost:4000/api/auth/google/callback`
6. Download JSON and save as `google-oauth-credentials.json`

## Step 6: Initialize Firebase

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase in your project
firebase init

# Or use Google Cloud Console to create Firebase project linked to phishlens-hackathon
```

## Environment Variables (.env in backend/)

```env
# Existing variables
MONGODB_URI=mongodb://localhost:27017/phishlens
JWT_SECRET=your-secret-key
PYTHON_BIN=C:/Users/Nithish/AppData/Local/Programs/Python/Python310/python.exe

# Google Cloud
GOOGLE_PROJECT_ID=phishlens-hackathon
GOOGLE_CLOUD_KEYFILE_PATH=./config/service-account-key.json
GEMINI_API_KEY=your-gemini-api-key
GOOGLE_OAUTH_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_OAUTH_CLIENT_SECRET=your-client-secret
GOOGLE_OAUTH_REDIRECT_URI=http://localhost:4000/api/auth/google/callback

# Firebase
FIREBASE_PROJECT_ID=phishlens-hackathon
FIREBASE_PRIVATE_KEY_ID=your-private-key-id
FIREBASE_PRIVATE_KEY=your-private-key
FIREBASE_CLIENT_EMAIL=your-client-email
FIREBASE_CLIENT_ID=your-client-id
FIREBASE_AUTH_URI=https://accounts.google.com/o/oauth2/auth
FIREBASE_TOKEN_URI=https://oauth2.googleapis.com/token
FIREBASE_AUTH_PROVIDER_CERT_URL=https://www.googleapis.com/oauth2/v1/certs

# Gmail OAuth
GMAIL_SCOPES=https://www.googleapis.com/auth/gmail.readonly
```

## File Structure

```
backend/
├── config/
│   ├── google.js           (Google Cloud config)
│   ├── firebase.js         (Firebase config)
│   └── service-account-key.json (Keep secret!)
├── routes/
│   ├── gemini.js           (Gemini API routes)
│   ├── gmail.js            (Gmail API routes)
│   ├── nlp.js              (Natural Language routes)
│   ├── vision.js           (Vision API routes)
│   └── cscc.js             (Security Center routes)
└── middleware/
    └── googleAuth.js       (Google OAuth middleware)
```

## Security Notes

⚠️ **IMPORTANT:**
- Never commit `service-account-key.json` to version control
- Keep `FIREBASE_PRIVATE_KEY` and API keys in `.env` (gitignored)
- Use `.gitignore` to exclude sensitive files
- Rotate API keys regularly
- Use IAM roles principle of least privilege

## Testing APIs

After setup, test each API:

```bash
# Test Gemini
curl -X POST http://localhost:4000/api/google/gemini/analyze \
  -H "Content-Type: application/json" \
  -d '{"emailText": "Urgent: Verify your account..."}'

# Test Gmail fetch
curl -X POST http://localhost:4000/api/google/gmail/fetch \
  -H "Authorization: Bearer [USER_TOKEN]"

# Test Natural Language
curl -X POST http://localhost:4000/api/google/nlp/analyze \
  -H "Content-Type: application/json" \
  -d '{"text": "Suspicious email content"}'

# Test Vision
curl -X POST http://localhost:4000/api/google/vision/analyze \
  -H "Content-Type: application/json" \
  -d '{"imageUrl": "https://example.com/image.png"}'
```

## Troubleshooting

**API not enabled error**: Run `gcloud services enable [API_NAME]`

**Authentication failed**: Check service account has correct roles

**CORS errors**: Update CORS configuration in backend index.js

**Gmail OAuth fails**: Verify redirect URI matches in Google Cloud Console

## Next Steps

1. Install packages: `npm install @google-cloud/language @google-cloud/vision googleapis @google/generative-ai firebase-admin`
2. Create Google Cloud config files
3. Implement API routes
4. Update frontend components
5. Test end-to-end workflows

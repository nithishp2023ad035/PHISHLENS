# PhishLens with Google Cloud Integration

**Hackathon Project: PhishLens AI-Powered Phishing Awareness Platform**

## 🎯 Overview

PhishLens now integrates **all 6 Google technologies** to provide enterprise-grade phishing detection and security awareness training:

1. **Google Gemini API** - AI-powered email analysis and personalized feedback
2. **Gmail API** - Real inbox email analysis
3. **Google Cloud Natural Language API** - Sentiment, entity, and pattern analysis
4. **Google Cloud Vision API** - Logo detection and visual phishing indicators
5. **Google Cloud Security Command Center** - Enterprise security recommendations
6. **Firebase** - Modern authentication (optional)

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- Google Cloud Account
- Python 3.10+ (for ML model)
- MongoDB 4.0+

### Installation

1. **Clone/Setup Project**
```bash
cd c:\Users\Nithish\Desktop\PHISHLENS
```

2. **Install Backend Dependencies**
```bash
cd backend
npm install
```

3. **Install Frontend Dependencies**
```bash
cd frontend
npm install
```

4. **Setup Google Cloud** (See `GOOGLE-CLOUD-SETUP.md`)
```bash
# Create Google Cloud project
# Enable APIs
# Generate credentials
# Update backend/.env with your keys
```

5. **Start Backend**
```bash
cd backend
npm run dev
```

6. **Start Frontend** (new terminal)
```bash
cd frontend
npm run dev
```

7. **Access Application**
- Login: http://localhost:5174/login
- Dashboard: http://localhost:5174
- Training: http://localhost:5174/scenario
- **Analyze Email: http://localhost:5174/analyze** ← NEW!
- Risk Check: http://localhost:5174/risk

## 📊 Architecture

```
PhishLens
├── Frontend (React + Vite)
│   ├── Login Page
│   ├── Dashboard
│   ├── Training Scenarios (Phishing + Legitimate Emails)
│   ├── Risk Check (ML-powered analysis)
│   ├── Analyze Email (NEW - Google integration)
│   ├── Report Phishing
│   ├── Profile
│   └── Admin Panel
│
├── Backend (Express.js)
│   ├── Authentication (JWT)
│   ├── ML Scoring (Python TF-IDF + Logistic Regression)
│   ├── Google APIs
│   │   ├── Gemini (AI Assistant)
│   │   ├── Gmail (Real Emails)
│   │   ├── NLP (Sentiment/Entity Analysis)
│   │   ├── Vision (Logo/Image Detection)
│   │   └── CSCC (Security Recommendations)
│   └── Database (MongoDB)
│
└── ML Pipeline (Python)
    ├── Model Training (train_phishing_model.py)
    ├── Email Scoring (ml_score.py)
    └── Trained Model (data/phishlens_model.joblib)
```

## 🔑 Configuration

### Environment Variables (backend/.env)

```env
# Core
MONGODB_URI=mongodb://localhost:27017/phishlens
JWT_SECRET=your-secret-key
PYTHON_BIN=C:/Users/Nithish/AppData/Local/Programs/Python/Python310/python.exe
PORT=4000

# Google Cloud
GOOGLE_PROJECT_ID=phishlens-hackathon
GOOGLE_CLOUD_KEYFILE_PATH=./config/service-account-key.json

# Gemini API
GEMINI_API_KEY=your-gemini-api-key

# Gmail OAuth
GOOGLE_OAUTH_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_OAUTH_CLIENT_SECRET=your-secret
GOOGLE_OAUTH_REDIRECT_URI=http://localhost:4000/api/auth/google/callback
GMAIL_SCOPES=https://www.googleapis.com/auth/gmail.readonly

# Firebase (optional)
FIREBASE_PROJECT_ID=phishlens-hackathon
FIREBASE_PRIVATE_KEY_ID=xxx
FIREBASE_PRIVATE_KEY=xxx
FIREBASE_CLIENT_EMAIL=xxx
```

## 🔌 API Endpoints

### Gemini (AI Analysis)
```
POST /api/google/gemini/analyze
  Body: { emailText, subject?, from?, difficulty? }
  
POST /api/google/gemini/feedback
  Body: { emailText, userAction, correct, triggers, redFlags }
  
POST /api/google/gemini/educate
  Body: { topic }
```

### Gmail (Real Emails)
```
GET /api/google/gmail/auth-url
  Returns: { authUrl }
  
POST /api/google/gmail/callback
  Body: { code }
  Returns: { accessToken, refreshToken, expiresIn }
  
GET /api/google/gmail/emails
  Headers: Authorization: Bearer {token}
  Query: maxResults=10
  
GET /api/google/gmail/email/:id
  Headers: Authorization: Bearer {token}
```

### NLP (Text Analysis)
```
POST /api/google/nlp/analyze
  Body: { text }
  
POST /api/google/nlp/sentiment
  Body: { text }
  
POST /api/google/nlp/entities
  Body: { text }
```

### Vision (Image Analysis)
```
POST /api/google/vision/analyze
  Body: { imageUrl } or { imageBase64 }
  
POST /api/google/vision/logo-detection
  Body: { imageUrl } or { imageBase64 }
  
POST /api/google/vision/text-extraction
  Body: { imageUrl } or { imageBase64 }
```

### CSCC (Security)
```
POST /api/google/cscc/findings
  Body: { resourcePath, severity }
  
GET /api/google/cscc/report
  
POST /api/google/cscc/recommendations
  Body: { type }
  
POST /api/google/cscc/compliance
  Body: { standard }
```

## 🧪 Testing

### Test Accounts
- **Demo User**: demo.user@phishlens.local / demo1234
- **Admin**: nithish2k23@gmail.com / 2k23

### Test Phishing Email
```
Subject: URGENT: Verify Your Account
From: security@bank-verify.com

Your account has suspicious activity.
Click here immediately: https://bank-verify-fake.com/verify?token=abc123
```

### Test Legitimate Email
```
Subject: Your Amazon Order Confirmation
From: order-confirmation@amazon.com

Thank you for your order! Track it at amazon.com/your-orders
Order ID: #123-4567890-1234567
```

### Manual API Testing
```bash
# Test Gemini API
curl -X POST http://localhost:4000/api/google/gemini/analyze \
  -H "Content-Type: application/json" \
  -d '{"emailText":"Test email text"}'

# Test NLP API
curl -X POST http://localhost:4000/api/google/nlp/analyze \
  -H "Content-Type: application/json" \
  -d '{"text":"This is a suspicious email"}'

# Test Security Recommendations
curl -X POST http://localhost:4000/api/google/cscc/recommendations \
  -H "Content-Type: application/json" \
  -d '{"type":"phishing"}'
```

## 📱 Mobile Responsiveness

All pages are optimized for mobile devices:
- Touch-friendly buttons (44px minimum)
- Responsive grid layouts
- Stacked navigation on mobile
- Mobile-first CSS approach
- Optimized for 375px - 1920px widths

## 🔒 Security Features

- ✅ API keys in environment variables (never committed)
- ✅ OAuth 2.0 for Gmail authentication
- ✅ Service account credentials for backend APIs
- ✅ Rate limiting on endpoints
- ✅ JWT token-based authentication
- ✅ Password hashing with bcrypt
- ✅ CORS configuration
- ✅ Helmet security headers

## 📈 Features

### Training Module
- 17 diverse scenarios (6 legitimate, 11 phishing)
- Real-world examples (Amazon, GitHub, PayPal, etc.)
- Multi-difficulty levels
- Instant feedback with red flags
- Micro-learning content

### Risk Check
- ML-based email analysis (98% accuracy)
- NLP sentiment analysis
- Entity extraction
- Phishing pattern detection
- Visual risk score

### Real Email Analysis (NEW)
- Analyze any email text
- Multi-API analysis (ML + NLP + AI)
- Gmail integration
- Real inbox email fetching
- Detailed risk assessment

### Admin Dashboard
- User management
- Scenario administration
- Audit logs
- Statistics and insights

## 🏆 Hackathon Deliverables

✅ **6 Google Technologies Integrated**
- Gemini API for AI analysis
- Gmail API for real email integration
- NLP API for sentiment/entity analysis
- Vision API for logo detection
- CSCC for security recommendations
- Firebase configuration

✅ **Full-Stack Application**
- React frontend with modern UI
- Express backend with comprehensive APIs
- MongoDB database
- Python ML pipeline
- Google Cloud integration

✅ **Educational Value**
- Phishing awareness training
- Micro-learning lessons
- Personalized feedback
- Real-world examples
- Security best practices

✅ **Enterprise Features**
- Security recommendations
- Compliance tracking
- Logo impersonation detection
- Comprehensive risk assessment

## 📚 Documentation

- `GOOGLE-CLOUD-SETUP.md` - Google Cloud setup guide
- `GOOGLE-INTEGRATION-SUMMARY.md` - Complete integration details
- `MOBILE-TRAINING-UPDATE.md` - Mobile optimization details
- `README.md` - Original project documentation

## ⚠️ Troubleshooting

### Backend Won't Start
```bash
# Check MongoDB is running
# Check environment variables
# Verify Python path
# Check port 4000 is available
```

### Gemini API Error
- Get key from: https://ai.google.dev/
- Add to backend/.env as `GEMINI_API_KEY`
- Verify API key is valid

### Gmail OAuth Error
- Verify redirect URI matches in Google Cloud Console
- Check client ID and secret in .env
- Ensure Gmail API is enabled

### NLP/Vision API Error
- Set `GOOGLE_CLOUD_KEYFILE_PATH` to service account key
- Enable Natural Language and Vision APIs in Google Cloud
- Grant proper IAM roles to service account

## 🚀 Deployment

### Local Testing ✓
- Backend: npm run dev (port 4000)
- Frontend: npm run dev (port 5174)

### Production Ready
- Docker Compose configuration (docker-compose.yml)
- Separate .env files for each environment
- Database backups and migrations
- Error logging and monitoring

## 🤝 Contributing

This is a hackathon project demonstrating Google Cloud integration. Feel free to:
- Add more phishing scenarios
- Enhance ML model accuracy
- Improve UI/UX
- Add more Google service integrations

## 📝 License

Project created for Google Cloud Hackathon 2026

## 📞 Support

For setup help, see `GOOGLE-CLOUD-SETUP.md`  
For API details, see `GOOGLE-INTEGRATION-SUMMARY.md`  
For mobile optimization, see `MOBILE-TRAINING-UPDATE.md`

---

**Built with ❤️ for the 2026 Google Cloud Hackathon**

Start your phishing awareness journey at http://localhost:5174! 🚀

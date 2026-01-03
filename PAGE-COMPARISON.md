# Risk Check vs Report Phish - Feature Comparison

## 🔍 Risk Check Page
**Purpose**: Quick ML-based phishing detection for instant risk assessment

### Features:
- ✅ Simple textarea for email content
- ✅ Fast ML scoring with phishing/safe probabilities
- ✅ Top 5 phishing and safe signals
- ✅ Clean, minimal interface focused on speed
- ✅ Quick scan with "Scan Now" button
- ✅ Results show:
  - Risk percentages with visual progress bars
  - Confidence level badge
  - Top ML feature signals (limited to 5 each)
- ✅ Footer message directing users to Report Phish for detailed analysis

### What's NOT included:
- ❌ No full heuristic analysis
- ❌ No AI assistant panel
- ❌ No incident logging
- ❌ No playbook or rationale
- ❌ No subject/sender fields
- ❌ No domain/URL deep analysis

---

## 📋 Report Phish Page
**Purpose**: Comprehensive incident reporting with full analysis and AI guidance

### Features:
- ✅ Full incident reporting form with:
  - Email subject field
  - Sender (From) field
  - Channel selection (Email/SMS/Teams/Slack)
  - Email content textarea
- ✅ Complete analysis including:
  - ML risk scoring
  - Confidence metrics
  - Deep heuristic analysis with:
    - Red flag categories
    - Detailed indicators
    - Domain and URL analysis
    - Suspicious/typo-squat domain detection
    - Attachment risk assessment
  - Full ML feature breakdown
  - Response playbook
  - Rationale explanation
- ✅ **AI Assistant Panel** integration
- ✅ Incident report number
- ✅ Multiple action buttons:
  - New Report
  - View Audit Log
  - Create Alert

### Visual Design:
- 🎨 Incident report header with report #
- 🎨 Enhanced panels with gradients (warning colors for heuristics, primary for playbook)
- 🎨 Chip-based UI for flags and domains
- 🎨 Organized sections for better readability
- 🎨 Context passed to Assistant Panel for personalized guidance

---

## Key Differences Summary

| Feature | Risk Check | Report Phish |
|---------|-----------|--------------|
| **Speed** | ⚡ Fast | 🔍 Comprehensive |
| **Form Fields** | Text only | Subject + From + Channel + Text |
| **Analysis Depth** | Basic ML | Full ML + Heuristics |
| **AI Assistant** | ❌ No | ✅ Yes |
| **Playbook** | ❌ No | ✅ Yes |
| **Incident Tracking** | ❌ No | ✅ Yes (report #) |
| **Domain Analysis** | ❌ No | ✅ Yes (detailed) |
| **Use Case** | Quick checks | Official incident reports |

---

## User Flow

### Risk Check Flow:
1. User pastes email content
2. Clicks "Scan Now"
3. Gets instant ML risk score
4. Sees top signals only
5. If suspicious, directed to Report Phish

### Report Phish Flow:
1. User fills complete incident form
2. Submits for full analysis
3. Gets comprehensive report with incident #
4. Sees deep heuristic analysis
5. Uses AI assistant for guidance
6. Can create alerts or view audit log

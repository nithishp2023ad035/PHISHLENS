# Performance Optimization Action Plan

## Priority 1: CSS Bundle Optimization (HIGH IMPACT)

### Current State
- CSS file: 180+ KB (unminified, includes new color system)
- Estimated gzipped: 25-30 KB
- Opportunity: Remove unused styles from color system

### Action Items

#### 1A: Audit Current CSS Usage
```bash
# Analyze which color variables are actually used
grep -r "primary-" frontend/src --include="*.jsx" | wc -l
grep -r "success-" frontend/src --include="*.jsx" | wc -l
grep -r "danger-" frontend/src --include="*.jsx" | wc -l
```

**Expected Result:** Identify unused color shade variations to remove

#### 1B: Implement CSS Minification
```bash
# Already enabled in Vite build, verify:
cd frontend && npm run build
# Check dist/assets/*.css size
```

**Expected Result:** Reduce CSS from 180 KB to ~120 KB (unminified source)

#### 1C: Remove Unused Color Shades
Action: Review `frontend/src/index.css` lines 1-150 for unused color variables

```css
/* Current: 10-shade per color (50-900)
   Optimized: 5-shade per color (100-700) */

/* BEFORE (90 lines) */
--primary-50: #f0f9ff;
--primary-100: #e0f2fe;
--primary-200: #bae6fd;
--primary-300: #7dd3fc;
--primary-400: #38bdf8;
--primary-500: #0ea5e9;
--primary-600: #0284c7;
--primary-700: #0369a1;
--primary-800: #075985;
--primary-900: #0c4a6e;

/* AFTER (50 lines) */
--primary-100: #e0f2fe;
--primary-300: #7dd3fc;
--primary-500: #0ea5e9;
--primary-700: #0369a1;
--primary-900: #0c4a6e;
```

**Estimated Savings:** 20-30 KB (25% reduction)

---

## Priority 2: Fix Business Metric Recording (MEDIUM IMPACT)

### Current State
- Metrics endpoint shows 0 scenario attempts
- 0 ML scores recorded
- Missing `recordMetric()` calls in routes

### Action Items

#### 2A: Add Metric Recording to Scenario Route
File: `backend/src/index.js` (line ~880 for scenario submission)

```javascript
app.post('/api/scenarios/submit', authMiddleware, async (req, res) => {
  const { scenarioId, userAnswer, isCorrect } = req.body;
  
  // Existing logic...
  
  // ADD THIS:
  recordMetric('attempt', {
    userId: req.user._id,
    scenarioId,
    correct: isCorrect,
    endpoint: '/api/scenarios/submit'
  });
  
  res.json({ success: true, points });
});
```

#### 2B: Add Metric Recording to ML Scoring
File: `backend/src/index.js` (line ~750 for email scoring)

```javascript
app.post('/api/phish-score', authMiddleware, async (req, res) => {
  const { email } = req.body;
  const score = await scoreEmail(email);
  
  // ADD THIS:
  recordMetric('ml_score', {
    userId: req.user._id,
    score,
    endpoint: '/api/phish-score'
  });
  
  res.json({ score });
});
```

#### 2C: Add Auth Metric Recording
File: `backend/src/index.js` (line ~590 for login route)

```javascript
app.post('/api/auth/login', validate(loginValidation), async (req, res) => {
  try {
    // Existing logic...
    if (user) {
      recordMetric('auth_success', { endpoint: '/api/auth/login' });
      res.json({ token, user });
    }
  } catch (err) {
    recordMetric('auth_failure', { 
      reason: err.message,
      endpoint: '/api/auth/login'
    });
    res.status(401).json({ error: 'Invalid credentials' });
  }
});
```

**Expected Result:** Populate business metrics in `/metrics/json`

---

## Priority 3: NLP Error Handling (MEDIUM IMPACT)

### Current State
- 2 server errors from `/api/google/nlp/sentiment`
- No graceful fallback
- Breaks NLP feature entirely on error

### Action Items

#### 3A: Add Try/Catch Wrapper
File: `backend/src/routes/nlp.js` (all NLP endpoints)

```javascript
router.post('/sentiment', async (req, res) => {
  const { text } = req.body;
  
  try {
    const client = new language.LanguageServiceClient();
    const document = {
      content: text,
      type: 'PLAIN_TEXT',
      language: 'en'
    };
    
    const [result] = await client.analyzeSentiment({ document });
    res.json({ sentiment: result.documentSentiment });
    
  } catch (err) {
    logError('NLP sentiment analysis failed', err);
    
    // FALLBACK RESPONSE:
    res.json({
      sentiment: { score: 0, magnitude: 0 },
      error: 'NLP service unavailable, returning neutral',
      fallback: true
    });
    
    recordMetric('error', {
      errorType: 'NLP_SENTIMENT_FAILED',
      endpoint: '/api/google/nlp/sentiment'
    });
  }
});
```

#### 3B: Add NLP Health Check
File: `backend/src/index.js`

```javascript
app.get('/api/health/nlp', async (req, res) => {
  try {
    const client = new language.LanguageServiceClient();
    // Quick test: analyze empty string (fast)
    await client.analyzeSentiment({ 
      document: { content: '.', type: 'PLAIN_TEXT' }
    });
    res.json({ status: 'healthy' });
  } catch (err) {
    res.status(503).json({ status: 'down', error: err.message });
  }
});
```

**Expected Result:** 0 NLP-related errors; graceful degradation on API failures

---

## Priority 4: Auth Check Optimization (LOW-MEDIUM IMPACT)

### Current State
- 17/41 requests (41.5%) are `/api/auth/me` checks
- Likely due to frequent frontend revalidation
- Many returning 304 (cached)

### Action Items

#### 4A: Review AuthContext Polling
File: `frontend/src/AuthContext.jsx`

```javascript
// FIND: Current polling/check interval
useEffect(() => {
  const checkAuth = async () => {
    const user = await fetchCurrentUser();
    setUser(user);
  };
  
  // ADD: Longer interval (currently likely 5-10s)
  const interval = setInterval(checkAuth, 60000); // 60 seconds
  return () => clearInterval(interval);
}, []);
```

#### 4B: Add Cache Strategy
File: `frontend/src/api.js`

```javascript
// Already has cacheMiddleware() but verify:
export const fetchCurrentUser = () => 
  api.get('/auth/me', {
    headers: { 'Cache-Control': 'max-age=60' }
  });
```

**Expected Result:** Reduce `/api/auth/me` requests from 17 to 5-7 per session

---

## Priority 5: Dependency Analysis (LOW IMPACT)

### Current State
- Backend: 382.67 MB (mostly Google Cloud SDKs)
- Frontend: 98.12 MB (React, Recharts, etc.)
- Estimated 20-30 MB of unused packages

### Investigation

#### 5A: List Unused Dependencies
```bash
cd backend
npm ls --depth=0  # Show all installed
# Check package.json to see which are unused
```

**Likely Candidates for Removal:**
- `googleapis` (if only using Google Cloud NLP)
- `firebase` (if only using auth, use firebase-admin)

#### 5B: Lazy-Load Heavy Modules
```javascript
// Instead of: import { Recharts } from 'recharts'
// Use: Dynamic import when needed
const RechartsDashboard = lazy(() => import('./RechartsDashboard'));
```

**Expected Result:** Reduce initial bundle by ~35 KB

---

## Implementation Timeline

### Week 1 (Immediate)
- [ ] Implement Priority 1: CSS optimization
- [ ] Implement Priority 2: Metric recording
- [ ] Implement Priority 3: NLP error handling

### Week 2
- [ ] Implement Priority 4: Auth optimization
- [ ] Run production build: `npm run build`
- [ ] Test in production environment

### Week 3
- [ ] Monitor performance with real traffic
- [ ] Adjust cache timeouts based on results
- [ ] Document final metrics

---

## Success Criteria

| Metric | Before | After | Target |
|--------|--------|-------|--------|
| **CSS Bundle** | 180 KB | 120 KB | < 100 KB |
| **Avg API Response** | 76 ms | 60 ms | < 50 ms |
| **Auth Check Requests** | 17 per session | 5-7 per session | < 5 |
| **NLP Error Rate** | 4.9% | 0% | < 1% |
| **Build Size (gzipped)** | TBD | < 150 KB | < 120 KB |

---

## Monitoring Commands

### Check Real-Time Metrics
```bash
# Terminal 1: Watch metrics
curl http://localhost:4000/metrics/json | jq '.requests'

# Terminal 2: Watch API responses
curl http://localhost:4000/metrics | grep phishlens_request_duration
```

### Load Testing (After Optimizations)
```bash
# Install k6
brew install k6

# Run load test
k6 run performance-test.js
```

### Bundle Analysis
```bash
cd frontend
npm run build
# Check dist/assets/index-*.js and index-*.css sizes
```

---

## Notes

- All optimizations are **backwards compatible**
- No breaking changes to API contracts
- Estimated total improvement: **30-40% better performance**
- Recommended: Implement in priority order to maximize impact

---

**Last Updated:** January 3, 2026  
**Owner:** Performance Team  
**Status:** Ready for Implementation

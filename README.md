# PhishLens - Phishing Awareness Training Platform

**Enterprise-grade phishing simulation platform** with React frontend, Node/Express backend, MongoDB, and ML-powered risk scoring. Production-ready with Docker deployment, comprehensive monitoring, and enterprise features.

## 🚀 Quick Start

### Docker Deployment (Recommended)

```bash
# Clone repository
git clone <your-repo> phishlens && cd phishlens

# Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env and set MONGODB_URI and JWT_SECRET

# Start all services
docker-compose up -d

# Access application
http://localhost
```

**Default Login:**
- Admin: `nithish2k23@gmail.com` / `2k23`
- Demo: `demo.user@phishlens.local` / `demo1234`

⚠️ Change these credentials immediately!

### Local Development

```bash
# Backend
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

## 📋 Features

### User Training
- **Phishing Scenarios**: 20+ realistic email/SMS simulations across finance, HR, IT, QR codes, vendor fraud
- **Adaptive Difficulty**: System targets weak triggers based on past mistakes
- **Real-time Feedback**: Instant red flag explanations and psychology trigger breakdown
- **Awareness Scoring**: Track progress with dynamic scoring algorithm
- **ML Risk Check**: Paste any email to get phishing probability with explainable AI (top phishing/safe cues)
- **Progress Analytics**: 
  - Score progression timeline
  - Performance by attack type
  - Weekly cohort comparisons
  - Weak trigger identification
  - Org/Team/Global averages
  - Top 10 leaderboard

### Admin Portal
- **Scenario Builder**: WYSIWYG-style editor with tags, difficulty, triggers, red flags, role focus
- **Approval Workflow**: Draft → Pending → Approved/Rejected status flow
- **User Management**: Bulk import with org/team/role assignment
- **Analytics & Exports**: 
  - Org/Team rollup stats
  - Weekly cohort analysis
  - NDJSON exports (audit logs, attempts, users) for SIEM
- **Audit Logging**: Complete activity trail with actor/action/timestamp
- **Integrations**: Webhook test stub (Slack/Teams), SCIM placeholder, email ingest endpoint

### Enterprise Features
- **Security**: Helmet.js, rate limiting (100 req/min), JWT auth, structured logging, request IDs
- **Monitoring**: Prometheus metrics endpoint, health checks, JSON logging
- **Deployment**: Docker multi-stage builds, nginx reverse proxy, MongoDB with health checks
- **API Docs**: Swagger UI at `/api-docs`
- **Testing**: Jest (backend) + Vitest (frontend) with sample tests
- **Error Handling**: React error boundaries, toast notifications, loading states

## 🏗️ Architecture

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐
│   React     │─────▶│ Node/Express │─────▶│  MongoDB    │
│   Frontend  │      │   Backend    │      │  Database   │
│  (nginx)    │◀─────│   (API)      │◀─────│             │
└─────────────┘      └──────────────┘      └─────────────┘
      │                     │                      
      │                     ▼                      
      │              ┌─────────────┐              
      │              │  Python ML  │              
      │              │   Scoring   │              
      └──────────────┴─────────────┘              
```

### Services (Docker)
| Service | Port | Description |
|---------|------|-------------|
| frontend | 80 | React SPA + nginx reverse proxy |
| backend | 4000 | Express API with JWT auth |
| mongodb | 27017 | MongoDB 7 (internal only) |

## 🔧 Configuration

### Environment Variables

See [backend/.env.example](backend/.env.example) for all options.

**Required:**
```bash
MONGODB_URI=mongodb://mongodb:27017/phishlens
JWT_SECRET=<64-char-hex-string>  # Generate with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
PORT=4000
```

**Optional:**
```bash
NODE_ENV=production
CORS_ORIGIN=https://yourdomain.com
RATE_LIMIT_MAX_REQUESTS=100
RATE_LIMIT_WINDOW_MS=60000
```

## 📊 Monitoring

### Metrics Endpoint

Prometheus-style metrics at `/metrics`:
```bash
curl http://localhost:4000/metrics
```

JSON metrics at `/metrics/json`:
```bash
curl http://localhost:4000/metrics/json
```

**Available Metrics:**
- Request counts (total, by status, by endpoint)
- Request duration (avg, p95)
- Business metrics (attempts, ML scores, auth events)
- Error counts by type
- Memory/uptime

### Logging

Structured JSON logs with request IDs:
```bash
docker-compose logs backend | jq .
docker-compose logs backend | jq 'select(.level=="error")'
```

### Health Checks

```bash
# Backend health + DB connectivity
curl http://localhost:4000/health

# All services status
docker-compose ps
```

## 📚 API Documentation

Interactive Swagger UI: **http://localhost:4000/api-docs**

### Key Endpoints

**Auth:**
- `POST /auth/register` - Create user account
- `POST /auth/login` - Get JWT token
- `GET /auth/me` - Get current user

**Training:**
- `GET /scenarios` - List scenarios
- `GET /scenarios/random` - Get adaptive scenario
- `POST /attempts` - Submit training attempt
- `GET /stats` - User analytics
- `GET /stats/leaderboard` - Top performers

**Admin:**
- `POST /admin/scenarios` - Create scenario
- `POST /admin/scenarios/:id/approve` - Approve scenario
- `GET /admin/audit-logs` - Audit trail
- `POST /admin/users/import` - Bulk import users

**ML:**
- `POST /ml/score` - Score email for phishing risk

## 🧪 Testing

```bash
# Backend tests (Jest)
cd backend
npm install
npm test

# Frontend tests (Vitest + React Testing Library)
cd frontend
npm install
npm test

# Run tests in Docker
docker-compose run backend npm test
docker-compose run frontend npm test
```

## 🔒 Security

### Production Checklist

- [ ] Change default credentials
- [ ] Set strong JWT_SECRET (64+ chars)
- [ ] Enable HTTPS with valid certificates
- [ ] Restrict CORS to specific domain
- [ ] Enable MongoDB authentication
- [ ] Set up regular database backups
- [ ] Configure firewall (allow 80/443 only)
- [ ] Review rate limits for traffic
- [ ] Enable error tracking (Sentry)
- [ ] Monitor audit logs
- [ ] Keep dependencies updated

### Hardening

See [DEPLOYMENT.md](DEPLOYMENT.md) for:
- HTTPS/SSL setup with nginx
- MongoDB authentication
- Rate limiting configuration
- Backup procedures
- Scaling strategies

## 📖 Documentation

- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Production deployment guide
- **[API Docs](http://localhost:4000/api-docs)** - Interactive Swagger UI
- **[.env.example](backend/.env.example)** - Environment configuration reference

## 🛠️ Development

### Project Structure

```
phishlens/
├── backend/
│   ├── src/
│   │   ├── index.js       # Main API server
│   │   ├── auth.js        # JWT utilities
│   │   ├── ml.js          # ML scoring integration
│   │   ├── scenarios.js   # Scenario templates
│   │   ├── swagger.js     # API documentation
│   │   └── metrics.js     # Prometheus metrics
│   ├── __tests__/         # Jest tests
│   ├── Dockerfile         # Production image
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/         # Dashboard, Scenario, Admin, RiskCheck
│   │   ├── components/    # Toast, ErrorBoundary, LoadingSpinner
│   │   ├── App.jsx        # Main app with routing
│   │   └── AuthContext.jsx
│   ├── src/test/          # Vitest tests
│   ├── Dockerfile         # Production nginx image
│   ├── nginx.conf         # Reverse proxy config
│   └── package.json
├── data/
│   └── phishlens_model.joblib  # ML model
├── ml_score.py            # Python ML scorer
├── docker-compose.yml     # Multi-service orchestration
└── DEPLOYMENT.md          # Production guide
```

### Adding Features

1. **New Scenario**: Edit `backend/src/scenarios.js`
2. **New Metric**: Use `recordMetric()` in `backend/src/index.js`
3. **New UI Component**: Add to `frontend/src/components/`
4. **New API Endpoint**: Add to `backend/src/index.js` + update `swagger.js`

## 🐛 Troubleshooting

### Backend won't start
```bash
# Check environment variables
docker-compose exec backend env | grep MONGODB

# Verify MongoDB connection
docker-compose logs mongodb
```

### Frontend shows API errors
```bash
# Check backend health
curl http://localhost:4000/health

# Verify nginx proxy
docker-compose exec frontend cat /etc/nginx/conf.d/default.conf
```

### Test failures
```bash
# Install dependencies
cd backend && npm install
cd frontend && npm install

# Check for errors
npm test -- --verbose
```

## 💻 Tech Stack

**Frontend:**
- React 18 + Vite 5
- React Router 6
- Recharts (data visualization)
- Axios (HTTP client)
- Testing: Vitest + React Testing Library

**Backend:**
- Node.js 22 + Express 4
- JWT authentication (jsonwebtoken + bcrypt)
- Security: helmet.js, express-rate-limit
- MongoDB driver 6.3
- Structured JSON logging
- Testing: Jest 29

**Machine Learning:**
- Python 3.10+ (scikit-learn, pandas, joblib)
- TF-IDF vectorization
- Logistic Regression classifier
- Explainable AI (feature weights)

**Deployment:**
- Docker multi-stage builds
- docker-compose orchestration
- nginx reverse proxy
- MongoDB 7 with health checks

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

MIT License - see LICENSE file for details

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)
- **Documentation**: See [DEPLOYMENT.md](DEPLOYMENT.md)
- **API Reference**: http://localhost:4000/api-docs

---

**Built with ❤️ for better cybersecurity awareness**

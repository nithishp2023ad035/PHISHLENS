# 🚀 PhishLens Launch Guide

## Pre-Flight Check ✈️

Before deploying to production, verify these items:

### 1. Code Quality ✅
- [x] All core features implemented
- [x] Backend tests passing (5/5)
- [x] Frontend components complete
- [x] No critical errors in codebase
- [x] Documentation complete

### 2. Dependencies Installed ✅
```bash
cd backend && npm install   # ✅ Done (387 packages)
cd frontend && npm install  # ✅ Done (311 packages)
```

### 3. Configuration Files ✅
- [x] backend/.env.example (reference)
- [x] docker-compose.yml (orchestration)
- [x] Dockerfiles (backend + frontend)
- [x] nginx.conf (reverse proxy)
- [x] jest.config.js (backend tests)
- [x] vite.config.js (frontend build + tests)

## Launch Sequence 🚀

### Step 1: Security Setup (CRITICAL)

```bash
# Generate a strong JWT secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Create production .env
cd backend
cp .env.example .env
```

**Edit backend/.env:**
```bash
MONGODB_URI=mongodb://mongodb:27017/phishlens
JWT_SECRET=<paste-your-64-char-secret-here>
PORT=4000
NODE_ENV=production
CORS_ORIGIN=*  # Change to your domain in production!
```

### Step 2: Deploy with Docker

```bash
# Ensure you're in the project root
cd c:\Users\Nithish\Desktop\PHISHLENS

# Build images
docker-compose build

# Start services
docker-compose up -d

# Verify all services are healthy
docker-compose ps
```

**Expected output:**
```
NAME                IMAGE                 STATUS
phishlens-backend   phishlens-backend     Up (healthy)
phishlens-frontend  phishlens-frontend    Up (healthy)
phishlens-mongodb   mongo:7              Up (healthy)
```

### Step 3: Verify Deployment

```bash
# Check health endpoint
curl http://localhost:4000/health
# Should return: {"status":"ok","timestamp":"...","uptime":...}

# Check frontend
curl http://localhost
# Should return: HTML with "PhishLens" in title

# Check API docs
curl http://localhost:4000/api-docs
# Should return: Swagger UI HTML

# View logs
docker-compose logs -f
```

### Step 4: First Login

1. **Open browser**: http://localhost
2. **Login with admin**:
   - Email: `nithish2k23@gmail.com`
   - Password: `2k23`
3. **Immediately change credentials**:
   - Go to admin panel
   - Update email/password
   - Or create new admin and delete default

### Step 5: Verify Features

**Test checklist:**
- [ ] Login/register works
- [ ] Dashboard shows (empty initially)
- [ ] Scenario training page loads
- [ ] Click "Get Next Scenario" - should load a phishing email
- [ ] Submit action (reported/clicked/ignored)
- [ ] Dashboard updates with new stats
- [ ] Admin panel accessible (for admin users)
- [ ] Scenario builder works
- [ ] Risk Check (ML scoring) works
- [ ] Leaderboard displays

### Step 6: Monitoring Setup (Recommended)

**Access monitoring endpoints:**
- Metrics: http://localhost:4000/metrics
- JSON metrics: http://localhost:4000/metrics/json
- API docs: http://localhost:4000/api-docs

**View structured logs:**
```bash
# All logs
docker-compose logs backend

# Errors only
docker-compose logs backend | findstr "error"

# Request logs with duration
docker-compose logs backend | findstr "request"
```

## Alternative: Local Development

If Docker isn't available, run locally:

### Backend

```bash
# Install MongoDB locally or use MongoDB Atlas
# Update .env with your MONGODB_URI

cd backend
npm install
npm run dev
```

**Terminal output should show:**
```
Server started on port 4000
MongoDB connected
Admin user ensured: nithish2k23@gmail.com
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

**Terminal output should show:**
```
VITE v5.0.10  ready in XXX ms
➜  Local:   http://localhost:5173/
```

**Open http://localhost:5173 in browser**

## Troubleshooting 🔧

### Backend won't start

**Check environment:**
```bash
docker-compose exec backend env | findstr MONGODB
```

**Check MongoDB:**
```bash
docker-compose logs mongodb
docker-compose exec mongodb mongosh phishlens --eval "db.stats()"
```

**Check for port conflicts:**
```bash
netstat -ano | findstr :4000
# If something is on 4000, change PORT in .env
```

### Frontend shows 404/API errors

**Verify nginx config:**
```bash
docker-compose exec frontend cat /etc/nginx/conf.d/default.conf
```

**Check backend health:**
```bash
curl http://localhost:4000/health
```

**Check browser console:**
- Open DevTools (F12)
- Look for CORS errors
- Verify API calls going to /api/*

### MongoDB connection errors

**Check MongoDB is running:**
```bash
docker-compose ps mongodb
# Should be "Up (healthy)"
```

**Check connection string:**
```bash
# In backend/.env, ensure:
MONGODB_URI=mongodb://mongodb:27017/phishlens
# NOT mongodb://localhost (inside Docker, use service name)
```

### Docker issues

**Reset everything:**
```bash
docker-compose down -v  # ⚠️ Deletes data!
docker-compose up -d
```

**Check Docker daemon:**
```powershell
docker ps
# If error, ensure Docker Desktop is running
```

## Testing 🧪

### Run Backend Tests

```bash
cd backend
npm test
```

**Expected output:**
```
PASS  __tests__/auth.test.js
  Auth utilities
    ✓ hashPassword creates valid hash
    ✓ comparePassword validates correctly
    ✓ generateToken creates valid JWT
    ✓ verifyToken decodes valid token
    ✓ verifyToken rejects invalid token

Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

### Run Frontend Tests

```bash
cd frontend
npm test
```

## Production Hardening 🔒

Before going live, complete these steps:

### Security

1. **Change admin credentials** (see Step 4 above)
2. **Set strong JWT_SECRET** (64+ chars, see Step 1)
3. **Enable HTTPS**:
   - Get SSL certificate (Let's Encrypt, Cloudflare, etc.)
   - Configure nginx with SSL
   - Or deploy behind reverse proxy (Cloudflare, AWS ALB)
4. **Restrict CORS**:
   ```bash
   # backend/.env
   CORS_ORIGIN=https://yourdomain.com
   ```
5. **Enable MongoDB authentication**:
   ```yaml
   # docker-compose.yml
   services:
     mongodb:
       environment:
         - MONGO_INITDB_ROOT_USERNAME=admin
         - MONGO_INITDB_ROOT_PASSWORD=<strong-password>
   ```
6. **Configure firewall**:
   - Allow only 80 (HTTP) and 443 (HTTPS)
   - Block all other incoming ports

### Monitoring

1. **Set up Prometheus**:
   - Point to http://your-server:4000/metrics
   - Create dashboards for request rate, duration, errors
2. **Configure Sentry**:
   - Add SENTRY_DSN to backend/.env
   - Install @sentry/node in backend
3. **Log aggregation**:
   - Forward Docker logs to ELK/Loki/CloudWatch
   - Set up alerts for errors

### Backups

```bash
# Schedule daily backups (cron job)
0 2 * * * docker-compose exec mongodb mongodump --out=/data/backup/$(date +\%Y\%m\%d)

# Backup Docker volumes
docker run --rm -v phishlens_mongodb-data:/data -v $(pwd)/backups:/backup busybox tar czf /backup/mongodb-$(date +\%Y\%m\%d).tar.gz /data
```

## Success Criteria ✅

Your deployment is successful when:

- [ ] All 3 Docker services show "Up (healthy)"
- [ ] http://localhost loads the login page
- [ ] Admin can login and access dashboard
- [ ] Users can complete training scenarios
- [ ] Dashboard shows updated stats after attempts
- [ ] Admin can create/approve scenarios
- [ ] Risk Check ML scoring works
- [ ] No errors in logs: `docker-compose logs | findstr "ERROR"`
- [ ] Metrics endpoint returns data: http://localhost:4000/metrics
- [ ] API docs accessible: http://localhost:4000/api-docs

## What's Next?

1. **Week 1**: Monitor usage, fix any issues, gather feedback
2. **Week 2**: Add more scenarios, tune ML model, improve UX
3. **Month 1**: Implement integrations (SMTP, SSO, webhooks)
4. **Ongoing**: Scale infrastructure, add features, optimize performance

## Resources

- **Full Documentation**: [README.md](README.md)
- **Deployment Guide**: [DEPLOYMENT.md](DEPLOYMENT.md)
- **Checklist**: [PRODUCTION-CHECKLIST.md](PRODUCTION-CHECKLIST.md)
- **Summary**: [IMPLEMENTATION-SUMMARY.md](IMPLEMENTATION-SUMMARY.md)
- **API Reference**: http://localhost:4000/api-docs
- **Metrics**: http://localhost:4000/metrics

## Need Help?

Check logs first:
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs backend
docker-compose logs frontend
docker-compose logs mongodb

# Errors only
docker-compose logs | findstr "error"
```

Review documentation:
- See [DEPLOYMENT.md](DEPLOYMENT.md) troubleshooting section
- Check [PRODUCTION-CHECKLIST.md](PRODUCTION-CHECKLIST.md) for missing steps

---

**Good luck with your launch! 🚀🎉**

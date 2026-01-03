# PhishLens Deployment Guide

## Quick Start with Docker

### Prerequisites
- Docker 24+ and Docker Compose 2.0+
- 2GB RAM minimum, 4GB recommended
- 10GB disk space

### Production Deployment

1. **Clone and configure:**
```bash
git clone <your-repo-url> phishlens
cd phishlens
```

2. **Create environment file:**
```bash
# backend/.env
MONGODB_URI=mongodb://mongodb:27017/phishlens
JWT_SECRET=<generate-strong-secret-here>
PORT=4000
NODE_ENV=production
```

Generate a secure JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

3. **Build and start services:**
```bash
docker-compose up -d
```

4. **Verify deployment:**
```bash
# Check all services are healthy
docker-compose ps

# View logs
docker-compose logs -f

# Access the application
http://localhost
```

## Services

| Service  | Port | Health Check |
|----------|------|--------------|
| Frontend | 80   | http://localhost/  |
| Backend  | 4000 | http://localhost:4000/health |
| MongoDB  | 27017| Internal only |

## Default Accounts

After first startup, these accounts are auto-created:

**Admin Account:**
- Email: `nithish2k23@gmail.com`
- Password: `2k23`

**Demo User:**
- Email: `demo.user@phishlens.local`
- Password: `demo1234`

⚠️ **Change these credentials immediately in production!**

## Configuration

### Environment Variables

**Backend (.env):**
```bash
# Required
MONGODB_URI=mongodb://mongodb:27017/phishlens
JWT_SECRET=<64-char-hex-string>
PORT=4000

# Optional
NODE_ENV=production
CORS_ORIGIN=https://yourdomain.com
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100
```

### HTTPS/SSL Setup

For production, run behind a reverse proxy (nginx/Traefik) with SSL:

**Example nginx config:**
```nginx
server {
    listen 443 ssl http2;
    server_name phishlens.yourdomain.com;
    
    ssl_certificate /etc/ssl/certs/phishlens.crt;
    ssl_certificate_key /etc/ssl/private/phishlens.key;
    
    location / {
        proxy_pass http://localhost:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Database Backups

**Backup MongoDB:**
```bash
docker-compose exec mongodb mongodump --out=/data/backup
docker cp phishlens_mongodb_1:/data/backup ./backup
```

**Restore:**
```bash
docker cp ./backup phishlens_mongodb_1:/data/backup
docker-compose exec mongodb mongorestore /data/backup
```

### Scaling

**Horizontal scaling (multiple backend instances):**
```yaml
# docker-compose.override.yml
services:
  backend:
    deploy:
      replicas: 3
    environment:
      - MONGODB_URI=mongodb://mongodb:27017/phishlens?replicaSet=rs0
```

## Monitoring

### Health Checks

All services include health checks:
- Frontend: nginx status
- Backend: `/health` endpoint with DB connectivity
- MongoDB: mongosh ping

### Logs

**Structured JSON logging:**
```bash
# View backend logs
docker-compose logs backend | jq .

# Filter errors
docker-compose logs backend | jq 'select(.level=="error")'

# Monitor request latency
docker-compose logs backend | jq 'select(.msg=="request") | {url, durationMs, status}'
```

### Metrics Export

Backend exposes metrics for SIEM integration:

```bash
# Export audit logs (NDJSON)
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:4000/admin/exports/audit-logs > audit-logs.ndjson

# Export user attempts
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:4000/admin/exports/attempts > attempts.ndjson
```

### Prometheus + Grafana Stack (docker-compose)

The default compose file now ships optional monitoring services:

- Prometheus at http://localhost:9090 scraping backend /metrics
- Grafana at http://localhost:3000 (admin/changeme by default — set `GRAFANA_ADMIN_USER` / `GRAFANA_ADMIN_PASSWORD`)

**Start with monitoring enabled:**
```bash
docker-compose up -d prometheus grafana
```

**Prometheus config:** `prometheus.yml` (scrapes backend at `backend:4000/metrics`).

**Secure in production:**
- Override Grafana admin creds via env vars
- Restrict ports 9090/3000 to trusted networks (firewall / security groups)
- Optionally add basic auth / reverse proxy in front of these services

## API Documentation

Access Swagger UI at: `http://localhost:4000/api-docs`

## Testing

**Backend tests:**
```bash
cd backend
npm install
npm test
```

**Frontend tests:**
```bash
cd frontend
npm install
npm test
```

## Troubleshooting

### Backend won't start
```bash
# Check environment variables
docker-compose exec backend env | grep MONGODB_URI

# Check MongoDB connection
docker-compose exec backend node -e "
const {MongoClient} = require('mongodb');
new MongoClient('mongodb://mongodb:27017').connect()
  .then(() => console.log('OK'))
  .catch(e => console.error(e));
"
```

### Frontend shows API errors
```bash
# Verify backend is running
curl http://localhost:4000/health

# Check nginx proxy config
docker-compose exec frontend cat /etc/nginx/conf.d/default.conf
```

### Database issues
```bash
# Check MongoDB status
docker-compose exec mongodb mongosh --eval "db.serverStatus()"

# View collections
docker-compose exec mongodb mongosh phishlens --eval "show collections"
```

## Security Hardening

### Production Checklist

- [ ] Change default admin credentials
- [ ] Set strong JWT_SECRET (64+ chars)
- [ ] Enable HTTPS with valid certificates
- [ ] Restrict CORS_ORIGIN to your domain
- [ ] Set up firewall rules (allow 80/443 only)
- [ ] Enable MongoDB authentication
- [ ] Regular database backups
- [ ] Update rate limiting for your traffic
- [ ] Review audit logs regularly
- [ ] Keep Docker images updated

### MongoDB Authentication

```yaml
# docker-compose.yml
services:
  mongodb:
    environment:
      - MONGO_INITDB_ROOT_USERNAME=admin
      - MONGO_INITDB_ROOT_PASSWORD=<strong-password>
```

Update backend MONGODB_URI:
```
mongodb://admin:<strong-password>@mongodb:27017/phishlens?authSource=admin
```

### Rate Limiting

Adjust in backend/.env:
```bash
RATE_LIMIT_MAX_REQUESTS=50  # Stricter for production
RATE_LIMIT_WINDOW_MS=60000   # 1 minute window
```

## Maintenance

### Update Application

```bash
# Pull latest changes
git pull

# Rebuild and restart
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### View Resource Usage

```bash
docker stats
```

### Clean Up

```bash
# Remove old images
docker image prune -a

# Full cleanup (WARNING: deletes volumes)
docker-compose down -v
```

## Support

- Documentation: `/api-docs`
- Health Status: `/health`
- Logs: `docker-compose logs -f`

For issues, check audit logs:
```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:4000/admin/audit-logs | jq .
```

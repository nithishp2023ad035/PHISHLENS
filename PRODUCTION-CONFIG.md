# PhishLens Production Configuration

Use this to harden a production deployment. Apply changes in the root of the repo (no extra folders).

## 1) Backend .env (required)
Create `backend/.env` from `.env.example` and set:

```
MONGODB_URI=mongodb://mongodb:27017/phishlens              # or Atlas URI
JWT_SECRET=<64-char-hex>                                   # required
PORT=4000
NODE_ENV=production
CORS_ORIGIN=https://your.domain                             # comma-separated if multiple
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100
PYTHON_BIN=python3                                          # or full path
# Optional assistant and alerts
LLM_PROVIDER=                                               # e.g., openai | anthropic (leave blank to disable)
LLM_API_KEY=                                                # leave blank to disable
WEBHOOK_SLACK_URL=                                          # leave blank to disable
WEBHOOK_TEAMS_URL=                                          # leave blank to disable
```

## 2) Docker secrets and overrides (recommended)
Create `docker-compose.override.yml` (not committed) to keep secrets out of the main compose:

```yaml
services:
  backend:
    environment:
      JWT_SECRET: ${JWT_SECRET}
      MONGODB_URI: ${MONGODB_URI}
      CORS_ORIGIN: ${CORS_ORIGIN}
    # If Mongo uses auth:
    # MONGODB_URI: mongodb://user:pass@mongodb:27017/phishlens?authSource=admin

  grafana:
    environment:
      GF_SECURITY_ADMIN_USER: ${GRAFANA_ADMIN_USER:-admin}
      GF_SECURITY_ADMIN_PASSWORD: ${GRAFANA_ADMIN_PASSWORD:-changeme}
```

Set the variables in a `.env` file alongside `docker-compose.yml` (docker-compose automatically reads it):

```
JWT_SECRET=<64-char-hex>
MONGODB_URI=mongodb://mongodb:27017/phishlens
CORS_ORIGIN=https://your.domain
GRAFANA_ADMIN_USER=admin
GRAFANA_ADMIN_PASSWORD=<strong-password>
```

## 3) TLS / reverse proxy
Terminate TLS in front of the stack (nginx/traefik/cloud LB). Point the proxy to:
- Frontend: `frontend:80`
- Backend: `backend:4000`

Forward headers: `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`.

## 4) Database hardening
- Enable Mongo auth and use a dedicated app user.
- Restrict MongoDB to internal network only.
- Schedule backups: `docker-compose exec mongodb mongodump --out=/data/backup`.

## 5) Auth hardening
- Change default admin password immediately (seeded admin: nithish2k23@gmail.com / 2k23).
- Enforce strong passwords and rotate JWT secret if leaked.

## 6) CORS & rate limiting
- Set `CORS_ORIGIN` to your allowed domains (no `*` in production).
- Tune `RATE_LIMIT_MAX_REQUESTS` / `RATE_LIMIT_WINDOW_MS` per load profile.

## 7) Monitoring
- Metrics endpoint: `backend:4000/metrics` (Prometheus format), JSON at `/metrics/json`.
- Prometheus service (port 9090) uses `prometheus.yml` to scrape backend.
- Grafana service (port 3000) ships with local storage; change admin credentials.
- Protect ports 9090/3000 via firewall/security groups.

## 8) Logging
- Backend logs structured JSON; route docker logs to your aggregator (ELK/Loki/CloudWatch).
- Include request IDs (`req.id`) in downstream logs for correlation.

## 9) Health checks
- Backend: `/health` (includes DB ping).
- Frontend: root `/` (nginx).
- MongoDB: `mongosh` ping already configured in compose.

## 10) Smoke test after deploy
- `curl http://localhost:4000/health` returns `{"status":"ok"...}`
- `curl http://localhost:4000/api-docs` returns Swagger HTML
- Login via frontend, load a scenario, submit attempt, verify dashboard updates.

## 11) Optional hardening
- Add WAF/rate limits at the edge.
- Configure Sentry (frontend/back): DSN via env and error middleware.
- Force HTTPS redirects at the proxy.
- Enable Mongo TLS if using managed DB.

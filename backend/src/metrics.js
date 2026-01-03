import express from 'express';

const router = express.Router();

// Prometheus-style metrics
let metrics = {
  requestsTotal: 0,
  requestsByStatus: {},
  requestsByEndpoint: {},
  requestDurationMs: [],
  scenarioAttemptsTotal: 0,
  mlScoresTotal: 0,
  authSuccessTotal: 0,
  authFailureTotal: 0,
  errors: {
    total: 0,
    byType: {}
  }
};

export function recordMetric(type, data) {
  switch (type) {
    case 'request':
      metrics.requestsTotal++;
      metrics.requestsByStatus[data.status] = (metrics.requestsByStatus[data.status] || 0) + 1;
      metrics.requestsByEndpoint[data.endpoint] = (metrics.requestsByEndpoint[data.endpoint] || 0) + 1;
      metrics.requestDurationMs.push(data.duration);
      // Keep last 1000 durations
      if (metrics.requestDurationMs.length > 1000) {
        metrics.requestDurationMs.shift();
      }
      break;
    case 'attempt':
      metrics.scenarioAttemptsTotal++;
      break;
    case 'ml_score':
      metrics.mlScoresTotal++;
      break;
    case 'auth_success':
      metrics.authSuccessTotal++;
      break;
    case 'auth_failure':
      metrics.authFailureTotal++;
      break;
    case 'error':
      metrics.errors.total++;
      metrics.errors.byType[data.errorType] = (metrics.errors.byType[data.errorType] || 0) + 1;
      break;
  }
}

// Metrics endpoint (Prometheus format)
router.get('/metrics', (_req, res) => {
  const avgDuration = metrics.requestDurationMs.length
    ? metrics.requestDurationMs.reduce((a, b) => a + b, 0) / metrics.requestDurationMs.length
    : 0;

  const p95Duration = metrics.requestDurationMs.length
    ? metrics.requestDurationMs.sort((a, b) => a - b)[Math.floor(metrics.requestDurationMs.length * 0.95)]
    : 0;

  let output = '';
  
  // Request metrics
  output += `# HELP phishlens_requests_total Total number of HTTP requests\n`;
  output += `# TYPE phishlens_requests_total counter\n`;
  output += `phishlens_requests_total ${metrics.requestsTotal}\n\n`;

  output += `# HELP phishlens_requests_by_status Requests by HTTP status code\n`;
  output += `# TYPE phishlens_requests_by_status counter\n`;
  Object.entries(metrics.requestsByStatus).forEach(([status, count]) => {
    output += `phishlens_requests_by_status{status="${status}"} ${count}\n`;
  });
  output += '\n';

  output += `# HELP phishlens_request_duration_ms Request duration in milliseconds\n`;
  output += `# TYPE phishlens_request_duration_ms summary\n`;
  output += `phishlens_request_duration_ms{quantile="0.5"} ${avgDuration.toFixed(2)}\n`;
  output += `phishlens_request_duration_ms{quantile="0.95"} ${p95Duration.toFixed(2)}\n\n`;

  // Business metrics
  output += `# HELP phishlens_scenario_attempts_total Total scenario training attempts\n`;
  output += `# TYPE phishlens_scenario_attempts_total counter\n`;
  output += `phishlens_scenario_attempts_total ${metrics.scenarioAttemptsTotal}\n\n`;

  output += `# HELP phishlens_ml_scores_total Total ML risk assessments\n`;
  output += `# TYPE phishlens_ml_scores_total counter\n`;
  output += `phishlens_ml_scores_total ${metrics.mlScoresTotal}\n\n`;

  output += `# HELP phishlens_auth_success_total Successful authentication attempts\n`;
  output += `# TYPE phishlens_auth_success_total counter\n`;
  output += `phishlens_auth_success_total ${metrics.authSuccessTotal}\n\n`;

  output += `# HELP phishlens_auth_failure_total Failed authentication attempts\n`;
  output += `# TYPE phishlens_auth_failure_total counter\n`;
  output += `phishlens_auth_failure_total ${metrics.authFailureTotal}\n\n`;

  // Error metrics
  output += `# HELP phishlens_errors_total Total number of errors\n`;
  output += `# TYPE phishlens_errors_total counter\n`;
  output += `phishlens_errors_total ${metrics.errors.total}\n\n`;

  res.set('Content-Type', 'text/plain');
  res.send(output);
});

// JSON metrics for dashboards
router.get('/metrics/json', (_req, res) => {
  const avgDuration = metrics.requestDurationMs.length
    ? metrics.requestDurationMs.reduce((a, b) => a + b, 0) / metrics.requestDurationMs.length
    : 0;

  res.json({
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    requests: {
      total: metrics.requestsTotal,
      byStatus: metrics.requestsByStatus,
      byEndpoint: metrics.requestsByEndpoint,
      avgDurationMs: avgDuration.toFixed(2)
    },
    business: {
      scenarioAttempts: metrics.scenarioAttemptsTotal,
      mlScores: metrics.mlScoresTotal,
      authSuccess: metrics.authSuccessTotal,
      authFailure: metrics.authFailureTotal
    },
    errors: metrics.errors
  });
});

export default router;

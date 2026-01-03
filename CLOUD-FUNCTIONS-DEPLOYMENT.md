# Cloud Functions Deployment & Configuration Guide

## Overview
PhishLens uses Google Cloud Functions for serverless email analysis, threat detection, and compliance reporting. Functions are triggered by Firestore events, HTTP requests, and Cloud Scheduler.

## Functions Summary

| Function | Trigger | Runtime | Purpose |
|----------|---------|---------|---------|
| Email Analyzer | Firestore Create | 120s | Analyze email on upload |
| Daily Risk Report | Cloud Scheduler | 300s | Generate daily metrics |
| Batch Analysis | HTTP | 300s | Bulk email processing |
| Threat Detector | Cloud Scheduler | 240s | Detect emerging patterns |
| Training Recommender | HTTP | 120s | Suggest training |

## Prerequisites

```bash
# Install Google Cloud SDK
curl https://sdk.cloud.google.com | bash
exec -l $SHELL

# Authenticate
gcloud auth login
gcloud config set project PROJECT_ID

# Install Node.js dependencies
npm install --save-dev @google-cloud/functions-framework
npm install firebase-admin @google-cloud/language @google/generative-ai
```

## Function 1: Email Analyzer (Firestore Trigger)

### Configuration
```json
{
  "name": "analyzeEmailOnCreate",
  "runtime": "nodejs18",
  "entryPoint": "analyzeEmailOnCreate",
  "eventTrigger": {
    "eventType": "google.firestore.document.create",
    "resource": "projects/{PROJECT_ID}/databases/(default)/documents/emails/{documentId}"
  },
  "environmentVariables": {
    "GOOGLE_API_KEY": "your-api-key",
    "GCLOUD_PROJECT": "your-project-id"
  },
  "serviceAccountEmail": "your-cloud-function-sa@YOUR_PROJECT_ID.iam.gserviceaccount.com",
  "timeout": "120s",
  "memory": "256MB"
}
```

### Deployment
```bash
gcloud functions deploy analyzeEmailOnCreate \
  --runtime nodejs18 \
  --trigger-resource projects/PROJECT_ID/databases/\(default\)/documents/emails/{documentId} \
  --trigger-event google.firestore.document.create \
  --entry-point analyzeEmailOnCreate \
  --source ./backend/src \
  --env-vars-file=.env.yaml
```

### Test Function
```bash
gcloud functions call analyzeEmailOnCreate \
  --data '{"emails/{docId}": {"value": {"fields": {"content": {"stringValue": "Verify your account..."}}}}}'
```

---

## Function 2: Daily Risk Report (Scheduled)

### Cloud Scheduler Configuration
```bash
gcloud scheduler jobs create app-engine daily-risk-report \
  --schedule="0 9 * * *" \
  --http-method=POST \
  --uri="https://REGION-PROJECT_ID.cloudfunctions.net/generateDailyReport" \
  --oidc-service-account-email="your-cloud-function-sa@PROJECT_ID.iam.gserviceaccount.com" \
  --oidc-token-audience="https://REGION-PROJECT_ID.cloudfunctions.net/generateDailyReport"
```

### Deployment
```bash
gcloud functions deploy generateDailyReport \
  --runtime nodejs18 \
  --trigger-http \
  --entry-point generateDailyReport \
  --source ./backend/src \
  --allow-unauthenticated \
  --timeout=300s \
  --memory=512MB
```

### View Scheduled Executions
```bash
gcloud scheduler jobs describe daily-risk-report
gcloud scheduler jobs run daily-risk-report --location=us-central1
```

---

## Function 3: Batch Email Analysis (HTTP)

### Deployment
```bash
gcloud functions deploy batchAnalyzeEmails \
  --runtime nodejs18 \
  --trigger-http \
  --entry-point batchAnalyzeEmails \
  --source ./backend/src \
  --allow-unauthenticated \
  --timeout=300s \
  --memory=1GB
```

### Request Example
```bash
curl -X POST \
  https://REGION-PROJECT_ID.cloudfunctions.net/batchAnalyzeEmails \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-uid",
    "batchId": "batch-123",
    "emails": [
      {
        "sender": "attacker@fake-bank.com",
        "subject": "Urgent: Verify Account",
        "content": "Click here to verify..."
      }
    ]
  }'
```

### Response
```json
{
  "success": true,
  "totalProcessed": 1,
  "results": [
    {
      "emailId": "email-abc123",
      "sender": "attacker@fake-bank.com",
      "riskScore": 0.92,
      "status": "analyzed"
    }
  ],
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## Function 4: Threat Detector (Scheduled)

### Cloud Scheduler Setup
```bash
gcloud scheduler jobs create app-engine threat-detector \
  --schedule="0 */6 * * *" \
  --http-method=POST \
  --uri="https://REGION-PROJECT_ID.cloudfunctions.net/detectEmergingThreats" \
  --oidc-service-account-email="your-cloud-function-sa@PROJECT_ID.iam.gserviceaccount.com"
```

### Deployment
```bash
gcloud functions deploy detectEmergingThreats \
  --runtime nodejs18 \
  --trigger-http \
  --entry-point detectEmergingThreats \
  --source ./backend/src \
  --allow-unauthenticated \
  --timeout=240s \
  --memory=512MB
```

### Output Example
```json
{
  "success": true,
  "emergingThreats": [
    {
      "pattern": "urgency_verify",
      "occurrences": 12,
      "severity": "critical"
    },
    {
      "pattern": "request_click here",
      "occurrences": 8,
      "severity": "high"
    }
  ]
}
```

---

## Function 5: Training Recommender (HTTP)

### Deployment
```bash
gcloud functions deploy generateTrainingRecommendations \
  --runtime nodejs18 \
  --trigger-http \
  --entry-point generateTrainingRecommendations \
  --source ./backend/src \
  --allow-unauthenticated \
  --timeout=120s \
  --memory=256MB
```

### API Usage
```bash
curl -X POST \
  https://REGION-PROJECT_ID.cloudfunctions.net/generateTrainingRecommendations \
  -H "Content-Type: application/json" \
  -d '{"userId": "user-uid"}'
```

### Response
```json
{
  "success": true,
  "weakAreas": {
    "focusAreas": ["urgent-language", "domain-spoofing", "image-based"],
    "recommendedLevels": ["beginner", "intermediate"]
  },
  "recommendations": {
    "focusAreas": ["urgent-language", "domain-spoofing"],
    "trainingScenarios": [
      {
        "id": "scenario-1",
        "title": "Urgent Bank Transfer",
        "difficulty": "beginner",
        "category": "urgent-language"
      }
    ],
    "estimatedTimeMinutes": 10
  }
}
```

---

## Advanced Configuration

### Environment Variables (.env.yaml)
```yaml
GOOGLE_API_KEY: "your-api-key"
GCLOUD_PROJECT: "your-project-id"
GEMINI_MODEL: "gemini-1.5-pro"
NLPAPI_LANGUAGE: "en"
LOG_LEVEL: "info"
BATCH_SIZE: "5"
MAX_EMAIL_SIZE: "5242880"
```

### Increase Resources
```bash
# Scale memory and timeout for CPU-intensive functions
gcloud functions deploy analyzeEmailOnCreate \
  --memory 1GB \
  --timeout 300s \
  --max-instances 100
```

### Add Custom Service Account
```bash
# Create service account
gcloud iam service-accounts create phishlens-functions \
  --display-name="PhishLens Cloud Functions"

# Grant permissions
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:phishlens-functions@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/firestore.editor"

gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:phishlens-functions@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/cloudfunctions.developer"
```

---

## Monitoring & Logging

### View Function Logs
```bash
gcloud functions logs read analyzeEmailOnCreate --limit 50

# Real-time logs
gcloud functions logs read analyzeEmailOnCreate --follow
```

### Set up Cloud Monitoring
```bash
# View function metrics
gcloud monitoring dashboards create \
  --config-from-file=monitoring-dashboard.yaml

# Create alert for failures
gcloud alpha monitoring policies create \
  --notification-channels=CHANNEL_ID \
  --display-name="Cloud Function Failures" \
  --condition='resource.type="cloud_function" AND metric.type="cloudfunctions.googleapis.com/function_execution_count" AND metric.labels.status="error"'
```

### Performance Metrics to Track
```bash
# Execution time
gcloud monitoring time-series list \
  --filter='metric.type="cloudfunctions.googleapis.com/function_execution_times"'

# Memory usage
gcloud monitoring time-series list \
  --filter='metric.type="cloudfunctions.googleapis.com/function_execution_memory"'

# Error rate
gcloud monitoring time-series list \
  --filter='metric.type="cloudfunctions.googleapis.com/function_execution_count" AND metric.labels.status="error"'
```

---

## Cost Optimization

### Request Rates
- **Function Executions**: Billed per invocation (2M free per month)
- **Compute Time**: Billed per GB-second (400,000 free per month)
- **Network Egress**: Billed per GB ($0.12/GB after free tier)

### Optimization Tips
1. **Use Firestore Triggers**: More efficient than HTTP polling
2. **Batch Processing**: Process 5-10 emails per function call
3. **Caching**: Store results in Firestore to avoid re-analysis
4. **Conditional Execution**: Skip analysis for low-risk patterns
5. **Regional Placement**: Deploy functions in same region as Firestore

### Example Cost Calculation
```
Monthly Usage:
- 100,000 email analyses × 2 seconds = 200,000 GB-seconds
- Cost: 200,000 / 400,000 = 0.5 (within free tier)
- Firestore writes: 100,000 × 2 documents = 200,000 writes
- Cost: 200,000 / 50,000 = 4 write operations (free for first 50k)

Total: FREE (within free tier)
```

---

## Troubleshooting

### Function Timeout
**Error:** `Deadline exceeded before function could complete`
**Solution:** Increase timeout in deployment
```bash
gcloud functions deploy analyzeEmailOnCreate --timeout=300s
```

### Missing Permissions
**Error:** `Permission denied on Firestore`
**Solution:** Grant proper IAM role
```bash
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:phishlens-functions@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/datastore.user"
```

### API Quota Exceeded
**Error:** `RESOURCE_EXHAUSTED: Quota exceeded`
**Solution:** Implement backoff strategy or increase quota
```bash
gcloud compute project-info describe --project=PROJECT_ID
```

### Memory Issues
**Error:** `Process exited with code 1`
**Solution:** Increase function memory
```bash
gcloud functions deploy batchAnalyzeEmails --memory 1GB
```

---

## Best Practices

1. **Use Firestore Triggers** for real-time analysis
2. **Implement Idempotency** to handle retries safely
3. **Add Request Validation** at function entry
4. **Use Structured Logging** for debugging
5. **Set Appropriate Timeouts** based on workload
6. **Monitor Error Rates** with alerts
7. **Implement Circuit Breakers** for API calls
8. **Cache Results** to reduce API calls

---

## Next Steps

1. Deploy all 5 functions
2. Set up Cloud Scheduler jobs
3. Configure monitoring and alerts
4. Run load tests on batch processing
5. Monitor first week of production usage
6. Optimize based on metrics


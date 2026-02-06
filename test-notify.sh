#!/bin/bash
# test-notify.sh - Test the notify endpoint to post deploy buttons to ClickUp Chat
# This sends a build notification with all three deploy environment buttons

set -e

# Load environment variables
if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
fi

API_URL="${DEPLOY_BASE_URL}"

echo "📬 Sending test notification to ClickUp Chat"
echo "=============================================="
echo "API URL: $API_URL"
echo "Repo: refuelMobileDashboard"
echo ""

NOTIFY_RESULT=$(curl -s -X POST "$API_URL/notify" \
  -H "Content-Type: application/json" \
  -d '{
    "repo": "refuelMobileDashboard",
    "env": "staging",
    "status": "pass",
    "build_url": "https://app.circleci.com/pipelines/github/RefuelMobile/refuelMobileDashboard"
  }')

echo "Response: $NOTIFY_RESULT"
echo ""

if [[ "$NOTIFY_RESULT" == *"\"ok\":true"* ]]; then
  echo "✅ Notification sent successfully!"
  echo ""
  echo "Check your ClickUp Chat - you should see a message with:"
  echo "  🚀 Deploy to staging"
  echo "  🚀 Deploy to preprod"
  echo "  🚀 Deploy to prod"
else
  echo "❌ Notification failed"
fi

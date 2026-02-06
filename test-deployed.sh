#!/bin/bash
# test-deployed.sh - Test the deployed ClickUp Deploy Button endpoints
# Tests both /deploy and /notify endpoints using refuelMobileDashboard

set -e

# Load environment variables
if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
fi

API_URL="${DEPLOY_BASE_URL}"
TOKEN="${DEPLOY_SECRET}"

echo "🧪 Testing ClickUp Deploy Button API"
echo "======================================"
echo "API URL: $API_URL"
echo ""

# Test 1: Root endpoint
echo "📍 Test 1: Root endpoint"
echo "--------------------------"
curl -s "$API_URL/" | grep -oE '<h1>[^<]+</h1>' | head -1
echo ""

# Test 2: Deploy endpoint - Staging
echo "📍 Test 2: 🚀 Deploy to staging"
echo "--------------------------------"
DEPLOY_RESULT=$(curl -s "$API_URL/deploy?repo=refuelMobileDashboard&env=staging&token=$TOKEN" | grep -oE '<h1>[^<]+</h1>' | head -1)
echo "$DEPLOY_RESULT"
if [[ "$DEPLOY_RESULT" == *"Deploy Triggered"* ]]; then
  echo "✅ Deploy to staging PASSED"
else
  echo "❌ Deploy to staging FAILED"
fi
echo ""

# Test 3: Deploy endpoint - Preprod
echo "📍 Test 3: 🚀 Deploy to preprod"
echo "--------------------------------"
DEPLOY_RESULT=$(curl -s "$API_URL/deploy?repo=refuelMobileDashboard&env=preprod&token=$TOKEN" | grep -oE '<h1>[^<]+</h1>' | head -1)
echo "$DEPLOY_RESULT"
if [[ "$DEPLOY_RESULT" == *"Deploy Triggered"* ]]; then
  echo "✅ Deploy to preprod PASSED"
else
  echo "❌ Deploy to preprod FAILED"
fi
echo ""

# Test 4: Deploy endpoint - Production
echo "📍 Test 4: 🚀 Deploy to prod"
echo "-----------------------------"
DEPLOY_RESULT=$(curl -s "$API_URL/deploy?repo=refuelMobileDashboard&env=prod&token=$TOKEN" | grep -oE '<h1>[^<]+</h1>' | head -1)
echo "$DEPLOY_RESULT"
if [[ "$DEPLOY_RESULT" == *"Deploy Triggered"* ]]; then
  echo "✅ Deploy to prod PASSED"
else
  echo "❌ Deploy to prod FAILED"
fi
echo ""

# Test 5: Notify endpoint (post to ClickUp Chat)
echo "📍 Test 5: Notify endpoint (post to ClickUp Chat)"
echo "----------------------------------------------------"
NOTIFY_RESULT=$(curl -s -X POST "$API_URL/notify" \
  -H "Content-Type: application/json" \
  -d '{
    "repo": "refuelMobileDashboard",
    "env": "staging",
    "status": "pass",
    "build_url": "https://app.circleci.com/pipelines/github/RefuelMobile/refuelMobileDashboard"
  }')
echo "$NOTIFY_RESULT"
if [[ "$NOTIFY_RESULT" == *"\"ok\":true"* ]]; then
  echo "✅ Notify test PASSED"
else
  echo "❌ Notify test FAILED"
fi
echo ""

echo "======================================"
echo "🏁 Tests complete!"

#!/bin/bash
# deploy.sh - Deploy ClickUp Deploy Button Lambda to AWS

set -e

LAMBDA_NAME="clickup-deploy-handler"
ZIP_FILE="clickup-deploy-handler.zip"

# Load environment variables from .env file
if [ -f .env ]; then
  echo "📄 Loading environment variables from .env..."
  export $(grep -v '^#' .env | xargs)
else
  echo "⚠️  No .env file found. Skipping environment variable loading."
fi

echo "📦 Installing dependencies..."
npm install --production

echo "📦 Creating deployment package..."
rm -f $ZIP_FILE
zip -r $ZIP_FILE index.mjs config.mjs package.json node_modules/

# Check if Lambda exists
echo "� Checking if Lambda function exists..."
if aws lambda get-function --function-name $LAMBDA_NAME 2>/dev/null; then
  echo "🚀 Updating existing Lambda: $LAMBDA_NAME..."
  aws lambda update-function-code \
    --function-name $LAMBDA_NAME \
    --zip-file fileb://$ZIP_FILE
else
  echo "🆕 Creating new Lambda function: $LAMBDA_NAME..."
  
  if [ -z "$LAMBDA_ROLE_ARN" ]; then
    echo "❌ Error: LAMBDA_ROLE_ARN is required to create a new Lambda."
    echo "   Add LAMBDA_ROLE_ARN=arn:aws:iam::ACCOUNT:role/YOUR_ROLE to your .env file"
    exit 1
  fi
  
  aws lambda create-function \
    --function-name $LAMBDA_NAME \
    --runtime nodejs20.x \
    --handler index.handler \
    --role "$LAMBDA_ROLE_ARN" \
    --zip-file fileb://$ZIP_FILE \
    --timeout 30
fi

# Update Lambda environment variables if .env exists
if [ -f .env ]; then
  echo "🔧 Updating Lambda environment variables..."
  aws lambda update-function-configuration \
    --function-name $LAMBDA_NAME \
    --environment "Variables={CIRCLE_CI_API_TOKEN=${CIRCLE_CI_API_TOKEN},CLICKUP_API_TOKEN=${CLICKUP_API_TOKEN},DEPLOY_BASE_URL=${DEPLOY_BASE_URL},DEPLOY_SECRET=${DEPLOY_SECRET},jlabs_circleci_org=${jlabs_circleci_org},section_circleci_org=${section_circleci_org},refuel_circleci_org=${refuel_circleci_org}}"
fi

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📝 ClickUp channel IDs are configured in config.mjs"



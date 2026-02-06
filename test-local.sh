#!/bin/bash
# test-local.sh - Test the Lambda locally

# Test /deploy endpoint simulation
echo "Testing deploy endpoint..."
echo ""

# You can test the handler by creating a mock event
node -e "
import('./index.mjs').then(async (module) => {
  // Mock deploy event
  const deployEvent = {
    path: '/deploy',
    httpMethod: 'GET',
    queryStringParameters: {
      repo: 'gpc-partner-portal',
      env: 'staging'
    }
  };
  
  console.log('=== Testing /deploy ===');
  console.log('Request:', JSON.stringify(deployEvent.queryStringParameters, null, 2));
  console.log('');
  
  // Note: This will fail without proper env vars, but shows the flow
  try {
    const result = await module.handler(deployEvent, {});
    console.log('Status:', result.statusCode);
    // Don't print full HTML, just check it worked
    if (result.body.includes('Deploy')) {
      console.log('Response: HTML page generated ✓');
    }
  } catch (err) {
    console.log('Error (expected without env vars):', err.message);
  }
  
  console.log('');
  console.log('=== Testing /notify ===');
  
  // Mock notify event
  const notifyEvent = {
    path: '/notify',
    httpMethod: 'POST',
    body: JSON.stringify({
      repo: 'gpc-partner-portal',
      env: 'staging',
      status: 'pass',
      build_url: 'https://circleci.com/test'
    })
  };
  
  console.log('Request:', JSON.parse(notifyEvent.body));
  console.log('');
  
  try {
    const result = await module.handler(notifyEvent, {});
    console.log('Status:', result.statusCode);
    console.log('Response:', result.body);
  } catch (err) {
    console.log('Error (expected without env vars):', err.message);
  }
});
"

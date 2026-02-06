// index.mjs - ClickUp Deploy Button Handler
// Lambda: clickup-deploy-handler
// 
// Endpoints:
// - GET/POST /deploy   - Handle deploy link clicks, trigger CircleCI
// - POST /notify       - Receive notifications from CircleCI, post to ClickUp Chat

import axios from "axios";
import { ORG_MAPPING, PROJECT_CONFIG, ENV_TO_BRANCH, normalizeEnv } from './config.mjs';

// ============================================
// CONFIGURATION
// ============================================

const CIRCLECI_TOKEN = process.env.CIRCLE_CI_API_TOKEN || '';
const CLICKUP_API_TOKEN = process.env.CLICKUP_API_TOKEN || '';
const DEPLOY_BASE_URL = process.env.DEPLOY_BASE_URL || '';
const DEPLOY_SECRET = process.env.DEPLOY_SECRET || ''; // Simple token to prevent random triggers
const VCS = "gh";

// ============================================
// CORS HEADERS
// ============================================

const CORS_HEADERS = {
  'Content-Type': 'text/html',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type'
};

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type'
};

// ============================================
// HTML RESPONSE HELPERS
// ============================================

function htmlResponse(statusCode, title, message, isSuccess = true) {
  const color = isSuccess ? '#10B981' : '#EF4444';
  const icon = isSuccess ? '✅' : '❌';
  
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
    }
    .container {
      text-align: center;
      padding: 3rem;
      background: rgba(255,255,255,0.05);
      border-radius: 16px;
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.1);
      max-width: 500px;
    }
    .icon { font-size: 4rem; margin-bottom: 1rem; }
    h1 { 
      color: ${color}; 
      margin-bottom: 1rem;
      font-size: 1.75rem;
    }
    p { 
      color: #94a3b8; 
      line-height: 1.6;
      margin-bottom: 0.5rem;
    }
    .details {
      margin-top: 1.5rem;
      padding: 1rem;
      background: rgba(0,0,0,0.2);
      border-radius: 8px;
      text-align: left;
    }
    .details p { font-size: 0.9rem; }
    .label { color: #64748b; }
    .value { color: #e2e8f0; font-weight: 500; }
    .close-hint {
      margin-top: 2rem;
      font-size: 0.85rem;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">${icon}</div>
    <h1>${title}</h1>
    ${message}
    <p class="close-hint">You can close this tab now.</p>
  </div>
</body>
</html>
  `.trim();

  return {
    statusCode,
    headers: CORS_HEADERS,
    body: html
  };
}

// ============================================
// TRIGGER CIRCLECI PIPELINE
// ============================================

async function triggerPipeline(repo, branch, params = {}) {
  const projectConfig = PROJECT_CONFIG[repo];
  
  if (!projectConfig) {
    throw new Error(`Unknown project: ${repo}`);
  }

  const circleciRepo = projectConfig.repo;
  
  if (!projectConfig.org) {
    throw new Error(`Project '${repo}' has no organization configured.`);
  }
  
  const org = ORG_MAPPING[projectConfig.org];
  if (!org) {
    throw new Error(`Organization '${projectConfig.org}' not configured.`);
  }
  
  const url = `https://circleci.com/api/v2/project/${VCS}/${org}/${circleciRepo}/pipeline`;

  console.log('Triggering pipeline:', { url, org, branch, params });

  const response = await axios.post(
    url,
    { 
      branch, 
      parameters: params 
    },
    {
      headers: {
        "Circle-Token": CIRCLECI_TOKEN,
        "Content-Type": "application/json"
      }
    }
  );

  console.log("Pipeline triggered:", response.data.id);
  return response.data;
}

// ============================================
// HANDLE DEPLOY REQUEST
// ============================================

async function handleDeploy(event) {
  try {
    // Parse query parameters
    const queryParams = event.queryStringParameters || {};
    const { repo, env, token, run_copy } = queryParams;

    console.log('Deploy request:', { repo, env, hasToken: !!token });

    // Validate required parameters
    if (!repo || !env) {
      return htmlResponse(400, 'Missing Parameters', 
        '<p>Both <span class="value">repo</span> and <span class="value">env</span> are required.</p>',
        false
      );
    }

    // Validate deploy token (simple security measure)
    if (DEPLOY_SECRET && token !== DEPLOY_SECRET) {
      return htmlResponse(401, 'Unauthorized',
        '<p>Invalid or missing deploy token.</p>',
        false
      );
    }

    // Validate project exists
    if (!PROJECT_CONFIG[repo]) {
      return htmlResponse(400, 'Unknown Project',
        `<p>Project <span class="value">${repo}</span> is not configured.</p>`,
        false
      );
    }

    // Normalize environment and get branch
    const normalizedEnv = normalizeEnv(env);
    const branch = ENV_TO_BRANCH[normalizedEnv] || env;

    // Build pipeline parameters
    const pipelineParams = {};
    if (run_copy === 'true') {
      pipelineParams.run_copy = true;
    }

    // Trigger the pipeline
    const result = await triggerPipeline(repo, branch, pipelineParams);

    const detailsHtml = `
      <p>The deployment pipeline has been triggered successfully.</p>
      <div class="details">
        <p><span class="label">Project:</span> <span class="value">${repo}</span></p>
        <p><span class="label">Environment:</span> <span class="value">${env}</span></p>
        <p><span class="label">Branch:</span> <span class="value">${branch}</span></p>
        <p><span class="label">Pipeline:</span> <span class="value">#${result.number}</span></p>
      </div>
    `;

    return htmlResponse(200, 'Deploy Triggered!', detailsHtml, true);

  } catch (err) {
    console.error('Deploy error:', err);
    
    const errorMessage = err.response?.data?.message || err.message;
    return htmlResponse(500, 'Deploy Failed',
      `<p>${errorMessage}</p>`,
      false
    );
  }
}

// ============================================
// POST NOTIFICATION TO CLICKUP CHAT
// ============================================

const CLICKUP_WORKSPACE_ID = process.env.CLICKUP_WORKSPACE_ID || '';

async function postToClickUp(channelId, content) {
  // ClickUp Chat API v3 requires workspace_id
  const url = `https://api.clickup.com/api/v3/workspaces/${CLICKUP_WORKSPACE_ID}/chat/channels/${channelId}/messages`;
  
  console.log('Posting to ClickUp:', { url, channelId });
  
  const response = await axios.post(
    url,
    { 
      content,
      content_format: 'text/md'
    },
    {
      headers: {
        'Authorization': CLICKUP_API_TOKEN,
        'Content-Type': 'application/json'
      }
    }
  );

  return response.data;
}

// ============================================
// HANDLE NOTIFY REQUEST (from CircleCI)
// ============================================

async function handleNotify(event) {
  try {
    let body;

    if (event.isBase64Encoded) {
      body = JSON.parse(Buffer.from(event.body, 'base64').toString('utf-8'));
    } else if (typeof event.body === 'string') {
      body = JSON.parse(event.body);
    } else {
      body = event.body || {};
    }

    console.log('Notify payload:', body);

    const {
      repo,
      env,
      status = 'pass',
      web_url,
      build_url,
      branch,
      channel: channelOverride
    } = body;

    if (!repo || !env) {
      return {
        statusCode: 400,
        headers: JSON_HEADERS,
        body: JSON.stringify({ error: 'Missing required fields: repo, env' })
      };
    }

    // Get channel ID from config or override
    const projectConfig = PROJECT_CONFIG[repo];
    const channelId = channelOverride || projectConfig?.clickupChannel;
    
    if (!channelId) {
      return {
        statusCode: 400,
        headers: JSON_HEADERS,
        body: JSON.stringify({ error: `No ClickUp channel configured for repo: ${repo}` })
      };
    }

    const isSuccess = status === 'pass';
    const normalizedEnv = normalizeEnv(env);
    const displayBranch = branch || ENV_TO_BRANCH[normalizedEnv] || env;

    // Build deploy link
    const deployParams = new URLSearchParams({
        repo,
      env,
        ...(DEPLOY_SECRET && { token: DEPLOY_SECRET })
      });
    const deployLink = `${DEPLOY_BASE_URL}/deploy?${deployParams.toString()}`;

    // Build ClickUp message (markdown format)
    let message;
    
    if (isSuccess) {
      message = `## 🎉 Build Successful!

**Project:** ${repo}
**Environment:** ${env}
**Branch:** ${displayBranch}
${web_url ? `**Preview:** ${web_url}` : ''}

---

[🚀 **Deploy to ${env}**](${deployLink})

${build_url ? `[View Build](${build_url})` : ''}`;
    } else {
      message = `## ❌ Build Failed

**Project:** ${repo}
**Environment:** ${env}
**Branch:** ${displayBranch}

Please check the build logs.

${build_url ? `[View Build](${build_url})` : ''}`;
    }

    // Post to ClickUp
    const result = await postToClickUp(channelId, message);

    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ok: true,
        messageId: result.id,
        channel: channelId
      })
    };

  } catch (err) {
    console.error('Notify error:', err.response?.data || err);
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: err.message })
    };
  }
}

// ============================================
// LAMBDA HANDLER
// ============================================

export const handler = async (event, context) => {
  console.log('Received event:', JSON.stringify(event, null, 2));

  // Handle OPTIONS (preflight)
  if (event.httpMethod === 'OPTIONS' || event.requestContext?.http?.method === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: ''
    };
  }

  const path = event.path || event.rawPath || '';
  const method = event.httpMethod || event.requestContext?.http?.method || 'GET';

  // Route requests
  if (path.includes('/deploy')) {
    return handleDeploy(event);
  }
  
  if (path.includes('/notify')) {
    return handleNotify(event);
  }

  // Default: show usage info
  return htmlResponse(200, 'ClickUp Deploy Button',
    `<p>Available endpoints:</p>
    <div class="details">
      <p><span class="label">GET</span> <span class="value">/deploy?repo=X&env=Y</span></p>
      <p><span class="label">POST</span> <span class="value">/notify</span></p>
    </div>`,
    true
  );
};

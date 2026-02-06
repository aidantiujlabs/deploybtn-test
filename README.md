# ClickUp Deploy Button

Lambda function that enables deploy buttons in ClickUp Chat by providing clickable links that trigger CircleCI deployments.

## How It Works

```
┌─────────────────┐     ┌──────────────────────┐     ┌─────────────────┐
│   CircleCI      │────▶│     /notify          │────▶│   ClickUp Chat  │
│ (Build Success) │     │ (Post message)       │     │  (Deploy Link)  │
└─────────────────┘     └──────────────────────┘     └─────────────────┘
                                                              │
                                                              ▼
┌─────────────────┐     ┌──────────────────────┐     ┌─────────────────┐
│   CircleCI      │◀────│     /deploy          │◀────│  User Clicks    │
│   Pipeline      │     │ (Trigger pipeline)   │     │  Deploy Link    │
└─────────────────┘     └──────────────────────┘     └─────────────────┘
```

## Endpoints

### `GET /deploy`

Triggers a CircleCI deployment when clicked.

**Query Parameters:**
| Parameter | Required | Description |
|-----------|----------|-------------|
| `repo` | Yes | Repository name (e.g., `gpc-partner-portal`) |
| `env` | Yes | Environment (e.g., `staging`, `production`) |
| `token` | If DEPLOY_SECRET set | Security token |
| `run_copy` | No | Set to `true` for copy operations |

**Example:**
```
https://your-api.com/deploy?repo=gpc-partner-portal&env=staging&token=xxx
```

### `POST /notify`

Posts a deployment notification to ClickUp Chat with a deploy button link.

**Request Body:**
```json
{
  "repo": "gpc-partner-portal",
  "env": "staging",
  "status": "pass",
  "build_url": "https://circleci.com/...",
  "web_url": "https://staging.example.com",
  "branch": "staging",
  "channel": "optional-channel-override"
}
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `CIRCLE_CI_API_TOKEN` | CircleCI personal API token |
| `CLICKUP_API_TOKEN` | ClickUp personal API token |
| `DEPLOY_BASE_URL` | Base URL of this Lambda (API Gateway URL) |
| `DEPLOY_SECRET` | Optional security token for deploy links |
| `jlabs_circleci_org` | CircleCI org name for jlabs-tech-team |
| `section_circleci_org` | CircleCI org name for section-l |
| `refuel_circleci_org` | CircleCI org name for refuel |

> **Note:** ClickUp channel IDs are hardcoded in `config.mjs`. Edit that file directly to add/update channel IDs.

## Deployment

1. Create the Lambda function in AWS:
   ```bash
   aws lambda create-function \
     --function-name clickup-deploy-handler \
     --runtime nodejs20.x \
     --handler index.handler \
     --role arn:aws:iam::YOUR_ACCOUNT:role/lambda-execution-role \
     --timeout 30
   ```

2. Set up API Gateway with routes:
   - `GET /deploy` → clickup-deploy-handler
   - `POST /notify` → clickup-deploy-handler

3. Deploy the code:
   ```bash
   chmod +x deploy.sh
   ./deploy.sh
   ```

4. Configure environment variables in AWS Lambda console.

## CircleCI Integration

Add to your `.circleci/config.yml`:

```yaml
- run:
    name: Post Deploy Button to ClickUp
    command: |
      curl -s -X POST "${CLICKUP_DEPLOY_URL}/notify" \
        -H "Content-Type: application/json" \
        -d "{
          \"repo\": \"${CIRCLE_PROJECT_REPONAME}\",
          \"env\": \"${PROJ_ENVIRONMENT}\",
          \"status\": \"pass\",
          \"build_url\": \"${CIRCLE_BUILD_URL}\"
        }"
```

## Adding New Projects

Edit `config.mjs` to add projects:

```javascript
// In PROJECT_CONFIG:
"your-new-project": {
  repo: "your-new-project",           // CircleCI repo name
  defaultBranch: "develop",           // Default branch
  clickupChannel: "abc123-456789",    // ClickUp channel ID
  org: "jlabs-tech-team"              // Organization key (must exist in ORG_MAPPING)
}
```

Then redeploy: `./deploy.sh`

---

## Adding New Organizations

1. Add to `ORG_MAPPING` in `config.mjs`:
   ```javascript
   export const ORG_MAPPING = {
     'jlabs-tech-team': process.env.jlabs_circleci_org,
     'your-new-org': process.env.your_new_org_circleci  // Add this
   };
   ```

2. Add to `.env`:
   ```bash
   your_new_org_circleci=YourCircleCIOrgName
   ```

3. Redeploy with `./deploy.sh`

---

## Finding ClickUp Channel IDs

1. Open ClickUp Chat in your browser
2. Navigate to the channel you want
3. The URL will look like: `https://app.clickup.com/3640866/v/dc/abc123-456789`
4. The channel ID is the last part: `abc123-456789`

---

## Finding CircleCI Organization Names

1. Go to CircleCI: `https://app.circleci.com/pipelines/github/{org-name}`
2. The org name is in the URL after `github/`
3. **Case sensitive!** Use exact casing (e.g., `RefuelMobile` not `refuelmobile`)

---

## Environment Variables

Add these to `.env` and they'll be deployed automatically:

| Variable | Required | Description |
|----------|----------|-------------|
| `CIRCLE_CI_API_TOKEN` | Yes | CircleCI personal API token |
| `CLICKUP_API_TOKEN` | Yes | ClickUp personal API token |
| `CLICKUP_WORKSPACE_ID` | Yes | ClickUp workspace ID |
| `DEPLOY_BASE_URL` | Yes | API Gateway URL |
| `DEPLOY_SECRET` | No | Security token for links |
| `LAMBDA_ROLE_ARN` | Yes | AWS Lambda execution role |
| `*_circleci_org` | Yes | CircleCI org names per org key |

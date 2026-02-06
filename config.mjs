// config.mjs - Configuration for ClickUp Deploy Button
// Mirrors the structure from deployment-functions/permissions.mjs

// ============================================
// MULTI-ORGANIZATION MAPPING
// Maps organization identifiers to CircleCI organization names
// ============================================

export const ORG_MAPPING = {
  'jlabs-tech-team': process.env.jlabs_circleci_org,
  'section-l': process.env.section_circleci_org,
  'refuelMobile': process.env.refuel_circleci_org,
  'RefuelMobile': process.env.refuel_circleci_org
};

// ============================================
// PROJECT CONFIGURATION
// Maps repository names to CircleCI project config and ClickUp channels
// ============================================

export const PROJECT_CONFIG = {
  "gpc-partner-portal": {
    repo: "gpc-partner-portal",
    defaultBranch: "develop",
    clickupChannel: "REPLACE_WITH_CHANNEL_ID", // TODO: Add ClickUp channel ID
    org: "jlabs-tech-team"
  },
  "gpc-directus": {
    repo: "gpc-directus",
    defaultBranch: "develop",
    clickupChannel: "REPLACE_WITH_CHANNEL_ID", // TODO: Add ClickUp channel ID
    org: "jlabs-tech-team"
  },
  "gpc-api": {
    repo: "gpc-api",
    defaultBranch: "develop",
    clickupChannel: "REPLACE_WITH_CHANNEL_ID", // TODO: Add ClickUp channel ID
    org: "jlabs-tech-team"
  },
  "gpc-web-mobile": {
    repo: "gpc-web-mobile",
    defaultBranch: "develop",
    clickupChannel: "REPLACE_WITH_CHANNEL_ID", // TODO: Add ClickUp channel ID
    org: "jlabs-tech-team"
  },
  "refuelMobileDashboard": {
    repo: "refuelMobileDashboard",
    defaultBranch: "dev",
    clickupChannel: "3f3h2-207098",
    org: "refuelMobile"
  },
  "section-l": {
    repo: "section-l",
    defaultBranch: "develop",
    clickupChannel: "REPLACE_WITH_CHANNEL_ID", // TODO: Add ClickUp channel ID
    org: "section-l"
  },
  "plano-customer-mobile": {
    repo: "plano-customer-mobile",
    defaultBranch: "develop",
    clickupChannel: "REPLACE_WITH_CHANNEL_ID", // TODO: Add ClickUp channel ID
    org: "jlabs-tech-team"
  },
  "plano-provider-mobile": {
    repo: "plano-provider-mobile",
    defaultBranch: "develop",
    clickupChannel: "REPLACE_WITH_CHANNEL_ID", // TODO: Add ClickUp channel ID
    org: "jlabs-tech-team"
  },
  "plano-directus": {
    repo: "plano-directus",
    defaultBranch: "develop",
    clickupChannel: "REPLACE_WITH_CHANNEL_ID", // TODO: Add ClickUp channel ID
    org: "jlabs-tech-team"
  },
  "plano-api": {
    repo: "plano-api",
    defaultBranch: "develop",
    clickupChannel: "REPLACE_WITH_CHANNEL_ID", // TODO: Add ClickUp channel ID
    org: "jlabs-tech-team"
  },
};

// ============================================
// ENVIRONMENT TO BRANCH MAPPING
// ============================================

export const ENV_TO_BRANCH = {
  'prod': 'main',
  'production': 'main',
  'preprod': 'pre-prod',
  'pre-prod': 'pre-prod',
  'staging': 'staging',
  'develop': 'deploy-develop',
  'deploy-develop': 'deploy-develop',
};

// ============================================
// ENVIRONMENT NORMALIZATION HELPER
// ============================================

export function normalizeEnv(env) {
  if (!env) return env;
  return env.toLowerCase().trim().replace(/\s+/g, '-');
}


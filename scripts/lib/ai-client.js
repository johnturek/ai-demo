// scripts/lib/ai-client.js — Pluggable AI client with auto-detection
// Tries backends in order: Azure OpenAI → Azure AI Foundry → GitHub Models → OpenAI

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return {};
  const content = fs.readFileSync(envPath, 'utf8');
  const env = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
  return env;
}

function mergeEnv() {
  const fileEnv = loadEnvFile();
  return { ...fileEnv, ...process.env };
}

// Generic HTTPS JSON request helper
function jsonRequest(url, options, body) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const transport = parsedUrl.protocol === 'https:' ? https : http;
    const req = transport.request(parsedUrl, {
      method: options.method || 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 400) {
          reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 500)}`));
        } else {
          try { resolve(JSON.parse(data)); }
          catch (e) { reject(new Error(`Invalid JSON: ${data.slice(0, 200)}`)); }
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// --- Backend Implementations ---

class AzureOpenAIClient {
  constructor(endpoint, apiKey, deployment) {
    this.endpoint = endpoint.replace(/\/$/, '');
    this.apiKey = apiKey;
    this.deployment = deployment || 'gpt-4o';
    this.name = 'Azure OpenAI';
  }

  async chat(messages, { temperature = 0.7, maxTokens = 4000, responseFormat } = {}) {
    const url = `${this.endpoint}/openai/deployments/${this.deployment}/chat/completions?api-version=2024-12-01-preview`;
    const body = {
      messages,
      temperature,
      max_tokens: maxTokens,
    };
    if (responseFormat) body.response_format = responseFormat;

    const result = await jsonRequest(url, {
      headers: { 'api-key': this.apiKey },
    }, body);

    return result.choices[0].message.content;
  }
}

class AzureFoundryClient {
  constructor(projectEndpoint, apiKey, deployment) {
    this.projectEndpoint = projectEndpoint.replace(/\/$/, '');
    this.apiKey = apiKey;
    this.deployment = deployment || 'gpt-4o';
    this.name = 'Azure AI Foundry';
  }

  async chat(messages, { temperature = 0.7, maxTokens = 4000, responseFormat } = {}) {
    // Foundry uses the inference endpoint pattern
    const baseUrl = this.projectEndpoint.replace(/\/api\/projects\/.*/, '');
    const url = `${baseUrl}/openai/deployments/${this.deployment}/chat/completions?api-version=2024-12-01-preview`;
    const body = {
      messages,
      temperature,
      max_tokens: maxTokens,
    };
    if (responseFormat) body.response_format = responseFormat;

    const result = await jsonRequest(url, {
      headers: { 'api-key': this.apiKey },
    }, body);

    return result.choices[0].message.content;
  }
}

class GitHubModelsClient {
  constructor(token, model) {
    this.token = token;
    this.model = model || 'gpt-4o';
    this.name = 'GitHub Models';
  }

  async chat(messages, { temperature = 0.7, maxTokens = 4000, responseFormat } = {}) {
    const url = 'https://models.inference.ai.azure.com/chat/completions';
    const body = {
      model: this.model,
      messages,
      temperature,
      max_tokens: maxTokens,
    };
    if (responseFormat) body.response_format = responseFormat;

    const result = await jsonRequest(url, {
      headers: { Authorization: `Bearer ${this.token}` },
    }, body);

    return result.choices[0].message.content;
  }
}

class OpenAIClient {
  constructor(apiKey, model) {
    this.apiKey = apiKey;
    this.model = model || 'gpt-4o';
    this.name = 'OpenAI';
  }

  async chat(messages, { temperature = 0.7, maxTokens = 4000, responseFormat } = {}) {
    const url = 'https://api.openai.com/v1/chat/completions';
    const body = {
      model: this.model,
      messages,
      temperature,
      max_tokens: maxTokens,
    };
    if (responseFormat) body.response_format = responseFormat;

    const result = await jsonRequest(url, {
      headers: { Authorization: `Bearer ${this.apiKey}` },
    }, body);

    return result.choices[0].message.content;
  }
}

// --- Auto-detection ---

function detectClient() {
  const env = mergeEnv();

  // 1. Azure OpenAI
  if (env.AZURE_OPENAI_ENDPOINT && env.AZURE_OPENAI_KEY) {
    return new AzureOpenAIClient(
      env.AZURE_OPENAI_ENDPOINT,
      env.AZURE_OPENAI_KEY,
      env.AZURE_OPENAI_DEPLOYMENT || env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4o'
    );
  }

  // 2. Azure AI Foundry
  if (env.AZURE_AI_PROJECT_ENDPOINT && (env.AZURE_OPENAI_KEY || env.FOUNDRY_AGENT_KEY)) {
    return new AzureFoundryClient(
      env.AZURE_AI_PROJECT_ENDPOINT,
      env.AZURE_OPENAI_KEY || env.FOUNDRY_AGENT_KEY,
      env.AZURE_OPENAI_DEPLOYMENT || env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4o'
    );
  }

  // 3. GitHub Models
  if (env.GITHUB_TOKEN) {
    return new GitHubModelsClient(env.GITHUB_TOKEN);
  }

  // 4. OpenAI
  if (env.OPENAI_API_KEY) {
    return new OpenAIClient(env.OPENAI_API_KEY);
  }

  return null;
}

function getClient() {
  const client = detectClient();
  if (!client) {
    throw new Error(
      'No AI backend found. Set one of the following:\n' +
      '  • AZURE_OPENAI_ENDPOINT + AZURE_OPENAI_KEY (Azure OpenAI)\n' +
      '  • AZURE_AI_PROJECT_ENDPOINT + AZURE_OPENAI_KEY (Azure AI Foundry)\n' +
      '  • GITHUB_TOKEN (GitHub Models)\n' +
      '  • OPENAI_API_KEY (OpenAI)\n' +
      'Set them in .env or as environment variables.'
    );
  }
  return client;
}

module.exports = {
  getClient,
  detectClient,
  AzureOpenAIClient,
  AzureFoundryClient,
  GitHubModelsClient,
  OpenAIClient,
};

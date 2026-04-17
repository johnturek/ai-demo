# {{CUSTOMER_NAME}} Workshop — Microsoft Copilot Studio + Azure AI

> **6-hour workshop** | April 15, 2026 | {{HQ_CITY}}, {{HQ_STATE}}
>
> Build a production-ready, Entra ID–secured AI agent connected to {{CUSTOMER_NAME}}'s knowledge base — live in Azure by end of day.

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/johnturek/{{CUSTOMER_NAME_HYPHEN}}-Demo?quickstart=1)

---

## What You'll Build

The **{{CUSTOMER_NAME}} Document Processor** — a Copilot Studio agent that:
- Answers questions about {{CUSTOMER_NAME}} regulatory documents and {{PRIMARY_REGULATION}} compliance
- Processes uploaded compliance reports via Azure AI Foundry RAG
- Routes securely through Azure APIM with full user identity (OBO)
- Runs on Azure Container Apps — production-grade, auto-scaling, shareable URL

```
You → Copilot Studio → APIM (JWT validated) → Container Apps (MCP Server) → Azure AI Foundry → {{CUSTOMER_NAME}} Knowledge Base
```

---

## Prerequisites

> ⚠️ **Required Azure Entra ID Roles:** Each participant needs these roles assigned in the workshop Azure tenant before starting:
> - **Application Administrator** — to create and configure Entra ID app registrations
> - **Application Developer** — to register applications and grant API permissions
>
> Have your tenant admin assign these **before the workshop**. Without them, deployment scripts will fail.

---

## Quick Start

> 📥 **Enterprise users:** Need to bring this into your GitHub Enterprise org first? See **[Import Repo Guide](workshop/import-repo.md)** — do this before anything else.

**Fastest:** Click 👉 **[Open in Codespaces](https://codespaces.new/johnturek/{{ABBREV}}-demo?quickstart=1)** — everything is pre-configured.

**Or clone locally:**

```bash
# 1. Authenticate with GitHub CLI
gh auth login

# 2. Clone the repo
git clone https://github.com/johnturek/{{CUSTOMER_NAME_HYPHEN}}-Demo
cd {{CUSTOMER_NAME_HYPHEN}}-Demo

# 3. Install npm packages
npm install

# 4. Install dependencies + upload docs
npx just setup

# 4. Provision Azure resources (LAB_NUM must be unique per student, e.g. {{ABBREV}}d01)
LAB_NUM={{ABBREV}}d01 npx just provision

# 5. Deploy Foundry Lab infrastructure
LAB_NUM={{ABBREV}}d01 WALKTHROUGH=true SEARCH_LOCATION=westus npx just foundry:deploy

# 5a. (Optional) Deploy into a specific pre-existing resource group
LAB_NUM={{ABBREV}}d01 WALKTHROUGH=true SEARCH_LOCATION=westus RESOURCE_GROUP_OVERRIDE=mcp-workshop-rg npx just foundry:deploy
```

> 💡 **`LAB_NUM`** must be unique per student when using per-student resources (e.g. `{{ABBREV}}d01`, `{{ABBREV}}d02`). If all students share resources, a single value like `tva01` is fine for the live workshop.

> 💡 **`SEARCH_LOCATION`** — use `westus` unless your facilitator specifies a different region.

> 💡 **`RESOURCE_GROUP_OVERRIDE`** — set this to an existing resource group name (e.g. `mcp-workshop-rg`) to deploy the Foundry Lab into that group instead of creating a new one. Useful when all participants share a single resource group.

---

## Task Runner (`just`)

This repo uses [`just-task`](https://github.com/microsoft/just) — Microsoft's task library for JS projects.

| Command | What it does |
|---------|-------------|
| `npx just --list` | List all available tasks |
| `npx just install` | Install Python + AI Search dependencies |
| `npx just dev` | Start MCP server locally (Python/FastMCP) |
| `npx just dev:docker` | Run MCP server in Docker locally |
| `npx just dev:stop` | Stop Docker containers |
| `npx just upload-docs` | Upload {{CUSTOMER_NAME}} docs to Azure AI Search index |
| `npx just test:local` | Health check local MCP server |
| `npx just test:prod` | Full endpoint test suite (device-code auth + 8 tests) |
| `LAB_NUM={{ABBREV}}d01 npx just provision` | Deploy full Azure stack (silent mode) |
| `LAB_NUM={{ABBREV}}d01 npx just provision:teach` | Deploy full Azure stack **(walkthrough mode — use in workshop)** |
| `npx just add-user` | Add a user to the MCP.User app role (`USER_EMAIL=...`) |
| `npx just sync` | Pull latest updates from Aaron's mcp-backend submodule |
| `npx just setup` | Install deps + upload docs |
| `npx just workshop:start` | Full Lab 1+2 setup |
| `npx just workshop:ship` | End-of-day: provision Azure (walkthrough) + verify production |
| `npx just clean` | Stop containers, remove volumes |
| `npx just slides` | Open workshop slides in browser |
| `LAB_NUM={{ABBREV}}d01 WALKTHROUGH=true SEARCH_LOCATION=westus npx just foundry:deploy` | Deploy Foundry Lab infrastructure (AI Foundry + AI Search) |
| `LAB_NUM={{ABBREV}}d01 WALKTHROUGH=true SEARCH_LOCATION=westus RESOURCE_GROUP_OVERRIDE=mcp-workshop-rg npx just foundry:deploy` | Deploy Foundry Lab into a specific pre-existing resource group |
| `npx just foundry:lab` | Run a Foundry lab (`FOUNDRY_LAB=01` through `06`) |
| `FOUNDRY_LAB=03 FOUNDRY_EX=5 npx just foundry:lab` | Jump to a specific exercise within a lab |
| `npx just workshop:new` | **Generate a new customer-specific workshop repo** (AI-powered) |
| `CUSTOMER="Duke Energy" npx just workshop:new` | Generate workshop with customer name pre-filled |

> **Workshop tip:** Use `LAB_NUM={{ABBREV}}d01 npx just provision:teach` for Lab 3 — it pauses at each step with explanations so participants understand what's being deployed.
>
> **`LAB_NUM`** must be unique per student for per-student resources (e.g. `{{ABBREV}}d01`, `{{ABBREV}}d02`). During the live {{CUSTOMER_NAME}} workshop, use `tva01` (or any shared prefix if all participants share resources).

---

## Workshop Environment — Choose Your Setup

We support **three ways** to run this workshop. Pick what works for you:

| Option | Best For | What You Need | Time to Ready |
|--------|----------|---------------|---------------|
| **A. GitHub Codespaces** ⭐ | Everyone (recommended) | GitHub account + browser | ~2 min |
| **B. Azure Cloud Shell** | Already in Azure Portal | Azure subscription + browser | ~5 min |
| **C. Local Install** | Experienced devs | Node, Python, PowerShell, Azure CLI | ~15 min |

### Option A: GitHub Codespaces (Recommended)

👉 **[Open in Codespaces](https://codespaces.new/johnturek/{{ABBREV}}-demo?quickstart=1)** — zero installs, full VS Code in the browser, everything pre-configured.

Every free GitHub account gets 60 hours/month — more than enough for this workshop.

### Option B: Azure Cloud Shell

Go to **[shell.azure.com](https://shell.azure.com)**, clone the repo, and run. You're already signed in.

### Option C: Local Install

Node 18+, Python 3.10+, PowerShell 7+, Azure CLI. See details below.

> 📖 **Full setup guide with step-by-step instructions for all three options:** [`workshop/setup-environment.md`](workshop/setup-environment.md)

### Verify Your Environment (All Options)

```bash
az account show --query '{name:name, user:user.name}' -o table
node --version
python3 --version
pwsh --version
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in your values (distributed at workshop check-in):

```bash
cp .env.example .env
```

```env
# Microsoft Foundry / Azure AI Projects (Lab 1)
AZURE_AI_PROJECT_ENDPOINT=https://{{ABBREV}}-workshop.services.ai.azure.com/api/projects/{{ABBREV}}-doc-processor-[yourname]
AZURE_AGENT_ID=
AZURE_OPENAI_ENDPOINT=https://{{ABBREV}}-workshop.openai.azure.com/
AZURE_OPENAI_KEY=
AZURE_OPENAI_DEPLOYMENT=gpt-4o

# Foundry Agent Endpoint (Lab 2 — same values as above)
FOUNDRY_AGENT_ENDPOINT=https://{{ABBREV}}-workshop.services.ai.azure.com/api/projects/{{ABBREV}}-doc-processor-[yourname]
FOUNDRY_AGENT_KEY=

# Azure Identity (filled by deploy.ps1 / setup-entra-apps.ps1)
AZURE_TENANT_ID=
AZURE_CLIENT_ID=
AZURE_CLIENT_SECRET=

# Production (filled after running: npx just provision)
MCP_ENDPOINT=
APIM_GATEWAY=
JWT_AUDIENCE=
JWT_ISSUER=
```

---

## Repo Structure

```
{{CUSTOMER_NAME_HYPHEN}}-Demo/
├── just.config.js          # Task runner — all workshop commands
├── package.json
├── .env.example
├── .gitmodules             # Submodule: Aaron's mcp-backend
│
├── boilerplate/
│   ├── mcp-backend/            # ⭐ Git submodule — Aaron's production MCP server
│   │   ├── mcp_server.py           # Python/FastMCP with PRM + OBO
│   │   ├── deploy.ps1              # One-command Azure deployment (-Walkthrough for teaching)
│   │   ├── setup-entra-apps.ps1    # Full Entra ID app registration
│   │   ├── deploy-infrastructure.ps1
│   │   ├── deploy-apim.ps1         # APIM + JWT policy
│   │   ├── test-endpoints.ps1      # Full test suite (8 endpoint tests)
│   │   ├── add-reply-url.ps1       # Add Copilot Studio redirect URI
│   │   ├── add-users.ps1           # Assign users to MCP.User app role
│   │   ├── Dockerfile
│   │   ├── example.env
│   │   ├── requirements.txt
│   │   └── foundry-lab/            # ⭐ Aaron's 6 hands-on Foundry labs
│   │       ├── deploy.ps1              # Bicep infra deployment
│   │       ├── labs/lab01-prompts-completions/
│   │       ├── labs/lab02-responses-api/
│   │       ├── labs/lab03-agents/
│   │       ├── labs/lab04-multi-agent/
│   │       ├── labs/lab05-rag/
│   │       └── labs/lab06-foundry-iq/
│   ├── upload-docs.py          # Upload {{CUSTOMER_NAME}} docs to Azure AI Search
│   ├── agent-template.yaml     # Copilot Studio agent definition
│   └── test-agent.http         # REST Client test file
│
├── docs/                   # Sample {{CUSTOMER_NAME}} documents for the knowledge base
│   ├── compliance-standard-007.txt
│   ├── compliance-standard-010.txt
│   ├── {{ABBREV}}-operational-reliability.txt
│   ├── facility-safety-overview.txt
│   └── regulatory-variance-process.txt
│
├── slides/                 # Reveal.js presentation slides
│   └── index.html              # Full workshop slide deck (open in browser)
│
├── .devcontainer/          # GitHub Codespaces / devcontainer config
│   └── devcontainer.json
│
└── workshop/               # Workshop materials
    ├── setup-environment.md    # ⭐ Environment setup (Codespaces / Cloud Shell / Local)
    ├── agenda.md
    ├── exec-brief.md
    ├── lab1-azure-foundry.md
    ├── lab2-copilot-studio.md
    ├── lab3-apim-mcp.md
    ├── facilitator-guide.md
    └── boilerplate-readme.md
```

### Keeping mcp-backend in sync

Aaron's MCP server lives at `boilerplate/mcp-backend` as a git submodule. To pull his latest:

```bash
npx just sync
git add boilerplate/mcp-backend && git commit -m "chore: sync mcp-backend"
```

---

## Workshop Agenda (Quick View)

| Time | Session | Presenter |
|------|---------|-----------|
| 9:00–9:15 AM | Session 0: Welcome & Intro | Kevin / Wesley / {{CUSTOMER_NAME}} Leader |
| 9:15–11:30 AM | Session 1: Copilot Studio | John |
| 11:30–12:30 PM | Lunch (Frontier AI Discussion) | Kevin + {{CUSTOMER_NAME}} Leadership |
| 12:30–2:30 PM | Session 2: AI Foundry | Aaron / JT |
| 2:30–4:00 PM | Session 3: Use Case Development | All |

> **Total:** 5h content + 1h lunch = 6h (9:00 AM–4:00 PM)

Full agenda: [`workshop/agenda.md`](workshop/agenda.md)

---

## Reusing This for Other Customers

This repo is built as a template. Use the **automated generator** to create a fully customized workshop for any customer:

```bash
# One command — AI researches the customer and generates everything
npx just workshop:new

# Or pass the customer name directly
CUSTOMER="Duke Energy" npx just workshop:new
```

The script will:
1. **Research the customer** using AI (industry, regulations, facilities, metrics)
2. **Show you the profile** for review/editing before proceeding
3. **Create a new GitHub repo** from this template
4. **Replace all {{CUSTOMER_NAME}}-specific content** across 50+ files (branding, resource names, URLs)
5. **Generate new content** with AI:
   - Knowledge base documents (`docs/*.txt`)
   - Executive briefing (`workshop/exec-brief.md`)
   - Agent system prompts and triggers
   - Slide deck branding
6. **Commit and push** — ready to deliver

**AI Backend:** The script auto-detects your available AI backend:
- Azure OpenAI (`AZURE_OPENAI_ENDPOINT` + `AZURE_OPENAI_KEY`)
- Azure AI Foundry (`AZURE_AI_PROJECT_ENDPOINT`)
- GitHub Models (`GITHUB_TOKEN`)
- OpenAI (`OPENAI_API_KEY`)

Set one of these in `.env` or as environment variables before running.

> 💡 **Manual approach:** If you prefer manual customization, see `grep -r "{{CUSTOMER_NAME}}" workshop/ boilerplate/ docs/` for all customer-specific references.

---

## Microsoft Learn Resources

| Topic | Link |
|-------|------|
| Microsoft Foundry | https://learn.microsoft.com/en-us/azure/foundry/ |
| Foundry Agent Service | https://learn.microsoft.com/en-us/azure/foundry/agents/overview |
| Copilot Studio overview | https://learn.microsoft.com/en-us/microsoft-copilot-studio/ |
| Copilot Studio + MCP | https://learn.microsoft.com/en-us/microsoft-copilot-studio/agent-extend-action-mcp |
| Copilot Studio auth (OBO) | https://learn.microsoft.com/en-us/microsoft-copilot-studio/configuration-authentication-azure-ad |
| Azure API Management | https://learn.microsoft.com/en-us/azure/api-management/ |
| APIM Entra ID token validation | https://learn.microsoft.com/en-us/azure/api-management/validate-azure-ad-token-policy |
| Azure Container Apps | https://learn.microsoft.com/en-us/azure/container-apps/ |
| Entra ID OBO flow | https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-on-behalf-of-flow |
| just-task runner | https://microsoft.github.io/just/ |

---

## Questions?

Contact JT or open an issue in this repo.

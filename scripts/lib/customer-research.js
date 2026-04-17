// scripts/lib/customer-research.js — AI-powered customer research
// Takes a company name and generates a complete customer profile

const RESEARCH_SYSTEM_PROMPT = `You are an expert research analyst helping prepare a Microsoft Azure AI workshop for enterprise customers.

Given a company name, research and generate a comprehensive customer profile. Your response must be valid JSON matching the exact schema below.

Be accurate with publicly available information. For metrics, use the most recent publicly available data. If exact numbers aren't available, provide reasonable estimates and note them as estimates.

For the documentTopics field, generate 5 topics for sample knowledge-base documents that would be relevant to this customer's industry and operations. These should be the kind of internal documents an enterprise would want an AI assistant to help query — compliance docs, operational procedures, safety guidelines, annual reports, etc.`;

const RESEARCH_USER_PROMPT = (customerName) => `Research the company "${customerName}" and generate a customer profile for a Microsoft Azure AI / Copilot Studio workshop.

Return ONLY valid JSON with this exact structure:

{
  "name": "Full Legal Company Name",
  "abbreviation": "3-5 lowercase letters for Azure resource naming (e.g., 'duk' for Duke Energy)",
  "hqCity": "Headquarters city",
  "hqState": "Headquarters state abbreviation",
  "industry": "Primary industry",
  "subIndustry": "Sub-industry or specialization",
  "website": "company-domain.com",
  "emailDomain": "company-domain.com",
  "regulatoryFrameworks": ["Framework 1", "Framework 2", "Framework 3"],
  "primaryRegulation": "The single most important regulatory framework for this company",
  "facilities": [
    {"name": "Facility Name", "location": "City, State", "type": "Type (e.g., Nuclear, Data Center, Hospital)", "capacity": "Capacity metric (e.g., 2,200 MW, 500 beds)"},
    {"name": "Facility 2", "location": "City, State", "type": "Type", "capacity": "Capacity"}
  ],
  "metrics": {
    "customersServed": "Number of customers/users served (e.g., '8.2 million')",
    "transmissionMiles": "Infrastructure scale metric relevant to industry (e.g., miles of transmission, number of branches)",
    "totalCapacity": "Total capacity/scale metric (e.g., '51,000 MW', '$500B AUM')",
    "serviceArea": "Geographic coverage (e.g., '7 states', 'Northeast US')"
  },
  "peerCompanies": ["Peer 1", "Peer 2", "Peer 3"],
  "documentTopics": [
    "Topic 1: Description of a compliance/regulatory document",
    "Topic 2: Description of an operational procedures document",
    "Topic 3: Description of a safety/risk management document",
    "Topic 4: Description of an annual report or performance document",
    "Topic 5: Description of a policy or governance document"
  ]
}

Important:
- The abbreviation MUST be 3-5 lowercase letters only (no hyphens, no numbers)
- Include 3-6 facilities that are well-known or significant
- Include 3-5 regulatory frameworks relevant to this company
- The documentTopics should be specific to this company's industry — not generic
- All metrics should use real publicly available data when possible
- Return ONLY the JSON object, no markdown, no code fences, no explanation`;

const DOC_GENERATION_PROMPT = (profile, topic, index) => `You are creating a sample internal document for ${profile.name} to use as a knowledge base document in an AI workshop demo.

Company Profile:
- Name: ${profile.name}
- Industry: ${profile.industry} (${profile.subIndustry || ''})
- Primary Regulation: ${profile.primaryRegulation}
- Key Facilities: ${profile.facilities.map(f => f.name).join(', ')}
- Email Domain: ${profile.emailDomain}

Generate a realistic but FICTIONAL internal company document on this topic:
"${topic}"

Requirements:
- Write 30-50 lines of realistic content
- Use the company name throughout (not {{CUSTOMER_NAME}} or any other company)
- Include specific (but fictional) metrics, dates, procedures, contact info
- Use @${profile.emailDomain} for any email addresses
- Include a fictional phone number
- Make it feel like a real internal document — headers, sections, bullet points
- DO NOT include any markdown formatting — plain text only
- Start with the document title on line 1`;

const EXEC_BRIEF_PROMPT = (profile) => `Generate an executive briefing document for a Microsoft Azure AI + Copilot Studio workshop with ${profile.name}.

Company Profile:
${JSON.stringify(profile, null, 2)}

Write a complete executive briefing in Markdown format that:
1. Opens with a compelling hook about why ${profile.name} needs AI now
2. Includes 2-3 industry-specific pain points with real metrics
3. References what peer companies (${profile.peerCompanies.join(', ')}) are doing with AI
4. Describes the workshop outcome: a production-ready AI agent that queries ${profile.name}'s knowledge base
5. Includes the architecture: Copilot Studio → APIM → Container Apps → Azure AI Foundry → Knowledge Base
6. Ends with ROI projections and next steps

Use the same structure and tone as a Microsoft field workshop executive briefing. Include a "# ${profile.name} AI Workshop — Executive Briefing" title.`;

const SLIDES_SECTION_PROMPT = (profile) => `Generate the customer-specific content sections for a Reveal.js slide deck for a Microsoft Azure AI + Copilot Studio workshop with ${profile.name}.

Company Profile:
${JSON.stringify(profile, null, 2)}

Return a JSON object with these keys, each containing the HTML content for that slide section:

{
  "title": "Workshop title slide HTML (h1 + subtitle + date/location)",
  "whyNow": "Why ${profile.name} needs AI now — 3-4 bullet points with metrics",
  "painPoints": "Industry-specific challenges — 3-4 bullet points",
  "whatWeBuild": "Description of the AI agent we'll build — tailored to ${profile.name}'s docs",
  "architecture": "Architecture description with ${profile.name}-specific component names",
  "useCases": "3-4 use cases specific to ${profile.name}'s business"
}

Return ONLY valid JSON. Use <h2>, <ul>, <li>, <p>, <strong> tags. Keep each section concise (3-6 bullet points max).`;

const AGENT_TEMPLATE_PROMPT = (profile) => `Generate a Copilot Studio agent configuration for ${profile.name}.

Company Profile:
- Name: ${profile.name}
- Industry: ${profile.industry}
- Primary Regulation: ${profile.primaryRegulation}
- Document Topics: ${profile.documentTopics.join('; ')}
- Facilities: ${profile.facilities.map(f => f.name).join(', ')}

Return a JSON object with:
{
  "agentName": "Short name for the agent (e.g., '${profile.name} Document Processor')",
  "agentDescription": "One-line description",
  "systemPrompt": "A detailed system prompt (150-200 words) instructing the agent about its role, what documents it has access to, and how to respond",
  "triggerQueries": ["5 example queries a user might ask this agent"]
}

Return ONLY valid JSON.`;

async function researchCustomer(aiClient, customerName) {
  const response = await aiClient.chat([
    { role: 'system', content: RESEARCH_SYSTEM_PROMPT },
    { role: 'user', content: RESEARCH_USER_PROMPT(customerName) },
  ], { temperature: 0.3, maxTokens: 3000 });

  return parseJsonResponse(response);
}

async function generateDocument(aiClient, profile, topic, index) {
  const response = await aiClient.chat([
    { role: 'user', content: DOC_GENERATION_PROMPT(profile, topic, index) },
  ], { temperature: 0.7, maxTokens: 2000 });

  return response.trim();
}

async function generateExecBrief(aiClient, profile) {
  const response = await aiClient.chat([
    { role: 'user', content: EXEC_BRIEF_PROMPT(profile) },
  ], { temperature: 0.5, maxTokens: 3000 });

  return response.trim();
}

async function generateSlidesSections(aiClient, profile) {
  const response = await aiClient.chat([
    { role: 'user', content: SLIDES_SECTION_PROMPT(profile) },
  ], { temperature: 0.5, maxTokens: 3000 });

  return parseJsonResponse(response);
}

async function generateAgentConfig(aiClient, profile) {
  const response = await aiClient.chat([
    { role: 'user', content: AGENT_TEMPLATE_PROMPT(profile) },
  ], { temperature: 0.5, maxTokens: 2000 });

  return parseJsonResponse(response);
}

const REWRITE_FILE_PROMPT = (profile, filename, originalContent) => `You are rewriting a workshop lab file to customize it for ${profile.name}. The original file was written for "{{CUSTOMER_NAME}}" ({{CUSTOMER_NAME}}), an electric utility.

Customer Profile:
- Name: ${profile.name}
- Industry: ${profile.industry} (${profile.subIndustry || ''})
- Primary Regulation: ${profile.primaryRegulation}
- All Regulations: ${profile.regulatoryFrameworks.join(', ')}
- Key Facilities: ${profile.facilities.map(f => `${f.name} (${f.location})`).join(', ')}
- Metrics: ${JSON.stringify(profile.metrics)}
- Document Topics: ${profile.documentTopics.join('; ')}

Rewrite the following file (${filename}) replacing ALL {{CUSTOMER_NAME}}-specific content with ${profile.name}-specific equivalents:
- Replace "{{CUSTOMER_NAME}}" with "${profile.name}" everywhere
- Replace {{PRIMARY_REGULATION}} references with "${profile.primaryRegulation}"
- Replace facility names ({{FACILITY_1_SHORT}}, {{FACILITY_2_SHORT}}, {{FACILITY_3_SHORT}}) with ${profile.facilities.map(f => f.name).join(', ')}
- Replace nuclear/grid/dam terminology with ${profile.industry}-appropriate terms
- Replace example queries to be relevant to ${profile.name}'s business
- Keep the exact same Markdown structure, formatting, headers, and instructional flow
- Keep all Azure/Microsoft/Copilot Studio technical instructions unchanged
- Keep all code blocks, URLs, and command-line instructions that are Azure-related unchanged
- ONLY change the customer-specific narrative content

Return the complete rewritten file content. Do NOT wrap in code fences.

--- ORIGINAL FILE ---
${originalContent}`;

async function rewriteLabFile(aiClient, profile, filename, originalContent) {
  const response = await aiClient.chat([
    { role: 'user', content: REWRITE_FILE_PROMPT(profile, filename, originalContent) },
  ], { temperature: 0.3, maxTokens: 8000 });

  return response.trim();
}

function parseJsonResponse(text) {
  // Strip markdown code fences if present
  let cleaned = text.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
  }
  return JSON.parse(cleaned);
}

module.exports = {
  researchCustomer,
  generateDocument,
  generateExecBrief,
  generateSlidesSections,
  generateAgentConfig,
  rewriteLabFile,
};

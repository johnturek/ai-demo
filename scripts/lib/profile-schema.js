// scripts/lib/profile-schema.js — Customer profile schema and validation

const PROFILE_SCHEMA = {
  name: { type: 'string', required: true, description: 'Full company name (e.g., "Duke Energy")' },
  abbreviation: { type: 'string', required: true, description: '3-5 letter abbreviation for resource names (e.g., "duk")' },
  hqCity: { type: 'string', required: true, description: 'Headquarters city' },
  hqState: { type: 'string', required: true, description: 'Headquarters state/region' },
  industry: { type: 'string', required: true, description: 'Industry (e.g., "Electric Utility", "Healthcare", "Financial Services")' },
  subIndustry: { type: 'string', required: false, description: 'Sub-industry (e.g., "Nuclear Power", "Regional Banking")' },
  website: { type: 'string', required: false, description: 'Company website domain' },
  emailDomain: { type: 'string', required: true, description: 'Email domain for contacts (e.g., "duke-energy.com")' },
  regulatoryFrameworks: { type: 'array', required: true, description: 'Applicable regulatory frameworks (e.g., ["{{PRIMARY_REGULATION}}", "NRC 10 CFR 50"])' },
  primaryRegulation: { type: 'string', required: true, description: 'The primary regulation to feature in the workshop (e.g., "{{PRIMARY_REGULATION}}")' },
  facilities: { type: 'array', required: true, description: 'Key facilities with name, location, type, capacity' },
  metrics: { type: 'object', required: true, description: 'Business metrics: customersServed, transmissionMiles, totalCapacity, serviceArea' },
  peerCompanies: { type: 'array', required: true, description: '3-5 peer/competitor companies for exec brief benchmarking' },
  documentTopics: { type: 'array', required: true, description: '5 knowledge-base document topics relevant to the customer' },
  workshopDate: { type: 'string', required: false, description: 'Workshop date (can be left blank)' },
  workshopLocation: { type: 'string', required: false, description: 'Workshop location (can be left blank)' },
  presenterNames: { type: 'array', required: false, description: 'Presenter names (can be left empty)' },
  repoOwner: { type: 'string', required: false, description: 'GitHub org/user for the new repo (defaults to current user)' },
};

function createEmptyProfile() {
  return {
    name: '',
    abbreviation: '',
    hqCity: '',
    hqState: '',
    industry: '',
    subIndustry: '',
    website: '',
    emailDomain: '',
    regulatoryFrameworks: [],
    primaryRegulation: '',
    facilities: [],
    metrics: {
      customersServed: '',
      transmissionMiles: '',
      totalCapacity: '',
      serviceArea: '',
    },
    peerCompanies: [],
    documentTopics: [],
    workshopDate: '',
    workshopLocation: '',
    presenterNames: [],
    repoOwner: '',
  };
}

function validateProfile(profile) {
  const errors = [];

  for (const [key, schema] of Object.entries(PROFILE_SCHEMA)) {
    if (!schema.required) continue;
    const value = profile[key];

    if (value === undefined || value === null) {
      errors.push(`Missing required field: ${key}`);
      continue;
    }

    if (schema.type === 'string' && (!value || typeof value !== 'string' || !value.trim())) {
      errors.push(`Empty required field: ${key} — ${schema.description}`);
    }

    if (schema.type === 'array' && (!Array.isArray(value) || value.length === 0)) {
      errors.push(`Empty required array: ${key} — ${schema.description}`);
    }

    if (schema.type === 'object' && (!value || typeof value !== 'object')) {
      errors.push(`Invalid required object: ${key} — ${schema.description}`);
    }
  }

  if (profile.abbreviation && (profile.abbreviation.length < 2 || profile.abbreviation.length > 6)) {
    errors.push('abbreviation must be 2-6 characters');
  }

  if (profile.abbreviation && !/^[a-z0-9]+$/.test(profile.abbreviation)) {
    errors.push('abbreviation must be lowercase alphanumeric only');
  }

  if (profile.facilities && profile.facilities.length > 0) {
    for (let i = 0; i < profile.facilities.length; i++) {
      const f = profile.facilities[i];
      if (!f.name) errors.push(`facilities[${i}] missing name`);
      if (!f.location) errors.push(`facilities[${i}] missing location`);
    }
  }

  return { valid: errors.length === 0, errors };
}

function profileToDisplayString(profile) {
  const lines = [
    `\n${'═'.repeat(60)}`,
    `  CUSTOMER PROFILE: ${profile.name}`,
    `${'═'.repeat(60)}`,
    '',
    `  Company:        ${profile.name} (${profile.abbreviation})`,
    `  HQ:             ${profile.hqCity}, ${profile.hqState}`,
    `  Industry:       ${profile.industry}${profile.subIndustry ? ` — ${profile.subIndustry}` : ''}`,
    `  Website:        ${profile.website || '(not set)'}`,
    `  Email domain:   ${profile.emailDomain}`,
    '',
    `  Regulatory Frameworks:`,
    ...profile.regulatoryFrameworks.map(r => `    • ${r}`),
    `  Primary:        ${profile.primaryRegulation}`,
    '',
    `  Facilities:`,
    ...profile.facilities.map(f => `    • ${f.name} (${f.location}) — ${f.type || ''} ${f.capacity || ''}`),
    '',
    `  Metrics:`,
    `    Customers:    ${profile.metrics.customersServed || '(not set)'}`,
    `    Transmission: ${profile.metrics.transmissionMiles || '(not set)'} miles`,
    `    Capacity:     ${profile.metrics.totalCapacity || '(not set)'}`,
    `    Service area: ${profile.metrics.serviceArea || '(not set)'}`,
    '',
    `  Peer Companies: ${profile.peerCompanies.join(', ')}`,
    '',
    `  Knowledge Base Document Topics:`,
    ...profile.documentTopics.map((d, i) => `    ${i + 1}. ${d}`),
    '',
    `  Workshop:       ${profile.workshopDate || '(TBD)'} — ${profile.workshopLocation || '(TBD)'}`,
    `  Presenters:     ${profile.presenterNames.length > 0 ? profile.presenterNames.join(', ') : '(TBD)'}`,
    `  Repo owner:     ${profile.repoOwner || '(current user)'}`,
    `${'═'.repeat(60)}\n`,
  ];
  return lines.join('\n');
}

module.exports = {
  PROFILE_SCHEMA,
  createEmptyProfile,
  validateProfile,
  profileToDisplayString,
};

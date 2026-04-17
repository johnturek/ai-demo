// scripts/lib/transform.js — File transformation engine
// Replaces {{PLACEHOLDER}} tokens with customer profile values + AI content generation

const fs = require('fs');
const path = require('path');
const { generateDocument, generateExecBrief, generateSlidesSections, generateAgentConfig } = require('./customer-research');

// ── Token Replacements ───────────────────────────────────────────────────────

function buildTokenMap(profile) {
  const abbrev = profile.abbreviation;
  const name = profile.name;
  const nameHyphen = name.replace(/\s+/g, '-');
  const nameCamel = name.replace(/\s+/g, '');
  const f = profile.facilities;

  return {
    '{{CUSTOMER_NAME}}': name,
    '{{CUSTOMER_NAME_HYPHEN}}': nameHyphen,
    '{{CUSTOMER_NAME_CAMEL}}': nameCamel,
    '{{ABBREV}}': abbrev,
    '{{ABBREV_UPPER}}': abbrev.toUpperCase(),
    '{{HQ_CITY}}': profile.hqCity,
    '{{HQ_STATE}}': profile.hqState,
    '{{INDUSTRY}}': profile.industry,
    '{{INDUSTRY_SAFETY}}': `${profile.subIndustry || profile.industry} safety`,
    '{{EMAIL_DOMAIN}}': profile.emailDomain,
    '{{PRIMARY_REGULATION}}': profile.primaryRegulation,
    '{{SECONDARY_REGULATION}}': profile.regulatoryFrameworks[1] || `${profile.primaryRegulation} performance`,
    '{{AREA_CODE}}': profile.hqCity.slice(0, 3),
    '{{REPO_OWNER}}': profile.repoOwner || 'YOUR-ORG',
    '{{DEMO_URL}}': profile.website ? `demo.${profile.website}` : 'your-demo-url.com',
    '{{SERVICE_AREA}}': profile.metrics.serviceArea || 'multi-state region',
    '{{INFRASTRUCTURE_SCALE}}': profile.metrics.transmissionMiles ? `${profile.metrics.transmissionMiles} miles of infrastructure` : 'extensive infrastructure',
    '{{FACILITY_COUNT}}': String(f.length || 3),
    '{{CUSTOMERS_SERVED}}': profile.metrics.customersServed || 'millions of customers',

    // Facilities
    '{{FACILITY_1_NAME}}': f[0]?.name || 'Primary Facility',
    '{{FACILITY_1_SHORT}}': (f[0]?.name || 'Primary').split(/\s+(Nuclear|Plant|Station|Facility|Center)/)[0],
    '{{FACILITY_1_LOCATION}}': f[0]?.location || 'Location TBD',
    '{{FACILITY_1_CAPACITY}}': f[0]?.capacity || 'Capacity TBD',
    '{{FACILITY_2_NAME}}': f[1]?.name || 'Secondary Facility',
    '{{FACILITY_2_SHORT}}': (f[1]?.name || 'Secondary').split(/\s+(Nuclear|Plant|Station|Facility|Center)/)[0],
    '{{FACILITY_2_LOCATION}}': f[1]?.location || 'Location TBD',
    '{{FACILITY_2_CAPACITY}}': f[1]?.capacity || 'Capacity TBD',
    '{{FACILITY_3_NAME}}': f[2]?.name || 'Tertiary Facility',
    '{{FACILITY_3_SHORT}}': (f[2]?.name || 'Tertiary').split(/\s+(Nuclear|Plant|Station|Facility|Center)/)[0],
    '{{FACILITY_3_LOCATION}}': f[2]?.location || 'Location TBD',
    '{{FACILITY_3_CAPACITY}}': f[2]?.capacity || 'Capacity TBD',
  };
}

// File extensions to process
const TEXT_EXTENSIONS = new Set([
  '.md', '.txt', '.html', '.js', '.json', '.yaml', '.yml',
  '.py', '.ps1', '.sh', '.env', '.http', '.css', '.xml',
  '.dockerfile', '.toml', '.cfg', '.ini', '.conf',
]);

function shouldProcessFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const basename = path.basename(filePath).toLowerCase();
  if (basename.startsWith('.env')) return true;
  if (basename === 'dockerfile' || basename === 'dockerfile.mcp') return true;
  if (basename === 'docker-compose.yml') return true;
  if (basename === 'devcontainer.json') return true;
  if (basename === 'package-lock.json') return false;
  if (filePath.includes('node_modules')) return false;
  if (filePath.includes('.venv')) return false;
  return TEXT_EXTENSIONS.has(ext) || ext === '';
}

function walkDir(dir, fileList = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === '.venv') continue;
    if (entry.isDirectory()) {
      walkDir(fullPath, fileList);
    } else if (entry.isFile() && shouldProcessFile(fullPath)) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

// ── Token Replacement ────────────────────────────────────────────────────────

function templateTransform(repoDir, profile, log) {
  const tokenMap = buildTokenMap(profile);
  const files = walkDir(repoDir);
  let filesChanged = 0;

  for (const filePath of files) {
    try {
      let content = fs.readFileSync(filePath, 'utf8');
      let changed = false;

      for (const [token, value] of Object.entries(tokenMap)) {
        if (content.includes(token)) {
          content = content.split(token).join(value);
          changed = true;
        }
      }

      if (changed) {
        fs.writeFileSync(filePath, content, 'utf8');
        log(`  ✏️  ${path.relative(repoDir, filePath)}`);
        filesChanged++;
      }
    } catch (err) {
      if (err.code !== 'ERR_INVALID_ARG_TYPE') {
        log(`  ⚠️  Error processing ${path.relative(repoDir, filePath)}: ${err.message}`);
      }
    }
  }

  return filesChanged;
}

// ── AI-Generated Content ─────────────────────────────────────────────────────

async function generateKnowledgeBaseDocs(aiClient, repoDir, profile, log) {
  const docsDir = path.join(repoDir, 'docs');

  // Remove template docs
  if (fs.existsSync(docsDir)) {
    for (const file of fs.readdirSync(docsDir)) {
      if (file.endsWith('.txt')) {
        fs.unlinkSync(path.join(docsDir, file));
        log(`  🗑️  Removed docs/${file}`);
      }
    }
  } else {
    fs.mkdirSync(docsDir, { recursive: true });
  }

  // Generate new docs
  for (let i = 0; i < profile.documentTopics.length; i++) {
    const topic = profile.documentTopics[i];
    log(`  📝 Generating doc ${i + 1}/${profile.documentTopics.length}: ${topic.slice(0, 60)}...`);

    const content = await generateDocument(aiClient, profile, topic, i);
    const filename = topic
      .split(':')[0]
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) + '.txt';

    fs.writeFileSync(path.join(docsDir, filename), content, 'utf8');
    log(`  ✅ docs/${filename}`);
  }
}

async function generateExecBriefDoc(aiClient, repoDir, profile, log) {
  log('  📝 Generating executive briefing...');
  const content = await generateExecBrief(aiClient, profile);
  fs.writeFileSync(path.join(repoDir, 'workshop', 'exec-brief.md'), content, 'utf8');
  log('  ✅ workshop/exec-brief.md');
}

async function updateSlides(aiClient, repoDir, profile, log) {
  const slidesPath = path.join(repoDir, 'slides', 'index.html');
  if (!fs.existsSync(slidesPath)) {
    log('  ⚠️  slides/index.html not found, skipping');
    return;
  }

  log('  📝 Updating slide deck branding...');
  let html = fs.readFileSync(slidesPath, 'utf8');

  // Replace the title tag
  html = html.replace(
    /<title>.*?<\/title>/,
    `<title>${profile.name} Workshop — Microsoft Copilot Studio + Azure AI</title>`
  );

  fs.writeFileSync(slidesPath, html, 'utf8');
  log('  ✅ slides/index.html');
}

async function updateAgentTemplate(aiClient, repoDir, profile, log) {
  const templatePath = path.join(repoDir, 'boilerplate', 'agent-template.yaml');
  if (!fs.existsSync(templatePath)) {
    log('  ⚠️  agent-template.yaml not found, skipping');
    return;
  }

  log('  📝 Generating agent configuration...');
  const agentConfig = await generateAgentConfig(aiClient, profile);

  let yaml = fs.readFileSync(templatePath, 'utf8');

  // Replace modelDescription
  if (agentConfig.systemPrompt) {
    yaml = yaml.replace(
      /modelDescription: >[\s\S]*?(?=\n# |config:)/,
      `modelDescription: >\n  ${agentConfig.systemPrompt.replace(/\n/g, '\n  ')}\n\n`
    );
  }

  // Replace trigger queries
  if (agentConfig.triggerQueries && agentConfig.triggerQueries.length > 0) {
    const triggerYaml = agentConfig.triggerQueries.map(q => `      - ${q}`).join('\n');
    yaml = yaml.replace(
      /(triggerQueries:\n)((?:      - .*\n)+)/,
      `$1${triggerYaml}\n`
    );
  }

  fs.writeFileSync(templatePath, yaml, 'utf8');
  log('  ✅ boilerplate/agent-template.yaml');
}

// ── Main Entry Point ─────────────────────────────────────────────────────────

async function transformRepo(aiClient, repoDir, profile, log = console.log) {
  log('\n🔧 Phase 1: Token replacements...');
  const filesChanged = templateTransform(repoDir, profile, log);
  log(`   ${filesChanged} files updated\n`);

  log('🤖 Phase 2: AI-generated content...');

  log('\n  [1/4] Knowledge base documents');
  await generateKnowledgeBaseDocs(aiClient, repoDir, profile, log);

  log('\n  [2/4] Executive briefing');
  await generateExecBriefDoc(aiClient, repoDir, profile, log);

  log('\n  [3/4] Slides');
  await updateSlides(aiClient, repoDir, profile, log);

  log('\n  [4/4] Agent template');
  await updateAgentTemplate(aiClient, repoDir, profile, log);

  log('\n✅ All transformations complete!');
}

module.exports = {
  transformRepo,
  templateTransform,
  buildTokenMap,
  walkDir,
};

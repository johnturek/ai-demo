#!/usr/bin/env node
// scripts/build-new-workshop.js — Generate a customer-specific workshop repo
//
// Usage:
//   node scripts/build-new-workshop.js "Duke Energy"
//   node scripts/build-new-workshop.js                  (interactive prompt)
//   CUSTOMER="Duke Energy" npx just workshop:new

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const { getClient } = require('./lib/ai-client');
const { researchCustomer } = require('./lib/customer-research');
const { validateProfile, profileToDisplayString, createEmptyProfile } = require('./lib/profile-schema');
const { transformRepo } = require('./lib/transform');

// ── Helpers ──────────────────────────────────────────────────────────────────

function log(msg) { console.log(msg); }
function logError(msg) { console.error(`❌ ${msg}`); }
function logStep(step, msg) { console.log(`\n${'─'.repeat(60)}\n  Step ${step}: ${msg}\n${'─'.repeat(60)}`); }

function prompt(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    rl.question(question, answer => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function run(cmd, opts = {}) {
  return execSync(cmd, { encoding: 'utf8', stdio: opts.silent ? 'pipe' : 'inherit', ...opts });
}

function runCapture(cmd) {
  return execSync(cmd, { encoding: 'utf8', stdio: 'pipe' }).trim();
}

// ── Main Flow ────────────────────────────────────────────────────────────────

async function main() {
  log('\n🏗️  Workshop Generator — Create a Customer-Specific Workshop');
  log('═'.repeat(60));

  // Step 1: Get customer name
  logStep(1, 'Customer Name');
  let customerName = process.argv[2] || process.env.CUSTOMER || '';
  if (!customerName) {
    customerName = await prompt('  Enter the customer/company name: ');
  }
  if (!customerName) {
    logError('Customer name is required.');
    process.exit(1);
  }
  log(`  Customer: ${customerName}`);

  // Step 2: Detect AI backend
  logStep(2, 'AI Backend Detection');
  let aiClient;
  try {
    aiClient = getClient();
    log(`  ✅ Using: ${aiClient.name}`);
  } catch (err) {
    logError(err.message);
    process.exit(1);
  }

  // Step 3: AI Research
  logStep(3, 'AI-Powered Customer Research');
  log(`  Researching "${customerName}"... (this takes 10-30 seconds)`);
  let profile;
  try {
    profile = await researchCustomer(aiClient, customerName);
    // Ensure optional fields have defaults
    profile.workshopDate = profile.workshopDate || '';
    profile.workshopLocation = profile.workshopLocation || '';
    profile.presenterNames = profile.presenterNames || [];
    profile.repoOwner = profile.repoOwner || '';
  } catch (err) {
    logError(`Research failed: ${err.message}`);
    log('  Tip: Check your AI backend credentials and try again.');
    process.exit(1);
  }

  // Step 4: Display profile for review
  logStep(4, 'Review Customer Profile');
  log(profileToDisplayString(profile));

  // Validate
  const { valid, errors } = validateProfile(profile);
  if (!valid) {
    log('  ⚠️  Validation warnings:');
    errors.forEach(e => log(`    • ${e}`));
  }

  // Ask for confirmation
  const action = await prompt('  Proceed with this profile? (y)es / (e)dit JSON / (q)uit: ');
  if (action.toLowerCase().startsWith('q')) {
    log('\n  Cancelled. No changes made.');
    process.exit(0);
  }

  if (action.toLowerCase().startsWith('e')) {
    // Write profile to temp file for editing
    const tmpFile = path.join(process.cwd(), '.workshop-profile.json');
    fs.writeFileSync(tmpFile, JSON.stringify(profile, null, 2), 'utf8');
    log(`\n  📝 Profile saved to: ${tmpFile}`);
    log('  Edit the file, then re-run this script.');
    log(`  The script will pick up the edited profile automatically.\n`);
    process.exit(0);
  }

  // Check if there's an edited profile file to load
  const savedProfile = path.join(process.cwd(), '.workshop-profile.json');
  if (fs.existsSync(savedProfile) && !action.toLowerCase().startsWith('y')) {
    try {
      const edited = JSON.parse(fs.readFileSync(savedProfile, 'utf8'));
      Object.assign(profile, edited);
      log('  📂 Loaded edited profile from .workshop-profile.json');
    } catch (err) {
      log(`  ⚠️  Could not load edited profile: ${err.message}`);
    }
  }

  // Step 5: Determine repo owner
  logStep(5, 'GitHub Repository Setup');
  let repoOwner = profile.repoOwner;
  if (!repoOwner) {
    try {
      repoOwner = runCapture('gh api user --jq .login');
    } catch (_) {
      repoOwner = await prompt('  GitHub username or org for the new repo: ');
    }
  }
  profile.repoOwner = repoOwner;

  const repoName = `${profile.name.replace(/\s+/g, '-')}-Demo`;
  const fullRepo = `${repoOwner}/${repoName}`;
  log(`  Target repo: ${fullRepo}`);

  // Check if repo already exists
  let repoExists = false;
  try {
    runCapture(`gh repo view ${fullRepo} --json name`);
    repoExists = true;
  } catch (_) {
    // Repo doesn't exist, we'll create it
  }

  const cloneDir = path.join(process.cwd(), '..', repoName);

  if (repoExists) {
    log(`  ⚠️  Repo ${fullRepo} already exists.`);
    const overwrite = await prompt('  Re-run transformations on existing repo? (y/n): ');
    if (!overwrite.toLowerCase().startsWith('y')) {
      log('  Cancelled.');
      process.exit(0);
    }
    if (!fs.existsSync(cloneDir)) {
      log(`  Cloning ${fullRepo}...`);
      run(`gh repo clone ${fullRepo} "${cloneDir}"`, { silent: true });
    }
  } else {
    log(`  Creating repo from template...`);
    try {
      run(`gh repo create ${fullRepo} --template johnturek/{{ABBREV}}-demo --public --clone`, {
        cwd: path.dirname(cloneDir),
        silent: true,
      });
    } catch (err) {
      // gh repo create --clone puts it in the current directory with the repo name
      if (!fs.existsSync(cloneDir)) {
        logError(`Failed to create repo: ${err.message}`);
        log('  Fallback: cloning template repo directly...');
        run(`gh repo clone johnturek/{{ABBREV}}-demo "${cloneDir}"`, { silent: true });
      }
    }
    log(`  ✅ Repo created: ${fullRepo}`);
  }

  if (!fs.existsSync(cloneDir)) {
    logError(`Clone directory not found: ${cloneDir}`);
    process.exit(1);
  }

  // Step 6: Transform
  logStep(6, 'Transforming Workshop Content');
  await transformRepo(aiClient, cloneDir, profile, log);

  // Save the profile into the new repo for reference
  fs.writeFileSync(
    path.join(cloneDir, '.workshop-profile.json'),
    JSON.stringify(profile, null, 2),
    'utf8'
  );

  // Step 7: Commit and push
  logStep(7, 'Commit & Push');
  try {
    run(`git add -A`, { cwd: cloneDir, silent: true });
    run(`git commit -m "feat: customize workshop for ${profile.name}\n\nAuto-generated by build-new-workshop script.\n\nCo-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"`, {
      cwd: cloneDir,
      silent: true,
    });
    run(`git push`, { cwd: cloneDir, silent: true });
    log('  ✅ Changes committed and pushed');
  } catch (err) {
    log(`  ⚠️  Git commit/push issue: ${err.message}`);
    log('  You can manually commit from: ' + cloneDir);
  }

  // Step 8: Summary
  logStep(8, 'Done! 🎉');
  log(`
  ✅ Workshop repo created and customized for ${profile.name}

  📁 Local clone:   ${cloneDir}
  🌐 GitHub repo:   https://github.com/${fullRepo}
  🚀 Codespaces:    https://codespaces.new/${fullRepo}?quickstart=1

  Next steps:
  1. Review the generated content in the new repo
  2. Fill in workshop date/location in workshop/agenda.md
  3. Add presenter names
  4. Replace docs/*.txt with real customer documents (if available)
  5. Run \`npx just setup\` in the new repo to install dependencies
  6. Deliver the workshop! 🎤
`);

  // Clean up temp file
  if (fs.existsSync(savedProfile)) {
    fs.unlinkSync(savedProfile);
  }
}

main().catch(err => {
  logError(err.message);
  if (process.env.DEBUG) console.error(err.stack);
  process.exit(1);
});

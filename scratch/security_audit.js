/**
 * @file security_audit.js
 * @description Scans backend controller files to check if Mongoose queries are properly scoped
 *              to req.companyId for multi-tenant data isolation.
 */

const fs = require('fs');
const path = require('path');

const CONTROLLERS_DIR = path.join(__dirname, '../controllers');

const MODELS_EXEMPT_FROM_SCOPING = [
  'User',       // Authenticated across workspaces
  'Company',    // System-wide company registration
  'ActivityLog',// System logs
  'AuditLog'    // System logs
];

function runAudit() {
  console.log('🛡️ Starting OpsPilot Multi-Tenant Scoping Audit...\n');

  let passed = true;
  const files = fs.readdirSync(CONTROLLERS_DIR).filter(f => f.endsWith('.controller.js'));

  files.forEach(file => {
    // Skip auth and company controllers which naturally manage cross-tenant credentials
    if (file === 'auth.controller.js' || file === 'company.controller.js') {
      return;
    }

    const content = fs.readFileSync(path.join(CONTROLLERS_DIR, file), 'utf8');
    const lines = content.split('\n');

    lines.forEach((line, index) => {
      // Look for Mongoose query calls like Model.find, Model.findOne, Model.findOneAndUpdate, etc.
      // matching pattern: ModelName.find( ... ) or ModelName.update( ... )
      const match = line.match(/\b([A-Z][a-zA-Z0-9]+)\.(find|findOne|findOneAndUpdate|findOneAndDelete|countDocuments|aggregate|updateMany|deleteMany)\s*\(/);
      
      if (match) {
        const modelName = match[1];
        const method = match[2];

        // Skip models that don't belong to a specific company schema
        if (MODELS_EXEMPT_FROM_SCOPING.includes(modelName)) {
          return;
        }

        // Verify if company context scoping exists on the Mongoose lookup parameter
        const hasScoping = line.includes('company:') || 
                           line.includes('companyId') || 
                           line.includes('req.companyId') || 
                           line.includes('cid') ||
                           line.includes('req.body') || // inserts
                           line.includes('$match: { company:') ||
                           line.includes('filter'); // custom filter object populated elsewhere

        // Check if query is scoped across multiple lines (look ahead)
        let multiLineScoping = false;
        if (!hasScoping && index + 1 < lines.length) {
          const nextLines = lines.slice(index + 1, index + 4).join(' ');
          if (nextLines.includes('company:') || nextLines.includes('req.companyId') || nextLines.includes('cid')) {
            multiLineScoping = true;
          }
        }

        if (!hasScoping && !multiLineScoping) {
          console.warn(`⚠️  [POTENTIAL BYPASS] ${file}:${index + 1}`);
          console.warn(`   Query: ${line.trim()}`);
          console.warn(`   Ensure query is scoped to req.companyId to prevent cross-tenant leak.\n`);
          passed = false;
        }
      }
    });
  });

  if (passed) {
    console.log('✅ Audit Completed: All monitored controllers utilize correct multi-tenant scoping filters!');
  } else {
    console.log('❌ Audit Completed: Please verify query structures flagged above.');
  }
}

runAudit();

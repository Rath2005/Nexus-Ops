/**
 * @file syntax_linter.js
 * @description Recursively searches for and syntax-checks all JavaScript files in the project directory,
 *              excluding node_modules, to ensure no files contain compilation errors.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT_DIR = path.join(__dirname, '..');
const IGNORE_DIRS = ['node_modules', '.git', '.gemini'];

function walk(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      if (!IGNORE_DIRS.includes(file)) {
        walk(filePath, fileList);
      }
    } else if (file.endsWith('.js')) {
      fileList.push(filePath);
    }
  });
  return fileList;
}

function checkSyntax() {
  console.log('🔍 Initiating Full Project JS Code Lint & Syntax Audit...\n');

  const jsFiles = walk(ROOT_DIR);
  let failed = 0;

  jsFiles.forEach(file => {
    const relativePath = path.relative(ROOT_DIR, file);
    try {
      // Runs node --check which compiles the JS file syntax without executing
      execSync(`node --check "${file}"`, { stdio: 'ignore' });
      console.log(`✅ [OK] ${relativePath}`);
    } catch (err) {
      console.error(`❌ [SYNTAX ERROR] in ${relativePath}`);
      failed++;
    }
  });

  console.log(`\n📊 Audit Summary:`);
  console.log(`   Scanned: ${jsFiles.length} JavaScript files`);
  console.log(`   Passed:  ${jsFiles.length - failed}`);
  console.log(`   Failed:  ${failed}`);

  if (failed > 0) {
    process.exit(1);
  }
}

checkSyntax();

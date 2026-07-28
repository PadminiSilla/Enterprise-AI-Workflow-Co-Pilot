const fs = require('fs');
const path = require('path');
const root = process.cwd();
const invalid = [];
function isValidName(name) {
  return typeof name === 'string' && name.length > 0 && !name.includes('\u0000');
}
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.') || entry.name === 'dist' || entry.name === 'build') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.isFile() && entry.name === 'package.json') {
      const rel = path.relative(root, full).replace(/\\/g, '/');
      let data;
      try {
        data = JSON.parse(fs.readFileSync(full, 'utf8'));
      } catch (e) {
        invalid.push({ file: rel, error: 'parse error', message: e.message });
        continue;
      }
      if (!isValidName(data.name)) invalid.push({ file: rel, field: 'name', value: data.name });
      if (!isValidName(data.version)) invalid.push({ file: rel, field: 'version', value: data.version });
      for (const field of ['dependencies','devDependencies','peerDependencies','optionalDependencies']) {
        if (!data[field] || typeof data[field] !== 'object') continue;
        for (const depName of Object.keys(data[field])) {
          if (!isValidName(depName)) invalid.push({ file: rel, field: field, dep: depName, issue: 'invalid dependency name' });
          const depVal = data[field][depName];
          if (depVal == null) invalid.push({ file: rel, field: field, dep: depName, issue: 'null dependency version' });
          if (typeof depVal !== 'string') invalid.push({ file: rel, field: field, dep: depName, issue: 'non-string dependency version', value: depVal });
        }
      }
      if (data.workspaces && !Array.isArray(data.workspaces)) invalid.push({ file: rel, field: 'workspaces', issue: 'not array' });
      if (data.private === undefined) {
        // ignore
      }
    }
  }
}
walk(root);
if (invalid.length === 0) {
  console.log('OK');
} else {
  console.log(JSON.stringify(invalid, null, 2));
}

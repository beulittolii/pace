// Refresh the offline copy without changing the rest of the operator page.
const fs = require('node:fs');
const page = require.resolve('../firestore-rules.html');
const rules = fs.readFileSync(require.resolve('../firestore.rules'), 'utf8')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const html = fs.readFileSync(page, 'utf8');
fs.writeFileSync(page, html.replace(/(<textarea id="rules"[^>]*>)[\s\S]*?<\/textarea>/,
  (_, start) => `${start}${rules}</textarea>`));

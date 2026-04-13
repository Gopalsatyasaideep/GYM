const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  fs.readdirSync(dir).forEach(f => {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) {
      results = results.concat(walk(p));
    } else if (p.match(/\.(jsx|js)$/)) {
      results.push(p);
    }
  });
  return results;
}

const srcDir = path.join(__dirname, '..', '..', 'frontend', 'src');
const files = walk(srcDir);

// Double-encoded UTF-8 patterns (mojibake)
// When UTF-8 bytes are interpreted as Windows-1252 then re-encoded as UTF-8
const replacements = [
  // Em-dash: U+2014 (UTF-8: E2 80 94) → Win-1252: â € "
  ['\u00e2\u20ac\u201d', '\u2014'],  // — 
  // En-dash: U+2013 (UTF-8: E2 80 93) → Win-1252: â € \u201c
  ['\u00e2\u20ac\u201c', '\u2013'],  // –
  // Right single quote: U+2019 (UTF-8: E2 80 99) → Win-1252: â € ™
  ['\u00e2\u20ac\u2122', '\u2019'],  // '
  // Left single quote: U+2018 (UTF-8: E2 80 98)  → Win-1252: â € ˜
  ['\u00e2\u20ac\u02dc', '\u2018'],  // '
  // Bullet: U+2022 (UTF-8: E2 80 A2) → Win-1252: â € ¢
  ['\u00e2\u20ac\u00a2', '\u2022'],  // •
  // Ellipsis: U+2026 (UTF-8: E2 80 A6) → Win-1252: â € ¦
  ['\u00e2\u20ac\u00a6', '\u2026'],  // …
];

let totalFixed = 0;

files.forEach(f => {
  let content = fs.readFileSync(f, 'utf8');
  let changed = false;

  replacements.forEach(([bad, good]) => {
    if (content.includes(bad)) {
      content = content.split(bad).join(good);
      changed = true;
    }
  });

  if (changed) {
    fs.writeFileSync(f, content, 'utf8');
    totalFixed++;
    console.log('Fixed:', path.relative(srcDir, f));
  }
});

console.log(`\n${totalFixed} files fixed.`);

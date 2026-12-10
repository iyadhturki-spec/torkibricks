// Run after `expo export -p web`: lists every file of the web build so the service worker can
// store them all for offline play, and adds a 404 page that opens the app (for simple hosts).
const fs = require('fs');
const path = require('path');
const dist = path.join(__dirname, '..', process.argv[2] || 'dist');
const files = [];
(function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full);
    else files.push(path.relative(dist, full).split(path.sep).join('/'));
  }
})(dist);
const keep = files.filter((f) => !['sw.js', 'precache.json', 'metadata.json', '404.html'].includes(f) && !f.endsWith('.map'));
fs.writeFileSync(path.join(dist, 'precache.json'), JSON.stringify(keep));
fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, '404.html'));
console.log(`offline list: ${keep.length} files`);

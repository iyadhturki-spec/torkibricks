// Look before rendering: node content/stills.js <folder> <id>:<seconds>[,<seconds>...] ...
const fs = require('fs');
const path = require('path');
const { openFilm } = require('./serve');
(async () => {
  const [out, ...asks] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const { page, close } = await openFilm();
  for (const ask of asks) {
    const [id, times] = ask.split(':');
    const info = await page.evaluate((i) => film.open(i), id);
    for (const t of (times || String(info.cover)).split(',')) {
      const began = Date.now();
      const shots = await page.evaluate((s) => film.frame(s), Number(t));
      ['en', 'ar'].forEach((l, i) => fs.writeFileSync(path.join(out, `${id}-${t}-${l}.jpg`), Buffer.from(shots[i].split(',')[1], 'base64')));
      console.log(id, t, 'of', info.seconds.toFixed(1), `${Date.now() - began} ms`);
    }
  }
  await close();
})();

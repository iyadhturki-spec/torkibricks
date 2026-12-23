// Makes the channel pictures: node content/channel.js <folder>
const fs = require('fs');
const path = require('path');
const { openFilm, root } = require('./serve');
(async () => {
  const out = process.argv[2];
  fs.mkdirSync(out, { recursive: true });
  const { page, close } = await openFilm();
  const save = (name, url) => fs.writeFileSync(path.join(out, name), Buffer.from(url.split(',')[1], 'base64'));
  save('banner-2560x1440.png', await page.evaluate(() => film.banner()));
  for (const s of ['challenge', 'trains', 'blueprint', 'changed']) for (const l of ['en', 'ar']) save(`playlist-${s}-${l}.png`, await page.evaluate(([a, b]) => film.playlist(a, b), [s, l]));
  // The profile picture is the app's own icon, so the channel and the app are recognised as one.
  fs.copyFileSync(path.join(root, 'assets/images/icon.png'), path.join(out, 'profile-picture.png'));
  await close();
})();

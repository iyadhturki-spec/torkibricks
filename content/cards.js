// Makes the printable build cards, one A4 PDF per language: node content/cards.js <folder> [set, 1 or 2]
// Two pages a build (what you need, then the steps), then the blueprint puzzles and, from set two, "What changed?", with answers.
const fs = require('fs');
const path = require('path');
const { openFilm } = require('./serve');

const T = {
  en: { dir: 'ltr', title: 'Build cards', need: 'You need', pieces: 'pieces', steps: 'Steps', trains: 'What it trains', limit: '20-brick challenge', puzzles: 'Blueprint puzzles', puzzlesHow: 'Each row is one build, seen from the front, from the right and from above. Build it, then check the next page.', spot: 'What changed?', spotHow: 'Look at the first picture, cover it, then look at the second. What is different? The answers are on the next page.', answers: 'Answers', answersHow: 'Your build may be different and still match all three pictures. That counts too.', note: 'Works with any building bricks. If you do not have a piece, use another colour or two smaller ones.', copy: 'Free to print and share for home, school and clinic use.' },
  ar: { dir: 'rtl', title: 'بطاقات البناء', need: 'تحتاج إلى', pieces: 'قطعة', steps: 'الخطوات', trains: 'ماذا يدرّب', limit: 'تحدّي الـ٢٠ قطعة', puzzles: 'ألغاز المخطّط', puzzlesHow: 'كل صف بناء واحد، من الأمام ومن اليمين ومن الأعلى. ابنِه ثم راجع الصفحة التالية.', spot: 'ماذا تغيّر؟', spotHow: 'انظر إلى الصورة الأولى ثم غطِّها، وانظر إلى الثانية. ما المختلف؟ الأجوبة في الصفحة التالية.', answers: 'الأجوبة', answersHow: 'قد يختلف بناؤك ويطابق الصور الثلاث، وهذا صحيح أيضًا.', note: 'تصلح أي مكعبات بناء. إن لم تجد قطعة فاستعمل لونًا آخر أو قطعتين أصغر.', copy: 'الطباعة والمشاركة مجانية للبيت والمدرسة والعيادة.' },
};
const KIND = {
  en: { brick: 'brick', plate: 'plate', tile: 'tile', slope: 'slope', round: 'round', arch: 'arch', fence: 'fence' },
  ar: { brick: 'مكعّب', plate: 'لوح', tile: 'بلاطة', slope: 'منحدر', round: 'دائرية', arch: 'قوس', fence: 'سور' },
};
/** Pieces that go on in one step: neighbours in the order, at one height, four at most. */
function steps(bricks) {
  const out = [];
  bricks.forEach((b, i) => {
    const last = out[out.length - 1];
    if (last && last.length < 4 && last[0].z === b.z) last.push(b);
    else out.push([b]);
  });
  return out;
}
const look = (b) => ({ w: Math.max(b.w, b.d), d: Math.min(b.w, b.d), color: b.color, ...(b.kind ? { kind: b.kind } : {}), ...(b.kind === 'slope' ? { w: b.w, d: b.d, face: b.face } : {}) });
const keyOf = (b) => JSON.stringify([Math.min(b.w, b.d), Math.max(b.w, b.d), b.color, b.kind || 'brick']);
function parts(bricks) {
  const m = new Map();
  for (const b of bricks) m.has(keyOf(b)) ? m.get(keyOf(b)).n++ : m.set(keyOf(b), { b, n: 1 });
  return [...m.values()];
}

(async () => {
  const [out, set = '1'] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const { page, close } = await openFilm();
  const F = await page.evaluate(() => film.facts());
  const small = new Map();
  const icon = async (b) => {
    const k = keyOf(b);
    if (!small.has(k)) small.set(k, await page.evaluate((l) => film.piece(l, 200, 150), look(b)));
    return small.get(k);
  };
  const S = F.SETS[Number(set) - 1];
  const ids = [...S.challenge, ...S.trains];
  const pics = {};
  for (const id of ids) {
    const bricks = F.BUILDS[id];
    const list = steps(bricks);
    let n = 0;
    pics[id] = { big: await page.evaluate((i) => film.build(i, 99, 1300, 900), id), steps: [] };
    for (const s of list) {
      n += s.length;
      pics[id].steps.push({ img: await page.evaluate(([i, c]) => film.build(i, c, 600, 520, { zoom: 0.97 }), [id, n]), add: parts(s) });
    }
    for (const b of bricks) await icon(b);
  }
  const puzzle = S.blueprint;
  const spots = [];
  for (const id of S.changed) {
    const [was, one, two] = await page.evaluate((i) => [null, 0, 1].map((r) => film.spot(i, r, 900, 700)), id);
    spots.push({ id, r: 0, was, now: one }, { id, r: 1, was, now: two });
  }
  for (const lang of ['en', 'ar']) {
    const t = T[lang];
    const num = (n) => (lang === 'ar' ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));
    const name = (b) => `<bdi dir="ltr">${num(Math.min(b.w, b.d))}×${num(Math.max(b.w, b.d))}</bdi> ${KIND[lang][b.kind || 'brick']}`;
    const foot = `<footer><b>${F.BRAND.name[lang]}</b><span>${t.copy}</span></footer>`;
    const pages = ids.map((id) => {
      const c = F.CHALLENGE[id];
      const w = F.TRAINS[id];
      const list = parts(F.BUILDS[id]);
      const p = pics[id];
      const cols = p.steps.length > 6 ? 3 : 2;
      return `<section><header><h1>${(c || w).name[lang]}</h1><i class="${c ? 'red' : 'green'}">${c ? t.limit : `${t.trains}: ${w.skill[lang]}`}</i></header>
        <img class="big" src="${p.big}">
        ${w ? `<p class="why">${w.why[lang]} <b>${F.TRAINS_LABEL.home[lang]}:</b> ${w.home[lang]}</p>` : ''}
        <h2>${t.need} <small>${num(F.BUILDS[id].length)} ${lang === 'ar' && F.BUILDS[id].length <= 10 ? 'قطع' : t.pieces}</small></h2>
        <ul class="parts">${list.map(({ b, n }) => `<li><img src="${small.get(keyOf(b))}"><b dir="ltr">${num(n)}×</b><span>${name(b)}</span></li>`).join('')}</ul>
        <p class="note">${t.note}</p>${foot}</section>
      <section><header><h1>${(c || w).name[lang]}</h1><i class="grey">${t.steps}</i></header>
        <ol class="c${cols}">${p.steps.map((s, i) => `<li><b class="n">${num(i + 1)}</b><div class="add">${s.add.map(({ b, n }) => `<span><img src="${small.get(keyOf(b))}">${n > 1 ? `<b dir="ltr">${num(n)}×</b>` : ''}</span>`).join('')}</div><img src="${s.img}"></li>`).join('')}</ol>${foot}</section>`;
    });
    const rows = [];
    const answers = [];
    for (const id of puzzle) {
      const v = [];
      for (const k of ['front', 'side', 'top']) v.push(await page.evaluate(([a, b, l]) => film.views(a, b, l), [id, k, lang]));
      rows.push(`<div class="puzzle"><h3>${F.BLUEPRINT[id].name[lang]}<small>${F.BLUEPRINT[id].level[lang]}</small></h3><div>${v.map((x) => `<img src="${x}">`).join('')}</div></div>`);
      answers.push(`<div class="answer"><h3>${F.BLUEPRINT[id].name[lang]}<small>${F.BLUEPRINT[id].level[lang]}</small></h3><img src="${await page.evaluate((i) => film.build(i, 99, 900, 760, { angle: 0.55, tilt: 0.5 }), id)}"></div>`);
    }
    pages.push(`<section><header><h1>${t.puzzles}</h1></header><p class="how">${t.puzzlesHow}</p>${rows.join('')}${foot}</section>`, `<section><header><h1>${t.answers}</h1></header><p class="how">${t.answersHow}</p><div class="answers">${answers.join('')}</div>${foot}</section>`);
    if (spots.length) {
      const row = (s, i) => `<div class="puzzle spot"><h3>${num(i + 1)}<small>${F.CHANGED[s.id].name[lang]}</small></h3><div><figure><img src="${s.was}"><figcaption>${F.CHANGED_SAY.before[lang]}</figcaption></figure><figure><img src="${s.now}"><figcaption>${F.CHANGED_SAY.after[lang]}</figcaption></figure></div></div>`;
      // The answers to the puzzles and to the changes share the last page.
      const last = pages.pop();
      pages.push(`<section><header><h1>${t.spot}</h1></header><p class="how">${t.spotHow}</p>${spots.map(row).join('')}${foot}</section>`,
        last.replace(foot, `<div class="found"><h3>${t.spot}</h3><ol class="plain">${spots.map((s, i) => `<li><b>${num(i + 1)}</b> ${F.CHANGED[s.id].answers[s.r][lang]}</li>`).join('')}</ol></div>${foot}`));
    }
    const html = `<!doctype html><html lang="${lang}" dir="${t.dir}"><meta charset="utf-8"><title>${F.BRAND.name[lang]}: ${t.title}</title><style>
      @font-face{font-family:Baloo;src:url(/font-bold.ttf);font-weight:700}@font-face{font-family:Baloo;src:url(/font-black.ttf);font-weight:800}
      @page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}
      body{font:700 13pt/1.45 Baloo;color:#2A2542}
      section{width:210mm;height:297mm;padding:13mm 14mm 11mm;display:flex;flex-direction:column;page-break-after:always;overflow:hidden}
      section:last-child{page-break-after:auto}
      header{display:flex;align-items:center;justify-content:space-between;gap:8mm;margin-bottom:4mm}
      h1{font-size:34pt;font-weight:800;line-height:1.2}
      header i{font-style:normal;font-weight:800;font-size:13pt;padding:1.5mm 5mm;border-radius:3mm;white-space:nowrap}
      .red{background:#F0705A;color:#fff;box-shadow:0 1mm #C24A36}.green{background:#2B8F66;color:#fff;box-shadow:0 1mm #1D6B4B}.grey{background:#EFE6D3;box-shadow:0 1mm #D9CCB0}
      .big{display:block;width:100%;flex:1;min-height:0;object-fit:contain;background:#FFF7E8;border-radius:6mm}
      h2{font-size:19pt;font-weight:800;margin:5mm 0 2mm}h2 small{font-size:13pt;font-weight:700;color:#6A6485;margin-inline-start:2mm}
      .why{margin-top:5mm}
      .parts{list-style:none;display:grid;grid-template-columns:repeat(4,1fr);gap:2.5mm 3mm}
      .parts li{display:grid;grid-template-columns:auto auto 1fr;align-items:center;gap:1.5mm;font-size:11.5pt;line-height:1.2}
      .parts img{width:18mm}.parts b{font-weight:800;font-size:14pt}
      .note{margin-top:5mm;color:#6A6485;font-size:11pt}
      ol{list-style:none;display:grid;gap:3mm;flex:1;grid-auto-rows:1fr;min-height:0}.c3{grid-template-columns:repeat(3,1fr)}.c2{grid-template-columns:repeat(2,1fr)}
      ol li{border:.5mm solid #E7DCC6;border-radius:4mm;padding:2mm;position:relative;display:flex;flex-direction:column;min-height:0;overflow:hidden}
      ol li>img{width:100%;flex:1;min-height:0;object-fit:contain}
      .n{font-size:18pt;font-weight:800;line-height:1;position:absolute;top:3mm;inset-inline-start:3mm}
      .add{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:1mm;min-height:11mm;padding-inline-start:9mm}
      .add span{display:flex;align-items:center;font-size:10pt}.add img{width:14mm}
      .how{margin-bottom:4mm}
      h3{font-size:15pt;font-weight:800;line-height:1.2}h3 small{display:block;font-size:11pt;color:#6A6485;font-weight:700}
      .puzzle{display:grid;grid-template-columns:26mm 1fr;align-items:center;flex:1;border-top:.5mm solid #E7DCC6;min-height:0}
      .puzzle>div{display:flex;justify-content:space-around}.puzzle img{height:50mm}
      .spot img{height:46mm}figure{text-align:center}figcaption{font-size:11pt;color:#6A6485}
      .found{margin-top:7mm}ol.plain{display:block}ol.plain li{display:block;border:0;padding:1mm 0}
      .answers{display:grid;grid-template-columns:1fr 1fr;gap:6mm;flex:1;min-height:0}.answer{border:.5mm solid #E7DCC6;border-radius:5mm;padding:5mm;display:flex;flex-direction:column;min-height:0}.answer img{width:100%;flex:1;min-height:0;object-fit:contain}
      footer{display:flex;justify-content:space-between;margin-top:4mm;font-size:10pt;color:#6A6485}footer b{color:#2A2542;font-weight:800;font-size:12pt}
    </style>${pages.join('')}`;
    const print = await page.context().newPage();
    await print.goto(page.url());
    await print.setContent(html, { waitUntil: 'load' });
    await print.evaluate(() => document.fonts.ready);
    await print.pdf({ path: path.join(out, `build-cards-${set === '1' ? '' : `set-${set}-`}${lang}.pdf`), preferCSSPageSize: true, printBackground: true });
    await print.close();
  }
  await close();
})();

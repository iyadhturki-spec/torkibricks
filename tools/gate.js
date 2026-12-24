// Answers the question at the grown-ups gate, when it is asked. Once answered it stays open for ten minutes.
module.exports = async function gate(page) {
  await page.waitForSelector('[data-testid="share-gate-ok"]:visible, [data-testid="skills-share"]:visible', { timeout: 15000 });
  const ok = page.locator('[data-testid="share-gate-ok"]:visible').first();
  if (!(await ok.count())) return;
  const sum = await page.evaluate(() => { const m = document.body.innerText.match(/(\d+)\s*×\s*(\d+)/); return Number(m[1]) * Number(m[2]); });
  await page.locator('input:visible').first().fill(String(sum));
  await ok.click();
  await page.waitForSelector('[data-testid="skills-share"]:visible');
};

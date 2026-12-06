// Accessibility sweep with axe, in both colour schemes: the Lab wall in every
// theme, every piece page, the docs index and every docs page; then /lab, the
// wall and every docs page again on a phone. Serious and critical violations fail.
//   TUTN_TEST_URL=http://127.0.0.1:5178 node scripts/test_kit_a11y.cjs
const { chromium } = require(process.env.TUTN_PLAYWRIGHT_MODULE || 'playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const { kitPieces } = require('../shared/kit.mjs');
const { slantDocs } = require('../shared/slant-docs.mjs');

const origin = (process.env.TUTN_TEST_URL || 'http://127.0.0.1:5175').replace(/\/$/, '');
// The docs index and every docs page.
const docsPages = ['', ...slantDocs.map(entry => `/${entry.slug}`)];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const failures = [];
  let checked = 0;
  try {
    // Both schemes on a desktop, then a phone, where wide tables scroll inside their wrappers.
    for (const { colorScheme, width, phone } of [{ colorScheme: 'dark', width: 1280 }, { colorScheme: 'light', width: 1280 }, { colorScheme: 'light', width: 375, phone: true }]) {
      const context = await browser.newContext({ colorScheme, viewport: { width, height: phone ? 812 : 900 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      const sweep = async (path, scope, ready = scope) => {
        await page.goto(`${origin}${path}`);
        await page.locator(ready).first().waitFor();
        await page.waitForTimeout(300);
        const results = await new AxeBuilder({ page }).include(scope).analyze();
        checked++;
        for (const violation of results.violations) {
          if (!['serious', 'critical'].includes(violation.impact)) continue;
          const sample = violation.nodes[0]?.target?.[0] ?? '';
          failures.push(`${colorScheme} ${width}px ${path}: ${violation.id} (${violation.impact}) × ${violation.nodes.length}: ${violation.help} (e.g. ${sample})`);
        }
      };
      // The wall is a lazy chunk; wait for its cards before measuring.
      await sweep('/lab', '.lab-page', '.lab-advert-stage .kit-card');
      if (phone) {
        await sweep('/lab/components', '.lab-page', '.kit-wall .kit-card');
        for (const path of docsPages) await sweep(`/lab/slant/docs${path}`, '.docs-page', '.docs-main :is(.docs-section, .docs-notes)');
        await context.close();
        continue;
      }
      for (const theme of ['sage', 'moon', 'ember', 'paper']) await sweep(`/lab/components?theme=${theme}`, '.lab-page', '.kit-wall .kit-card');
      // Every piece, the Loader among them (its old /lab/loaders gallery redirects to its docs, swept below).
      for (const piece of kitPieces) await sweep(`/lab/${piece.slug}`, '.kit-page');
      // Every docs page has a section or, like the changelog, notes alone.
      for (const path of docsPages) await sweep(`/lab/slant/docs${path}`, '.docs-page', '.docs-main :is(.docs-section, .docs-notes)');
      await context.close();
    }
  } finally {
    await browser.close();
  }
  if (failures.length) { console.error(failures.join('\n')); console.error(`${failures.length} accessibility failure(s) across ${checked} pages.`); process.exit(1); }
  console.log(`axe found no serious or critical issues across ${checked} page checks (both colour schemes: the wall in four themes, every piece, the docs; and /lab, the wall and every docs page at 375px).`);
})().catch(error => { console.error(error); process.exit(1); });

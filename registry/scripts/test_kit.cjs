// Slant in the browser: the piece pages render with notes and both sources,
// the theme travels in the URL and persists to the wall, the wall filters,
// the docs index answers at /kit and /lab/kit and lists every piece, the
// tokens page lists every token, the theme builder restyles its preview and
// runs the contrast gate, the docs sidebar lists every component and marks
// the current page, a piece links to its component docs, missing pieces are
// 404s, the hosted stylesheet, tokens, registry, agent skill and MCP server
// card serve, and /lab and the docs fit 320, 375 and 768px.
//   TUTN_TEST_URL=http://127.0.0.1:5178 node scripts/test_kit.cjs
const { chromium } = require(process.env.TUTN_PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');

const origin = (process.env.TUTN_TEST_URL || 'http://127.0.0.1:5175').replace(/\/$/, '');

(async () => {
  // Counts come from the registry, so a new piece does not break the checks.
  const { kitPieces } = await import('../shared/kit.mjs');
  const { slantComponents } = await import('../shared/slant-components.mjs');
  const tokenSource = require('../shared/kit-tokens.json');
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = [];
    // The browser abandons a cross-document view transition when the new page's CSS is not
    // parsed in time (the dev server injects it from JS); that is not an app error.
    page.on('pageerror', error => { if (!/ViewTransition opt-in disabled/.test(error.message)) errors.push(`${page.url()}: ${error.message}`); });

    // A piece page: server-rendered notes, the live piece, both sources.
    const raw = await (await page.request.get(`${origin}/lab/buttons-and-badges`)).text();
    assert.match(raw, /<h1[^>]*>Buttons &amp; badges<\/h1>/, 'The piece page is server-rendered');
    assert.match(raw, /Keyboard/);
    await page.goto(`${origin}/lab/buttons-and-badges?theme=moon`);
    await page.getByRole('heading', { name: 'Buttons & badges', exact: true }).waitFor();
    await page.locator('.kit-page-stage .sl-btn').first().waitFor();
    assert.equal(await page.locator('.kit-page-stage').getAttribute('data-theme'), 'moon', 'The theme comes from the URL');
    await page.getByRole('tab', { name: 'SwiftUI', exact: true }).click();
    assert.match(await page.locator('.code-view pre').innerText(), /struct ButtonsAndBadges/);
    assert.ok((await page.locator('.kit-keys tr').count()) >= 2, 'Keyboard notes');
    await page.getByRole('radio', { name: 'Paper', exact: true }).click();
    assert.equal(await page.locator('.kit-page-stage').getAttribute('data-theme'), 'paper');
    assert.match(page.url(), /theme=paper/, 'The theme is written back to the URL');
    await page.getByRole('link', { name: /^Next/ }).click();
    await page.getByRole('heading', { name: 'Agent status', exact: true }).waitFor();
    assert.match(page.url(), /theme=paper/, 'Prev/next keep the theme');

    // A piece links to the docs of the component it is built from.
    await page.goto(`${origin}/lab/buttons-and-badges`);
    await page.getByRole('link', { name: 'Component docs' }).click();
    await page.getByRole('heading', { name: 'Button', exact: true }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/lab/slant/docs/button');

    // The nine loaders are one Loader piece: an old loader path lands on it,
    // and its variant switch redraws the stage. (Reduced motion: no pause button.)
    await page.goto(`${origin}/lab/pixel-cube`);
    await page.getByRole('heading', { name: 'Loader', exact: true }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/lab/loader', '/lab/pixel-cube redirects to /lab/loader');
    // The live piece mounts after hydration; wait for it.
    const variants = page.getByRole('radiogroup', { name: 'Loader variant' });
    await variants.waitFor();
    assert.equal(await variants.getByRole('radio').count(), 9, 'A segment per variant');
    assert.equal(await page.locator('.kit-page-stage .sl-loader').getAttribute('data-variant'), 'pixel-cube');
    await variants.getByRole('radio', { name: 'Helix', exact: true }).click();
    assert.equal(await page.locator('.kit-page-stage .sl-loader').getAttribute('data-variant'), 'helix', 'Choosing a variant redraws the stage');
    assert.equal(await page.locator('.kit-page-stage .sl-ld-helix').count(), 1);
    assert.equal(await page.getByRole('button', { name: 'Pause', exact: true }).count(), 0, 'Reduced motion hides pause');

    // The wall remembers the theme and filters.
    await page.goto(`${origin}/lab/components`);
    await page.locator('.kit-wall-frame').waitFor();
    assert.equal(await page.locator('.kit-wall-frame').getAttribute('data-theme'), 'paper', 'The wall shares the chosen theme');
    const cardTitle = page.locator('.kit-card h3 a').first();
    assert.match(await cardTitle.getAttribute('href'), /^\/lab\//, 'Cards link to their pages');
    await page.getByRole('button', { name: 'Data', exact: true }).click();
    assert.equal(await page.locator('.kit-card').count(), kitPieces.filter(piece => piece.category === 'data').length);
    assert.equal(await page.locator('.fig-card').count(), 0);
    await page.getByRole('button', { name: 'Loaders', exact: true }).click();
    assert.equal(await page.locator('.kit-card').count(), 1, 'The loaders are one piece on the wall');
    assert.equal(await page.locator('.kit-card .sl-loader').count(), 1);
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await page.getByLabel('Search the kit').fill('verification');
    assert.equal(await page.locator('.kit-card').count(), 1);
    await page.getByLabel('Search the kit').fill('zzzz');
    assert.equal(await page.locator('.quiet-note').count(), 1, 'An empty filter says so');

    // The docs index, its aliases, the tokens page, and a missing piece.
    await page.goto(`${origin}/kit`);
    await page.getByRole('heading', { name: 'Slant docs', exact: true }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/lab/slant/docs', '/kit is an alias of the docs index');
    // The docs view is a lazy chunk behind a fallback; wait for its index before counting.
    await page.locator('.kit-index a').first().waitFor();
    assert.equal(await page.locator('.kit-index a').count(), kitPieces.length, 'The docs index lists every piece');
    assert.ok((await page.locator('.kit-promises li').count()) >= 5, 'The docs index states the promises');
    await page.goto(`${origin}/lab/kit`);
    await page.getByRole('heading', { name: 'Slant docs', exact: true }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/lab/slant/docs', '/lab/kit is an alias of the docs index');
    await page.goto(`${origin}/lab/slant/docs/tokens`);
    await page.locator('.docs-token-table tbody tr').first().waitFor();
    assert.ok((await page.locator('.docs-token-table tbody tr').count()) >= 12, 'The tokens page lists every token');

    // The docs sidebar: "Get started" (the index first, SwiftUI and the changelog last), then
    // every live component whose page isn't a guide, A to Z, the current page marked once.
    // A link's label is its title, then the "new" marker for this release's components.
    // The subheader marks the docs as the current section; on phones the sidebar folds.
    const { slantComponents } = await import('../shared/slant-components.mjs');
    await page.goto(`${origin}/lab/slant/docs/button`);
    const sidebar = page.getByRole('navigation', { name: 'Contents' });
    const guides = await sidebar.getByRole('list', { name: 'Get started' }).getByRole('link').evaluateAll(links => links.map(link => new URL(link.href).pathname));
    assert.equal(guides[0], '/lab/slant/docs', 'Get started opens with the index');
    assert.deepEqual(guides.slice(-2), ['/lab/slant/docs/swiftui', '/lab/slant/docs/changelog'], 'SwiftUI and the changelog close Get started');
    const components = await sidebar.getByRole('list', { name: 'Components' }).getByRole('link').evaluateAll(links => links.map(link => (link.querySelector('.sl-sidebar-label') ?? link).firstChild.textContent));
    const live = slantComponents.filter(item => item.status !== 'deprecated' && !guides.includes(`/lab/slant/docs/${item.docs}`));
    assert.deepEqual(components, live.map(item => item.name).sort((a, b) => a.localeCompare(b, 'en')), 'The sidebar lists every live component not under Get started, A to Z');
    assert.equal(await sidebar.locator('[aria-current="page"]').count(), 1, 'One link in the sidebar is the current page');
    assert.equal(await sidebar.getByRole('list', { name: 'Components' }).locator('[aria-current="page"]').getAttribute('href'), '/lab/slant/docs/button');
    assert.equal(await page.locator('.subheader-bar [aria-current="page"]').count(), 0, 'The subheader does not repeat the current page');
    assert.equal(await page.locator('.subheader-bar a[href="/lab/slant/docs"]').getAttribute('aria-current'), 'true', 'The subheader marks the docs section');
    await page.setViewportSize({ width: 375, height: 800 });
    // Phones hide the column; Contents opens the same links in a drawer, on the current page.
    // The button sits beside the nav, in the sidebar's root: the nav holds the links.
    const toggle = page.locator('.docs-sidebar').getByRole('button', { name: 'Contents' });
    assert.equal(await toggle.getAttribute('aria-haspopup'), 'dialog');
    assert.ok(!(await sidebar.locator('[aria-current="page"]').first().isVisible()), 'Phones hide the column');
    await toggle.click();
    const drawer = page.getByRole('dialog', { name: 'Contents' });
    await drawer.waitFor();
    const inDrawer = drawer.locator('[aria-current="page"]');
    assert.equal(await inDrawer.getAttribute('href'), '/lab/slant/docs/button', 'The drawer marks the current page');
    assert.ok(await inDrawer.evaluate(link => link === document.activeElement), 'Opening it focuses the current page');
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'hidden' });
    assert.ok(await toggle.evaluate(button => button === document.activeElement), 'Escape closes it and focus returns to Contents');
    await page.setViewportSize({ width: 1280, height: 900 });

    const missing = await page.request.get(`${origin}/lab/no-such-piece`);
    assert.equal(missing.status(), 404);
    const css = await page.request.get(`${origin}/kit/slant.css`);
    assert.equal(css.status(), 200);
    assert.match(await css.text(), /--sl-accent: #abbba1/);
    const tokens = await page.request.get(`${origin}/kit/tokens.json`);
    assert.equal(tokens.status(), 200);
    assert.equal((await tokens.json()).themes.paper.scheme, 'light');
    // What coding agents read: the registry, one item per component, the skill, and the MCP server card.
    const registry = await page.request.get(`${origin}/kit/registry.json`);
    assert.equal(registry.status(), 200);
    assert.deepEqual((await registry.json()).components.map(entry => entry.name), slantComponents.map(entry => entry.name), 'The registry lists every component');
    const button = await (await page.request.get(`${origin}/kit/r/Button.json`)).json();
    assert.ok(button.props.Button.some(prop => prop.name === 'variant') && button.usage && button.source.code, 'A registry item has props, usage and source');
    const skill = await page.request.get(`${origin}/kit/skills/slant/SKILL.md`);
    assert.equal(skill.status(), 200);
    assert.match(await skill.text(), /^---\nname: slant\n/);
    const files = (await (await page.request.get(`${origin}/kit/skills/slant/files.txt`)).text()).trim().split('\n');
    assert.ok(files.includes('components/Button.md'), 'files.txt lists the component pages');
    const card = await page.request.get(`${origin}/.well-known/mcp/server.json`);
    assert.equal(card.status(), 200);
    assert.ok((await card.json()).tools.some(tool => tool.name === 'get_component'), 'The server card lists the tools');

    // The theme builder: a preset restyles the live preview, a low-contrast colour fails the
    // build's contrast gate, and the CSS export follows the edit.
    await page.goto(`${origin}/lab/slant/docs/theme`);
    const builder = page.locator('.tb');
    await builder.locator('.tb-summary').waitFor();
    const paper = tokenSource.themes.paper.color;
    const checks = Object.keys(tokenSource.contrast).filter(pair => pair.includes('/')).length;
    await builder.getByRole('button', { name: 'Paper' }).click();
    assert.equal(await builder.locator('.tb-preview').evaluate(element => getComputedStyle(element).getPropertyValue('--sl-bg').trim()), paper.bg, 'A preset restyles the preview');
    assert.match(await builder.locator('.tb-summary').innerText(), new RegExp(`\\b${checks} of ${checks}\\b`), 'Paper passes every contrast check');
    await builder.getByRole('textbox', { name: /--sl-muted/ }).fill('#eeeee8');
    assert.equal(await builder.locator('.tb-summary').getAttribute('data-failing'), '', 'A low-contrast muted colour fails the gate');
    assert.match(await builder.locator('.tb-code').innerText(), /--sl-muted: #eeeee8;/, 'The CSS export follows the edit');

    // Workspace pieces (Aftur's components): the task list, ticket, review, appearance, dialog, feedback, and nav behave.
    const stage = piece => page.goto(`${origin}/lab/${piece}`).then(() => page.locator('.kit-page-stage .kw').first().waitFor());
    await stage('task-list');
    const list = page.locator('.kit-page-stage');
    assert.match(await list.getByRole('tab', { name: /All tasks/ }).innerText(), /^All tasks\s*6$/);
    await list.getByRole('tab', { name: /Needs review/ }).click();
    assert.equal(await list.locator('.kw-task').count(), 1, 'The review scope shows one task');
    await list.getByRole('tab', { name: /All tasks/ }).click();
    await list.getByRole('button', { name: 'TASK-25 status: Ready. Change status' }).click();
    await list.getByRole('menuitem', { name: /Start work/ }).click();
    assert.match(await list.getByRole('status').last().innerText(), /TASK-25: Start work\. Now in progress\./, 'A status change is announced');
    assert.equal(await list.locator('.kw-group').first().locator('.kw-task').count(), 2, 'The moved task joins In progress');
    await list.getByRole('searchbox', { name: 'Search tasks' }).fill('mobile');
    assert.match(await list.getByRole('status').last().innerText(), /^1 of 6 tasks/);
    await list.getByRole('searchbox', { name: 'Search tasks' }).press('Escape');
    await list.locator('.kw-row-title').first().focus();
    await page.keyboard.press('/');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Search tasks', '"/" jumps to search');
    await list.getByRole('button', { name: 'Group' }).click();
    assert.equal(await list.locator('.kw-group-title').count(), 0, 'Ungrouped lists have no headings');
    await list.getByRole('button', { name: 'Group' }).click();
    await list.getByRole('button', { name: /^Ready/ }).click();
    assert.equal(await list.locator('.kw-rows[hidden]').count(), 1, 'A collapsed group hides its rows');

    await stage('ticket-panel');
    const ticket = page.locator('.kit-page-stage');
    assert.ok(await ticket.getByRole('button', { name: 'Copy prompt' }).isEnabled(), 'An in-review ticket can copy its prompt');
    await ticket.getByRole('button', { name: 'Return to work' }).click();
    await ticket.getByRole('button', { name: /TASK-24 status: In progress/ }).click();
    await ticket.getByRole('menuitem', { name: /Release claim/ }).click();
    await ticket.getByRole('button', { name: /TASK-24 status: Ready/ }).click();
    await ticket.getByRole('menuitem', { name: /Cancel task/ }).click();
    assert.ok(await ticket.getByRole('button', { name: 'Copy prompt' }).isDisabled(), 'A canceled ticket cannot copy a prompt');
    assert.equal(await ticket.getByRole('button', { name: /status:/ }).count(), 0, 'A final status has no menu');
    await ticket.getByRole('tab', { name: 'History & evidence' }).click();
    assert.match(await ticket.locator('.kw-history li').first().innerText(), /Cancel task · Demo editor/, 'History records the change');
    await ticket.getByLabel('Ticket title').fill('');
    await ticket.getByLabel('Ticket title').blur();
    assert.match(await ticket.locator('.kw-saved').innerText(), /Add a ticket title/);
    await ticket.getByRole('button', { name: 'Close ticket' }).click();
    await ticket.getByRole('button', { name: /Reopen/ }).click();
    await ticket.getByLabel('Ticket title').waitFor();

    await stage('review-checks');
    const review = page.locator('.kit-page-stage');
    assert.ok(await review.getByRole('button', { name: 'Accept outcome' }).isDisabled(), 'Accepting waits for every check');
    for (const radio of await review.getByRole('radio', { name: 'Verified by you' }).all()) await radio.check({ force: true });
    assert.equal(await review.getByRole('progressbar').getAttribute('aria-valuenow'), '3');
    await review.getByRole('button', { name: 'Accept outcome' }).click();
    assert.match(await review.locator('.kw-outcome').innerText(), /Accepted · all 3 criteria verified/);
    await review.getByRole('button', { name: 'Start over' }).click();
    await review.getByText('Add review note').click();
    await review.getByLabel('Review note').fill('Cover the two-writer case');
    await review.getByRole('button', { name: 'Return to work' }).click();
    assert.match(await review.locator('.kw-outcome').innerText(), /Returned to work · Cover the two-writer case/);

    await stage('appearance');
    const appearance = page.locator('.kit-page-stage');
    await appearance.getByRole('radio', { name: 'Moon' }).check({ force: true });
    assert.equal(await appearance.locator('.kw-preview').getAttribute('data-theme'), 'moon', 'The preview paints in the chosen theme');
    await appearance.getByLabel('Text and density').selectOption('Comfortable');
    assert.equal(await appearance.locator('.kw-appearance').getAttribute('data-density'), 'comfortable');
    await appearance.getByRole('button', { name: 'Use' }).click();
    assert.match(await appearance.locator('.kw-hint').innerText(), /In use: Moon · Comfortable/);

    await stage('dialog');
    const sheets = page.locator('.kit-page-stage');
    await sheets.getByRole('button', { name: 'Discard draft…' }).click();
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Keep editing', 'The safe action takes focus');
    await page.keyboard.press('Escape');
    assert.equal(await sheets.locator('dialog[open]').count(), 0);
    await sheets.getByText('Kept editing.').waitFor();
    await sheets.getByRole('button', { name: 'Discard draft…' }).click();
    await page.getByRole('button', { name: 'Discard draft', exact: true }).click();
    await sheets.getByText('Draft discarded.').waitFor();
    await sheets.getByRole('button', { name: 'New project…' }).click();
    assert.ok(await page.getByRole('button', { name: 'Create project' }).isDisabled(), 'A project needs a name');
    await page.getByLabel('Name').fill('Skyline');
    await page.getByLabel('Name').press('Enter');
    await sheets.getByText('Project “Skyline” created.').waitFor();

    await stage('feedback');
    const feedback = page.locator('.kit-page-stage');
    const feedbackSheet = page.getByRole('dialog', { name: 'Send feedback' });
    const feedbackText = feedbackSheet.getByRole('textbox', { name: 'Your feedback' });
    const feedbackSend = feedbackSheet.getByRole('button', { name: 'Send', exact: true });
    const feedbackCount = () => feedbackSheet.locator('.kw-well-count [aria-hidden="true"]').textContent();
    await feedback.getByRole('button', { name: 'Send feedback…' }).click();
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('placeholder')), 'What should we improve?', 'The text takes focus');
    assert.ok(await feedbackSend.isDisabled(), 'Feedback needs text');
    assert.equal(await feedbackCount(), '0 / 500');
    const note = 'The focus ring is hard to see on Paper.';
    await page.keyboard.type(note);
    assert.equal(await feedbackCount(), `${note.length} / 500`, 'The count follows the text');
    assert.equal(await feedbackText.getAttribute('maxlength'), '500');
    await feedbackSheet.getByText('Include a screenshot').click();
    assert.ok(await feedbackSheet.getByRole('checkbox', { name: 'Include a screenshot' }).isChecked());
    await feedbackSend.click();
    assert.equal(await page.locator('dialog[open]').count(), 0, 'Send closes the sheet');
    await feedback.getByText('Thanks, your feedback was sent.').waitFor();
    await feedback.getByRole('button', { name: 'Send feedback…' }).click();
    assert.equal(await feedbackText.inputValue(), '', 'A sent draft is cleared');
    await page.keyboard.type('Never mind');
    await page.keyboard.press('Escape');
    await feedback.getByText('Feedback discarded.').waitFor();
    await feedback.getByRole('button', { name: 'Send feedback…' }).click();
    await feedbackSheet.getByRole('button', { name: 'Cancel' }).click();
    assert.equal(await page.locator('dialog[open]').count(), 0, 'Cancel closes the sheet');
    assert.equal(await feedback.locator('.kw-feedback > [role="status"]').textContent(), 'Feedback discarded.', 'An empty sheet closes without a word');

    await stage('workspace-nav');
    const nav = page.locator('.kit-page-stage');
    await nav.getByRole('radio', { name: 'Demo Studio' }).click();
    assert.equal(await nav.locator('.kw-side-title').innerText(), 'Demo Studio');
    await nav.getByRole('button', { name: 'PRDs & plans' }).focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await nav.locator('[aria-current="page"]').innerText(), 'GitHub activity', 'Arrows move the current tool');
    assert.match(await nav.locator('.kw-nav-foot').innerText(), /Demo Studio \/ GitHub activity/);

    // The entry editor: Publish on an empty form lists the problems in a summary that takes
    // focus, a link in it focuses its field, and the filled form, with a link row, publishes.
    await page.goto(`${origin}/lab/entry-editor`);
    const entry = page.locator('.kit-page-stage');
    await entry.locator('.rc-entry').waitFor();
    const entryPublish = entry.getByRole('button', { name: 'Publish', exact: true });
    await entryPublish.click();
    const entrySummary = entry.getByRole('group', { name: 'There are 3 problems' });
    await entrySummary.waitFor();
    assert.ok(await entrySummary.evaluate(element => element === document.activeElement), 'The error summary takes focus');
    assert.deepEqual(await entrySummary.getByRole('link').allTextContents(), ['Enter a title.', 'Enter a slug, like my-first-post.', 'Write the body of the post.'], 'The summary lists each problem');
    await entrySummary.getByRole('link', { name: 'Enter a title.' }).click();
    const entryTitle = entry.getByRole('textbox', { name: 'Title', exact: true });
    assert.ok(await entryTitle.evaluate(element => element === document.activeElement), 'A summary link focuses its field');
    await entryTitle.fill('Hello World');
    assert.equal(await entry.getByRole('textbox', { name: 'Slug', exact: true }).inputValue(), 'hello-world', 'The slug follows the title');
    await entry.getByRole('textbox', { name: 'Body', exact: true }).fill('The first post.');
    await entry.getByRole('button', { name: 'Add link' }).click();
    await entry.getByRole('textbox', { name: 'Label 1' }).fill('Site');
    await entry.getByRole('textbox', { name: 'URL 1' }).fill('https://tutn.io');
    await entryPublish.click();
    await entry.locator('.rc-entry-note', { hasText: 'Published.' }).waitFor();
    assert.equal(await entry.getByRole('group', { name: /problem/ }).count(), 0, 'A clean publish clears the summary');

    // Phones and a tablet: /lab and a docs page never scroll sideways, and nothing in the
    // Slant advert runs past the advert, its stage or its card (1px allowed). The advert
    // clips its glow without becoming a scroller, so focus can't slide it sideways either.
    for (const width of [320, 375, 768]) {
      await page.setViewportSize({ width, height: width < 768 ? 812 : 1024 });
      await page.goto(`${origin}/lab/slant/docs/button`);
      await page.getByRole('heading', { name: 'Button', exact: true }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, `The Button docs fit ${width}px`);
      await page.goto(`${origin}/lab`);
      await page.locator('.lab-advert-pieces .kit-card').first().waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, `/lab fits ${width}px`);
      const past = await page.locator('.lab-advert').evaluate(advert => {
        const out = [];
        for (const element of advert.querySelectorAll('*')) {
          const box = element.getBoundingClientRect();
          if (!box.width || element.closest('.sl-sr, .sr-only')) continue;
          const holders = [advert, element.parentElement.closest('.lab-advert-stage'), element.parentElement.closest('.kit-card')];
          const holder = holders.find(item => item && (box.left < item.getBoundingClientRect().left - 1 || box.right > item.getBoundingClientRect().right + 1));
          if (holder) out.push(`${element.tagName.toLowerCase()}.${element.getAttribute('class')} "${element.textContent.trim().slice(0, 24)}" past .${holder.classList[holder.classList.length - 1]}`);
        }
        advert.scrollLeft = 100;
        if (advert.scrollLeft) out.push(`the advert scrolls sideways by ${advert.scrollLeft}px`);
        return out;
      });
      assert.deepEqual(past, [], `The Slant advert fits its box at ${width}px`);
    }
    await page.setViewportSize({ width: 1280, height: 900 });

    assert.deepEqual(errors, [], 'No page errors');
    await context.close();
    console.log('Passed Slant: piece pages, sources, theme in the URL, wall links and filter, the docs index, tokens page and theme builder, the hosted files (stylesheet, tokens, registry, skill, MCP server card), the workspace pieces, and the entry editor.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });

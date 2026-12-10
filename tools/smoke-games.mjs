// Focused browser integration test for the current CyberQuest Cyber Lab UI.
// It runs every game starter and model solution in Chromium, on desktop or mobile.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from './serve.mjs';
import { parseDoc } from '../js/lib/doc.js';
import { parseGame } from '../js/games/levels.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(ROOT, 'content');
const MOBILE = process.argv.includes('--mobile');
const VIEWPORT = MOBILE ? { width:390, height:844 } : { width:1365, height:900 };
const require = createRequire(import.meta.url);
function loadPlaywright() {
  try { return require('playwright'); } catch {}
  try {
    return require(path.join(execSync('npm root -g', { encoding:'utf8' }).trim(), 'playwright'));
  } catch {}
  throw new Error('Playwright is not installed. Install it globally and run playwright install chromium.');
}
function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }

const index = readJson(path.join(CONTENT, 'courses.json'));
const modules = [];
for (const courseId of index.courses) {
  const course = readJson(path.join(CONTENT, courseId, 'course.json'));
  for (const moduleId of course.modules || (course.lines || []).flatMap(line => line.modules || [])) {
    const dir = path.join(CONTENT, courseId, moduleId);
    const meta = readJson(path.join(dir, 'module.json'));
    if (!meta.game) continue;
    const file = path.join(dir, meta.game);
    const game = parseGame(parseDoc(fs.readFileSync(file, 'utf8'), { file }));
    modules.push({ courseId, moduleId, meta, game });
  }
}
if (!modules.length) throw new Error('No game modules were found in the course.');

const { chromium } = loadPlaywright();
const server = createServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ headless:true });
const context = await browser.newContext({ viewport:VIEWPORT, isMobile:MOBILE, hasTouch:MOBILE, serviceWorkers:'block' });
const page = await context.newPage();
page.setDefaultTimeout(20000);
const errors = [];
page.on('pageerror', error => errors.push('Page error: ' + error.message));
page.on('console', message => { if (message.type() === 'error') errors.push('Console error: ' + message.text()); });
page.on('response', response => { if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`); });
let levelsRun = 0;
let startersRejected = 0;
let modulesCompleted = 0;
let pythonWarm = false;

try {
  await page.goto(base, { waitUntil:'domcontentloaded' });
  for (const M of modules) {
    const route = `#/c/${M.courseId}/${M.moduleId}/game`;
    await page.evaluate(hash => { location.hash = hash; }, route);
    await page.locator('.game-level').first().waitFor({ state:'attached', timeout:30000 });
    const sections = page.locator('.game-level');
    const count = await sections.count();
    if (count !== M.game.levels.length) throw new Error(`${M.moduleId}: page shows ${count} levels, game file declares ${M.game.levels.length}`);

    // Verify that a learner's draft survives a reload before running the challenges.
    const firstEditor = sections.first().locator('textarea.ed-ta');
    await firstEditor.fill(M.game.levels[0].solution);
    await page.reload({ waitUntil:'domcontentloaded' });
    await page.locator('.game-level').first().waitFor({ state:'attached', timeout:30000 });
    if (await page.locator('.game-level').first().locator('textarea.ed-ta').inputValue() !== M.game.levels[0].solution) {
      throw new Error(`${M.moduleId}: the saved code draft did not survive a page reload`);
    }

    for (let i=0; i<M.game.levels.length; i++) {
      const levelSpec = M.game.levels[i];
      const level = page.locator('.game-level').nth(i);
      const heading = (await level.locator('.game-level-heading h2').innerText()).trim();
      if (heading !== levelSpec.title) throw new Error(`${M.moduleId}/${levelSpec.id}: wrong level heading "${heading}"`);
      const editor = level.locator('textarea.ed-ta');
      const run = level.locator('.game-actions .btn-primary');
      const status = level.locator('.game-run-status');
      const judge = level.locator('.judge');

      // The starter must fail. This catches accidental pre-solved challenges and engine errors.
      await editor.fill(levelSpec.starter || '');
      await run.click();
      await page.waitForFunction(el => !/Not attempted yet|Preparing the Python environment|Running your solution against the challenge tests/.test(el.textContent), await status.elementHandle(), { timeout:pythonWarm ? 40000 : 150000 });
      pythonWarm = true;
      const starterStatus = (await status.innerText()).replace(/\s+/g, ' ');
      if (/Challenge cleared/.test(starterStatus)) throw new Error(`${M.moduleId}/${levelSpec.id}: starter code unexpectedly passed`);
      if (/engine|failed to start|could not download/i.test(starterStatus) || /Challenge engine/.test(await judge.innerText())) {
        throw new Error(`${M.moduleId}/${levelSpec.id}: challenge engine failed: ${starterStatus.slice(0,200)}`);
      }
      startersRejected++;

      // The reference solution must pass every visible and hidden case and earn three stars.
      await editor.fill(levelSpec.solution);
      await run.click();
      await page.waitForFunction(el => !/Preparing the Python environment|Running your solution against the challenge tests/.test(el.textContent), await status.elementHandle(), { timeout:40000 }).catch(async () => {
        const msg = (await status.innerText().catch(() => 'No status')) + ' ' + (await judge.innerText().catch(() => ''));
        throw new Error(`${M.moduleId}/${levelSpec.id}: reference solution failed: ${msg.replace(/\s+/g,' ').slice(0,260)}`);
      });
      const solvedStatus = (await status.innerText()).replace(/\s+/g, ' ');
      if (!/3 star\(s\)/.test(solvedStatus)) throw new Error(`${M.moduleId}/${levelSpec.id}: expected 3 stars, got "${solvedStatus}"`);
      const summary = (await judge.locator('.judge-summary').innerText()).trim();
      if (!/^All \d+ tests passed\.$/.test(summary)) throw new Error(`${M.moduleId}/${levelSpec.id}: judge summary was "${summary}"`);
      levelsRun++;

      if (MOBILE) {
        const dimensions = await page.evaluate(() => ({ width:document.documentElement.clientWidth, scroll:document.documentElement.scrollWidth }));
        if (dimensions.scroll > dimensions.width + 1) throw new Error(`${M.moduleId}/${levelSpec.id}: horizontal overflow (${dimensions.scroll}px on ${dimensions.width}px screen)`);
      }
    }

    if (await page.locator('.game-completion[hidden]').count()) throw new Error(`${M.moduleId}: completion panel remained hidden after all levels were cleared`);
    const progress = (await page.locator('.game-progress-strip').innerText()).replace(/\s+/g,' ');
    if (!progress.includes(`${M.game.levels.length} of ${M.game.levels.length} levels cleared`)) throw new Error(`${M.moduleId}: incorrect progress text "${progress}"`);
    const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('cq:v1') || '{}'));
    if (!(persisted.games || {})[`${M.courseId}/${M.moduleId}`]?.done) throw new Error(`${M.moduleId}: completed game progress was not persisted`);
    modulesCompleted++;
    console.log(`PASS ${M.moduleId}: ${M.game.levels.length} levels`);
  }
  if (errors.length) throw new Error(errors.slice(0,12).join('\n'));
  console.log(`\nCyber Lab browser test passed (${MOBILE ? 'mobile' : 'desktop'}): ${modulesCompleted} modules, ${levelsRun} levels cleared, ${startersRejected} starters rejected.`);
} finally {
  await context.close().catch(() => {});
  await browser.close().catch(() => {});
  server.close();
}

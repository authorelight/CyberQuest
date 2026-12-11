// Browser integration tests for lesson pages, graded exercises and inline questions.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from './serve.mjs';
import { parseDoc, parseInfo } from '../js/lib/doc.js';
import { splitBlocks } from '../js/lib/markdown.js';
import { parseGame } from '../js/games/levels.js';
import { exerciseSpec, questionSpec, blankAnswers } from '../js/lib/specs.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(ROOT, 'content');
const MOBILE = process.argv.includes('--mobile');
const VIEWPORT = MOBILE ? { width:390, height:844 } : { width:1365, height:900 };
const require = createRequire(import.meta.url);
function loadPlaywright() {
  try { return require('playwright'); } catch {}
  try { return require(path.join(execSync('npm root -g', { encoding:'utf8' }).trim(), 'playwright')); } catch {}
  throw new Error('Playwright is not installed. Install it globally and run playwright install chromium.');
}
function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }

const index = readJson(path.join(CONTENT, 'courses.json'));
const lessons = [];
const modules = [];
for (const courseId of index.courses) {
  const course = readJson(path.join(CONTENT, courseId, 'course.json'));
  for (const moduleId of (course.modules || (course.lines || []).flatMap(line => line.modules || []))) {
    const dir = path.join(CONTENT, courseId, moduleId);
    const meta = readJson(path.join(dir, 'module.json'));
    const quizFile = path.join(dir, meta.quiz || 'quiz.md');
    const gameFile = path.join(dir, meta.game || 'game.md');
    const quizDoc = fs.existsSync(quizFile) ? parseDoc(fs.readFileSync(quizFile, 'utf8'), { file:quizFile }) : null;
    const gameLevels = fs.existsSync(gameFile) ? parseGame(parseDoc(fs.readFileSync(gameFile, 'utf8'), { file:gameFile })).levels.map(level => level.id) : [];
    modules.push({ courseId, moduleId, meta, quizDoc, gameLevels });
    for (const lesson of meta.lessons || []) {
      const file = path.join(dir, lesson.file || (lesson.id + '.md'));
      const doc = parseDoc(fs.readFileSync(file, 'utf8'), { file });
      lessons.push({ courseId, moduleId, lesson, doc });
    }
  }
}
// SMOKE_ONLY=01-security-mindset,02-linux-command-line limits the run to some modules while writing content.
const ONLY = (process.env.SMOKE_ONLY || '').split(',').filter(Boolean);
if (ONLY.length) {
  for (const list of [lessons, modules]) {
    const keep = list.filter(item => ONLY.includes(item.moduleId));
    list.splice(0, list.length, ...keep);
  }
}
if (!lessons.length) throw new Error('No lesson pages were found.');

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
let exercisesRun = 0;
let questionsAnswered = 0;
let examplesRun = 0;
let labCommands = 0;

// The live examples and lab terminals a lesson should show, read from its markdown.
function codeBlocks(doc) {
  const out = { run:[], shell:[] };
  for (const node of doc.nodes) {
    if (node.type !== 'md') continue;
    for (const part of splitBlocks(node.text)) {
      if (part.type === 'prose') continue;
      const info = parseInfo(part.info);
      const lang = info.lang || 'text';
      if ((lang === 'python' || lang === 'py') && (info.flags.has('run') || info.flags.has('trace'))) out.run.push({ fails:info.flags.has('error') });
      else if (['shell', 'bash', 'sh'].includes(lang) && info.flags.has('sim')) out.shell.push(part.code.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')));
    }
  }
  return out;
}

async function finishRun(block, label) {
  const status = block.locator('.con-status');
  for (let tries = 0; tries < 600; tries++) {
    const text = (await status.innerText().catch(() => '')).trim();
    if (/^(Finished|Error|Exited|Stopped)/.test(text)) return text;
    if (text === 'Waiting for your input') {
      await block.locator('.con-input').fill('7');
      await block.locator('.con-input').press('Enter');
    }
    await page.waitForTimeout(100);
  }
  throw new Error(label + ': the example did not finish');
}

try {
  await page.goto(base, { waitUntil:'domcontentloaded' });
  for (const item of lessons) {
    const route = `#/c/${item.courseId}/${item.moduleId}/${item.lesson.id}`;
    await page.evaluate(hash => { location.hash = hash; }, route);
    await page.locator('.read-aloud-panel').waitFor({ state:'attached', timeout:30000 });
    const exerciseNodes = item.doc.nodes.filter(n => n.type === 'container' && n.name === 'exercise');
    const questionNodes = item.doc.nodes.filter(n => n.type === 'container' && n.name === 'question');
    const pageExercises = page.locator('section.exercise');
    const pageQuestions = page.locator('section.question');
    if (await pageExercises.count() !== exerciseNodes.length) throw new Error(`${item.moduleId}/${item.lesson.id}: expected ${exerciseNodes.length} exercises, rendered ${await pageExercises.count()}`);
    if (await pageQuestions.count() !== questionNodes.length) throw new Error(`${item.moduleId}/${item.lesson.id}: expected ${questionNodes.length} inline questions, rendered ${await pageQuestions.count()}`);

    const blocks = codeBlocks(item.doc);
    const runBlocks = page.locator('figure.runblock');
    const shellBlocks = page.locator('figure.shellblock');
    if (await runBlocks.count() !== blocks.run.length) throw new Error(`${item.moduleId}/${item.lesson.id}: expected ${blocks.run.length} live examples, rendered ${await runBlocks.count()}`);
    if (await shellBlocks.count() !== blocks.shell.length) throw new Error(`${item.moduleId}/${item.lesson.id}: expected ${blocks.shell.length} lab terminals, rendered ${await shellBlocks.count()}`);
    for (let i = 0; i < blocks.run.length; i++) {
      const block = runBlocks.nth(i);
      const label = `${item.moduleId}/${item.lesson.id} example ${i + 1}`;
      await block.locator('.rb-bar .btn-primary').click();
      const status = await finishRun(block, label);
      const expected = blocks.run[i].fails ? /^Error/ : /^Finished/;
      if (!expected.test(status)) {
        const out = await block.locator('.con-out').innerText().catch(() => '');
        throw new Error(`${label}: expected ${blocks.run[i].fails ? 'an error' : 'a clean run'}, got "${status}": ${out.replace(/\s+/g, ' ').slice(0, 240)}`);
      }
      examplesRun++;
    }
    for (let i = 0; i < blocks.shell.length; i++) {
      const block = shellBlocks.nth(i);
      for (const command of blocks.shell[i]) {
        const before = (await block.locator('.shell-out').innerText()).length;
        await block.locator('.shell-input').fill(command);
        await block.locator('.shell-input').press('Enter');
        const text = await block.locator('.shell-out').innerText();
        const added = text.slice(before);
        if (command !== 'clear' && !added.includes(command)) throw new Error(`${item.moduleId}/${item.lesson.id} terminal ${i + 1}: "${command}" was not echoed`);
        if (/command not found|is not available here|not part of this lab/.test(added)) throw new Error(`${item.moduleId}/${item.lesson.id} terminal ${i + 1}: "${command}" is not supported: ${added.slice(0, 200)}`);
        labCommands++;
      }
    }

    for (const node of exerciseNodes) {
      const spec = exerciseSpec(node);
      const exercise = page.locator(`#ex-${spec.id}`);
      await exercise.locator('textarea.ed-ta').first().fill(spec.solution);
      await exercise.locator('.ex-bar button.btn-primary').first().click();
      await exercise.locator('.ex-banner.is-ok').waitFor({ state:'visible', timeout:150000 }).catch(async () => {
        const status = await exercise.locator('.ex-banner').innerText().catch(() => 'No feedback');
        const results = await exercise.locator('.ex-results').innerText().catch(() => '');
        throw new Error(`${item.moduleId}/${item.lesson.id}/${spec.id}: model solution failed: ${(status + ' ' + results).replace(/\s+/g,' ').slice(0,260)}`);
      });
      const result = (await exercise.locator('.ex-results-head h4').innerText()).trim();
      if (!/^Checks: \d+ of \d+ passed$/.test(result)) throw new Error(`${item.moduleId}/${item.lesson.id}/${spec.id}: unexpected exercise result "${result}"`);
      exercisesRun++;
    }

    for (const node of questionNodes) {
      const spec = questionSpec(node);
      const question = page.locator(`#q-${spec.id}`);
      if (spec.type === 'choice' || spec.type === 'multi') {
        const correct = spec.choices.map((choice, i) => choice.correct ? i : -1).filter(i => i >= 0);
        if (!correct.length) throw new Error(`${item.moduleId}/${item.lesson.id}/${spec.id}: no correct answer is declared`);
        await question.locator('.q-choices input').evaluateAll((inputs, indexes) => {
          inputs.forEach((input, i) => {
            input.checked = indexes.includes(i);
            input.dispatchEvent(new Event('change', { bubbles:true }));
          });
        }, correct);
      } else if (spec.type === 'predict') {
        await question.locator('textarea.q-predict').fill(spec.answer);
      } else if (spec.type === 'fill') {
        const answers = blankAnswers(spec.answer);
        const fields = question.locator('input.q-blank');
        for (let i=0; i<answers.length; i++) await fields.nth(i).fill(answers[i][0]);
      } else if (spec.type === 'order') {
        await question.evaluate((root, lines) => {
          const pool = root.querySelector('.q-pool');
          for (const line of lines) {
            const button = [...pool.querySelectorAll('button.q-piece')].find(el => el.textContent === line);
            if (!button) throw new Error('Could not find answer line: ' + line);
            button.click();
          }
        }, spec.lines);
      } else {
        throw new Error(`${item.moduleId}/${item.lesson.id}/${spec.id}: unsupported question type "${spec.type}"`);
      }
      await question.locator('.q-actions button').click();
      await question.locator('.q-feedback.is-ok').waitFor({ state:'visible', timeout:15000 });
      questionsAnswered++;
    }

    if (MOBILE) {
      const dimensions = await page.evaluate(() => ({ width:document.documentElement.clientWidth, scroll:document.documentElement.scrollWidth }));
      if (dimensions.scroll > dimensions.width + 1) throw new Error(`${item.moduleId}/${item.lesson.id}: horizontal overflow (${dimensions.scroll}px on ${dimensions.width}px screen)`);
    }
    console.log(`PASS ${item.moduleId}/${item.lesson.id}: ${blocks.run.length} example(s), ${blocks.shell.length} terminal(s), ${exerciseNodes.length} exercise(s), ${questionNodes.length} question(s)`);
  }
  // Verify every module quiz can be completed in the browser.
  for (const M of modules) {
    if (!M.quizDoc) continue;
    const quizNodes = M.quizDoc.nodes.filter(n => n.type === 'container' && n.name === 'question');
    await page.evaluate(hash => { location.hash = hash; }, `#/c/${M.courseId}/${M.moduleId}/quiz`);
    await page.locator('.quiz-question').first().waitFor({ state:'attached', timeout:30000 });
    if (await page.locator('.quiz-question').count() !== quizNodes.length) throw new Error(`${M.moduleId}: quiz question count does not match quiz.md`);
    for (let i=0; i<quizNodes.length; i++) {
      const spec = questionSpec(quizNodes[i]);
      const box = page.locator('.quiz-question').nth(i);
      if (spec.type === 'choice' || spec.type === 'multi') {
        const correct = spec.choices.map((choice, index) => choice.correct ? index : -1).filter(index => index >= 0);
        if (!correct.length) throw new Error(`${M.moduleId}/quiz/${spec.id}: no correct answer is declared`);
        await box.locator('.quiz-options input').evaluateAll((inputs, indexes) => {
          inputs.forEach((input, index) => { input.checked = indexes.includes(index); input.dispatchEvent(new Event('change', { bubbles:true })); });
        }, correct);
      } else if (spec.type === 'predict') {
        await box.locator('textarea.quiz-text-answer').fill(spec.answer);
      } else if (spec.type === 'fill') {
        const answers = blankAnswers(spec.answer);
        const fields = box.locator('input.quiz-text-answer');
        for (let j=0; j<answers.length; j++) await fields.nth(j).fill(answers[j][0]);
      } else if (spec.type === 'order') {
        const choices = [...spec.lines, ...spec.distractors];
        const fields = box.locator('select.quiz-text-answer');
        for (let j=0; j<spec.lines.length; j++) await fields.nth(j).selectOption(String(choices.indexOf(spec.lines[j])));
      } else {
        throw new Error(`${M.moduleId}/quiz/${spec.id}: unsupported question type "${spec.type}"`);
      }
    }
    await page.getByRole('button', { name:'Submit answers' }).click();
    await page.locator('.quiz-result').waitFor({ state:'visible', timeout:15000 });
    const score = (await page.locator('.quiz-result strong').innerText()).trim();
    if (!score.startsWith('Assessment passed')) throw new Error(`${M.moduleId}: quiz did not pass: ${score}`);
    const quizSaved = await page.evaluate(key => JSON.parse(localStorage.getItem('cq:v1') || '{}').quizzes?.[key]?.passed, `${M.courseId}/${M.moduleId}#quiz`);
    if (!quizSaved) throw new Error(`${M.moduleId}: passed quiz was not saved`);
  }
  // The certificate needs every module, so a partial run (SMOKE_ONLY) stops here.
  if (ONLY.length) {
    if (errors.length) throw new Error(errors.slice(0,12).join('\n'));
    console.log(`\nPartial lesson browser test passed (${MOBILE ? 'mobile' : 'desktop'}): ${lessons.length} lessons, ${examplesRun} live examples run, ${labCommands} lab commands typed, ${exercisesRun} exercises solved, ${questionsAnswered} inline questions answered.`);
    process.exitCode = 0;
  } else {
  // Complete the local progress record through the same store API used by the app.
  const progressLessons = lessons.map(item => ({ courseId:item.courseId, moduleId:item.moduleId, lessonId:item.lesson.id }));
  const progressModules = modules.map(item => ({
    courseId:item.courseId,
    moduleId:item.moduleId,
    quizCount:item.quizDoc ? item.quizDoc.nodes.filter(n => n.type === 'container' && n.name === 'question').length : 0,
    gameLevels:item.gameLevels,
  }));
  await page.evaluate(async ({ lessonRows, moduleRows }) => {
    const { store } = await import('/js/store.js');
    for (const item of lessonRows) store.completeLesson(item.courseId + '/' + item.moduleId + '/' + item.lessonId);
    for (const item of moduleRows) {
      const key = item.courseId + '/' + item.moduleId;
      if (item.quizCount) store.recordQuiz(key + '#quiz', item.quizCount, item.quizCount);
      if (item.gameLevels.length) {
        for (const levelId of item.gameLevels) store.recordGameLevel(key, levelId, 3, item.gameLevels.length);
      }
    }
    store.setName('Browser Test Learner');
  }, { lessonRows:progressLessons, moduleRows:progressModules });
  await page.evaluate(() => { location.hash = '#/certificate/cybersecurity'; });
  await page.locator('.certificate-card').waitFor({ state:'attached', timeout:15000 });
  const certificateDom = await page.evaluate(() => ({
    cards:document.querySelectorAll('.certificate-card').length,
    actions:document.querySelectorAll('.certificate-actions').length,
    namedInputs:document.querySelectorAll('.certificate-name-input').length,
    inputs:[...document.querySelectorAll('input')].map(input => ({type:input.type,className:input.className,visible:!!(input.offsetWidth||input.offsetHeight)})),
    pageText:(document.querySelector('main')?.innerText || document.body.innerText).slice(0,1400),
  }));
  console.log('CERTIFICATE DOM', JSON.stringify(certificateDom));
  if (!certificateDom.namedInputs) throw new Error('Unlocked certificate is missing its name field: ' + JSON.stringify(certificateDom));
  await page.locator('.certificate-name-input').fill('Browser Test Learner');
  await page.locator('.certificate-actions .btn-secondary').click();
  if ((await page.locator('.certificate-awardee').innerText()).trim() !== 'Browser Test Learner') throw new Error('certificate name could not be saved');
  if (!(await page.locator('.certificate-actions .btn-primary').innerText()).includes('Print')) throw new Error('certificate print action is missing');
  if (errors.length) throw new Error(errors.slice(0,12).join('\n'));
  console.log(`\nLesson browser test passed (${MOBILE ? 'mobile' : 'desktop'}): ${lessons.length} lessons, ${examplesRun} live examples run, ${labCommands} lab commands typed, ${exercisesRun} exercises solved, ${questionsAnswered} inline questions answered.`);
  }
} finally {
  await context.close().catch(() => {});
  await browser.close().catch(() => {});
  server.close();
}

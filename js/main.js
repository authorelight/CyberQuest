// Reliable application entry point. The original screen modules were absent from the
// published repository, so this entry point renders the course directly from the existing
// content files instead of leaving the learner on an endless Loading screen.

import { h } from './lib/util.js';
import { SITE } from './config.js';
import { store, rankFor, prefs } from './store.js';
import { nextThemeMode } from './lib/theme.js';
import { loadCourseList, loadCourse, loadDoc, fetchText, flattenLessons, moduleProgress } from './content.js';
import { runner } from './py/runner.js';
import { createEditor } from './ui/editor.js';
import { createConsole, consoleHandlers } from './ui/console.js';
import { createExercise } from './ui/exercise.js';
import { createQuestion } from './ui/question.js';
import { parseGame, pythonLevel, harnessSource, firstInput, levelFiles } from './games/levels.js';
import { createStage, engineInfo } from './games/engines.js';
import { renderMarkdown } from './lib/markdown.js';
import { questionSpec, normalizeOutput, blankAnswers, correctAnswerText } from './lib/specs.js';
import { searchCurriculum } from './search.js';
import { allBadgeDefs, evaluateBadges } from './badges.js';
import { buildWeeklyActivitySeries, summarizeWeeklyActivity, computeDailyGoalProgress } from './lib/study-stats.js';

const app = document.getElementById('app');
const mainEl = document.createElement('main');
mainEl.id = 'main';
mainEl.className = 'page-shell';
mainEl.tabIndex = -1;

function link(path, label, cls = 'btn btn-secondary') {
  return h('a', { class: cls, href: '#' + path }, label);
}
function page(title, intro = '') {
  const el = h('section.page.narrow', h('p.eyebrow', SITE.name), h('h1', title));
  if (intro) el.append(h('p.lede', intro));
  return el;
}
function prose(markdown) {
  return h('div.prose', { html: renderMarkdown(markdown || '') });
}
function card(title, description, href, meta = '') {
  return h('article.card.course-card',
    h('div.card-body', h('h2', title), description ? h('p', description) : null, meta ? h('p.muted', meta) : null),
    link(href, 'Open', 'btn btn-primary')
  );
}
function progressText(m) {
  const p = moduleProgress(m, store.state);
  return p.complete ? 'Completed' : p.lessonsDone + '/' + p.lessonsTotal + ' lessons · ' + p.pct + '%';
}

function moduleCard(module, courseId) {
  const progress = moduleProgress(module, store.state);
  const total = progress.lessonsTotal || 0;
  const done = progress.lessonsDone || 0;
  const complete = !!progress.complete;
  const lessonPct = total ? Math.round(done / total * 100) : (complete ? 100 : 0);
  const action = complete ? 'Review module' : done ? 'Continue module' : 'Explore module';
  return h('article.card.module-card',
    h('div.module-card-top',
      h('span.module-card-label', complete ? 'COMPLETED' : done ? 'IN PROGRESS' : 'LEARNING MODULE'),
      h('span.module-card-count', done + ' / ' + total)
    ),
    h('div.card-body',
      h('h2', module.title),
      module.summary ? h('p', module.summary) : null,
      h('div.module-card-progress', {
        role:'progressbar',
        'aria-label':module.title + ' lesson progress',
        'aria-valuemin':'0',
        'aria-valuemax':String(Math.max(1,total)),
        'aria-valuenow':String(done)
      }, h('span', { style:'width:' + lessonPct + '%' })),
      h('p.module-card-meta', complete ? 'Module completed' : lessonPct + '% of lessons complete · ' + Math.max(0,total-done) + ' lessons to go')
    ),
    link('/c/' + courseId + '/' + module.id, action + ' →', 'btn ' + (complete ? 'btn-secondary' : 'btn-primary'))
  );
}
function moduleGrid(modules, courseId) {
  return h('div.card-grid.module-card-grid', ...(modules || []).map(m => moduleCard(m, courseId)));
}

function routeInfo() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(qs) };
}
function setTitle(title) { document.title = title + ' · ' + SITE.name; }
function showError(err) {
  console.error(err);
  mainEl.replaceChildren(page('This page could not load', 'CyberQuest could not open this content. Your saved progress has not been changed.'),
    h('p.error-guidance', 'Check your connection and try again. If the problem continues, return to your dashboard and open the lesson again.'),
    h('div.btn-row', h('button.btn.btn-primary', { type:'button', onclick:renderRoute }, 'Try again'), link('/', 'Return to dashboard', 'btn btn-secondary')));
  setTitle('Page unavailable');
}
async function getCourse(id) {
  const courses = await loadCourseList();
  const courseId = id || courses[0]?.id;
  if (!courseId) throw new Error('No course is listed in content/courses.json.');
  return loadCourse(courseId);
}
function renderHome(course) {
  const state = store.state;
  const root = page(state.name ? 'Welcome back, ' + state.name : 'Your CyberQuest dashboard',
    'Build practical cybersecurity knowledge through guided lessons, safe exercises and scenario-based challenges.');
  const lessons = flattenLessons(course);
  const total = lessons.length;
  const done = lessons.filter(x => !!state.lessons?.[x.lesson.key]).length;
  const pct = total ? Math.round(done / total * 100) : 0;
  const next = lessons.find(x => !state.lessons?.[x.lesson.key]) || lessons[0];
  const lastParts = typeof state.last?.route === 'string'
    ? state.last.route.replace(/^#/, '').split('/').filter(Boolean)
    : [];
  const lastLesson = lastParts.length === 4 && lastParts[0] === 'c' && lastParts[1] === course.id
    ? lessons.find(x => x.module.id === lastParts[2] && x.lesson.id === lastParts[3])
    : null;
  const resumeLesson = lastLesson || next;
  const rank = rankFor(state.xp || 0);
  const hero = h('section.dashboard-hero',
    h('div.dashboard-hero-copy',
      h('p.dashboard-kicker', lastLesson ? 'PICK UP WHERE YOU LEFT OFF' : 'YOUR LEARNING JOURNEY'),
      h('h2', 'Think like a defender.\nLearn to protect what matters.'),
      h('p', lastLesson ? 'Your last lesson is ready when you are. Continue building practical security skills one investigation at a time.' : 'Develop practical security skills one lesson, investigation and challenge at a time.'),
      resumeLesson ? link('/c/' + course.id + '/' + resumeLesson.module.id + '/' + resumeLesson.lesson.id, lastLesson ? 'Resume learning →' : (done ? 'Continue learning →' : 'Start your first lesson →'), 'btn btn-primary') : link('/c/' + course.id, 'Explore the course →', 'btn btn-primary'),
      h('span.dashboard-rank', 'Current rank · ' + rank.name + ' · Level ' + rank.level),
      lastLesson ? h('span.dashboard-resume-note', 'Last opened · ' + lastLesson.lesson.title) : null
    ),
    h('div.dashboard-orbit', h('div.orbit-ring'), h('div.orbit-core', 'CQ'), h('span.orbit-tag.orbit-tag-one', 'IDENTIFY'), h('span.orbit-tag.orbit-tag-two', 'ANALYSE'), h('span.orbit-tag.orbit-tag-three', 'DEFEND'))
  );
  root.append(hero);
  const stats = h('div.stats-grid',
    h('div.stat-card', h('strong', done + ' / ' + total), h('span', 'Lessons completed')),
    h('div.stat-card', h('strong', state.xp || 0), h('span', 'Experience points')),
    h('div.stat-card', h('strong', rank.name), h('span', 'Current rank')),
    h('div.stat-card', h('strong', state.streak?.count || 0), h('span', 'Learning streak · days'))
  );
  root.append(stats);
  const progress = h('section.dashboard-progress',
    h('div.dashboard-progress-head', h('div', h('p.dashboard-kicker', 'COURSE PROGRESS'), h('h2', 'Your progress so far')), h('strong', pct + '%')),
    h('div.dashboard-progress-track', h('span', { style: 'width:' + pct + '%' })),
    h('p.dashboard-progress-note', done + ' of ' + total + ' lessons completed across your learning pathway.')
  );
  root.append(progress);

  const searchPanel = h('section.curriculum-search',
    h('div.section-heading', h('div', h('h2', 'Find a lesson or topic'), h('p', 'Search across module titles, lesson titles and learning outcomes.'))),
    h('label.search-field', h('span', 'Search the course'), h('input', { type:'search', placeholder:'Try “network security” or “phishing”…', 'aria-label':'Search course content' })),
    h('div.search-results', { role:'status', 'aria-live':'polite' }, h('p.search-hint', 'Start typing to find relevant lessons and modules.'))
  );
  const searchInput = searchPanel.querySelector('input');
  const searchResults = searchPanel.querySelector('.search-results');
  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim();
    searchResults.replaceChildren();
    if (!query) { searchResults.append(h('p.search-hint', 'Start typing to find relevant lessons and modules.')); return; }
    const matches = searchCurriculum([course], store.state, query, { limit:12 });
    if (!matches.length) { searchResults.append(h('p.search-hint', 'No matching lessons found. Try a broader search term.')); return; }
    searchResults.append(h('p.search-hint', matches.length + ' matching results'));
    searchResults.append(h('div.search-result-list', ...matches.map(item =>
      h('a.search-result', { href:item.href },
        h('span.search-result-kind', item.kind === 'module' ? 'MODULE' : item.kind === 'lesson' ? 'LESSON' : 'CHALLENGE'),
        h('span.search-result-copy', h('strong', item.title), h('small', item.subtitle)),
        h('span.search-result-arrow', '→')
      )
    )));
  });
  root.append(searchPanel);
  root.append(h('div.section-heading', h('h2', 'Your learning pathway'), h('p', course.summary || 'Choose a module to begin.')));
  root.append(moduleGrid(course.modules, course.id));
  return root;
}
function renderCourse(course) {
  const root = page(course.title || 'Course overview', course.summary || 'Choose a module to continue your learning.');
  root.append(link('/', '← Dashboard'));
  for (const line of course.lineList || []) {
    root.append(h('div.section-heading', h('h2', line.title || 'Learning modules'), line.summary ? h('p', line.summary) : null));
    root.append(moduleGrid(line.modules, course.id));
  }
  if (!course.lineList?.length) root.append(moduleGrid(course.modules, course.id));
  return root;
}
function renderModule(course, module) {
  const root = page(module.title, module.summary || '');
  root.append(link('/c/' + course.id, '← Course map'));
  const lessonCount = module.lessons?.length || 0;
  const completedCount = (module.lessons || []).filter(l => !!store.state.lessons?.[l.key]).length;
  const progressPct = lessonCount ? Math.round(completedCount / lessonCount * 100) : 0;
  const nextLesson = (module.lessons || []).find(l => !store.state.lessons?.[l.key]);
  const progressPanel = h('section.module-progress-panel',
    h('div.module-progress-heading',
      h('div', h('p.dashboard-kicker', 'MODULE PROGRESS'), h('h2', completedCount === lessonCount && lessonCount ? 'Module completed' : 'Your progress')),
      h('strong.module-progress-count', completedCount + ' / ' + lessonCount)
    ),
    h('div.module-progress-track', { role:'progressbar', 'aria-label':'Module lesson progress', 'aria-valuemin':'0', 'aria-valuemax':String(lessonCount), 'aria-valuenow':String(completedCount) },
      h('span', { style:'width:' + progressPct + '%' })
    ),
    h('div.module-progress-footer',
      h('span', progressPct + '% complete'),
      h('span', Math.max(0, lessonCount - completedCount) + ' lesson' + (lessonCount - completedCount === 1 ? '' : 's') + ' remaining')
    ),
    nextLesson
      ? link('/c/' + course.id + '/' + module.id + '/' + nextLesson.id, completedCount ? 'Continue this module →' : 'Begin this module →', 'btn btn-primary module-next-action')
      : (lessonCount ? h('p.module-finished-note', '✓ All lessons in this module are complete. You can revisit any lesson or test your knowledge below.') : null)
  );
  root.append(progressPanel);
  if (module.outcomes?.length) {
    root.append(h('section.content-panel', h('h2', 'What you will learn'), h('ul', ...module.outcomes.map(x => h('li', x)))));
  }
  root.append(h('div.section-heading', h('h2', 'Lessons'), h('p', completedCount + ' of ' + lessonCount + ' completed. Select any lesson to review or continue.')));
  root.append(h('div.lesson-list', ...(module.lessons || []).map((l, i) => {
    const done = !!store.state.lessons?.[l.key];
    return h('a.lesson-row', { href: '#/c/' + course.id + '/' + module.id + '/' + l.id, 'aria-label': l.title + (done ? ', completed' : ', not completed') },
      h('span.lesson-number', String(i + 1).padStart(2, '0')),
      h('span.lesson-copy', h('strong', l.title), h('small', l.summary || (l.minutes ? l.minutes + ' minutes' : 'Guided lesson'))),
      h('span.lesson-status', done ? '✓ Completed' : 'Start →')
    );
  })));
  if (module.quiz) root.append(card('Module knowledge check', 'Test your understanding of this module.', '/c/' + course.id + '/' + module.id + '/quiz'));
  if (module.game) root.append(card(module.gameTitle || 'Practical challenge', module.gameSummary || 'Apply what you have learned.', '/c/' + course.id + '/' + module.id + '/game'));
  if (module.cheatsheet) root.append(link('/c/' + course.id + '/' + module.id + '/cheatsheet', 'Open cheat sheet'));
  return root;
}
async function renderLesson(course, module, lesson) {
  const doc = await loadDoc(course.id, module.id, lesson.file);
  const root = page(doc.meta.title || lesson.title, lesson.summary || '');
  root.classList.add('lesson-page');
  root.append(link('/c/' + course.id + '/' + module.id, '← ' + module.title));

  const lessons = flattenLessons(course);
  const at = lessons.findIndex(x => x.lesson.key === lesson.key);
  const lessonWords = doc.nodes.filter(n => n.type === 'md' || (n.type === 'container' && n.name !== 'file'))
    .map(n => n.type === 'md' ? n.text : n.main).join(' ').trim().split(/\s+/).filter(Boolean).length;
  const readMinutes = lesson.minutes || Math.max(1, Math.ceil(lessonWords / 220));
  const lessonDone = store.isLessonDone(lesson.key);
  const courseDone = lessons.filter(item => store.isLessonDone(item.lesson.key)).length;
  root.append(h('section.lesson-meta-strip',
    h('span.lesson-position', 'LESSON ' + (at + 1) + ' OF ' + lessons.length),
    h('span', readMinutes + ' min read'),
    h('span.lesson-meta-status', lessonDone ? '✓ Completed' : 'In progress')
  ));
  root.append(h('div.lesson-overall-progress',
    h('span', { style:'width:' + (lessons.length ? Math.round(courseDone / lessons.length * 100) : 0) + '%' })
  ));

  // Read-aloud uses the browser's built-in speech engine; no audio service or account is required.
  const reader = h('section.read-aloud-panel',
    h('div.read-aloud-copy', h('strong', 'Listen to this lesson'), h('span', 'Use your device’s available English voice.')),
    h('div.read-aloud-controls',
      h('button.btn.btn-primary.read-start', { type:'button' }, '▶ Listen'),
      h('button.btn.btn-secondary.read-pause', { type:'button', disabled:true }, 'Pause'),
      h('button.btn.btn-secondary.read-stop', { type:'button', disabled:true }, 'Stop'),
      h('label.read-speed-label', 'Reading speed', h('select.read-speed', { 'aria-label':'Reading speed' },
        ...[0.8,1,1.15,1.3,1.5].map(v => h('option', { value:String(v), selected:v===1 }, v.toFixed(1)+'×'))
      ))
    ),
    h('p.read-status', { role:'status', 'aria-live':'polite' }, 'Ready when you are.')
  );
  const startRead = reader.querySelector('.read-start');
  const pauseRead = reader.querySelector('.read-pause');
  const stopRead = reader.querySelector('.read-stop');
  const speedRead = reader.querySelector('.read-speed');
  const readStatus = reader.querySelector('.read-status');
  let utterance = null;
  const readText = () => [...content.querySelectorAll('.prose')].map(el => el.innerText || el.textContent).join('\n\n').trim();
  const stopReading = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    utterance = null;
    startRead.disabled = false; pauseRead.disabled = true; stopRead.disabled = true;
    pauseRead.textContent = 'Pause'; readStatus.textContent = 'Reading stopped.';
  };
  startRead.addEventListener('click', () => {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      readStatus.textContent = 'Read-aloud is not supported by this browser. Try a recent version of Chrome, Edge or Safari.';
      return;
    }
    const textToRead = readText();
    if (!textToRead) { readStatus.textContent = 'There is no lesson text available to read.'; return; }
    window.speechSynthesis.cancel();
    utterance = new SpeechSynthesisUtterance(textToRead);
    utterance.rate = Number(speedRead.value) || 1;
    const voices = window.speechSynthesis.getVoices();
    const english = voices.find(v => /^en(-|_)/i.test(v.lang));
    if (english) utterance.voice = english;
    utterance.onstart = () => { startRead.disabled = true; pauseRead.disabled = false; stopRead.disabled = false; readStatus.textContent = 'Reading lesson…'; };
    utterance.onend = () => { startRead.disabled = false; pauseRead.disabled = true; stopRead.disabled = true; pauseRead.textContent = 'Pause'; readStatus.textContent = 'Finished reading this lesson.'; };
    utterance.onerror = () => { startRead.disabled = false; pauseRead.disabled = true; stopRead.disabled = true; readStatus.textContent = 'Audio could not be played. Check your browser’s speech settings.'; };
    window.speechSynthesis.speak(utterance);
  });
  pauseRead.addEventListener('click', () => {
    if (!('speechSynthesis' in window)) return;
    if (window.speechSynthesis.paused) { window.speechSynthesis.resume(); pauseRead.textContent = 'Pause'; readStatus.textContent = 'Reading lesson…'; }
    else { window.speechSynthesis.pause(); pauseRead.textContent = 'Resume'; readStatus.textContent = 'Reading paused.'; }
  });
  stopRead.addEventListener('click', stopReading);
  root.append(reader);

  const content = h('article.lesson-content');
  const lessonFiles = Object.fromEntries(doc.nodes
    .filter(node => node.type === 'container' && node.name === 'file' && node.args?.[0])
    .map(node => [node.args[0], node.main + '\n']));
  for (const node of doc.nodes) {
    if (node.type === 'md') content.append(prose(node.text));
    else if (node.type === 'container') {
      if (node.name === 'file') continue;
      if (['tip','warn','note','key','redteam','blueteam'].includes(node.name)) {
        content.append(h('aside.callout', h('strong', node.args?.[0] || node.name), prose(node.main)));
      } else if (node.name === 'exercise') {
        content.append(createExercise(node, { key:module.key, files:lessonFiles }));
      } else if (node.name === 'question') {
        content.append(createQuestion(node, { key:module.key, mode:'inline' }));
      }
    }
  }
  const headings = [...content.querySelectorAll('.prose h2, .prose h3')];
  headings.forEach((heading, index) => {
    const slug = heading.textContent.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
    heading.id = 'lesson-section-' + (index + 1) + '-' + slug;
  });
  if (headings.length >= 3) {
    const toc = h('details.lesson-toc',
      h('summary', 'On this page · ' + headings.length + ' sections'),
      h('nav', { 'aria-label':'Lesson sections' },
        h('ol', ...headings.map(heading => h('li.lesson-toc-' + heading.tagName.toLowerCase(),
          h('a', { href:'#' + heading.id, onclick:event => { event.preventDefault(); heading.scrollIntoView({ behavior:'smooth', block:'start' }); } }, heading.textContent)
        )))
      )
    );
    root.append(toc);
  }
  root.append(content);

  const actions = [];
  if (lessons[at - 1]) actions.push(link('/c/' + course.id + '/' + lessons[at - 1].module.id + '/' + lessons[at - 1].lesson.id, '← Previous lesson'));
  if (!lessonDone) actions.push(h('button.btn.btn-primary', { type:'button', onclick: () => { stopReading(); store.completeLesson(lesson.key); renderRoute(); } }, 'Mark lesson complete'));
  else actions.push(h('span.status-pill', '✓ Lesson completed'));
  if (lessons[at + 1]) actions.push(link('/c/' + course.id + '/' + lessons[at + 1].module.id + '/' + lessons[at + 1].lesson.id, 'Next lesson →', 'btn btn-primary'));
  root.append(h('div.btn-row.lesson-actions', ...actions));
  return root;
}
async function renderGameBriefing(course, module) {
  const doc = await loadDoc(course.id, module.id, module.game || 'game.md');
  const game = parseGame(doc);
  const root = page(module.gameTitle || doc.meta.title || 'Cyber Lab challenge', module.gameSummary || 'Apply what you have learned in a safe, guided Python challenge.');
  root.append(link('/c/' + course.id + '/' + module.id, '← Back to module'));
  for (const node of doc.nodes) {
    if (node.type === 'md') root.append(prose(node.text));
  }
  if (!game.levels.length) {
    root.append(h('aside.callout', h('strong', 'Challenge unavailable'), 'No playable levels were found in this challenge file.'));
    return root;
  }
  const progress = store.game(module.key);
  const progressLabel = h('span', Object.keys(progress.levels || {}).length + ' of ' + game.levels.length + ' levels cleared');
  root.append(h('section.content-panel.game-progress-strip',
    h('strong', 'Your challenge progress'),
    progressLabel
  ));
  const completionPanel = h('section.content-panel.game-completion', { hidden:!progress.done },
    h('p.dashboard-kicker', 'MISSION COMPLETE'),
    h('h2', 'Challenge cleared'),
    h('p', 'You have completed every level in this Cyber Lab. Your stars and experience points have been saved on this device.')
  );
  root.append(completionPanel);
  let harnessPromise = null;
  const getHarness = () => {
    if (!harnessPromise) harnessPromise = harnessSource(game.engine, fetchText);
    return harnessPromise;
  };
  game.levels.forEach((level, index) => {
    const levelKey = module.key + '#' + level.id;
    const saved = store.game(module.key).levels?.[level.id];
    const savedDraft = store.getDraft(levelKey);
    let triggerRun = null;
    const editor = createEditor({
      value: savedDraft === null ? (level.starter || '') : savedDraft,
      onChange: value => store.setDraft(levelKey, value),
      minLines: 4,
      maxLines: 24,
      ariaLabel: 'Python editor for ' + level.title,
      onFocus: () => runner.warm(),
      onRun: () => triggerRun?.click()
    });
    const stage = createStage(game.engine);
    stage.preview(level);
    const output = createConsole({ title: 'Run output', placeholder: 'Run your Python solution to see the result.' });
    const status = h('p.game-run-status', { role:'status', 'aria-live':'polite' }, saved ? 'Best result: ' + saved.stars + ' star(s).' : 'Not attempted yet.');
    const runBtn = h('button.btn.btn-primary', { type:'button' }, '▶ Run challenge');
    triggerRun = runBtn;
    const stopBtn = h('button.btn.btn-secondary', { type:'button', hidden:true, onclick:() => runner.stop() }, 'Stop');
    const hintBox = h('div.game-hints');
    let hintsShown = 0;
    const hintBtn = h('button.btn.btn-ghost', { type:'button', disabled:!level.hints.length, onclick:() => {
      if (hintsShown >= level.hints.length) return;
      hintBox.append(prose(level.hints[hintsShown++]));
      hintBtn.textContent = hintsShown < level.hints.length ? 'Show another hint (' + (level.hints.length - hintsShown) + ' left)' : 'All hints shown';
      hintBtn.disabled = hintsShown >= level.hints.length;
    } }, 'Show hint');
    const solution = h('details.game-solution', h('summary', 'Reveal example solution'), h('pre.code-static', h('code', level.solution || 'No solution supplied.')));
    let busy = false;
    runBtn.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      runBtn.disabled = true;
      stopBtn.hidden = false;
      status.textContent = 'Preparing the Python environment…';
      output.begin();
      try {
        const harness = await getHarness();
        status.textContent = 'Running your solution against the challenge tests…';
        const result = await runner.run({
          mode: 'game',
          code: editor.getValue(),
          stdin: firstInput(level),
          files: levelFiles(level),
          harness,
          level: pythonLevel(level),
          interactive: false,
          forward: true
        }, consoleHandlers(output));
        output.end(result, { source: editor.getValue() });
        const gameResult = result && result.game;
        if (gameResult) {
          await stage.show(gameResult, { autoplay:true });
          if (gameResult.passed) {
            const recorded = store.recordGameLevel(module.key, level.id, gameResult.stars || 1, game.levels.length);
            const currentBest = store.game(module.key).levels?.[level.id];
            if (levelBadge) levelBadge.textContent = currentBest.stars + ' ★ best';
            else { levelBadge = h('span.status-pill', currentBest.stars + ' ★ best'); levelHeading.append(levelBadge); }
            progressLabel.textContent = Object.keys(store.game(module.key).levels || {}).length + ' of ' + game.levels.length + ' levels cleared';
            if (store.game(module.key).done) completionPanel.hidden = false;
            status.textContent = 'Challenge cleared · ' + gameResult.stars + ' star(s)' + (recorded.gained ? ' · +' + recorded.gained + ' XP' : '') + '. ' + (gameResult.message || '');
          } else {
            status.textContent = 'Not cleared yet. ' + (gameResult.message || 'Review the test results and try again.');
          }
        } else {
          status.textContent = result?.error?.message || 'The Python engine could not return a challenge result.';
        }
      } catch (error) {
        output.end({ error:{ kind:'engine', type:'EngineError', message:String(error?.message || error) } }, { source:editor.getValue() });
        status.textContent = 'The challenge could not run: ' + String(error?.message || error);
      } finally {
        busy = false;
        runBtn.disabled = false;
        stopBtn.hidden = true;
      }
    });
    let levelBadge = saved ? h('span.status-pill', saved.stars + ' ★ best') : null;
    const levelHeading = h('div.game-level-heading', h('div', h('p.dashboard-kicker', 'LEVEL ' + (index + 1) + ' OF ' + game.levels.length), h('h2', level.title)), levelBadge);
    const commands = engineInfo(game.engine, level).commands || [];
    const commandBar = commands.length ? h('div.game-command-chips', ...commands.map(c => h('button.btn.btn-ghost.btn-sm', { type:'button', title:c.text, onclick:() => editor.insert(c.insert || c.sig) }, c.sig))) : null;
    root.append(h('section.content-panel.game-level',
      levelHeading,
      prose(level.briefing),
      stage.el,
      h('h3', 'Write your Python solution'),
      commandBar,
      editor.el,
      h('div.btn-row.game-actions', runBtn, stopBtn, hintBtn),
      status,
      hintBox,
      solution,
      output.el
    ));
  });
  return root;
}
function renderCertificate(course) {
  const root = page('Certificate of completion', 'A record of the work you have completed in CyberQuest Academy.');
  root.append(link('/', '← Dashboard'));
  const lessons = flattenLessons(course);
  const completedLessons = lessons.filter(item => !!store.state.lessons?.[item.lesson.key]).length;
  const quizModules = course.modules.filter(module => !!module.quiz).length;
  const gameModules = course.modules.filter(module => !!module.game).length;
  const passedQuizzes = course.modules.filter(module => module.quiz && !!store.quiz(module.key + '#quiz')?.passed).length;
  const clearedGames = course.modules.filter(module => module.game && !!store.game(module.key).done).length;
  const unlocked = completedLessons === lessons.length && passedQuizzes === quizModules && clearedGames === gameModules;
  const nameInput = h('input.certificate-name-input', { type:'text', maxlength:60, placeholder:'Enter the name to print on your certificate', value:store.state.name || '', 'aria-label':'Name for certificate' });
  const saveName = h('button.btn.btn-secondary', { type:'button', onclick:() => {
    store.setName(nameInput.value.trim());
    awardee.textContent = nameInput.value.trim() || 'CyberQuest Learner';
    nameStatus.textContent = 'Certificate name saved on this device.';
  } }, 'Save name');
  const nameStatus = h('p.certificate-name-status', { role:'status', 'aria-live':'polite' });
  const awardee = h('p.certificate-awardee', store.state.name || 'CyberQuest Learner');
  const date = new Intl.DateTimeFormat('en-GB', { day:'numeric', month:'long', year:'numeric' }).format(new Date());
  if (unlocked) {
    root.append(h('section.certificate-card',
      h('div.certificate-inner',
        h('span.certificate-brand', SITE.name),
        h('span.certificate-seal', 'CQ'),
        h('p.certificate-kicker', 'CERTIFICATE OF COMPLETION'),
        h('h2', 'Cybersecurity & Ethical Hacking'),
        h('p.certificate-intro', 'This certificate is proudly presented to'),
        awardee,
        h('p.certificate-copy', 'for successfully completing the full CyberQuest cybersecurity learning pathway, including all guided lessons, module assessments and practical Cyber Lab challenges.'),
        h('div.certificate-meta', h('span', 'Awarded ' + date), h('span', course.modules.length + ' modules · ' + lessons.length + ' lessons · ' + gameModules + ' practical labs')),
        h('span.certificate-signature', 'CyberQuest Academy')
      )
    ));
    root.append(h('div.certificate-actions',
      h('label.certificate-name-label', 'Certificate name', nameInput),
      saveName,
      h('button.btn.btn-primary', { type:'button', onclick:() => window.print() }, 'Print / Save as PDF'),
      nameStatus
    ));
  } else {
    root.append(h('section.content-panel.certificate-locked',
      h('span.certificate-lock', '◈'),
      h('h2', 'Your certificate is not unlocked yet'),
      h('p', 'Complete every lesson, pass each module knowledge check and clear every Cyber Lab challenge. Your progress is saved on this device.'),
      h('div.certificate-requirements',
        h('div.certificate-requirement', h('strong', completedLessons + ' / ' + lessons.length), h('span', 'Lessons completed')),
        h('div.certificate-requirement', h('strong', passedQuizzes + ' / ' + quizModules), h('span', 'Module assessments passed')),
        h('div.certificate-requirement', h('strong', clearedGames + ' / ' + gameModules), h('span', 'Cyber Labs cleared'))
      )
    ));
  }
  return root;
}
async function renderQuiz(course, module) {
  const doc = await loadDoc(course.id, module.id, module.quiz || 'quiz.md');
  const root = page('Knowledge check · ' + module.title, 'Work through each question, submit your answers and review the explanations.');
  root.append(link('/c/' + course.id + '/' + module.id, '← Back to module'));
  const quizKey = module.key + '#quiz';
  const previous = store.quiz(quizKey);
  if (previous) root.append(h('p.quiz-previous-score', 'Previous best: ' + previous.best + ' of ' + previous.total + (previous.passed ? ' · Passed' : ' · Keep practising')));
  const nodes = doc.nodes.filter(n => n.type === 'container' && n.name === 'question');
  const items = [];

  nodes.forEach((node, index) => {
    const spec = questionSpec(node);
    const box = h('section.content-panel.quiz-question', h('h2', 'Question ' + (index + 1)), prose(spec.prompt));
    const item = { spec, box, controls:[], options:[] };
    if (spec.type === 'choice' || spec.type === 'multi') {
      const group = h('div.quiz-options');
      spec.choices.forEach((choice, i) => {
        const control = h('input', { type:spec.type === 'multi' ? 'checkbox' : 'radio', name:'quiz-'+index, value:String(i) });
        const label = h('label.quiz-choice', control, h('span', choice.text));
        group.append(label);
        item.controls.push(control);
        item.options.push({ control, label, choice });
      });
      box.append(group);
    } else if (spec.type === 'predict') {
      const control = h('textarea.quiz-text-answer', { rows:2, placeholder:'Enter the expected output…', 'aria-label':'Your answer' });
      box.append(h('label.quiz-answer-label', 'Your answer', control));
      item.controls.push(control);
    } else if (spec.type === 'fill') {
      const answers = blankAnswers(spec.answer);
      for (let i=0;i<answers.length;i++) {
        const control = h('input.quiz-text-answer', { type:'text', placeholder:'Fill in blank '+(i+1), 'aria-label':'Answer for blank '+(i+1) });
        box.append(h('label.quiz-answer-label', 'Blank '+(i+1), control));
        item.controls.push(control);
      }
    } else if (spec.type === 'order') {
      const choices = [...spec.lines, ...spec.distractors];
      for (let i=0;i<spec.lines.length;i++) {
        const control = h('select.quiz-text-answer', { 'aria-label':'Line '+(i+1) });
        control.append(h('option', { value:'' }, 'Choose a line…'));
        choices.forEach((line,j) => control.append(h('option', { value:String(j) }, line)));
        box.append(h('label.quiz-answer-label', 'Position '+(i+1), control));
        item.controls.push(control);
      }
      item.orderChoices = choices;
    } else {
      box.append(h('p.search-hint', 'This question format is not supported in this quiz yet.'));
    }
    items.push(item);
    root.append(box);
  });

  const result = h('section.quiz-result', { hidden:true, role:'status', 'aria-live':'polite' });
  const submit = h('button.btn.btn-primary', { type:'button', onclick: () => {
    let correct = 0;
    items.forEach(({spec,box,controls,options,orderChoices}) => {
      let ok = false;
      if (spec.type === 'choice') {
        ok = options.some(o=>o.control.checked && o.choice.correct) && options.filter(o=>o.control.checked).length===1;
      } else if (spec.type === 'multi') {
        ok = options.length>0 && options.every(o=>o.control.checked===o.choice.correct);
      } else if (spec.type === 'predict') {
        ok = normalizeOutput(controls[0]?.value) === normalizeOutput(spec.answer);
      } else if (spec.type === 'fill') {
        const accepted = blankAnswers(spec.answer);
        ok = controls.length===accepted.length && controls.every((c,i)=>accepted[i]?.some(a=>a.toLowerCase()===c.value.trim().toLowerCase()));
      } else if (spec.type === 'order') {
        ok = controls.length===spec.lines.length && controls.every((c,i)=>orderChoices[Number(c.value)]===spec.lines[i]);
      }
      if (ok) correct++;
      options.forEach(o=>{
        o.control.disabled=true;
        o.label.classList.toggle('is-correct',o.choice.correct);
        o.label.classList.toggle('is-wrong',o.control.checked&&!o.choice.correct);
      });
      controls.forEach(c=>{
        c.disabled=true;
        c.classList.toggle('is-correct', ok);
        c.classList.toggle('is-wrong', !ok);
      });
      box.classList.toggle('is-correct', ok);
      box.classList.toggle('is-wrong', !ok);
      box.append(h('p.quiz-feedback', {
        role:'status',
        'aria-label':'Question '+(items.indexOf(items.find(item => item.box === box))+1)+' feedback'
      }, (ok?'Correct. ':'Not quite. Correct answer: '+correctAnswerText(spec)+'. ') + (spec.explain||'')));
    });
    const gained = store.recordQuiz(quizKey,correct,items.length,0.7);
    const passed = items.length>0 && correct/items.length>=0.7;
    result.hidden=false;
    result.classList.toggle('is-passed',passed);
    result.replaceChildren(
      h('strong',(passed?'Assessment passed':'Keep practising')+' · '+correct+' / '+items.length),
      h('p',(passed?'Well done. You have demonstrated a solid understanding of this module.':'You need at least 70% to pass. Review the explanations and revisit the lessons before trying again.')+(gained?' You earned '+gained+' XP.':''))
    );
    if (!passed) result.append(h('button.btn.btn-secondary.quiz-retry', { type:'button', onclick:() => renderRoute() }, 'Try again'));
    submit.disabled=true;
    submit.textContent='Quiz submitted';
  } }, 'Submit answers');
  if (!items.length) root.append(h('p.search-hint','No questions were found in this assessment.'));
  else root.append(h('div.btn-row',submit),result);
  return root;
}
async function renderRoute() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  mainEl.setAttribute('aria-busy', 'true');
  mainEl.replaceChildren(h('div.page-loading', { role:'status' }, 'Loading CyberQuest…'));
  try {
    const { parts } = routeInfo();
    let node;
    if (!parts.length) {
      const course = await getCourse();
      node = renderHome(course);
    } else if (parts[0] === 'progress') {
      const course = await getCourse();
      evaluateBadges([course]);
      const state = store.state;
      const rank = rankFor(state.xp || 0);
      const done = Object.keys(state.lessons || {}).length;
      const series = buildWeeklyActivitySeries(state);
      const weekly = summarizeWeeklyActivity(series);
      const goal = computeDailyGoalProgress(state);
      const defs = allBadgeDefs([course]);
      const earned = defs.filter(b => state.badges?.[b.id]);
      node = page('Your learning progress', 'Track your skills, consistency and milestones. Your progress is saved locally in this browser.');
      node.append(link('/', '← Dashboard'));
      node.append(h('div.stats-grid',
        h('div.stat-card', h('strong', state.xp || 0), h('span', 'Experience points')),
        h('div.stat-card', h('strong', rank.name), h('span', 'Current rank · Level ' + rank.level)),
        h('div.stat-card', h('strong', state.streak?.count || 0), h('span', 'Current day streak')),
        h('div.stat-card', h('strong', done), h('span', 'Lessons completed'))
      ));
      node.append(h('section.content-panel.progress-insight',
        h('div.section-heading', h('div', h('h2', 'Weekly learning activity'), h('p', weekly.activeDays + ' active days · ' + weekly.lessons + ' lessons completed this week'))),
        h('div.week-bars', ...series.map(d => h('div.week-day',
          h('div.week-bar-track', h('span', { style:{ height:d.heightPct+'%' }, title:d.minutes+' minutes' })),
          h('strong', d.minutes ? d.minutes+'m' : '—'),
          h('small', d.weekdayLabel)
        ))),
        h('div.daily-goal',
          h('div.daily-goal-copy', h('strong', 'Today’s study goal'), h('span', goal.studiedMinutes+' of '+goal.goalMinutes+' minutes · '+goal.pct+'%')),
          h('div.dashboard-progress-track', h('span', { style:'width:'+goal.pct+'%' }))
        )
      ));
      node.append(h('div.section-heading', h('h2', 'Achievements'), h('p', earned.length + ' of ' + defs.length + ' milestones earned')));
      const badgeCards = earned.map(b => h('article.achievement-card',
        h('span.achievement-icon', '✦'), h('div', h('strong', b.title), h('p', b.text))
      ));
      if (badgeCards.length) node.append(h('div.badge-grid', ...badgeCards));
      else node.append(h('div.badge-grid', h('p.search-hint', 'Your first achievement is waiting. Complete a lesson or solve a practice exercise to get started.')));
      node.append(h('div.section-heading', h('h2', 'Module progress'), h('p', 'Continue building your knowledge pathway.')));
      node.append(moduleGrid(course.modules, course.id));
    } else if (parts[0] === 'certificate') {
      const course = await getCourse(parts[1]);
      node = renderCertificate(course);
    } else if (parts[0] === 'help') {
      node = page('Help & guidance', 'CyberQuest lessons and progress run in your browser. Progress is saved on this device. Use the dashboard to choose a module, then open lessons in sequence.');
      node.append(link('/', '← Dashboard'));
    } else if (parts[0] === 'c' || parts[0] === 'content') {
      const course = await getCourse(parts[1]);
      if (parts.length === 2) node = renderCourse(course);
      else {
        const module = course.modules.find(m => m.id === parts[2]);
        if (!module) throw new Error('The requested module could not be found.');
        if (parts.length === 3) node = renderModule(course, module);
        else if (parts[3] === 'quiz' || parts[3] === 'quiz.md') node = await renderQuiz(course, module);
        else if (parts[3] === 'game') node = await renderGameBriefing(course, module);
        else if (parts[3] === 'cheatsheet') {
          const doc = await loadDoc(course.id, module.id, module.cheatsheet || 'cheatsheet.md');
          node = page(module.title + ' · Cheat sheet');
          node.append(link('/c/' + course.id + '/' + module.id, '← Back to module'));
          doc.nodes.filter(n => n.type === 'md').forEach(n => node.append(prose(n.text)));
        } else {
          const lesson = module.lessons.find(l => l.id === parts[3]);
          if (!lesson) throw new Error('The requested lesson could not be found.');
          node = await renderLesson(course, module, lesson);
        }
      }
    } else {
      node = page('Page not available', 'This section is not part of the restored course reader yet.');
      node.append(link('/', 'Return to dashboard', 'btn btn-primary'));
    }
    mainEl.replaceChildren(node);
    const pageTitle = node.querySelector('h1')?.textContent || 'Dashboard';
    setTitle(pageTitle);
    // Remember the last successfully opened lesson so the dashboard can offer a true resume action.
    if ((parts[0] === 'c' || parts[0] === 'content') && parts.length === 4 &&
        !['quiz', 'game', 'cheatsheet'].includes(parts[3])) {
      store.setLast(window.location.hash, pageTitle);
    }
  } catch (err) { showError(err); }
  finally { mainEl.removeAttribute('aria-busy'); }
}

function updateActiveNav() {
  const { parts } = routeInfo();
  let target = '/';
  if (parts[0] === 'c') target = '/c/cybersecurity';
  else if (['progress','certificate','help'].includes(parts[0])) target = '/' + parts[0];
  document.querySelectorAll('.site-nav .nav-link').forEach(item => {
    const active = item.getAttribute('href') === '#' + target;
    item.classList.toggle('is-active', active);
    if (active) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
}

function shell() {
  const header = h('header.site-head',
    h('a.brand', { href:'#/' }, h('span.brand-name', SITE.short)),
    h('nav.site-nav', { 'aria-label':'Main navigation' },
      h('a.nav-link', { href:'#/' }, 'Dashboard'),
      h('a.nav-link', { href:'#/c/cybersecurity' }, 'Course'),
      h('a.nav-link', { href:'#/progress' }, 'Progress'),
      h('a.nav-link', { href:'#/certificate/cybersecurity' }, 'Certificate'),
      h('a.nav-link', { href:'#/help' }, 'Help')
    ),
    h('button.theme-toggle', { type:'button', 'aria-label':'Switch colour theme', title:'Switch colour theme', onclick: () => {
      const current = document.documentElement.dataset.theme || 'dark';
      const next = nextThemeMode(current);
      document.documentElement.dataset.theme = next;
      prefs.set('theme', next);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = next === 'dark' ? '#0a1226' : '#f3f6fb';
      const button = document.querySelector('.theme-toggle');
      if (button) { button.textContent = next === 'dark' ? '☾' : '☀'; button.setAttribute('aria-label', next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'); }
    } }, document.documentElement.dataset.theme === 'light' ? '☀' : '☾'),
    h('span.xp-chip', (store.state.xp || 0) + ' XP')
  );
  const footer = h('footer.site-foot', h('p', SITE.name + ' · Learn safely. Practise responsibly. Progress is saved on this device.'));
  app.replaceChildren(header, mainEl, footer);
  updateActiveNav();
}
shell();
window.addEventListener('hashchange', () => { renderRoute(); updateActiveNav(); });
store.subscribe(() => {
  const chip = document.querySelector('.xp-chip');
  if (chip) chip.textContent = (store.state.xp || 0) + ' XP';
});
renderRoute();

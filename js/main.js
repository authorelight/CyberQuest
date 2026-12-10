// Reliable application entry point. The original screen modules were absent from the
// published repository, so this entry point renders the course directly from the existing
// content files instead of leaving the learner on an endless Loading screen.

import { h } from './lib/util.js';
import { SITE } from './config.js';
import { store, rankFor } from './store.js';
import { loadCourseList, loadCourse, loadDoc, flattenLessons, moduleProgress } from './content.js';
import { renderMarkdown } from './lib/markdown.js';
import { getSection } from './lib/doc.js';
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
function routeInfo() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(qs) };
}
function setTitle(title) { document.title = title + ' · ' + SITE.name; }
function showError(err) {
  console.error(err);
  mainEl.replaceChildren(page('This page could not load', 'CyberQuest encountered a problem while opening this page. Your saved progress has not been changed.'),
    h('pre.code-static.output', h('code', String(err?.message || err))),
    link('/', 'Return to dashboard', 'btn btn-primary'));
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
  const rank = rankFor(state.xp || 0);
  const hero = h('section.dashboard-hero',
    h('div.dashboard-hero-copy',
      h('p.dashboard-kicker', 'YOUR LEARNING JOURNEY'),
      h('h2', 'Think like a defender.\nLearn to protect what matters.'),
      h('p', 'Develop practical security skills one lesson, investigation and challenge at a time.'),
      next ? link('/c/' + course.id + '/' + next.module.id + '/' + next.lesson.id, done ? 'Continue learning →' : 'Start your first lesson →', 'btn btn-primary') : link('/c/' + course.id, 'Explore the course →', 'btn btn-primary'),
      h('span.dashboard-rank', 'Current rank · ' + rank.name + ' · Level ' + rank.level)
    ),
    h('div.dashboard-orbit', h('div.orbit-ring'), h('div.orbit-core', 'CQ'), h('span.orbit-tag orbit-tag-one', 'IDENTIFY'), h('span.orbit-tag orbit-tag-two', 'ANALYSE'), h('span.orbit-tag orbit-tag-three', 'DEFEND'))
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
  root.append(h('div.card-grid', ...course.modules.map(m => card(m.title, m.summary, '/c/' + course.id + '/' + m.id, progressText(m)))));
  return root;
}
function renderCourse(course) {
  const root = page(course.title || 'Course overview', course.summary || 'Choose a module to continue your learning.');
  root.append(link('/', '← Dashboard'));
  for (const line of course.lineList || []) {
    root.append(h('div.section-heading', h('h2', line.title || 'Learning modules'), line.summary ? h('p', line.summary) : null));
    root.append(h('div.card-grid', ...line.modules.map(m => card(m.title, m.summary, '/c/' + course.id + '/' + m.id, progressText(m)))));
  }
  if (!course.lineList?.length) root.append(h('div.card-grid', ...course.modules.map(m => card(m.title, m.summary, '/c/' + course.id + '/' + m.id, progressText(m)))));
  return root;
}
function renderModule(course, module) {
  const root = page(module.title, module.summary || '');
  root.append(link('/c/' + course.id, '← Course map'));
  if (module.outcomes?.length) {
    root.append(h('section.content-panel', h('h2', 'What you will learn'), h('ul', ...module.outcomes.map(x => h('li', x)))));
  }
  root.append(h('div.section-heading', h('h2', 'Lessons')));
  root.append(h('div.lesson-list', ...module.lessons.map((l, i) => {
    const done = !!store.state.lessons[l.key];
    return h('a.lesson-row', { href: '#/c/' + course.id + '/' + module.id + '/' + l.id },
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
  root.append(link('/c/' + course.id + '/' + module.id, '← ' + module.title));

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
  const readText = () => [...root.querySelectorAll('.prose')].map(el => el.innerText || el.textContent).join('\n\n').trim();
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
    utterance.onstart = () => { startRead.disabled = true; pauseRead.disabled = false; stopRead.disabled = false; readStatus.textContent = 'Reading lesson introduction…'; };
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

  for (const node of doc.nodes) {
    if (node.type === 'md') root.append(prose(node.text));
    else if (node.type === 'container') {
      if (['tip','warn','note','key','redteam','blueteam'].includes(node.name)) {
        root.append(h('aside.callout', h('strong', node.args?.[0] || node.name), prose(node.main)));
      } else if (node.name === 'exercise' || node.name === 'question') {
        const body = h('section.content-panel', h('h2', node.args?.[1] || (node.name === 'exercise' ? 'Practice exercise' : 'Knowledge check')), prose(node.main));
        for (const sec of node.sections || []) {
          if (['intro','hint','explain','success'].includes(sec.name)) body.append(prose(sec.text));
          else if (sec.name === 'starter' || sec.name === 'solution') body.append(h('h3', sec.name === 'starter' ? 'Try it' : 'Example solution'), h('pre.code-static', h('code', sec.text)));
        }
        root.append(body);
      }
    }
  }
  const lessons = flattenLessons(course);
  const at = lessons.findIndex(x => x.lesson.key === lesson.key);
  const actions = [];
  if (lessons[at - 1]) actions.push(link('/c/' + course.id + '/' + lessons[at - 1].module.id + '/' + lessons[at - 1].lesson.id, '← Previous lesson'));
  if (!store.isLessonDone(lesson.key)) actions.push(h('button.btn.btn-primary', { type:'button', onclick: () => { stopReading(); store.completeLesson(lesson.key); renderRoute(); } }, 'Mark lesson complete'));
  else actions.push(h('span.status-pill', '✓ Lesson completed'));
  if (lessons[at + 1]) actions.push(link('/c/' + course.id + '/' + lessons[at + 1].module.id + '/' + lessons[at + 1].lesson.id, 'Next lesson →', 'btn btn-primary'));
  root.append(h('div.btn-row.lesson-actions', ...actions));
  return root;
}
async function renderQuiz(course, module) {
  const doc = await loadDoc(course.id, module.id, module.quiz || 'quiz.md');
  const root = page('Knowledge check · ' + module.title, 'Answer the questions, then submit to see your score and review the explanations.');
  root.append(link('/c/' + course.id + '/' + module.id, '← Back to module'));
  const questions = [];
  for (const node of doc.nodes) {
    if (node.type === 'md') root.append(prose(node.text));
    else if (node.type === 'container' && node.name === 'question') {
      const choices = (node.sections || []).filter(s => s.name === 'choice');
      if (!choices.length) continue;
      const answer = choices.find(s => /correct/i.test(s.arg));
      const name = 'quiz-' + (node.args?.[0] || questions.length);
      const box = h('section.content-panel.quiz-question',
        h('h2', node.args?.[1] || 'Question ' + (questions.length + 1)),
        prose(node.main)
      );
      const options = choices.map((choice, i) => {
        const input = h('input', { type:'radio', name, value:String(i) });
        const label = h('label.quiz-choice', input, h('span', choice.text));
        box.append(label);
        return { input, label, choice };
      });
      questions.push({ node, box, options, answer });
      root.append(box);
    }
  }
  if (!questions.length) {
    root.append(h('p.search-hint', 'No multiple-choice questions were found in this assessment.'));
    return root;
  }
  const quizKey = module.key + '#quiz';
  const previous = store.quiz(quizKey);
  if (previous) root.append(h('p.quiz-previous-score', 'Previous best: ' + previous.best + ' of ' + previous.total + (previous.passed ? ' · Passed' : ' · Keep practising')));
  const result = h('section.quiz-result', { hidden:true, role:'status', 'aria-live':'polite' });
  const submit = h('button.btn.btn-primary', { type:'button', onclick: () => {
    const answered = questions.filter(q => q.options.some(o => o.input.checked)).length;
    if (!answered) { result.hidden = false; result.textContent = 'Choose an answer before submitting your quiz.'; return; }
    const correct = questions.filter(q => q.answer && q.options.some(o => o.input.checked && o.choice === q.answer)).length;
    const gained = store.recordQuiz(quizKey, correct, questions.length, 0.7);
    const passed = correct / questions.length >= 0.7;
    questions.forEach(q => {
      q.options.forEach(o => {
        o.input.disabled = true;
        o.label.classList.toggle('is-correct', o.choice === q.answer);
        o.label.classList.toggle('is-wrong', o.input.checked && o.choice !== q.answer);
      });
      q.box.append(h('p.quiz-feedback', q.answer
        ? (q.options.some(o => o.input.checked && o.choice === q.answer) ? 'Correct. ' : 'Review this one. ') + (getSection(q.node, 'explain') || '')
        : 'No correct answer was marked for this question. Review the lesson content.'));
    });
    result.hidden = false;
    result.replaceChildren(
      h('strong', (passed ? 'Assessment passed' : 'Keep practising') + ' · ' + correct + ' / ' + questions.length),
      h('p', (passed ? 'Good work. You have demonstrated a solid understanding of this module.' : 'You need at least 70% to pass. Review the explanations and revisit the lesson, then try again.') + (gained ? ' You earned ' + gained + ' XP.' : ''))
    );
    submit.disabled = true;
    submit.textContent = 'Quiz submitted';
  } }, 'Submit answers');
  root.append(h('div.btn-row', submit), result);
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
      node.append(h('div.badge-grid', ...(earned.length ? earned.map(b => h('article.achievement-card',
        h('span.achievement-icon', '✦'), h('div', h('strong', b.title), h('p', b.text))
      )) : [h('p.search-hint', 'Your first achievement is waiting. Complete a lesson or solve a practice exercise to get started.')]))));
      node.append(h('div.section-heading', h('h2', 'Module progress'), h('p', 'Continue building your knowledge pathway.')));
      node.append(h('div.card-grid', ...course.modules.map(m => card(m.title, m.summary, '/c/' + course.id + '/' + m.id, progressText(m)))));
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
    setTitle(node.querySelector('h1')?.textContent || 'Dashboard');
  } catch (err) { showError(err); }
  finally { mainEl.removeAttribute('aria-busy'); }
}
function shell() {
  const header = h('header.site-head',
    h('a.brand', { href:'#/' }, h('span.brand-name', SITE.short)),
    h('nav.site-nav', { 'aria-label':'Main navigation' },
      h('a.nav-link', { href:'#/' }, 'Dashboard'),
      h('a.nav-link', { href:'#/c/cybersecurity' }, 'Course'),
      h('a.nav-link', { href:'#/progress' }, 'Progress'),
      h('a.nav-link', { href:'#/help' }, 'Help')
    ),
    h('span.xp-chip', (store.state.xp || 0) + ' XP')
  );
  const footer = h('footer.site-foot', h('p', SITE.name + ' · Learn safely. Practise responsibly. Progress is saved on this device.'));
  app.replaceChildren(header, mainEl, footer);
}
shell();
window.addEventListener('hashchange', renderRoute);
store.subscribe(() => {
  const chip = document.querySelector('.xp-chip');
  if (chip) chip.textContent = (store.state.xp || 0) + ' XP';
});
renderRoute();

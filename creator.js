(() => {
  'use strict';
  const content = window.CoolNoobContent;
  if (!content) return;
  const { ideas, questions, tutorialNames } = content;
  const $ = id => document.getElementById(id);
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const shuffle = array => {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  const legacyRoutes = new Set(['crouch-system','custom-sprint-animations','day-night-cycle','redeem-codes-system','welcome-badge','custom-tool-animations','objective-system','sprint-stamina-system','customisable-main-menu','enemy-npc','gamepass-tool','mobile-gui','custom-roblox-animations','custom-sprint-animations-shift-ctrl','animated-jumpscare']);
  let deck = [];
  let currentIdeas = [];
  let rollCount = 0;
  let quiz = null;
  let toastTimer;
  let activeIdea = null;
  function toast(message) {
    $('site-toast').textContent = message;
    $('site-toast').classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('site-toast').classList.remove('visible'), 2500);
  }
  function show(screen, focus = false) {
    document.querySelectorAll('main > .screen').forEach(section => { section.hidden = section.id !== screen; });
    if (focus) {
      $('main-content').focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }
  function drawIdeas() {
    const previous = new Set(currentIdeas.map(idea => idea.id));
    const next = [];
    while (next.length < 5) {
      if (deck.length === 0) deck = shuffle(ideas.filter(idea => !previous.has(idea.id) && !next.includes(idea)));
      const idea = deck.pop();
      if (!previous.has(idea.id) && !next.includes(idea)) next.push(idea);
    }
    currentIdeas = next;
    rollCount++;
    renderIdeas();
  }
  function renderIdeas() {
    $('ideas-grid').innerHTML = currentIdeas.map((idea, i) => `
      <a class="idea-card" href="#idea/${escapeHTML(idea.id)}">
        <span class="idea-number" aria-hidden="true">0${i + 1}</span>
        <span class="idea-tags"><span class="tag">${escapeHTML(idea.genre)}</span><span class="tag">${escapeHTML(idea.difficulty)}</span></span>
        <h2>${escapeHTML(idea.name)}</h2><p>${escapeHTML(idea.summary)}</p>
        <span class="open-idea">Explore this idea <span aria-hidden="true">→</span></span>
      </a>`).join('');
    $('ideas-status').textContent = `Set ${rollCount} · 5 ideas from ${ideas.length} possibilities`;
  }
  function list(items, ordered = false) {
    const tag = ordered ? 'ol' : 'ul';
    return `<${tag}>${items.map(item => `<li>${escapeHTML(item)}</li>`).join('')}</${tag}>`;
  }
  function showIdea(id) {
    const idea = ideas.find(entry => entry.id === id);
    if (!idea) { location.replace('#ideas'); return; }
    activeIdea = idea;
    $('idea-detail').innerHTML = `
      <div class="detail-head"><div class="idea-tags"><span class="tag">${escapeHTML(idea.genre)}</span><span class="tag">${escapeHTML(idea.difficulty)}</span></div>
      <h1 id="detail-title">${escapeHTML(idea.name)}</h1><p class="summary">${escapeHTML(idea.summary)}</p>
      <p class="alt-names"><strong>More name ideas:</strong> ${idea.names.map(escapeHTML).join(' · ')}</p></div>
      <div class="detail-actions"><button id="copy-plan" class="big-button red compact" type="button">Copy Game Plan</button><a class="big-button secondary compact" href="#ideas">See Your 5 Ideas</a></div>
      <div class="detail-grid">
        <section><h2>The gameplay loop</h2>${list(idea.loop, true)}</section>
        <section><h2>Cool features</h2>${list(idea.features)}</section>
        <section><h2>Gamepass ideas</h2><ul class="pass-list">${idea.passes.map(pass => `<li><strong>${escapeHTML(pass.name)}</strong><span>${escapeHTML(pass.description)}</span></li>`).join('')}</ul></section>
        <section><h2>Build your first version</h2>${list([idea.prototype, 'Add one clear objective, a win condition, and a quick restart.', 'Playtest with a friend, fix confusing moments, then expand the best mechanic.'], true)}</section>
        <section class="detail-wide"><h2>Tutorials to get you started</h2><div class="tutorial-links">${idea.tutorials.map(route => `<a href="tutorials.html#${escapeHTML(route)}">${escapeHTML(tutorialNames[route])} ↗</a>`).join('')}</div></section>
      </div>`;
    $('copy-plan').addEventListener('click', () => copyPlan(idea));
  }
  async function copyPlan(idea) {
    const lines = [idea.name, idea.summary, '', 'MORE NAME IDEAS', idea.names.join(', '), '', 'GAMEPLAY LOOP', ...idea.loop.map((item, i) => `${i + 1}. ${item}`), '', 'COOL FEATURES', ...idea.features.map(item => `- ${item}`), '', 'GAMEPASS IDEAS', ...idea.passes.map(pass => `- ${pass.name}: ${pass.description}`), '', 'FIRST PROTOTYPE', idea.prototype, '', 'Inspired with CoolNoobDev.com'];
    const text = lines.join('\n');
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);
      toast('Game plan copied!');
    } catch {
      const field = $('copy-fallback');
      field.value = text;
      $('copy-dialog').showModal();
      field.focus();
      field.select();
    }
  }
  function readBest() {
    try {
      const number = Number(localStorage.getItem('coolnoob-quiz-best-v1'));
      return Number.isInteger(number) && number >= 0 && number <= 10 ? number : 0;
    } catch { return 0; }
  }
  function renderQuizIntro() {
    const best = readBest();
    $('quiz-content').innerHTML = `<div class="quiz-panel quiz-intro">
      <span class="category-icon icon-quiz" aria-hidden="true"></span><h2>Ready to prove your Roblox knowledge?</h2>
      <p>From Roblox history to building in Studio. Pick an answer, learn something new, and see how you score.</p>
      <div class="quiz-facts"><span>10 questions</span><span>4 choices each</span><span>No timer</span></div>
      <button class="big-button red" type="button" id="start-quiz">Start Quiz</button>
      ${best ? `<p><span class="best-score">Your best on this device: ${best}/10</span></p>` : ''}
    </div>`;
    $('start-quiz').addEventListener('click', startQuiz);
  }
  function startQuiz() {
    // Always include the launch-year question, clearly distinguished from company founding.
    const selected = [questions[0], ...shuffle(questions.slice(1)).slice(0, 9)];
    quiz = { questions: selected.map(question => ({ ...question, choices: shuffle(question.choices) })), answers: [], index: 0, complete: false };
    renderQuestion();
    $('main-content').focus({ preventScroll: true });
  }
  function renderQuestion() {
    const question = quiz.questions[quiz.index];
    const chosen = quiz.answers[quiz.index];
    const answered = chosen !== undefined;
    const correct = chosen === question.answer;
    const score = quiz.answers.filter((answer, i) => answer === quiz.questions[i].answer).length;
    const percent = Math.round((quiz.index + (answered ? 1 : 0)) / 10 * 100);
    $('quiz-content').innerHTML = `<div class="quiz-panel">
      <div class="quiz-topline"><span>Question ${quiz.index + 1} of 10</span><span>${score} correct so far</span></div>
      <div class="progress-track" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${quiz.index + (answered ? 1 : 0)}"><span style="width:${percent}%"></span></div>
      <h2 id="question-heading" class="question-title">${escapeHTML(question.question)}</h2>
      <div class="answer-options" role="group" aria-labelledby="question-heading">
        ${question.choices.map((choice, i) => {
          const status = answered ? (choice === question.answer ? ' correct' : choice === chosen ? ' wrong' : ' faded') : '';
          const marker = answered && choice === question.answer ? '✓' : answered && choice === chosen ? '✕' : String.fromCharCode(65 + i);
          return `<button type="button" class="answer-option${status}" data-choice="${i}" ${answered ? 'disabled' : ''}><span class="answer-letter" aria-hidden="true">${marker}</span><span>${escapeHTML(choice)}</span>${answered && choice === question.answer ? '<span class="sr-only"> (correct answer)</span>' : ''}${answered && choice === chosen ? '<span class="sr-only"> (your answer)</span>' : ''}</button>`;
        }).join('')}
      </div>
      <div class="quiz-feedback ${correct ? '' : 'wrong-feedback'}" id="answer-feedback" ${answered ? '' : 'hidden'} role="status">
        ${answered ? `<strong>${correct ? 'Correct!' : `The answer is ${escapeHTML(question.answer)}.`}</strong><p>${escapeHTML(question.explanation)}</p><a class="quiz-source" href="${escapeHTML(question.source)}" target="_blank" rel="noopener noreferrer">Read the official Roblox source ↗</a>` : ''}
      </div>
      <div class="question-actions"><button class="big-button compact" type="button" id="next-question" ${answered ? '' : 'disabled'}>${quiz.index === 9 ? 'See My Score' : 'Next Question →'}</button></div>
    </div>`;
    document.querySelectorAll('[data-choice]').forEach(button => {
      button.addEventListener('click', () => {
        if (quiz.answers[quiz.index] !== undefined) return;
        quiz.answers[quiz.index] = question.choices[Number(button.dataset.choice)];
        renderQuestion();
        $('next-question').focus({ preventScroll: true });
      });
    });
    $('next-question').addEventListener('click', () => {
      if (quiz.answers[quiz.index] === undefined) return;
      if (quiz.index === 9) {
        quiz.complete = true;
        renderResult();
      } else {
        quiz.index++;
        renderQuestion();
        document.querySelector('.answer-option').focus({ preventScroll: true });
      }
    });
  }
  function renderResult() {
    const score = quiz.answers.filter((answer, i) => answer === quiz.questions[i].answer).length;
    const best = Math.max(score, readBest());
    try { localStorage.setItem('coolnoob-quiz-best-v1', String(best)); } catch { /* Optional local best score. */ }
    const label = score === 10 ? 'Roblox mastermind!' : score >= 8 ? 'You know your Roblox!' : score >= 5 ? 'A solid start!' : 'Every creator starts somewhere!';
    const message = score === 10 ? 'A perfect run. Can you do it again with a different mix of questions?' : 'Take a look at your answers below, then try a new round or build something with a tutorial.';
    $('quiz-content').innerHTML = `<div class="quiz-panel result">
      <div class="score-badge"><span class="score-number">${score}/10</span><span class="score-percent">${score * 10}% correct</span></div>
      <h2 id="result-heading">${label}</h2><p>${message}</p><span class="best-score">Your best on this device: ${best}/10</span>
      <div class="result-actions"><button class="big-button red compact" type="button" id="play-again">Play Again</button><a class="big-button compact secondary" href="tutorials.html">Explore Tutorials</a></div>
      <div class="answer-review"><h3>Your answers</h3>${quiz.questions.map((question, i) => `<section class="review-item"><h4><span class="result-marker ${quiz.answers[i] === question.answer ? '' : 'miss'}">${quiz.answers[i] === question.answer ? '✓' : '✕'}</span> ${i + 1}. ${escapeHTML(question.question)}</h4><p>Your answer: ${escapeHTML(quiz.answers[i])}</p>${quiz.answers[i] === question.answer ? '' : `<p>Correct answer: <strong>${escapeHTML(question.answer)}</strong></p>`}<p>${escapeHTML(question.explanation)}</p><a class="quiz-source" href="${escapeHTML(question.source)}" target="_blank" rel="noopener noreferrer">Official source ↗</a></section>`).join('')}</div>
    </div>`;
    $('play-again').addEventListener('click', () => { startQuiz(); window.scrollTo({top:0,behavior:'instant'}); });
    $('result-heading').tabIndex = -1;
    $('result-heading').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function route(focus = false) {
    const hash = location.hash.slice(1);
    if (legacyRoutes.has(hash)) {
      location.replace('tutorials.html#' + hash);
      return;
    }
    if (hash === 'ideas') {
      if (!currentIdeas.length) drawIdeas();
      show('ideas-screen', focus);
      document.title = 'Game Ideas | CoolNoobDev';
    } else if (hash.startsWith('idea/')) {
      showIdea(hash.slice(5));
      show('detail-screen', focus);
      document.title = activeIdea ? activeIdea.name + ' | CoolNoobDev' : 'Game Ideas | CoolNoobDev';
    } else if (hash === 'quiz') {
      if (!quiz) renderQuizIntro();
      else if (quiz.complete) renderResult();
      else renderQuestion();
      show('quiz-screen', focus);
      document.title = 'Roblox Quiz | CoolNoobDev';
    } else {
      show('home-screen', focus);
      document.title = 'What would you like to create? | CoolNoobDev';
    }
  }
  $('reroll-button').addEventListener('click', drawIdeas);
  window.addEventListener('hashchange', () => route(true));
  route();
})();

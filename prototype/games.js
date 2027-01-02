function shuffled(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function utterance([id, turn, choice]) {
  if (id === 'panel') {
    const row = lessons[turn][choice];
    return {text:row.pieces.join(' '),audio:row.scene};
  }
  const story = conversations.flat().find(s => s.id === id);
  return { text: story.turns[turn].choices[choice][0], audio: [id, turn, choice].join('-') };
}

function playGame(run, practice) {
  const { item: game, age, level } = run;
  if (game.subject) return playCourse(run);
  if (game.id === 'pairs') return playPairs(run);
  if (game.id === 'sequence') return playSequence(run);
  const rows = lessons[age];
  const quiz = practice || questionOrder.draw(()=>lessonBatch(run));
  const choices = game.id==='build' ? [] : lessonChoices(rows, quiz, level);
  run.review = new Set();
  function round(index) {
    const row = quiz[index];
    const line = game.id === 'build' ? 'say-build' : `${game.id}-${age}-${rows.indexOf(row)}`;
    const buildHint = ['노란 테두리를 따라 말 조각을 눌러요.', instructions.build, '기억한 대로 맞춰요. 필요하면 문장 보기를 눌러요.'][level];
    const prompt = { scene: row.clue, phrase: row.goal, build: buildHint }[game.id];
    const board = gameBoard(run, line, prompt);
    bindLessonPage(board,row,run);
    board.next.onclick = () => {
      if (index + 1 < quiz.length) round(index + 1);
      else finishActivity(run);
    };
    const lead = index === 0 ? ['level-' + level] : [];
    if (game.mode === 'words') {
      app.querySelector('.prompt').insertAdjacentHTML('afterbegin', lessonImage(row));
    }
    if (game.id === 'build') {
      buildSentence(row, board, run, lead);
    } else {
      findMatch(game.id, row, choices[index], board);
      speak([...lead, line]);
    }
  }
  round(0);
}

function gameBoard(run, line, prompt) {
  const game = run.item;
  render(`<section class="game game-${game.id}">
    ${levelHeading(run)}
    ${lineRow(line, prompt, 'prompt')}
    <div class="board"></div>
    <div class="result">
      <span role="status"></span>
      <button class="primary advance" hidden>${game.id === 'pairs' || run.count + 1 === run.target ? '놀이 마치기' : '다음 문제'}${icon('next')}</button>
    </div>
  </section>`);
  attachTutorial(game.id);
  bindLevels(run);
  const area = app.querySelector('.board');
  area.addEventListener('click', e => {
    const pick=e.target.closest('.tile,.tiles button,.pick');
    if (pick && !(e.detail && pick.dataset.skipDrop)) run.started = true;
  }, true);
  const next = app.querySelector('.advance');
  bindQuestionAdvance(run,area.closest('.game'),next);
  const status = app.querySelector('.result [role=status]');
  const board = {area, next, feedback, status};
  function feedback(success, voice = 'correct', sample) {
    status.textContent = success ? instructions[voice] : instructions.retry;
    status.classList.toggle('retry', !success);
    next.hidden = !success;
    board.onResult?.(success);
    if (success) {
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest' });
    }
    if (success && game.id !== 'pairs') showProgress(run, run.count + 1);
    const audio = run.won ? (run.fresh ? 'star-new' : 'star-again') : success ? 'say-' + voice : 'say-retry';
    speak(sample ? [sample, audio].flat() : [audio]);
  }
  return board;
}

function bindQuestionAdvance(run,screen,next) {
  // Reuse the guard across questions. Only a solved board or a replaced
  // screen needs protection. Adjacent answers and retries stay available.
  run.guardTap ??= replacementTapGuard(previous=>
    !previous.isConnected || (previous.disabled &&
      previous.closest('.game,.table-practice')?.querySelector('.advance:not([hidden]),.drill-next:not([hidden])')));
  screen.addEventListener('click',e=>{
    if(run.guardTap(e)){
      // Touch can move focus before the click reaches this listener.
      (next.hidden?screen.querySelector('h1'):next).focus({preventScroll:true});
    }
  },true);
  // Grading moves focus here while Enter can still be held on the answer.
  next.onkeydown=e=>{
    if(e.key==='Enter' && e.repeat)e.preventDefault();
  };
}

function findMatch(type, answer, choices, { area, next, feedback }) {
  const isPicture = type === 'scene';
  area.classList.add(isPicture ? 'scenes' : 'phrases', 'size-' + choices.length);
  area.innerHTML = choices.map(row => {
    if (isPicture) {
      return `<button class="pick">${lessonImage(row)}</button>`;
    }
    const { text, audio } = utterance(row.sample);
    return `<div class="option" data-line="${audio}">
        <button class="choice pick">${text}</button>${listen(audio, text)}
      </div>`;
  }).join('');
  area.querySelectorAll('.listen').forEach(button => {
    button.onclick = () => speak([button.dataset.play], button);
  });
  area.querySelectorAll('.pick').forEach((button, i) => {
    button.onclick = () => {
      if (!next.hidden) return;
      area.querySelector('.try')?.classList.remove('try');
      const correct = choices[i] === answer;
      button.classList.add(correct ? 'found' : 'try');
      if (correct) area.querySelectorAll('.pick').forEach(b => b.disabled = true);
      feedback(correct, 'correct', correct && !isPicture ? utterance(answer.sample).audio : null);
    };
  });
}

function buildSentence(row, { area, feedback, status, next }, run, lead) {
  const model = utterance(row.buildSample || row.sample);
  const parts = row.pieces;
  const tiles = shuffled(parts);
  if (tiles.every((part, i) => part === parts[i])) tiles.push(tiles.shift());
  area.innerHTML = `
    ${lineRow(model.audio, model.text, 'model')}
    <div class="slots" aria-label="내가 만든 문장">${parts.map(() => '<span>·</span>').join('')}</div>
    <div class="tiles">${tiles.map(part => `<button>${part}</button>`).join('')}</div>`;
  const listenButton = area.querySelector('.listen');
  listenButton.onclick = () => speak([model.audio], listenButton);
  const slots = area.querySelectorAll('.slots span');
  if (run.level === 2) {
    const sentence = area.querySelector('.model span');
    const reveal = document.createElement('button');
    reveal.className = 'pill reveal';
    sentence.before(reveal);
    function showModel(visible) {
      sentence.hidden = !visible;
      reveal.textContent = visible ? '문장 가리기' : '문장 보기';
      reveal.setAttribute('aria-expanded', visible);
    }
    showModel(false);
    reveal.onclick = () => {
      if(sentence.hidden && next.hidden)run.review.add(row);
      showModel(sentence.hidden);
    };
  }
  let placed = 0;
  const tilesOnBoard = [...area.querySelectorAll('.tiles button')];
  function guideNext() {
    if (run.level !== 0) return;
    const upcoming = tilesOnBoard.find(b => !b.disabled && b.textContent === parts[placed]);
    tilesOnBoard.forEach(b => b.classList.toggle('guided', b === upcoming));
  }
  guideNext();
  tilesOnBoard.forEach(button => {
    button.onclick = () => {
      area.querySelector('.try')?.classList.remove('try');
      if (button.textContent !== parts[placed]) {
        button.classList.add('try');
        feedback(false);
        return;
      }
      button.disabled = true;
      const slot = slots[placed++];
      slot.textContent = button.textContent;
      slot.classList.add('filled');
      guideNext();
      status.textContent = '';
      stopAudio();
      if (placed === parts.length) {
        feedback(true, 'correct', model.audio);
      }
    };
  });
  const guide = ['build-guide','say-build','build-hidden'][run.level];
  const replay = app.querySelector('.prompt .listen');
  replay.onclick = () => speak([guide, model.audio], replay);
  speak([...lead, guide, model.audio]);
}

function playPairs(run) {
  const count = run.target;
  const faces = questionOrder.draw(()=>takeQuestions('pair-faces-'+count,stickerIds,count));
  const deck = shuffled([...faces, ...faces]);
  const { area, next, feedback, status } = gameBoard(run, 'say-pairs', instructions.pairs);
  area.innerHTML = `<div class="deck cols-${count}">${deck.map(() => '<button class="tile"></button>').join('')}</div>
    <button class="peek pill"></button>`;
  const cards = [...area.querySelectorAll('.tile')];
  const peek = area.querySelector('.peek');
  let visible = run.level === 0;
  let selected = [];
  let done = 0;
  function draw() {
    cards.forEach((button, i) => {
      const chosen = selected.includes(i);
      const open = chosen || visible || button.disabled;
      button.classList.toggle('chosen', chosen);
      button.setAttribute('aria-pressed', chosen);
      button.setAttribute('aria-label', (i + 1) + '번 ' + (open ? stickerNames[deck[i]] : '뒤집힌 카드'));
      button.innerHTML = open ? sticker(deck[i]) : '?';
    });
    peek.textContent = visible ? '그림 가리기' : '그림 보기';
    peek.setAttribute('aria-pressed', visible);
  }
  peek.onclick = () => { visible = !visible; draw(); };
  cards.forEach((card, i) => {
    card.onclick = () => {
      stopAudio();
      status.textContent = '';
      status.classList.remove('retry');
      // Leave mismatched cards visible until the child chooses again.
      if (selected.length === 2) selected = [];
      if (selected.includes(i)) return;
      selected.push(i);
      if (selected.length === 2) {
        const other = selected[0];
        if (deck[i] === deck[other]) {
          cards[other].disabled = card.disabled = true;
          selected = [];
          done++;
          showProgress(run, done);
          if (done === count) {
            peek.hidden = true;
            feedback(true, 'matched');
          } else {
            status.textContent = instructions.matched;
            speak(['say-matched']);
          }
        } else {
          feedback(false);
        }
      }
      draw();
    };
  });
  draw();
  speak(['level-' + run.level, 'say-pairs']);
  next.onclick = () => finishActivity(run);
}

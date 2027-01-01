// A goal gives feedback without ending open-ended play.
function startFun(run) {
  const { item, level, target } = run;
  const { id, hint } = item;
  const voice = ['level-' + level, id + '-hint', 'goal-' + id + '-' + level];
  if (id==='bloom') voice[1]='garden-start';
  if (id==='bounce') return startArcade(run);
  render(`<section class="play-room ${id}-room">
    ${levelHeading(run)}
    ${lineRow(voice.join(' '), hint, 'prompt')}
    <div class="palette"></div>
    <div class="playfield"></div>
    <div class="play-message" role="status"></div>
    <div class="play-actions">
      <button class="pill reset">${icon('replay')}다시</button>
      <button class="pill done" disabled>놀이 마치기 ${icon('next')}</button>
    </div>
  </section>`);
  attachTutorial(id);
  bindLevels(run);
  const area = app.querySelector('.playfield');
  const msg = app.querySelector('.play-message');
  const done = app.querySelector('.done');
  const update = (count, message = '') => {
    done.disabled = (id==='rocket'||id==='cake') && !count && !run.won;
    const success = showProgress(run, count);
    msg.textContent = message;
    if (success) {
      done.classList.add('won');
      speak([success]);
    }
  };
  app.querySelector('.reset').onclick = () => startActivity(item, run.age, level);
  done.onclick = () => finishActivity(run);
  if (id === 'bubbles') bubblePlay(area, update, run);
  else if (id === 'rocket') starPlay(area, update, run);
  else if (id === 'bloom') gardenPlay(area,update,level,run.age);
  else if (id==='cake') bakeryPlay(area,update,run);
  else pixelPlay(area,update,run);
  if(run.reef)app.querySelector('.reef-enter').click();
  else speak(voice);
}

// One short bubble sound per touch, independent of the narration.
let popContext;
function popSound() {
  if (!tapsOn || !window.AudioContext) return;
  popContext ||= new AudioContext();
  const ctx = popContext;
  const tone = ctx.createOscillator();
  const gain = ctx.createGain();
  const t = ctx.currentTime;
  tone.frequency.setValueAtTime(360, t);
  tone.frequency.exponentialRampToValueAtTime(830, t + .075);
  gain.gain.setValueAtTime(.04, t);
  gain.gain.exponentialRampToValueAtTime(.0001, t + .12);
  tone.connect(gain).connect(ctx.destination);
  tone.start(t);
  tone.stop(t + .13);
}

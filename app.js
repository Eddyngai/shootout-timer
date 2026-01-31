// SHOOTOUT Timer (GitHub Pages ready)
// Rules:
// - Total time: 10:00 (600s)
// - Round time: 15s; when total remaining <= 5:00, next rounds use 10s
// - When total remaining <= 3:00, total time turns red
// - Beep on last 5 seconds of the round

document.addEventListener('DOMContentLoaded', () => {
  // ====== Config ======
  const INITIAL_TOTAL_SECONDS = 600;  // 10 minutes
  const ROUND_NORMAL = 15;
  const ROUND_LAST5MIN = 10;
  const TOTAL_RED_THRESHOLD = 180;    // 3 minutes
  const ROUND_SWITCH_THRESHOLD = 300; // 5 minutes

  // ====== State ======
  let totalSeconds = INITIAL_TOTAL_SECONDS;
  let currentPlayer = 'A';
  let roundSeconds = ROUND_NORMAL;
  let isRunning = false;
  let roundInterval = null;
  let totalInterval = null;

  // ====== Elements ======
  const timerEl = document.getElementById('timer');
  const totalEl = document.getElementById('totalTime');
  const playerEl = document.getElementById('player');
  const statusEl = document.getElementById('status');
  const beepEl = document.getElementById('beep');

  const startPauseBtn = document.getElementById('startPauseBtn');
  const nextBtn = document.getElementById('nextBtn');
  const resetBtn = document.getElementById('resetBtn');

  // ====== Helpers ======
  function getRoundLimit() {
    return totalSeconds > ROUND_SWITCH_THRESHOLD ? ROUND_NORMAL : ROUND_LAST5MIN;
  }

  function formatTime(seconds) {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  }

  function renderAll() {
    totalEl.textContent = `剩餘總時間: ${formatTime(Math.max(totalSeconds, 0))}`;
    playerEl.textContent = `當前玩家: ${currentPlayer}`;
    timerEl.textContent = `${Math.max(roundSeconds, 0)}`;

    if (totalSeconds <= TOTAL_RED_THRESHOLD) totalEl.classList.add('red');
    else totalEl.classList.remove('red');

    if (roundSeconds <= 5 && roundSeconds > 0) timerEl.classList.add('red');
    else timerEl.classList.remove('red');
  }

  // WebAudio fallback if beep.mp3 can't play
  let audioCtx = null;
  function beepWithOscillator() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      const now = audioCtx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.4, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

      osc.start(now);
      osc.stop(now + 0.14);
    } catch (e) {
      // ignore
    }
  }

  function playBeep() {
    // If mp3 exists and can play, use it; otherwise fallback
    if (beepEl && beepEl.src) {
      try {
        beepEl.currentTime = 0;
        const p = beepEl.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => beepWithOscillator());
        }
      } catch (e) {
        beepWithOscillator();
      }
    } else {
      beepWithOscillator();
    }
  }

  function clearTimers() {
    if (roundInterval) { clearInterval(roundInterval); roundInterval = null; }
    if (totalInterval) { clearInterval(totalInterval); totalInterval = null; }
  }

  function endMatch() {
    clearTimers();
    isRunning = false;
    statusEl.textContent = '比賽結束!';
    startPauseBtn.textContent = '開始';
    startPauseBtn.disabled = true;
    nextBtn.disabled = true;
    // reset button stays enabled
    renderAll();
  }

  // ====== Core timers ======
  function startRound() {
    if (!isRunning) return;

    // Cleanly restart the round interval
    if (roundInterval) { clearInterval(roundInterval); roundInterval = null; }

    statusEl.textContent = '';
    // Immediately render the number
    renderAll();

    roundInterval = setInterval(() => {
      roundSeconds -= 1;

      if (roundSeconds <= 5 && roundSeconds > 0) {
        playBeep();
      }

      if (roundSeconds <= 0) {
        roundSeconds = 0;
        statusEl.textContent = 'FOUL! 請加油!';
        clearInterval(roundInterval);
        roundInterval = null;
      }

      renderAll();
    }, 1000);
  }

  function startTotalTimer() {
    // Safety: prevent duplicate intervals
    if (totalInterval) { clearInterval(totalInterval); totalInterval = null; }

    totalInterval = setInterval(() => {
      totalSeconds -= 1;

      if (totalSeconds <= 0) {
        totalSeconds = 0;
        endMatch();
        return;
      }

      renderAll();
    }, 1000);
  }

  function start() {
    if (isRunning) return;

    // If match already ended, block start (user should reset)
    if (startPauseBtn.disabled) return;

    isRunning = true;
    startPauseBtn.textContent = '暫停';

    // If round already finished (0), set to current limit
    if (roundSeconds <= 0) roundSeconds = getRoundLimit();

    startTotalTimer();
    startRound();
  }

  function pause() {
    if (!isRunning) return;
    isRunning = false;
    startPauseBtn.textContent = '開始';
    clearTimers();
  }

  function toggleStartPause() {
    if (!isRunning) start();
    else pause();
  }

  function nextPlayer() {
    if (!isRunning) return; // paused can't change
    currentPlayer = currentPlayer === 'A' ? 'B' : 'A';
    roundSeconds = getRoundLimit();
    startRound();
    renderAll();
  }

  function resetAll() {
    clearTimers();
    isRunning = false;

    totalSeconds = INITIAL_TOTAL_SECONDS;
    currentPlayer = 'A';
    roundSeconds = ROUND_NORMAL;

    statusEl.textContent = '';
    startPauseBtn.textContent = '開始';
    startPauseBtn.disabled = false;
    nextBtn.disabled = false;

    renderAll();
  }

  // ====== Bind events ======
  startPauseBtn.addEventListener('click', toggleStartPause);
  nextBtn.addEventListener('click', nextPlayer);
  resetBtn.addEventListener('click', resetAll);

  // Initial render
  renderAll();
});

/* =====================================================
   AudiTest – Audiometry Logic
   Method: Simplified Hughson-Westlake staircase
     • ↓10 dB when heard   • ↑5 dB when not heard
     • Threshold = mean of last 4 reversal levels
       (minimum 6 reversals required)
   Frequency mapping: gain = 10^((dBHL – 80) / 20)
   ===================================================== */

'use strict';

// ── Constants ────────────────────────────────────────
const FREQUENCIES   = [250, 500, 1000, 2000, 4000, 8000]; // Hz
const START_DB_HL   = 50;   // dB HL starting level
const MIN_DB_HL     = -10;  // floor
const MAX_DB_HL     = 110;  // ceiling
const STEP_DOWN     = 10;   // dB HL decrease when heard
const STEP_UP       = 5;    // dB HL increase when not heard
const MIN_REVERSALS = 6;    // reversals needed before averaging
const REVERSALS_AVG = 4;    // use last N reversals for threshold
const MAX_PRESENTS  = 25;   // safety limit per frequency
const TONE_DURATION = 1300; // ms – tone playback length
const TONE_FADE     = 60;   // ms – fade in/out to avoid clicks
const PRE_DELAY_MIN = 600;  // ms – min silent gap before tone
const PRE_DELAY_MAX = 1400; // ms – max silent gap before tone
const POST_DELAY    = 200;  // ms – gap after tone before showing buttons

// Calibration reference: at 80 dBHL → gain = 1.0
const REF_DB_HL = 80;

// ── State ────────────────────────────────────────────
let audioCtx       = null;
let activeNodes    = [];      // running oscillator/gain nodes
let calToneRunning = false;

let state = {
  ear:              'right',
  freqIndex:        0,
  currentDbHL:      START_DB_HL,
  lastDirection:    null,      // 'up' | 'down'
  reversals:        [],
  presentations:    0,
  results:          { right: {}, left: {} },
};

// ── Audio Helpers ─────────────────────────────────────

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

/**
 * Convert dB HL to linear gain.
 * Our reference: 80 dBHL → gain 1.0
 */
function dbHLtoGain(dbHL) {
  const g = Math.pow(10, (dbHL - REF_DB_HL) / 20);
  return Math.min(1.0, Math.max(0.00003, g));  // clamp [0.00003, 1.0]
}

/**
 * Play a pure tone.
 * @param {number} freq   – Hz
 * @param {number} dbHL   – dB HL level
 * @param {string} ear    – 'right' | 'left'
 * @param {number} dur    – duration ms
 */
function playTone(freq, dbHL, ear, dur) {
  stopActiveTones();

  const ctx       = audioCtx;
  const now       = ctx.currentTime;
  const durSec    = dur / 1000;
  const fadeSec   = TONE_FADE / 1000;
  const gainValue = dbHLtoGain(dbHL);

  const osc     = ctx.createOscillator();
  const gainN   = ctx.createGain();
  const panner  = ctx.createStereoPanner();

  osc.type              = 'sine';
  osc.frequency.value   = freq;
  gainN.gain.value      = 0;
  panner.pan.value      = ear === 'right' ? 1 : -1;

  osc.connect(gainN);
  gainN.connect(panner);
  panner.connect(ctx.destination);

  // Fade in
  gainN.gain.setValueAtTime(0, now);
  gainN.gain.linearRampToValueAtTime(gainValue, now + fadeSec);
  // Sustain
  gainN.gain.setValueAtTime(gainValue, now + durSec - fadeSec);
  // Fade out
  gainN.gain.linearRampToValueAtTime(0, now + durSec);

  osc.start(now);
  osc.stop(now + durSec);

  activeNodes = [osc, gainN, panner];
}

function stopActiveTones() {
  activeNodes.forEach(n => {
    try { n.disconnect(); } catch (_) {}
  });
  activeNodes = [];
}

// ── Screen Management ─────────────────────────────────

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo(0, 0);
}

// ── Calibration ───────────────────────────────────────

function startCalibration() {
  initAudio();
  showScreen('screen-calibration');
}

function playCalibrationTone() {
  initAudio();
  calToneRunning = true;
  document.getElementById('btn-cal-play').style.display = 'none';
  document.getElementById('btn-cal-stop').style.display = 'inline-block';

  function loopTone() {
    if (!calToneRunning) return;
    playTone(1000, 60, 'right', TONE_DURATION);
    setTimeout(loopTone, TONE_DURATION + 300);
  }
  loopTone();
}

function stopCalibrationTone() {
  calToneRunning = false;
  stopActiveTones();
  document.getElementById('btn-cal-play').style.display = 'inline-block';
  document.getElementById('btn-cal-stop').style.display = 'none';
}

function calibrationDone() {
  calToneRunning = false;
  stopActiveTones();
  resetState('right');
  showScreen('screen-test');
  scheduleNextPresentation();
}

// ── State Reset ───────────────────────────────────────

function resetState(ear) {
  state.ear           = ear;
  state.freqIndex     = 0;
  state.currentDbHL   = START_DB_HL;
  state.lastDirection = null;
  state.reversals     = [];
  state.presentations = 0;
  updateTestUI();
}

function resetFrequency() {
  state.currentDbHL   = START_DB_HL;
  state.lastDirection = null;
  state.reversals     = [];
  state.presentations = 0;
}

// ── Test UI Helpers ───────────────────────────────────

function updateTestUI() {
  const freq  = FREQUENCIES[state.freqIndex];
  const total = FREQUENCIES.length;
  const done  = state.freqIndex;
  const pct   = (done / (total * 2)) * 100 + (state.ear === 'left' ? 50 : 0);

  document.getElementById('freq-display').textContent = freq + ' Hz';
  document.getElementById('progress-bar-fill').style.width = pct + '%';
  document.getElementById('progress-label').textContent =
    'Frequência ' + (done + 1) + ' de ' + total;

  const earLabel = state.ear === 'right' ? 'Orelha Direita' : 'Orelha Esquerda';
  const badge    = document.getElementById('test-ear-badge');
  badge.textContent = earLabel;
  badge.className   = 'ear-badge' + (state.ear === 'left' ? ' left' : '');
  document.getElementById('test-ear-text').textContent =
    state.ear === 'right' ? 'direita' : 'esquerda';
}

function setToneStatus(playing) {
  const waveEl   = document.getElementById('wave-anim');
  const statusEl = document.getElementById('tone-status');
  if (playing) {
    waveEl.classList.add('playing');
    statusEl.textContent = 'Tom sendo reproduzido…';
  } else {
    waveEl.classList.remove('playing');
    statusEl.textContent = 'Aguarde…';
  }
}

function showResponseButtons(show) {
  document.getElementById('response-area').style.display = show ? 'block' : 'none';
}

// ── Test Protocol ─────────────────────────────────────

function scheduleNextPresentation() {
  showResponseButtons(false);
  setToneStatus(false);

  const delay = PRE_DELAY_MIN + Math.random() * (PRE_DELAY_MAX - PRE_DELAY_MIN);
  setTimeout(doPresentation, delay);
}

function doPresentation() {
  const freq = FREQUENCIES[state.freqIndex];

  updateTestUI();
  setToneStatus(true);
  playTone(freq, state.currentDbHL, state.ear, TONE_DURATION);
  state.presentations++;

  // After tone finishes + small post-gap → show buttons
  setTimeout(() => {
    setToneStatus(false);
    showResponseButtons(true);
  }, TONE_DURATION + POST_DELAY);
}

/**
 * Called when user taps Yes/No.
 * @param {boolean} heard
 */
function recordResponse(heard) {
  showResponseButtons(false);

  const newDirection = heard ? 'down' : 'up';

  // Detect reversal
  if (state.lastDirection && state.lastDirection !== newDirection) {
    state.reversals.push(state.currentDbHL);
  }
  state.lastDirection = newDirection;

  // Adjust level
  if (heard) {
    state.currentDbHL = Math.max(MIN_DB_HL, state.currentDbHL - STEP_DOWN);
  } else {
    state.currentDbHL = Math.min(MAX_DB_HL, state.currentDbHL + STEP_UP);
  }

  // Check stopping criteria
  const enoughReversals = state.reversals.length >= MIN_REVERSALS;
  const hitLimit        = state.presentations >= MAX_PRESENTS;

  if (enoughReversals || hitLimit) {
    saveThreshold();
  } else {
    scheduleNextPresentation();
  }
}

function saveThreshold() {
  const freq = FREQUENCIES[state.freqIndex];
  let threshold;

  if (state.reversals.length >= REVERSALS_AVG) {
    const last = state.reversals.slice(-REVERSALS_AVG);
    threshold = Math.round(last.reduce((a, b) => a + b, 0) / last.length);
  } else if (state.reversals.length > 0) {
    threshold = Math.round(
      state.reversals.reduce((a, b) => a + b, 0) / state.reversals.length
    );
  } else {
    // No reversals – best guess is current level (not heard at all)
    threshold = Math.min(state.currentDbHL + 10, MAX_DB_HL);
  }

  // Clamp to valid audiometric range
  threshold = Math.max(MIN_DB_HL, Math.min(MAX_DB_HL, threshold));
  state.results[state.ear][freq] = threshold;

  state.freqIndex++;
  resetFrequency();

  if (state.freqIndex >= FREQUENCIES.length) {
    finishEar();
  } else {
    updateTestUI();
    scheduleNextPresentation();
  }
}

function finishEar() {
  stopActiveTones();
  if (state.ear === 'right') {
    showScreen('screen-between-ears');
  } else {
    showScreen('screen-results');
    renderResults();
  }
}

function startLeftEarTest() {
  resetState('left');
  showScreen('screen-test');
  scheduleNextPresentation();
}

// ── Results ────────────────────────────────────────────

/**
 * Classify a pure-tone average (PTA) or individual threshold.
 * Standard WHO/ASHA classification.
 */
function classify(dbHL) {
  if (dbHL <= 25)  return { label: 'Normal',               cls: 'normal' };
  if (dbHL <= 40)  return { label: 'Perda leve',           cls: 'mild' };
  if (dbHL <= 55)  return { label: 'Perda moderada',       cls: 'moderate' };
  if (dbHL <= 70)  return { label: 'Perda moderada-severa',cls: 'moderately-severe' };
  if (dbHL <= 90)  return { label: 'Perda severa',         cls: 'severe' };
  return              { label: 'Perda profunda',           cls: 'profound' };
}

/** Pure-tone average over 500, 1000, 2000 Hz (speech range) */
function speechPTA(earResults) {
  const keys = [500, 1000, 2000];
  const vals = keys.map(f => earResults[f]).filter(v => v !== undefined);
  if (!vals.length) return null;
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

function renderEarCard(ear) {
  const res  = state.results[ear];
  const pta  = speechPTA(res);
  const side = ear === 'right' ? 'right' : 'left';

  // Classification badge
  const cl   = pta !== null ? classify(pta) : { label: 'N/A', cls: 'normal' };
  const badge = `<span class="classification-badge class-${cl.cls}">${cl.label}</span>`;
  const ptaText = pta !== null
    ? `<p style="font-size:.85rem;color:var(--text-soft);margin-bottom:8px">
         Média tonal (500–2000 Hz): <strong>${pta} dB HL</strong>
       </p>`
    : '';

  document.getElementById(`${side}-classification`).innerHTML = badge + ptaText;

  // Per-frequency details
  const rows = FREQUENCIES.map(f => {
    const v  = res[f];
    const cl = classify(v);
    return `<div class="freq-row">
      <span class="freq-name">${f} Hz</span>
      <span class="freq-val">${v} dB HL</span>
      <span class="classification-badge class-${cl.cls}" style="font-size:.75rem;padding:2px 8px">${cl.label}</span>
    </div>`;
  }).join('');

  document.getElementById(`${side}-details`).innerHTML =
    `<div class="freq-results">${rows}</div>`;
}

function renderThresholdsTable() {
  const tbody = document.getElementById('thresholds-tbody');
  tbody.innerHTML = FREQUENCIES.map(f => {
    const r  = state.results.right[f];
    const l  = state.results.left[f];
    const avg  = Math.round((r + l) / 2);
    const cl   = classify(avg);
    return `<tr>
      <td>${f} Hz</td>
      <td>${r} dB HL</td>
      <td>${l} dB HL</td>
      <td><span class="classification-badge class-${cl.cls}" style="font-size:.78rem;padding:3px 9px">${cl.label}</span></td>
    </tr>`;
  }).join('');
}

function renderOverall() {
  const rPTA = speechPTA(state.results.right);
  const lPTA = speechPTA(state.results.left);
  const rCl  = classify(rPTA);
  const lCl  = classify(lPTA);

  // Identify worst frequencies
  const worstFreq = FREQUENCIES.reduce((worst, f) => {
    const avg = (state.results.right[f] + state.results.left[f]) / 2;
    return avg > worst.val ? { freq: f, val: avg } : worst;
  }, { freq: null, val: -Infinity });

  const items = [
    {
      icon: '🔎',
      text: `Orelha direita: <strong>${rCl.label}</strong> (média: ${rPTA} dB HL)`
    },
    {
      icon: '🔎',
      text: `Orelha esquerda: <strong>${lCl.label}</strong> (média: ${lPTA} dB HL)`
    },
    {
      icon: '📉',
      text: `Frequência com maior dificuldade: <strong>${worstFreq.freq} Hz</strong> ` +
            `(média bilateral: ${Math.round(worstFreq.val)} dB HL)`
    },
    {
      icon: '💡',
      text: (rPTA <= 25 && lPTA <= 25)
        ? 'Sua audição está dentro da faixa normal nas duas orelhas. Continue preservando-a evitando exposição a sons altos.'
        : 'Alterações auditivas foram detectadas em uma ou ambas as orelhas. Recomenda-se consulta com fonoaudiólogo ou otorrinolaringologista.'
    }
  ];

  document.getElementById('overall-assessment').innerHTML =
    items.map(i =>
      `<div class="overall-item">
         <span class="overall-icon">${i.icon}</span>
         <span>${i.text}</span>
       </div>`
    ).join('');
}

function drawAudiogram() {
  const ctx = document.getElementById('audiogram-chart').getContext('2d');

  const labels = FREQUENCIES.map(f => f >= 1000 ? (f / 1000) + 'k' : f + '');

  // ── Plugin: Normal-range shading (0-25 dBHL) ──
  const normalZonePlugin = {
    id: 'normalZone',
    beforeDraw(chart) {
      const { ctx: c, chartArea: { left, right }, scales: { y } } = chart;
      const y0  = y.getPixelForValue(0);
      const y25 = y.getPixelForValue(25);
      c.save();
      c.fillStyle = 'rgba(29,184,122,.12)';
      c.fillRect(left, y0, right - left, y25 - y0);
      c.restore();
    }
  };

  new Chart(ctx, {
    type: 'line',
    plugins: [normalZonePlugin],
    data: {
      labels,
      datasets: [
        {
          label: 'Orelha Direita',
          data: FREQUENCIES.map(f => state.results.right[f]),
          borderColor: '#e03e3e',
          backgroundColor: 'rgba(224,62,62,.15)',
          pointStyle: 'circle',
          pointRadius: 8,
          pointHoverRadius: 10,
          borderWidth: 2.5,
          tension: 0.1,
        },
        {
          label: 'Orelha Esquerda',
          data: FREQUENCIES.map(f => state.results.left[f]),
          borderColor: '#1a6fc4',
          backgroundColor: 'rgba(26,111,196,.12)',
          pointStyle: 'crossRot',
          pointRadius: 9,
          pointHoverRadius: 11,
          borderWidth: 2.5,
          borderDash: [6, 3],
          tension: 0.1,
        },
        // Normal boundary line
        {
          label: 'Limite Normal (25 dB HL)',
          data: FREQUENCIES.map(() => 25),
          borderColor: 'rgba(29,184,122,.6)',
          borderWidth: 1.5,
          borderDash: [8, 5],
          pointRadius: 0,
          fill: false,
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          reverse: true,            // 0 at top (audiogram convention)
          min: -10,
          max: 110,
          title: { display: true, text: 'Limiar auditivo (dB HL)', font: { size: 11 } },
          grid: { color: 'rgba(0,0,0,.08)' },
          ticks: { stepSize: 10 }
        },
        x: {
          title: { display: true, text: 'Frequência (Hz)', font: { size: 11 } },
          grid: { color: 'rgba(0,0,0,.08)' }
        }
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { size: 12 }, padding: 16 }
        },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.dataset.label}: ${ctx.raw} dB HL`
          }
        }
      }
    }
  });
}

function renderResults() {
  renderEarCard('right');
  renderEarCard('left');
  renderThresholdsTable();
  renderOverall();
  drawAudiogram();
}

// ── Restart ────────────────────────────────────────────

function restartTest() {
  stopActiveTones();
  state.results = { right: {}, left: {} };

  // Destroy old chart if any
  const existing = Chart.getChart('audiogram-chart');
  if (existing) existing.destroy();

  resetState('right');
  showScreen('screen-calibration');
}

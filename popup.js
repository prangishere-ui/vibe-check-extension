// ── Bayer 8×8 dither ─────────────────────────────────────────────────────────
const BAYER_8x8 = [
  [ 0,32, 8,40, 2,34,10,42],
  [48,16,56,24,50,18,58,26],
  [12,44, 4,36,14,46, 6,38],
  [60,28,52,20,62,30,54,22],
  [ 3,35,11,43, 1,33, 9,41],
  [51,19,59,27,49,17,57,25],
  [15,47, 7,39,13,45, 5,37],
  [63,31,55,23,61,29,53,21],
];
const PIXEL_SIZE = 8;
const DITHER_MS  = 420;

function hexToRgb(hex) {
  return {
    r: parseInt(hex.slice(1,3),16),
    g: parseInt(hex.slice(3,5),16),
    b: parseInt(hex.slice(5,7),16),
  };
}

// ── Canvas — created once, never destroyed ────────────────────────────────────
const canvas = document.createElement('canvas');
canvas.style.cssText = `
  position:absolute;top:0;left:0;
  width:100%;height:100%;
  z-index:0;pointer-events:none;
  image-rendering:pixelated;
`;
document.getElementById('app').prepend(canvas);
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  const app = document.getElementById('app');
  canvas.width  = app.offsetWidth;
  canvas.height = app.offsetHeight;
  redrawDither(ditherState.progress);
}

// ── Dither state ──────────────────────────────────────────────────────────────
const ditherState = {
  fromColor: '#ffe4a8',
  toColor:   '#ffe4a8',
  progress:  1,
  raf:       0,
};

function redrawDither(progress) {
  const W = canvas.width, H = canvas.height;
  if (!W || !H) return;
  const from = hexToRgb(ditherState.fromColor);
  const to   = hexToRgb(ditherState.toColor);
  for (let y = 0; y < H; y += PIXEL_SIZE) {
    for (let x = 0; x < W; x += PIXEL_SIZE) {
      const bx        = Math.floor(x / PIXEL_SIZE) % 8;
      const by        = Math.floor(y / PIXEL_SIZE) % 8;
      const threshold = BAYER_8x8[by][bx] / 63;
      const rgb       = progress > threshold ? to : from;
      ctx.fillStyle   = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
      ctx.fillRect(x, y, PIXEL_SIZE, PIXEL_SIZE);
    }
  }
}

function animateDitherTo(targetColor) {
  if (targetColor === ditherState.toColor) return;
  cancelAnimationFrame(ditherState.raf);
  ditherState.fromColor = ditherState.toColor;
  ditherState.toColor   = targetColor;
  ditherState.progress  = 0;
  const t0 = performance.now();
  const tick = (now) => {
    const p = Math.min((now - t0) / DITHER_MS, 1);
    ditherState.progress = p;
    redrawDither(p);
    if (p < 1) ditherState.raf = requestAnimationFrame(tick);
  };
  ditherState.raf = requestAnimationFrame(tick);
}

// ── Data ──────────────────────────────────────────────────────────────────────
const vibeStates = {
  veryPositive: { emoji:'😍', text:"this one's a yes. no overthinking, just enjoy it", color:'#a8e6b5' },
  positive:     { emoji:'😊', text:"honestly? not a bad decision. you'll be fine",      color:'#c8e6a8' },
  neutral:      { emoji:'😳', text:'wow… right in the middle. take this as a chance to rethink...', color:'#ffe4a8' },
  negative:     { emoji:'😕', text:"hmm… this feels a bit off. maybe sit with it for a day", color:'#ffcba8' },
  veryNegative: { emoji:'😱', text:"nooo you're going to regret this. step away immediately", color:'#ffb0b0' },
};

const sliderData = [
  { left:'Need it',              right:'Just want it',        weight:'high' },
  { left:'Use it daily',         right:'Forget it exists',    weight:'medium' },
  { left:'Just a coin',          right:'Big purchase energy', weight:'high' },
  { left:'Will make me happy',   right:'Will low-key regret', weight:'medium-low' },
  { left:'Still want in a month',right:'Gone by tomorrow',    weight:'medium-low' },
];

const bgColors = ['#a8e6b5','#c8e6a8','#ffe4a8','#ffcba8','#ffb0b0'];

// ── App state ─────────────────────────────────────────────────────────────────
let currentStep  = 0;
let sliderValues = [2,2,2,2,2];
let currentVibe  = vibeStates.neutral;
let purchases    = JSON.parse(localStorage.getItem('vibeCheckPurchases') || '[]');
let currentPage  = 'quiz';

// ── Vibe logic ────────────────────────────────────────────────────────────────
function calculateVibe() {
  const score = sliderValues.reduce((sum,v) => {
    if (v <= 1) return sum;
    if (v === 2) return sum + 0.5;
    return sum + 1;
  }, 0);
  const dealbreaker    = sliderValues[0] === 4 && sliderValues.slice(1).filter(v=>v>2).length > 2;
  const goldenOverride = sliderValues[0] < 1 && sliderValues[2] < 1;
  if (goldenOverride) return vibeStates.veryPositive;
  if (dealbreaker)    return vibeStates.veryNegative;
  if (score < 0.5)    return vibeStates.veryPositive;
  if (score < 1.5)    return vibeStates.positive;
  if (score < 2.5)    return vibeStates.neutral;
  if (score < 4.5)    return vibeStates.negative;
  return vibeStates.veryNegative;
}

// ── Falling emoji ─────────────────────────────────────────────────────────────
function spawnFallingEmoji(emoji) {
  document.querySelectorAll('.falling-emoji').forEach(e => e.remove());
  for (let i = 0; i < 12; i++) {
    const el = document.createElement('div');
    el.className   = 'falling-emoji';
    el.textContent = emoji;
    el.style.left              = Math.random() * 88 + '%';
    el.style.animationDuration = (3 + Math.random() * 2) + 's';
    el.style.animationDelay    = (i * 0.28) + 's';
    document.getElementById('app').appendChild(el);
  }
}

function savePurchases() {
  localStorage.setItem('vibeCheckPurchases', JSON.stringify(purchases));
}

// ── Dot overlay ───────────────────────────────────────────────────────────────
function dotOverlay() { return ''; }

// ── Render ────────────────────────────────────────────────────────────────────
function setContent(html) {
  // Remove old page content but KEEP the canvas
  document.querySelectorAll('#app > *:not(#ditherCanvas):not(.falling-emoji)').forEach(el => el.remove());
  // Insert new content
  const app = document.getElementById('app');
  app.insertAdjacentHTML('beforeend', html);
}

function render() {
  document.querySelectorAll('.falling-emoji').forEach(e => e.remove());
  resizeCanvas();
  if (currentPage === 'quiz')    renderQuiz();
  if (currentPage === 'results') renderResults();
  if (currentPage === 'report')  renderReport();
}

// ── Quiz ──────────────────────────────────────────────────────────────────────
function renderQuiz() {
  const slider = sliderData[currentStep];
  const isLast = currentStep === sliderData.length - 1;
  animateDitherTo(bgColors[sliderValues[currentStep]]);

  setContent(`
    ${dotOverlay()}
    <div class="header" style="position:relative;z-index:2">
      <span class="step-counter">${currentStep+1}/${sliderData.length} Qs</span>
      <button class="btn-pill" id="btnNext">${isLast ? 'Complete' : 'Next'}</button>
    </div>
    <div class="middle">
      ${currentStep === 0 ? `
        <div class="intro">
          <h1 class="intro-title">Vibe Check<br>Should I Buy It?</h1>
          <p class="intro-sub">Slide each scale based on your gut feeling and we'll read the vibe. No numbers, no guilt, just a tiny reality check :)</p>
        </div>` : ''}
      <div class="card">
        <div class="slider-labels">
          <span>${slider.left}</span>
          <span>${slider.right}</span>
        </div>
        <div class="slider-row">
          <input type="range" id="mainSlider" min="0" max="4" step="1" value="${sliderValues[currentStep]}">
        </div>
      </div>
    </div>
    <div class="footer">
      <button class="btn-pixel" id="btnReport">Spending Vibes Report</button>
    </div>
  `);

  document.getElementById('mainSlider').addEventListener('input', e => {
    sliderValues[currentStep] = parseInt(e.target.value);
    animateDitherTo(bgColors[sliderValues[currentStep]]);
  });

  document.getElementById('btnNext').addEventListener('click', () => {
    if (currentStep < sliderData.length - 1) {
      currentStep++;
      render();
    } else {
      currentVibe = calculateVibe();
      currentPage = 'results';
      render();
    }
  });

  document.getElementById('btnReport').addEventListener('click', () => {
    currentPage = 'report';
    render();
  });
}

// ── Results ───────────────────────────────────────────────────────────────────
function renderResults() {
  animateDitherTo(currentVibe.color);
  spawnFallingEmoji(currentVibe.emoji);

  setContent(`
    ${dotOverlay()}
    <div class="results-wrap">
      <div class="card result-card">
        <span class="result-emoji">${currentVibe.emoji}</span>
        <p class="result-text">${currentVibe.text}</p>
        <div class="input-row">
          <input type="text" class="input-item" id="itemName" placeholder="purchase item" maxlength="40">
          <button class="btn-check" id="btnSave" disabled>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18"
              viewBox="0 0 24 24" fill="none" stroke="#555"
              stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </button>
        </div>
        <button class="btn-ghost" id="btnRestart">Start over</button>
      </div>
    </div>
    <div class="footer">
      <button class="btn-pixel" id="btnReport">Spending Vibes Report</button>
    </div>
  `);

  const input   = document.getElementById('itemName');
  const btnSave = document.getElementById('btnSave');
  input.addEventListener('input', () => { btnSave.disabled = !input.value.trim(); });
  input.addEventListener('keypress', e => { if (e.key==='Enter' && input.value.trim()) doSave(input.value.trim()); });
  btnSave.addEventListener('click', () => { if (input.value.trim()) doSave(input.value.trim()); });
  document.getElementById('btnRestart').addEventListener('click', () => {
    currentStep=0; sliderValues=[2,2,2,2,2]; currentPage='quiz'; render();
  });
  document.getElementById('btnReport').addEventListener('click', () => {
    currentPage='report'; render();
  });
}

function doSave(name) {
  purchases.push({ id:Date.now().toString(), name, vibe:currentVibe, date:new Date().toLocaleDateString() });
  savePurchases();
  currentStep=0; sliderValues=[2,2,2,2,2]; currentPage='quiz'; render();
}

// ── Report ────────────────────────────────────────────────────────────────────
function renderReport() {
  animateDitherTo('#e9d5ff');

  const listHTML = purchases.length === 0
    ? `<div class="empty-state">No purchases tracked yet</div>`
    : purchases.map(p => `
        <div class="purchase-card">
          <div class="purchase-top">
            <span class="purchase-emoji">${p.vibe.emoji}</span>
            <div>
              <div class="purchase-name">${p.name}</div>
              <div class="purchase-date">${p.date}</div>
              <div class="purchase-vibe-text">${p.vibe.text}</div>
            </div>
          </div>
          <div class="purchase-actions">
            <button class="btn-status ${p.status==='purchased'?'is-purchased':''}"
              data-action="purchased" data-id="${p.id}">Purchased</button>
            <button class="btn-status ${p.status==='later'?'is-later':''}"
              data-action="later" data-id="${p.id}">Later</button>
          </div>
        </div>`).join('');

  setContent(`
    ${dotOverlay()}
    <div class="report-wrap">
      <div class="report-header">
        <h1 class="report-title">Spending Vibes Report</h1>
        <button class="btn-pill" id="btnBack">Back</button>
      </div>
      <div class="purchase-list">${listHTML}</div>
    </div>
  `);

  document.getElementById('btnBack').addEventListener('click', () => {
    currentPage='quiz'; render();
  });

  document.querySelectorAll('.btn-status').forEach(btn => {
    btn.addEventListener('click', () => {
      const {id, action} = btn.dataset;
      purchases = purchases.map(p => p.id===id ? {...p, status:action} : p);
      savePurchases();
      renderReport();
    });
  });
}

// ── Boot ──────────────────────────────────────────────────────────────────────
canvas.id = 'ditherCanvas';
resizeCanvas();
render();
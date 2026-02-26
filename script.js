/**
 * CHRONO — Interactive Digital & Analog Clock
 * Pure Vanilla JS | No external libraries
 */

// ═══ STATE ═══
const state = {
  is24h: false,
  isDark: true,
  soundOn: false,
  swRunning: false,
  swStartTime: 0,
  swElapsed: 0,
  swInterval: null,
  swLaps: [],
  timerRunning: false,
  timerTotal: 0,
  timerRemaining: 0,
  timerInterval: null,
  alarms: [],
  alarmCheckInterval: null,
  tickCtx: null,
  lastSecond: -1,
};

// ═══ AUDIO CONTEXT (for tick sound) ═══
let audioCtx = null;

function createTick() {
  if (!state.soundOn) return;
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1200, audioCtx.currentTime);
  gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.06);
  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + 0.06);
}

function playAlarmSound() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const times = [0, 0.15, 0.30, 0.45, 0.60];
  times.forEach(offset => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime + offset);
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime + offset);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + offset + 0.12);
    osc.start(audioCtx.currentTime + offset);
    osc.stop(audioCtx.currentTime + offset + 0.12);
  });
}

// ═══ ANALOG CLOCK SETUP ═══
function buildAnalogFace() {
  const ticksG = document.getElementById('ticks');
  const numsG = document.getElementById('hourNums');
  const cx = 150, cy = 150, r = 128;

  // Generate 60 tick marks
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * 2 * Math.PI - Math.PI / 2;
    const isMajor = i % 5 === 0;
    const inner = isMajor ? r - 14 : r - 7;
    const x1 = cx + Math.cos(angle) * inner;
    const y1 = cy + Math.sin(angle) * inner;
    const x2 = cx + Math.cos(angle) * r;
    const y2 = cy + Math.sin(angle) * r;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1); line.setAttribute('y1', y1);
    line.setAttribute('x2', x2); line.setAttribute('y2', y2);
    line.setAttribute('class', isMajor ? 'tick-major' : 'tick-minor');
    ticksG.appendChild(line);
  }

  // Generate hour numbers
  for (let i = 1; i <= 12; i++) {
    const angle = (i / 12) * 2 * Math.PI - Math.PI / 2;
    const nr = r - 26;
    const x = cx + Math.cos(angle) * nr;
    const y = cy + Math.sin(angle) * nr;
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', x); text.setAttribute('y', y);
    text.setAttribute('class', 'hour-num');
    text.textContent = i;
    numsG.appendChild(text);
  }
}

function setHandAngle(id, deg) {
  const el = document.getElementById(id);
  if (!el) return;
  const cx = 150, cy = 150;
  const rad = (deg - 90) * Math.PI / 180;
  const lengths = { hourHand: 70, minuteHand: 95, secondHand: 105 };
  const backLengths = { hourHand: 15, minuteHand: 15, secondHand: 20 };
  const len = lengths[id];
  const back = backLengths[id];
  el.setAttribute('x2', cx + Math.cos(rad) * len);
  el.setAttribute('y2', cy + Math.sin(rad) * len);
  el.setAttribute('x1', cx - Math.cos(rad) * back);
  el.setAttribute('y1', cy - Math.sin(rad) * back);
}

// ═══ MAIN CLOCK TICK ═══
function pad(n) { return String(n).padStart(2, '0'); }

function updateClock() {
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const ms = now.getMilliseconds();

  // Tick sound
  if (s !== state.lastSecond) {
    createTick();
    state.lastSecond = s;
  }

  // Smooth second hand (using ms)
  const secDeg  = (s + ms / 1000) * 6;
  const minDeg  = (m + (s + ms / 1000) / 60) * 6;
  const hourDeg = ((h % 12) + m / 60) * 30;

  setHandAngle('hourHand', hourDeg);
  setHandAngle('minuteHand', minDeg);
  setHandAngle('secondHand', secDeg);

  // Digital clock
  let displayH = h, ampm = '';
  if (!state.is24h) {
    ampm = h >= 12 ? 'PM' : 'AM';
    displayH = h % 12 || 12;
  }

  document.getElementById('hours').textContent = pad(displayH);
  document.getElementById('minutes').textContent = pad(m);
  document.getElementById('seconds').textContent = pad(s);
  document.getElementById('ampm').textContent = ampm;

  // Date
  const days = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
  const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  document.getElementById('dateDisplay').textContent =
    `${days[now.getDay()]}  ·  ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;

  // Timezone
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const offset = -now.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const absOff = Math.abs(offset);
  const offStr = `UTC${sign}${pad(Math.floor(absOff/60))}:${pad(absOff%60)}`;
  document.getElementById('timezoneDisplay').textContent = `${tz}  ·  ${offStr}`;
}

// ═══ WORLD CLOCKS ═══
function updateWorldClocks() {
  const cards = document.querySelectorAll('.world-card');
  const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const now = new Date();

  cards.forEach(card => {
    const tz = card.dataset.tz;
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hour12: !state.is24h,
        year: 'numeric', month: '2-digit', day: '2-digit',
      }).formatToParts(now);

      const get = (type) => parts.find(p => p.type === type)?.value || '';
      const hour = get('hour'), minute = get('minute'), second = get('second');
      const dayperiod = get('dayPeriod');
      const year = get('year'), month = get('month'), day = get('day');

      card.querySelector('.world-time').textContent =
        `${hour}:${minute}:${second}${dayperiod ? ' ' + dayperiod : ''}`;

      // Parse local date in that timezone
      const localDate = new Date(now.toLocaleString('en-US', { timeZone: tz }));
      card.querySelector('.world-date').textContent =
        `${localDate.getDate()} ${months[localDate.getMonth()]} ${localDate.getFullYear()}`;

      // UTC offset
      const utcDate = new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
      const tzDate  = new Date(now.toLocaleString('en-US', { timeZone: tz }));
      const diffMin = Math.round((tzDate - utcDate) / 60000);
      const sign = diffMin >= 0 ? '+' : '-';
      const abs = Math.abs(diffMin);
      card.querySelector('.tz-offset').textContent =
        `UTC${sign}${pad(Math.floor(abs/60))}:${pad(abs%60)}`;
    } catch(e) {}
  });
}

// ═══ STOPWATCH ═══
function swFormatTime(ms) {
  const h   = Math.floor(ms / 3600000);
  const m   = Math.floor((ms % 3600000) / 60000);
  const s   = Math.floor((ms % 60000) / 1000);
  const mil = ms % 1000;
  return `${pad(h)}:${pad(m)}:${pad(s)}<span class="ms">.${String(mil).padStart(3,'0')}</span>`;
}

function swTick() {
  state.swElapsed = Date.now() - state.swStartTime;
  document.getElementById('swDisplay').innerHTML = swFormatTime(state.swElapsed);
}

document.getElementById('swStart').addEventListener('click', function() {
  if (!state.swRunning) {
    state.swRunning = true;
    state.swStartTime = Date.now() - state.swElapsed;
    state.swInterval = setInterval(swTick, 16);
    this.textContent = 'PAUSE';
    this.classList.add('active-btn');
  } else {
    state.swRunning = false;
    clearInterval(state.swInterval);
    this.textContent = 'START';
    this.classList.remove('active-btn');
  }
});

document.getElementById('swLap').addEventListener('click', function() {
  if (!state.swRunning && state.swElapsed === 0) return;
  const lapTime = state.swElapsed;
  const lastLap = state.swLaps.length ? state.swLaps[state.swLaps.length - 1].total : 0;
  const delta = lapTime - lastLap;
  state.swLaps.push({ total: lapTime, delta });
  const list = document.getElementById('lapList');
  const item = document.createElement('div');
  item.className = 'lap-item';
  item.innerHTML = `
    <span class="lap-num">LAP ${state.swLaps.length}</span>
    <span class="lap-time">${swFormatTime(lapTime).replace(/<[^>]+>/g,'')}</span>
    <span class="lap-delta">+${swFormatTime(delta).replace(/<[^>]+>/g,'')}</span>
  `;
  list.prepend(item);
});

document.getElementById('swReset').addEventListener('click', function() {
  clearInterval(state.swInterval);
  state.swRunning = false;
  state.swElapsed = 0;
  state.swLaps = [];
  document.getElementById('swDisplay').innerHTML = '00:00:00<span class="ms">.000</span>';
  document.getElementById('lapList').innerHTML = '';
  document.getElementById('swStart').textContent = 'START';
  document.getElementById('swStart').classList.remove('active-btn');
});

// ═══ COUNTDOWN TIMER ═══
function timerFormatTime(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

function timerTick() {
  state.timerRemaining--;
  document.getElementById('timerDisplay').textContent = timerFormatTime(state.timerRemaining);

  const pct = state.timerTotal > 0 ? (state.timerRemaining / state.timerTotal) * 100 : 0;
  document.getElementById('timerBar').style.width = pct + '%';

  if (state.timerRemaining <= 0) {
    clearInterval(state.timerInterval);
    state.timerRunning = false;
    document.getElementById('timerStart').textContent = 'START';
    document.getElementById('timerStart').classList.remove('active-btn');
    document.getElementById('timerDisplay').textContent = '00:00:00';
    document.getElementById('timerDisplay').style.color = 'var(--accent3)';
    playAlarmSound();
    setTimeout(() => document.getElementById('timerDisplay').style.color = '', 2000);
  }
}

document.getElementById('timerStart').addEventListener('click', function() {
  if (!state.timerRunning) {
    const h = parseInt(document.getElementById('timerH').value) || 0;
    const m = parseInt(document.getElementById('timerM').value) || 0;
    const s = parseInt(document.getElementById('timerS').value) || 0;
    const total = h * 3600 + m * 60 + s;
    if (total <= 0) return;
    if (state.timerRemaining === 0) {
      state.timerTotal = total;
      state.timerRemaining = total;
    }
    state.timerRunning = true;
    state.timerInterval = setInterval(timerTick, 1000);
    this.textContent = 'PAUSE';
    this.classList.add('active-btn');
    document.getElementById('timerBar').style.width = '100%';
  } else {
    state.timerRunning = false;
    clearInterval(state.timerInterval);
    this.textContent = 'RESUME';
    this.classList.remove('active-btn');
  }
});

document.getElementById('timerReset').addEventListener('click', function() {
  clearInterval(state.timerInterval);
  state.timerRunning = false;
  state.timerRemaining = 0;
  state.timerTotal = 0;
  document.getElementById('timerDisplay').textContent = '00:00:00';
  document.getElementById('timerBar').style.width = '100%';
  document.getElementById('timerStart').textContent = 'START';
  document.getElementById('timerStart').classList.remove('active-btn');
});

// ═══ ALARM ═══
function renderAlarms() {
  const list = document.getElementById('alarmList');
  list.innerHTML = '';
  state.alarms.forEach((alarm, i) => {
    const item = document.createElement('div');
    item.className = 'alarm-item' + (alarm.triggered ? ' triggered' : '');
    item.innerHTML = `
      <div class="alarm-time-label">
        <div class="alarm-time-val">${alarm.time}</div>
        ${alarm.label ? `<div class="alarm-label-val">${alarm.label}</div>` : ''}
      </div>
      <div class="alarm-item-controls">
        <label class="toggle-switch">
          <input type="checkbox" ${alarm.active ? 'checked' : ''} data-index="${i}" class="alarm-toggle"/>
          <span class="slider"></span>
        </label>
        <button class="delete-btn" data-index="${i}">✕</button>
      </div>
    `;
    list.appendChild(item);
  });

  // Events
  list.querySelectorAll('.alarm-toggle').forEach(el => {
    el.addEventListener('change', function() {
      state.alarms[this.dataset.index].active = this.checked;
    });
  });

  list.querySelectorAll('.delete-btn').forEach(el => {
    el.addEventListener('click', function() {
      state.alarms.splice(this.dataset.index, 1);
      renderAlarms();
    });
  });
}

document.getElementById('addAlarm').addEventListener('click', function() {
  const time = document.getElementById('alarmInput').value;
  if (!time) return;
  const label = document.getElementById('alarmLabel').value.trim();
  state.alarms.push({ time, label, active: true, triggered: false });
  renderAlarms();
  document.getElementById('alarmLabel').value = '';
});

function checkAlarms() {
  const now = new Date();
  const hh = pad(now.getHours());
  const mm = pad(now.getMinutes());
  const currentTime = `${hh}:${mm}`;
  const ss = now.getSeconds();

  let anyTriggered = false;
  state.alarms.forEach((alarm, i) => {
    if (alarm.active && alarm.time === currentTime && ss < 5 && !alarm.triggered) {
      alarm.triggered = true;
      anyTriggered = true;
      playAlarmSound();
      document.getElementById('alarmStatus').textContent = `⏰ ALARM: ${alarm.time}${alarm.label ? ' — ' + alarm.label : ''}`;
      renderAlarms();
      setTimeout(() => {
        alarm.triggered = false;
        document.getElementById('alarmStatus').textContent = '';
        renderAlarms();
      }, 30000);
    } else if (alarm.time !== currentTime) {
      alarm.triggered = false;
    }
  });
}

// ═══ CONTROLS ═══
document.getElementById('formatToggle').addEventListener('click', function() {
  state.is24h = !state.is24h;
  this.textContent = state.is24h ? '24H' : '12H';
});

document.getElementById('soundToggle').addEventListener('click', function() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  state.soundOn = !state.soundOn;
  this.textContent = state.soundOn ? '🔊' : '🔇';
});

document.getElementById('themeToggle').addEventListener('click', function() {
  state.isDark = !state.isDark;
  document.documentElement.setAttribute('data-theme', state.isDark ? 'dark' : 'light');
  this.textContent = state.isDark ? '☀️' : '🌙';
});

// ═══ TABS ═══
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', function() {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    this.classList.add('active');
    document.getElementById(`tab-${this.dataset.tab}`).classList.add('active');
  });
});

// ═══ PARTICLES ═══
function initParticles() {
  const canvas = document.getElementById('particles');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = Array.from({ length: 80 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.5 + 0.3,
    dx: (Math.random() - 0.5) * 0.3,
    dy: (Math.random() - 0.5) * 0.3,
    alpha: Math.random() * 0.5 + 0.1,
  }));

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const isDark = document.documentElement.dataset.theme !== 'light';
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = isDark
        ? `rgba(0, 220, 255, ${p.alpha})`
        : `rgba(0, 95, 204, ${p.alpha * 0.5})`;
      ctx.fill();
      p.x += p.dx;
      p.y += p.dy;
      if (p.x < 0) p.x = canvas.width;
      if (p.x > canvas.width) p.x = 0;
      if (p.y < 0) p.y = canvas.height;
      if (p.y > canvas.height) p.y = 0;
    });
    requestAnimationFrame(draw);
  }

  draw();

  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });
}

// ═══ INIT ═══
buildAnalogFace();
initParticles();

// Clock loop using rAF for smooth second hand, but world/alarm every second
function loop() {
  updateClock();
  requestAnimationFrame(loop);
}
loop();

// World clocks + alarm check at 1s intervals
setInterval(() => {
  updateWorldClocks();
  checkAlarms();
}, 1000);

updateWorldClocks(); // initial

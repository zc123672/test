const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

let W = 0;
let H = 0;
let tickCount = 0;

let bass = 0.1;
let mids = 0.1;
let highs = 0.1;
let hit = 0;
let prevBass = 0;
let micOn = false;
let boost = 0;
let boostTarget = 0;

// 音频元素要在第一帧之前就存在，否则 frame() 里问 "在放吗" 会撞上暂时性死区
let audioEl = null;

const COUNT = 220;
const LINK_DIST = 110;
const MOUSE_R = 150;

const particles = [];
const meteors = [];
const bursts = [];
const sparks = [];
const rings = [];
const mouse = { x: -9999, y: -9999 };
const view = { x: 0, y: 0 };

// 跟着你的小星星：慢半拍，像有个小东西在旁边
const pet = { x: 0, y: 0, has: false };

/* ---------- 一天四张脸：清晨 / 白天 / 黄昏 / 深夜 ---------- */
const PHASES = [
  {
    key: 'dawn',
    from: 5,
    to: 9,
    hue: 40,
    top: 'rgba(12, 38, 44, 1)',
    bottom: 'rgba(30, 56, 50, 1)',
  },
  {
    key: 'day',
    from: 9,
    to: 17,
    hue: -6,
    top: 'rgba(8, 28, 26, 1)',
    bottom: 'rgba(16, 38, 30, 1)',
  },
  {
    key: 'dusk',
    from: 17,
    to: 20,
    hue: -24,
    top: 'rgba(38, 16, 44, 1)',
    bottom: 'rgba(78, 32, 22, 1)',
  },
  {
    key: 'night',
    from: 20,
    to: 5,
    hue: 14,
    top: 'rgba(3, 5, 11, 1)',
    bottom: 'rgba(6, 9, 20, 1)',
  },
];

function currentPhase() {
  const h = new Date().getHours();
  for (let i = 0; i < PHASES.length; i++) {
    const p = PHASES[i];
    const inside = p.from < p.to ? h >= p.from && h < p.to : h >= p.from || h < p.to;
    if (inside) return p;
  }
  return PHASES[3];
}

let phase = currentPhase();

const PALETTE = [
  [53, 240, 160], [53, 240, 160],
  [120, 235, 245], [150, 210, 255],
  [190, 175, 255], [190, 175, 255],
  [255, 203, 143],
  [255, 244, 220],
];

const SPARK_COLORS = ['53, 240, 160', '255, 203, 143', '185, 169, 255', '150, 210, 255'];
const METEOR_COLORS = ['190, 255, 235', '255, 203, 143', '185, 169, 255', '150, 210, 255'];

function makeSprite(r, g, b) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const x = c.getContext('2d');
  const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',1)');
  grad.addColorStop(0.15, 'rgba(' + r + ',' + g + ',' + b + ',0.45)');
  grad.addColorStop(0.45, 'rgba(' + r + ',' + g + ',' + b + ',0.09)');
  grad.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
  x.fillStyle = grad;
  x.fillRect(0, 0, 64, 64);
  return c;
}

const SPRITES = PALETTE.map(function (c) {
  return makeSprite(c[0], c[1], c[2]);
});

const NEBULAE = [
  { x: 0.22, y: 0.32, r: 0.6, hue: 152, sp: 0.00006, ph: 0, a: 0.06 },
  { x: 0.78, y: 0.26, r: 0.52, hue: 266, sp: 0.00008, ph: 2, a: 0.07 },
  { x: 0.54, y: 0.84, r: 0.56, hue: 196, sp: 0.00005, ph: 4, a: 0.05 },
  { x: 0.88, y: 0.66, r: 0.4, hue: 34, sp: 0.00009, ph: 1, a: 0.05 },
];

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
window.addEventListener('resize', resize);

window.addEventListener('mousemove', function (e) {
  mouse.x = e.clientX;
  mouse.y = e.clientY;

  // 鼠标划过的地方撒一点星尘
  if (sparks.length < 90 && Math.random() < 0.55) {
    sparks.push({
      x: e.clientX + (Math.random() - 0.5) * 12,
      y: e.clientY + (Math.random() - 0.5) * 12,
      vx: (Math.random() - 0.5) * 0.55,
      vy: 0.15 + Math.random() * 0.55,
      life: 0.55 + Math.random() * 0.45,
      col: SPARK_COLORS[(Math.random() * SPARK_COLORS.length) | 0],
    });
  }
});

window.addEventListener('mouseout', function () {
  mouse.x = -9999;
  mouse.y = -9999;
});

// 手机上用手指也算
window.addEventListener(
  'touchmove',
  function (e) {
    if (!e.touches || !e.touches.length) return;
    mouse.x = e.touches[0].clientX;
    mouse.y = e.touches[0].clientY;
  },
  { passive: true }
);

window.addEventListener('click', function (e) {
  bursts.push({ x: e.clientX, y: e.clientY, life: 1 });
  rings.push({
    x: e.clientX,
    y: e.clientY,
    rad: 4,
    life: 1,
    col: Math.random() < 0.6 ? '53, 240, 160' : '185, 169, 255',
  });
});

for (let i = 0; i < COUNT; i++) {
  const depth = Math.random();
  const bokeh = Math.random() < 0.14;

  particles.push({
    x: Math.random() * W,
    y: Math.random() * H,
    vx: (Math.random() - 0.5) * 0.5,
    vy: (Math.random() - 0.5) * 0.5 - 0.08,
    r: bokeh ? 2.6 + Math.random() * 3.2 : 0.35 + depth * depth * 2.4,
    a: bokeh ? 0.10 + Math.random() * 0.12 : 0.18 + depth * 0.65,
    tw: Math.random() * Math.PI * 2,
    twSp: 0.008 + Math.random() * 0.018,
    depth: 0.4 + depth * 1.5,
    sp: Math.floor(Math.random() * SPRITES.length),
    // 每颗星熄灭的先后顺序：倒计时按这个阈值一颗颗暗下去
    th: Math.random() * 0.96,
  });
}

// 大颗柔焦光斑：像逆光里的灰尘，慢慢往上飘
const bokehs = [];
for (let i = 0; i < 16; i++) {
  bokehs.push({
    x: Math.random() * W,
    y: Math.random() * H,
    r: 34 + Math.random() * 76,
    a: 0.015 + Math.random() * 0.03,
    vx: (Math.random() - 0.5) * 0.07,
    vy: -0.06 - Math.random() * 0.14,
    sp: [2, 3, 5, 7][(Math.random() * 4) | 0],
  });
}

/* ---------- 银河带：斜着穿过画面的一条星尘 ---------- */
const BAND = [];
for (let i = 0; i < 520; i++) {
  BAND.push({
    t: Math.random(),
    spread: (Math.random() + Math.random() + Math.random() - 1.5) * 0.16,
    r: 0.35 + Math.random() * 1.5,
    a: 0.05 + Math.random() * 0.17,
    tw: Math.random() * Math.PI * 2,
  });
}

// 放歌时的“能量”：平滑地起落，不跟着每一拍闪
let energy = 0;
let energyTarget = 0;

/* ---------- 极光帘：只有放歌时才垂下，随音乐缓缓流动 ---------- */
const auroras = [];
for (let i = 0; i < 4; i++) {
  auroras.push({
    x: 0.18 + i * 0.2,
    w: 0.11 + Math.random() * 0.06,
    hue: 152 + i * 18,
    ph: Math.random() * Math.PI * 2,
    sp: 0.00016 + Math.random() * 0.00012,
    a: 0.6 + Math.random() * 0.4,
  });
}

function drawAurora(e, phaseHue) {
  if (e <= 0.015) return;

  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < auroras.length; i++) {
    const a = auroras[i];
    const t = tickCount * a.sp + a.ph;
    const cx = W * a.x + Math.sin(t) * W * 0.05;
    const sway = Math.sin(t * 1.6 + i) * W * 0.035;
    const w = W * a.w * (0.85 + e * 0.4);
    const top = H * (0.02 + (i % 2) * 0.05);
    const bottom = H * (0.6 + (i % 3) * 0.1);
    const hue = a.hue + phaseHue;

    const g = ctx.createLinearGradient(cx - w, 0, cx + w, 0);
    g.addColorStop(0, 'hsla(' + hue + ', 88%, 72%, 0)');
    g.addColorStop(0.45, 'hsla(' + hue + ', 88%, 74%, ' + (0.03 + e * 0.07) * a.a + ')');
    g.addColorStop(1, 'hsla(' + hue + ', 88%, 72%, 0)');

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - w, top);
    ctx.bezierCurveTo(
      cx - w * 0.75 + sway,
      top + (bottom - top) * 0.45,
      cx - w * 0.35 + sway * 1.6,
      top + (bottom - top) * 0.8,
      cx + sway * 2,
      bottom
    );
    ctx.bezierCurveTo(
      cx + w * 0.35 + sway * 1.6,
      top + (bottom - top) * 0.8,
      cx + w * 0.75 + sway,
      top + (bottom - top) * 0.45,
      cx + w,
      top
    );
    ctx.closePath();
    ctx.fill();
  }

  ctx.globalCompositeOperation = 'source-over';
}

/* ---------- 文案的星尘：每个字化开成光点 ---------- */
const verseMotes = [];
const verseGlints = [];
const verseHalos = [];

// points 是每个字的中心；mode：'in' 出现，'out' 消失
function verseBloom(points, mode) {
  if (!points || !points.length) return;

  const appearing = mode !== 'out';
  const total = SPRITES.length;

  let left = points[0].x;
  let right = points[0].x;
  let sumY = 0;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.x < left) left = p.x;
    if (p.x > right) right = p.x;
    sumY += p.y;

    // 出现：每个字先亮起一颗小星，像被一一点着
    if (appearing) {
      verseGlints.push({
        x: p.x,
        y: p.y,
        life: 1,
        decay: 0.03 + Math.random() * 0.012,
        r: 7 + Math.random() * 5,
        delay: i * 2 + 4,
      });
    }

    const n = appearing ? 3 : 4;

    for (let k = 0; k < n; k++) {
      // 出现时向上飘，消失时向四面八方散开
      const ang = appearing
        ? -Math.PI / 2 + (Math.random() - 0.5) * 1.1
        : Math.random() * Math.PI * 2;
      const sp = appearing ? 0.22 + Math.random() * 0.5 : 0.3 + Math.random() * 1;

      verseMotes.push({
        x: p.x + (Math.random() - 0.5) * 9,
        y: p.y + (Math.random() - 0.5) * 6,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        life: 1,
        decay: 0.005 + Math.random() * 0.006,
        r: Math.random() < 0.16 ? 2.2 + Math.random() * 2 : 0.7 + Math.random() * 1.6,
        sp: (Math.random() * total) | 0,
        tw: Math.random() * 6.28,
        delay: appearing ? i * 2 + k * 4 : 0,
      });
    }
  }

  // 出现时垫一层很淡的光晕，消失时散开一圈光环
  verseHalos.push({
    x: (left + right) / 2,
    y: sumY / points.length,
    w: Math.max(120, right - left),
    life: 1,
    decay: appearing ? 0.013 : 0.018,
    mode: appearing ? 'glow' : 'ring',
  });
}

function drawVerseFx() {
  if (!verseMotes.length && !verseGlints.length && !verseHalos.length) return;

  ctx.globalCompositeOperation = 'lighter';

  for (let i = verseHalos.length - 1; i >= 0; i--) {
    const h = verseHalos[i];
    h.life -= h.decay;

    if (h.life <= 0) {
      verseHalos.splice(i, 1);
      continue;
    }

    const k = 1 - h.life;
    const rx = h.w * (h.mode === 'glow' ? 0.5 + k * 0.55 : 0.35 + k * 0.85);
    const ry = rx * 0.4;

    if (h.mode === 'glow') {
      const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, rx);
      g.addColorStop(0, 'rgba(196, 255, 234, ' + 0.09 * h.life + ')');
      g.addColorStop(0.5, 'rgba(255, 228, 190, ' + 0.045 * h.life + ')');
      g.addColorStop(1, 'rgba(180, 200, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(198, 255, 236, ' + 0.2 * h.life + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  for (let i = verseGlints.length - 1; i >= 0; i--) {
    const g = verseGlints[i];

    if (g.delay > 0) {
      g.delay--;
      continue;
    }

    g.life -= g.decay;

    if (g.life <= 0) {
      verseGlints.splice(i, 1);
      continue;
    }

    const size = g.r * (2.1 - g.life * 0.9);
    ctx.globalAlpha = Math.min(1, g.life * 1.2);
    ctx.drawImage(SPRITES[SPRITES.length - 1], g.x - size / 2, g.y - size / 2, size, size);
  }

  for (let i = verseMotes.length - 1; i >= 0; i--) {
    const m = verseMotes[i];

    if (m.delay > 0) {
      m.delay--;
      continue;
    }

    m.x += m.vx;
    m.y += m.vy;
    m.vx *= 0.993;
    m.vy *= 0.993;
    m.life -= m.decay;

    if (m.life <= 0) {
      verseMotes.splice(i, 1);
      continue;
    }

    const tw = 0.6 + 0.4 * Math.sin(tickCount * 0.06 + m.tw);
    const size = m.r * 7 * (0.5 + m.life * 0.75);

    ctx.globalAlpha = Math.min(1, m.life * 0.95 * tw);
    ctx.drawImage(SPRITES[m.sp], m.x - size / 2, m.y - size / 2, size, size);
  }

  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

/* ---------- 专注：把星海压慢、压暗，结束时放一圈光 ---------- */
let focusMode = false;

// 天空亮度，1 = 满天星，0 = 几乎全暗；计时器就是它
let skyClock = 1;
let skyTarget = 1;

function setSkyClock(value) {
  skyTarget = Math.max(0, Math.min(1, value));
}

// 每颗星按自己的阈值亮或灭，交界处留一点渐变，免得像开关
function starAlive(p) {
  if (skyClock >= 1) return 1;
  return Math.max(0, Math.min(1, (skyClock - p.th) / 0.06));
}

function setFocus(on) {
  focusMode = !!on;
}

function focusBloom(x, y) {
  const total = SPRITES.length;

  for (let i = 0; i < 46; i++) {
    const ang = (i / 46) * Math.PI * 2 + Math.random() * 0.18;
    const sp = 0.35 + Math.random() * 1.25;

    verseMotes.push({
      x: x + Math.cos(ang) * 6,
      y: y + Math.sin(ang) * 6,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp * 0.8,
      life: 1,
      decay: 0.006 + Math.random() * 0.005,
      r: Math.random() < 0.2 ? 2.4 + Math.random() * 2 : 0.8 + Math.random() * 1.5,
      sp: (Math.random() * total) | 0,
      tw: Math.random() * 6.28,
      delay: (i * 0.5) | 0,
    });
  }

  verseHalos.push({ x: x, y: y, w: 300, life: 1, decay: 0.02, mode: 'ring' });
}

function setBoost(on) {
  boostTarget = on ? 1 : 0;
}

function spawnMeteor() {
  const fromTop = Math.random() > 0.5;
  const angle = Math.PI * (0.12 + Math.random() * 0.55);

  meteors.push({
    x: fromTop ? Math.random() * W : -40,
    y: fromTop ? -40 : Math.random() * H * 0.4,
    vx: Math.cos(angle) * 6.2,
    vy: Math.sin(angle) * 6.2,
    life: 1,
    tail: 8 + Math.random() * 6,
    col: METEOR_COLORS[(Math.random() * METEOR_COLORS.length) | 0],
  });
}

/* ---------- 太阳 / 月亮：一天明显的标记 ---------- */

function drawCelestial() {
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;

  let t;
  let sun;

  if (hour >= 6 && hour < 18) {
    t = (hour - 6) / 12;
    sun = true;
  } else {
    const night = (hour - 18 + 24) % 24;
    t = night / 12;
    sun = false;
  }

  const x = W * (0.1 + t * 0.8);
  const y = H * (0.8 - Math.sin(t * Math.PI) * 0.58);
  const haloR = Math.max(W, H) * (sun ? 0.18 : 0.12);
  const col = sun ? '255, 206, 156' : '208, 226, 255';
  const a = sun ? 0.17 : 0.1;

  const g = ctx.createRadialGradient(x, y, 0, x, y, haloR);
  g.addColorStop(0, 'rgba(' + col + ', ' + a + ')');
  g.addColorStop(0.35, 'rgba(' + col + ', ' + a * 0.32 + ')');
  g.addColorStop(1, 'rgba(' + col + ', 0)');

  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, haloR, 0, Math.PI * 2);
  ctx.fill();

  // 画日月要用正常叠加，不然月牙的暗面会被“加亮”抹平
  ctx.globalCompositeOperation = 'source-over';

  if (sun) {
    ctx.fillStyle = 'rgba(' + col + ', 0.8)';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 月牙：裁成圆盘后用反方向的内圆挖出亮面，暗面直接露星空
    const R = 15;
    const moonGrad = ctx.createRadialGradient(
      x - R * 0.45,
      y - R * 0.45,
      R * 0.15,
      x,
      y,
      R
    );
    moonGrad.addColorStop(0, 'rgba(255, 253, 245, 1)');
    moonGrad.addColorStop(0.65, 'rgba(233, 241, 253, 0.98)');
    moonGrad.addColorStop(1, 'rgba(198, 214, 238, 0.9)');

    ctx.save();
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.arc(x + R * 0.58, y - R * 0.12, R * 1.04, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
}

let lastBeat = 0;

function onBeat() {
  const nowMs = Date.now();
  if (nowMs - lastBeat < 260) return;
  lastBeat = nowMs;

  // 只轻轻推一下能量，不制造闪光
  energyTarget = Math.min(1, energyTarget + 0.18);
}

/* ---------- 银河沙漏：星星从上漏到下，漏完就结束 ---------- */

const HG = {
  on: false,
  down: true, // true：上往下漏（倒计时）；false：下往上浮（正计时）
  progress: 0,
  grains: [],
  motes: [],
};

function hgGeom() {
  const h = Math.min(H * 0.68, 580);
  const r = Math.min(W * 0.24, h * 0.36);

  return {
    cx: W / 2,
    cy: H / 2,
    r: r,
    top: H / 2 - h / 2,
    bottom: H / 2 + h / 2,
    half: h / 2,
  };
}

function buildHourglass() {
  const g = hgGeom();
  const ROWS = 11;
  const upper = [];
  const lower = [];
  const upperCy = g.cy - g.half * 0.5;
  const lowerCy = g.cy + g.half * 0.5;
  const SQUASH = 0.62;

  for (let row = 0; row < ROWS; row++) {
    const f = (row + 0.5) / ROWS; // 0 靠外，1 靠颈
    const rad = g.r * (1 - f);
    const count = Math.max(2, Math.round(3 + (rad / g.r) * 9));

    for (let k = 0; k < count; k++) {
      const t = count === 1 ? 0 : (k / (count - 1)) * 2 - 1;
      const jx = (Math.random() - 0.5) * 3;
      const jy = (Math.random() - 0.5) * (g.half / ROWS) * 0.5;

      upper.push({ x: g.cx + t * rad * 0.92 + jx, y: g.top + f * g.half + jy });
      lower.push({ x: g.cx + t * rad * 0.92 + jx, y: g.bottom - f * g.half + jy });
    }
  }

  const total = upper.length;

  HG.grains = upper.map(function (up, i) {
    const low = lower[i];

    return {
      ux: up.x,
      uy: up.y,
      lx: low.x,
      ly: low.y,
      // 绕竖轴慢慢转的旋臂参数
      ox: (up.x - g.cx) * 1.0,
      oy: (up.y - upperCy) / SQUASH,
      lox: (low.x - g.cx) * 1.0,
      loy: (low.y - lowerCy) / SQUASH,
      ang: Math.random() * Math.PI * 2,
      spin: 0.0016 + Math.random() * 0.0034,
      rel: i / total,
      dur: 900 + Math.random() * 800,
      t0: 0,
      r: 0.6 + Math.random() * 1.25,
      sp: Math.floor(Math.random() * SPRITES.length),
      tw: Math.random() * 6.28,
      twSp: 0.008 + Math.random() * 0.02,
    };
  });

  HG.motes = [];
}

function startHourglass(down) {
  buildHourglass();
  HG.on = true;
  HG.down = !!down;
  HG.progress = 0;
}

function setHourglassProgress(value) {
  HG.progress = Math.max(0, Math.min(1, value));
}

function stopHourglass() {
  HG.on = false;
  HG.motes.length = 0;
}

// 某颗星此刻在哪儿：还没轮到就待着，轮到了就沿弧线穿过瓶颈
function hourglassGrain(gr, now) {
  const g = hgGeom();
  const SQUASH = 0.62;
  const upperCy = g.cy - g.half * 0.5;
  const lowerCy = g.cy + g.half * 0.5;
  const a = gr.ang + tickCount * gr.spin;
  const cos = Math.cos(a);
  const sin = Math.sin(a);

  // 上下两团星各自绕竖轴慢慢转，像两条旋臂
  const upX = g.cx + gr.ox * cos - gr.oy * SQUASH * sin;
  const upY = upperCy + (gr.ox * sin + gr.oy * cos) * SQUASH;
  const loX = g.cx + gr.lox * cos - gr.loy * SQUASH * sin;
  const loY = lowerCy + (gr.lox * sin + gr.loy * cos) * SQUASH;

  const sx = HG.down ? upX : loX;
  const sy = HG.down ? upY : loY;
  const ex = HG.down ? loX : upX;
  const ey = HG.down ? loY : upY;

  if (HG.progress < gr.rel) return { x: sx, y: sy, moving: false };

  if (!gr.t0) gr.t0 = now;

  const u = Math.min(1, (now - gr.t0) / gr.dur);

  if (u >= 1) return { x: ex, y: ey, moving: false };

  const mx = g.cx + (ex - g.cx) * 0.06;
  const inv = 1 - u;

  return {
    x: inv * inv * sx + 2 * inv * u * mx + u * u * ex,
    y: inv * inv * sy + 2 * inv * u * g.cy + u * u * ey,
    moving: true,
  };
}

// 沙漏的玻璃：两条弧 + 上下封口
function hourglassGlass(g, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;

  ctx.beginPath();
  ctx.moveTo(g.cx - g.r, g.top);
  ctx.quadraticCurveTo(g.cx - g.r * 0.84, g.cy - g.half * 0.44, g.cx, g.cy);
  ctx.quadraticCurveTo(g.cx + g.r * 0.84, g.cy + g.half * 0.44, g.cx + g.r, g.bottom);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(g.cx + g.r, g.top);
  ctx.quadraticCurveTo(g.cx + g.r * 0.84, g.cy - g.half * 0.44, g.cx, g.cy);
  ctx.quadraticCurveTo(g.cx - g.r * 0.84, g.cy + g.half * 0.44, g.cx - g.r, g.bottom);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(g.cx - g.r, g.top);
  ctx.lineTo(g.cx + g.r, g.top);
  ctx.moveTo(g.cx - g.r, g.bottom);
  ctx.lineTo(g.cx + g.r, g.bottom);
  ctx.stroke();
}

function drawHourglass() {
  if (!HG.on) return;

  const g = hgGeom();
  const now = Date.now();
  const p = HG.progress;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const upperCy = g.cy - g.half * 0.5;
  const lowerCy = g.cy + g.half * 0.5;
  const filled = HG.down ? p : 1 - p;

  // 整只沙漏外面裹一层银白的光
  const halo = ctx.createRadialGradient(g.cx, g.cy, g.r * 0.15, g.cx, g.cy, g.r * 2.6);
  halo.addColorStop(0, 'rgba(214, 236, 255, 0.12)');
  halo.addColorStop(0.5, 'rgba(178, 208, 236, 0.05)');
  halo.addColorStop(1, 'rgba(178, 208, 236, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(g.cx - g.r * 2.6, g.cy - g.half * 1.5, g.r * 5.2, g.half * 3);

  // 玻璃：一道宽的柔光 + 一道细的银线
  hourglassGlass(g, 7, 'rgba(198, 224, 250, 0.055)');
  hourglassGlass(g, 1.6, 'rgba(236, 247, 255, 0.4)');

  // 上下边缘的高光，让银器有反光的感觉
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(g.cx - g.r * 0.98, g.top + 1);
  ctx.lineTo(g.cx - g.r * 0.4, g.top + 1);
  ctx.moveTo(g.cx + g.r * 0.4, g.bottom - 1);
  ctx.lineTo(g.cx + g.r * 0.98, g.bottom - 1);
  ctx.stroke();

  // 瓶颈的一团光
  const neck = ctx.createRadialGradient(g.cx, g.cy, 0, g.cx, g.cy, g.r * 0.5);
  neck.addColorStop(0, 'rgba(228, 246, 255, 0.22)');
  neck.addColorStop(1, 'rgba(228, 246, 255, 0)');
  ctx.fillStyle = neck;
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.r * 0.5, 0, Math.PI * 2);
  ctx.fill();

  // 下半部积起来的光，越满越亮
  const pile = ctx.createRadialGradient(
    g.cx,
    g.bottom - g.half * 0.3,
    0,
    g.cx,
    g.bottom - g.half * 0.3,
    g.r * 1.7
  );
  pile.addColorStop(0, 'rgba(222, 241, 255, ' + (0.03 + filled * 0.16) + ')');
  pile.addColorStop(1, 'rgba(222, 241, 255, 0)');
  ctx.fillStyle = pile;
  ctx.fillRect(g.cx - g.r * 1.7, g.cy, g.r * 3.4, g.half * 1.3);

  // 星粒：银白的小光点，转动的时候整团一起流动
  for (let i = 0; i < HG.grains.length; i++) {
    const gr = HG.grains[i];
    const pos = hourglassGrain(gr, now);
    const twinkle = 0.7 + 0.3 * Math.sin(tickCount * gr.twSp + gr.tw);
    const size = gr.r * (pos.moving ? 7.4 : 5.4);

    ctx.globalAlpha = (pos.moving ? 1 : 0.74) * twinkle;
    ctx.drawImage(SPRITES[gr.sp], pos.x - size / 2, pos.y - size / 2, size, size);

    ctx.globalAlpha = 0.5 * twinkle;
    ctx.fillStyle = 'rgba(250, 253, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, gr.r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;

  // 从瓶颈往下淌的细流：一根发亮的银线 + 星尘
  if (p > 0.004 && p < 0.996) {
    const pileY = g.bottom - g.half * 0.9 * filled;
    const thread = ctx.createLinearGradient(0, g.cy, 0, pileY);
    thread.addColorStop(0, 'rgba(242, 251, 255, 0.4)');
    thread.addColorStop(1, 'rgba(200, 230, 250, 0)');
    ctx.strokeStyle = thread;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(g.cx, g.cy);
    ctx.lineTo(g.cx, pileY);
    ctx.stroke();

    for (let s = 0; s < 2; s++) {
      if (Math.random() < 0.85) {
        HG.motes.push({
          x: g.cx + (Math.random() - 0.5) * 5,
          y: g.cy + Math.random() * 10,
          vx: (Math.random() - 0.5) * 0.14,
          vy: 0.7 + Math.random() * 1.1,
          life: 1,
          decay: 0.014 + Math.random() * 0.012,
          r: 0.5 + Math.random() * 1.2,
        });
      }
    }
  }

  // 流下来的星尘画成一条短线，像拖着一小截尾巴
  for (let i = HG.motes.length - 1; i >= 0; i--) {
    const m = HG.motes[i];

    m.x += m.vx;
    m.y += m.vy;
    m.life -= m.decay;

    if (m.life <= 0 || m.y > g.bottom) {
      HG.motes.splice(i, 1);
      continue;
    }

    ctx.globalAlpha = m.life;
    ctx.strokeStyle = 'rgba(240, 250, 255, ' + m.life * 0.55 + ')';
    ctx.lineWidth = m.r;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(m.x, m.y - m.vy * 7);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.restore();
}

function frame() {
  phase = currentPhase();

  // 用“天光”渐变做残影，画面底色会跟着一天慢慢变
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, phase.top);
  sky.addColorStop(1, phase.bottom);
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;

  tickCount++;
  boost += (boostTarget - boost) * 0.05;

  // 天光的明暗跟着计时慢慢走，不要一下子跳
  skyClock += (skyTarget - skyClock) * 0.06;

  const idle = 0.15 + 0.1 * Math.sin(tickCount * 0.02);
  const lo = micOn ? bass : idle;
  const mi = micOn ? mids : idle * 0.7;
  const hi = micOn ? highs : idle * 0.5;

  // 星海极慢的呼吸（约 8 秒一次），像有人在你旁边一起吸气、呼气
  const breath = 0.88 + 0.12 * Math.sin(Date.now() / 1300);

  // 放歌时能量缓缓升降（十几秒一个起伏），不跟着鼓点闪
  const auroraOn = musicPlaying();
  if (auroraOn) {
    energyTarget = Math.max(energyTarget, 0.42 + lo * 0.9);
  }
  energy += (energyTarget - energy) * 0.02;
  energyTarget *= 0.996;

  const speed = (1 + lo * 6 + energy * 3) * (focusMode ? 0.45 : 1);
  const grow = (1 + lo * 1.2 + energy * 0.5) * (focusMode ? 0.85 : 1);

  // 视差：鼠标移动时整片星海轻微反向漂移
  let tx = 0;
  let ty = 0;
  if (mouse.x > -1000 && mouse.x < W + 1000) {
    tx = ((mouse.x - W / 2) / Math.max(W, 1)) * 30;
    ty = ((mouse.y - H / 2) / Math.max(H, 1)) * 20;
  }
  view.x += (tx - view.x) * 0.045;
  view.y += (ty - view.y) * 0.045;

  for (let i = 0; i < NEBULAE.length; i++) {
    const n = NEBULAE[i];
    const cx = n.x * W + Math.sin(tickCount * n.sp + n.ph) * 90;
    const cy = n.y * H + Math.cos(tickCount * n.sp * 1.3 + n.ph) * 70;
    const rad = Math.max(W, H) * n.r;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);

    const hue = n.hue + phase.hue + Math.sin(tickCount * 0.0016 + n.ph) * 14;
    const nebAlpha = (phase.key === 'night' ? 0.66 : phase.key === 'dawn' ? 0.85 : 1) * (0.25 + 0.75 * skyClock);
    g.addColorStop(0, 'hsla(' + hue + ', 85%, 58%, ' + n.a * breath * nebAlpha + ')');
    g.addColorStop(1, 'hsla(' + hue + ', 85%, 58%, 0)');

    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // 放歌时：极光帘从天上垂下来，随音乐缓缓起伏
  // 拿不到频谱（file:// 或本地导入的歌）时，用一条很慢的呼吸代替，别让画面死掉
  let auroraEnergy = energy;
  if (auroraOn && !audioAnalysed) {
    auroraEnergy = 0.42 + 0.18 * Math.sin(Date.now() / 4300);
  }

  drawAurora(!focusMode && auroraOn ? auroraEnergy : 0, phase.hue);

  // 银河带：一条斜着穿的星尘，放歌时会慢慢亮一点（不闪）
  ctx.globalCompositeOperation = 'lighter';
  const bandOn = 0.7 + energy * 0.5;

  // 先铺一层很淡的光带，再撒星尘
  ctx.save();
  ctx.translate(W * 0.5, H * 0.5);
  ctx.rotate(Math.atan2(-0.68 * H, 0.72 * W));
  const bgGlow = ctx.createLinearGradient(0, -H * 0.2, 0, H * 0.2);
  bgGlow.addColorStop(0, 'rgba(120, 170, 255, 0)');
  bgGlow.addColorStop(0.5, 'rgba(150, 200, 255, ' + (0.05 + energy * 0.05) + ')');
  bgGlow.addColorStop(1, 'rgba(120, 170, 255, 0)');
  ctx.fillStyle = bgGlow;
  ctx.fillRect(-W, -H * 0.2, W * 2, H * 0.4);
  ctx.restore();

  for (let i = 0; i < BAND.length; i++) {
    const b = BAND[i];
    const bx = W * (0.14 + b.t * 0.72);
    const by = H * (0.84 - b.t * 0.68);
    const off = b.spread * H * 0.5;
    const px = bx + off * 0.68;
    const py = by + off * 0.73;

    const tw = 0.6 + 0.4 * Math.sin(tickCount * 0.01 + b.tw);
    const size = b.r * 8 * grow;

    ctx.globalAlpha = Math.min(1, b.a * 1.7 * tw * breath * bandOn) * (0.2 + 0.8 * skyClock);
    ctx.drawImage(SPRITES[3], px - size / 2, py - size / 2, size, size);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // 柔焦光斑（在星星后面，像空气里的光尘）
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < bokehs.length; i++) {
    const b = bokehs[i];
    b.x += b.vx;
    b.y += b.vy;

    if (b.y < -140) {
      b.y = H + 120;
      b.x = Math.random() * W;
    }
    if (b.x < -140) b.x = W + 120;
    if (b.x > W + 140) b.x = -120;

    ctx.globalAlpha = b.a * breath * (0.2 + 0.8 * skyClock);
    ctx.drawImage(SPRITES[b.sp], b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  drawCelestial();

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];

    p.x += p.vx * speed * p.depth;
    p.y += p.vy * speed * p.depth;

    const mdx = p.x - mouse.x;
    const mdy = p.y - mouse.y;
    const md2 = mdx * mdx + mdy * mdy;

    if (md2 < MOUSE_R * MOUSE_R && md2 > 1) {
      const md = Math.sqrt(md2);
      const force = (1 - md / MOUSE_R) * 1.8;
      p.x += (mdx / md) * force;
      p.y += (mdy / md) * force;
    }

    for (let b = 0; b < bursts.length; b++) {
      const burst = bursts[b];
      const bdx = p.x - burst.x;
      const bdy = p.y - burst.y;
      const bd2 = bdx * bdx + bdy * bdy;

      if (bd2 < 22500 && bd2 > 1) {
        const bd = Math.sqrt(bd2);
        const force = (1 - bd / 150) * 10 * burst.life;
        p.x += (bdx / bd) * force;
        p.y += (bdy / bd) * force;
      }
    }

    if (p.x < 0) p.x = W;
    else if (p.x > W) p.x = 0;

    if (p.y < 0) p.y = H;
    else if (p.y > H) p.y = 0;
  }

  // 星星之间的连线：屏幕够大才画。窗口一小，这些线会挤成一张网，糊住文字
  const showLinks = W * H > 520000;

  ctx.save();
  ctx.translate(-view.x, -view.y);
  ctx.lineWidth = 1;

  if (showLinks) {
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];

      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;

        if (d2 < LINK_DIST * LINK_DIST) {
          const alpha = (1 - Math.sqrt(d2) / LINK_DIST) * (0.03 + mi * 0.12 + energy * 0.08);
          ctx.strokeStyle = 'rgba(132, 200, 240, ' + alpha + ')';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
  }

  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const twinkle = 0.7 + 0.3 * Math.sin(tickCount * p.twSp + p.tw);
    const size = p.r * 10 * grow;
    const alive = starAlive(p);

    if (alive <= 0) continue;

    ctx.globalAlpha = Math.min(1, p.a * twinkle * (0.85 + hi * 0.6 + energy * 0.35) * breath) * alive;
    ctx.drawImage(SPRITES[p.sp], p.x - size / 2, p.y - size / 2, size, size);
  }

  ctx.restore();

  if (!focusMode && Math.random() < (musicPlaying() || micOn ? 0.024 : 0.019)) spawnMeteor();

  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i];

    m.x += m.vx;
    m.y += m.vy;
    m.life -= 0.0035;

    if (m.life <= 0 || m.y > H + 80 || m.x > W + 80 || m.x < -80) {
      meteors.splice(i, 1);
      continue;
    }

    ctx.strokeStyle = 'rgba(' + m.col + ', ' + m.life * 0.9 + ')';
    ctx.shadowColor = 'rgba(' + m.col + ', ' + m.life * 0.7 + ')';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(m.x - m.vx * m.tail, m.y - m.vy * m.tail);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // 鼠标星尘
  ctx.globalCompositeOperation = 'lighter';
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.008;
    s.life -= 0.018;

    if (s.life <= 0) {
      sparks.splice(i, 1);
      continue;
    }

    ctx.fillStyle = 'rgba(' + s.col + ', ' + s.life * 0.55 + ')';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 1.1 + s.life * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  // 点击涟漪
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.rad += 6.5;
    r.life -= 0.022;

    if (r.life <= 0) {
      rings.splice(i, 1);
      continue;
    }

    ctx.beginPath();
    ctx.arc(r.x, r.y, r.rad, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(' + r.col + ', ' + r.life * 0.35 + ')';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  if (boost > 0.02) {
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.62);
    g.addColorStop(0, 'rgba(53, 240, 160, ' + 0.06 * boost + ')');
    g.addColorStop(1, 'rgba(53, 240, 160, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  for (let i = bursts.length - 1; i >= 0; i--) {
    bursts[i].life -= 0.04;
    if (bursts[i].life <= 0) bursts.splice(i, 1);
  }

  // 文案的星尘
  drawVerseFx();

  // 银河沙漏（只在计时的时候出现）
  drawHourglass();

  // 跟着你的小星星：慢半拍地飘过去，你停它也停
  if (mouse.x > -1000 && mouse.y > -1000) {
    if (!pet.has) {
      pet.x = mouse.x;
      pet.y = mouse.y;
      pet.has = true;
    }
    pet.x += (mouse.x - pet.x) * 0.045;
    pet.y += (mouse.y - pet.y) * 0.045;
  } else if (!pet.has) {
    pet.x = W * 0.62;
    pet.y = H * 0.4;
  }

  const petX = pet.x + Math.sin(Date.now() / 1700) * 6;
  const petY = pet.y + Math.cos(Date.now() / 2100) * 5;
  const halo = ctx.createRadialGradient(petX, petY, 0, petX, petY, 22);
  halo.addColorStop(0, 'rgba(255, 246, 226, ' + 0.26 * breath + ')');
  halo.addColorStop(0.4, 'rgba(157, 255, 212, 0.09)');
  halo.addColorStop(1, 'rgba(157, 255, 212, 0)');
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(petX, petY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 250, 236, 0.9)';
  ctx.beginPath();
  ctx.arc(petX, petY, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  requestAnimationFrame(frame);
}

frame();

let audioCtx = null;
let analyser = null;
let freqData = null;
let micStream = null;

function setupAnalyser() {
  if (analyser) return;

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AudioCtx();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.4;
  freqData = new Uint8Array(analyser.frequencyBinCount);

  listen();
}

function bandAvg(from, to) {
  let s = 0;
  for (let i = from; i < to; i++) s += freqData[i];
  return s / (to - from) / 255;
}

function listen() {
  analyser.getByteFrequencyData(freqData);

  const lo = bandAvg(1, 10);
  const mid = bandAvg(10, 45);
  const hi = bandAvg(45, 110);

  bass += (lo - bass) * 0.5;
  mids += (mid - mids) * 0.35;
  highs += (hi - highs) * 0.5;

  if (lo > prevBass + 0.035 && lo > 0.08) {
    hit = 1;
    onBeat();
  }

  hit *= 0.88;
  prevBass = lo;

  requestAnimationFrame(listen);
}

async function startMic() {
  setupAnalyser();

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const source = audioCtx.createMediaStreamSource(stream);
  source.connect(analyser);

  if (audioCtx.state === 'suspended') await audioCtx.resume();

  micStream = stream;
  micOn = true;
}

// 播放一段音源：字符串路径，或者用户导入的 Blob
let audioAnalysed = false;

async function startMusic(src) {
  const isBlob = typeof Blob !== 'undefined' && src instanceof Blob;
  // 本地双击打开时，浏览器不让把本地音频接进频谱分析（会静音），那就绕过去
  const localFile = location.protocol === 'file:';

  if (!audioEl) {
    if (!localFile) {
      setupAnalyser();

      // 关键：必须等 AudioContext 真正恢复再播放，否则声音走的是"暂停的管道"
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
    }

    audioEl = new Audio();
    audioEl.loop = true;
    audioEl.volume = 0.55;

    if (!localFile) {
      const source = audioCtx.createMediaElementSource(audioEl);
      source.connect(analyser);
      source.connect(audioCtx.destination);
      audioAnalysed = true;
    }
  }

  if (!localFile) micOn = true;

  if (isBlob) {
    if (audioEl.zcUrl) URL.revokeObjectURL(audioEl.zcUrl);
    audioEl.zcUrl = URL.createObjectURL(src);
    audioEl.src = audioEl.zcUrl;
  } else if (audioEl.src !== src) {
    audioEl.src = src;
  }

  await audioEl.play();
}

// 慢慢把音量收到 0，然后暂停（助眠用）
function fadeOutMusic(seconds) {
  if (!musicPlaying()) return;

  const from = audioEl.volume;
  const steps = Math.max(1, Math.round(seconds * 2));
  let i = 0;

  const timer = setInterval(function () {
    i++;
    audioEl.volume = Math.max(0, from * (1 - i / steps));

    if (i >= steps) {
      clearInterval(timer);
      audioEl.pause();
      audioEl.volume = from;
    }
  }, 500);
}

// 计时结束时的一声轻响
function chime() {
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.setValueAtTime(880, now + 0.18);

  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 1.5);
}

/* ---------- 播放控制：给 music 配一个 calm ---------- */

function musicPlaying() {
  return !!(audioEl && !audioEl.paused);
}

function musicTime() {
  return audioEl ? audioEl.currentTime : 0;
}

// 有没有已经装进播放器的音源（导入的歌，或者之前放过的那首）
function hasTrack() {
  return !!(audioEl && audioEl.src);
}

// 把暂停中的那首接着放
function resumeMusic() {
  if (!hasTrack()) return Promise.reject(new Error('还没有歌'));
  return audioEl.play();
}

function rewindMusic() {
  if (audioEl) audioEl.currentTime = 0;
}

// 暂停歌曲（停在当前秒数，不倒退），顺手关掉麦克风、让星海退回呼吸状态
function calmAudio() {
  const wasPlaying = musicPlaying();
  const pausedAt = musicTime();
  const hadMusic = !!audioEl;
  const micWasOn = !!micStream;

  if (wasPlaying) audioEl.pause();

  if (micStream) {
    micStream.getTracks().forEach(function (track) {
      track.stop();
    });
    micStream = null;
  }

  micOn = false;
  setBoost(false);

  return { wasPlaying: wasPlaying, pausedAt: pausedAt, hadMusic: hadMusic, micWasOn: micWasOn };
}
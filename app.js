const input = document.getElementById('input');
const output = document.getElementById('output');

const PROMPT = 'zc@portfolio:~$';

const SESSION_START = Date.now();
let visits = 1;

// 全站访客数：来自不蒜子（第三方，只送回一个数字）
const siteVisits = { uv: 0, pv: 0, ready: false, failed: false };

function loadCounter() {
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js';
  script.onerror = function () {
    siteVisits.failed = true;
  };
  document.head.appendChild(script);

  let tries = 0;
  const timer = setInterval(function () {
    tries++;

    const uvEl = document.getElementById('busuanzi_value_site_uv');
    const pvEl = document.getElementById('busuanzi_value_site_pv');
    const uv = uvEl ? parseInt(uvEl.textContent, 10) : 0;
    const pv = pvEl ? parseInt(pvEl.textContent, 10) : 0;

    if (uv > 0) {
      siteVisits.uv = uv;
      siteVisits.pv = pv || 0;
      siteVisits.ready = true;
      clearInterval(timer);
    } else if (tries > 14) {
      clearInterval(timer);
      siteVisits.failed = true;
    }
  }, 500);
}

const QUOTES = [
  ['醉后不知天在水，满船清梦压星河。', '唐温如《题龙阳县青草湖》'],
  ['星垂平野阔，月涌大江流。', '杜甫《旅夜书怀》'],
  ['天接云涛连晓雾，星河欲转千帆舞。', '李清照《渔家傲》'],
  ['微微风簇浪，散作满河星。', '查慎行《舟夜书所见》'],
  ['海上生明月，天涯共此时。', '张九龄《望月怀远》'],
  ['今人不见古时月，今月曾经照古人。', '李白《把酒问月》'],
  ['一星如月看多时。', '黄景仁《癸巳除夕偶成》'],
  ['夜阑卧听风吹雨，铁马冰河入梦来。', '陆游《十一月四日风雨大作》'],
];

// 它偶尔自己说的话 —— 轻一点，不劝人，也不催人
const WHISPERS = [
  '你不必一直往前，偶尔停在这里也算数。',
  '星星不着急，它们已经亮了几十亿年。',
  '今天没做成什么，也没关系。你还在，就够了。',
  '有些安静不是空的，是有人在旁边。',
  '慢一点也没关系，时间本来就是圆的。',
  '你以为自己在浪费时间，其实是在陪自己。',
  '世界很吵，这里可以先不回答。',
  '呼吸不用学，你一直在做。',
  '如果今天很难，那就先过好这一分钟。',
  '你不需要被谁看见，才能发光。',
  '黑夜不是终点，只是光换了一种走法。',
  '你不是一个人在熬，星星也是整夜亮着的。',
];

// 青春伤感的那几句 —— 隔一阵浮上来一次，像有人在你背后轻轻念了一句
const VERSES = [
  '那年夏天很长，长得像不会结束。',
  '我们说了再见，却谁也没走。',
  '后来才懂，告别是没有声音的。',
  '教室的窗关不住风，也关不住你。',
  '我把没说完的话，折成纸船放进雨里。',
  '原来「一直」只有三年。',
  '最好的年纪，弄丢了最好的人。',
  '散场以后，走廊的灯还亮着。',
  '有些名字，想起会疼，忘了也疼。',
  '我们都在学着，把想念说成「还好」。',
  '青春是一场下不完的雨，伞总是太小。',
  '后来的很多年，我都在练习不提起你。',
  '那年我们以为，喜欢就能抵过一切。',
  '毕业照里我们都笑着，像不会散。',
  '我把你的名字，写在了课本的最后一页。',
  '有些夏天，是回不去的。',
  '说好一起去的地方，后来我一个人去了。',
  '那时候的风，吹得人心里空空的。',
  '你的伞往我这边偏了偏，雨却下了一整个青春。',
  '后来才知道，有些转身就是一辈子。',
  '自行车后座空了，风还是那年那阵风。',
  '我们都在长大，只是长得有点疼。',
  '你没有错，我也没有，只是我们错过了。',
  '那年冬天很冷，你的手也冷，我们还是牵了很久。',
  '日记本的最后一页，写的是「以后」。',
  '我把喜欢藏了很多年，藏成了别人嘴里的普通朋友。',
  '有些话在喉咙里站了三年，最后自己走了。',
  '我们谁都没说再见，就这样散了。',
  '那间教室后来拆了，可你的座位还在梦里。',
  '我总觉得我们还没结束，可已经过去很多年了。',
];

let quiet = false;
let whisperTimer = null;
let verseTimer = null;
let verseHide = null;
let verseOut = null;
const recentVerses = [];

const history = [];
let histIndex = 0;
let hintUsed = false;
let hintTimer = null;

/* ---------- 时段 / 低语 / 记忆 ---------- */

function phaseKey(hour) {
  if (hour >= 5 && hour < 9) return 'dawn';
  if (hour >= 9 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

function phaseLine(hour) {
  if (hour >= 5 && hour < 9) return '天刚亮，世界还没醒透。';
  if (hour >= 9 && hour < 17) return '白天也可以慢一点。';
  if (hour >= 17 && hour < 20) return '光在退下去，坐一会儿吧。';
  if (hour >= 0 && hour < 4) return '这么晚还醒着。这里不吵。';
  return '夜里了，星星替你亮着。';
}

function whisper() {
  if (quiet) return;

  // 你正在打字的时侯别插话
  if (input.value.trim() !== '') {
    scheduleWhisper();
    return;
  }

  const line = WHISPERS[(Math.random() * WHISPERS.length) | 0];
  print(line, 'd');
  scheduleWhisper();
}

function scheduleWhisper() {
  clearTimeout(whisperTimer);
  whisperTimer = setTimeout(whisper, 180000 + Math.random() * 120000);
}

/* ---------- 偶尔浮出来的一句话 ---------- */

// 挑一句最近没说过的，避免连着重复
function pickVerse() {
  const keep = Math.min(10, VERSES.length - 1);
  while (recentVerses.length > keep) recentVerses.shift();

  let pool = [];
  for (let i = 0; i < VERSES.length; i++) {
    if (recentVerses.indexOf(VERSES[i]) === -1) pool.push(VERSES[i]);
  }
  if (!pool.length) pool = VERSES.slice();

  const text = pool[(Math.random() * pool.length) | 0];
  recentVerses.push(text);
  return text;
}

// 一行字从薄荷绿 -> 暖米 -> 淡紫，逐个字混色（比 background-clip 稳，不会糊成一块）
const VERSE_TINT = [
  [166, 247, 220],
  [255, 230, 189],
  [205, 188, 255],
];

function verseTint(t) {
  const seg = t < 0.5 ? 0 : 1;
  const k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  const a = VERSE_TINT[seg];
  const b = VERSE_TINT[seg + 1];
  return (
    'rgb(' +
    Math.round(a[0] + (b[0] - a[0]) * k) +
    ',' +
    Math.round(a[1] + (b[1] - a[1]) * k) +
    ',' +
    Math.round(a[2] + (b[2] - a[2]) * k) +
    ')'
  );
}

function showVerse() {
  const box = document.getElementById('verse');
  const line = box && box.querySelector('.verse-line');
  if (!box || !line) return;

  // 页面在后台、或者你正在打字，就先不打扰
  if (document.hidden || input.value.trim() !== '') {
    scheduleVerse(30000);
    return;
  }

  const chars = Array.from(pickVerse());
  const last = chars.length - 1;

  // 每次落在画面里不同的位置，但不会跑到文字和时钟上
  box.style.left = (38 + Math.random() * 24).toFixed(1) + '%';
  box.style.top = (34 + Math.random() * 22).toFixed(1) + '%';

  line.textContent = '';
  chars.forEach(function (ch, idx) {
    const span = document.createElement('span');
    span.className = 'verse-ch';
    span.textContent = ch;
    span.style.color = verseTint(last > 0 ? idx / last : 0);
    span.style.animationDelay = (0.25 + idx * 0.06).toFixed(2) + 's';
    line.appendChild(span);
  });

  box.classList.remove('is-out');
  box.classList.add('is-on');

  // 字一个个亮起来的同时，每个字上炸开几粒星尘
  if (typeof verseBloom === 'function') {
    verseBloom(versePoints(line), 'in');
  }

  clearTimeout(verseHide);
  verseHide = setTimeout(function () {
    fadeVerse(box);
  }, 12000);

  scheduleVerse();
}

// 每个字的中心点，粒子就从这里散出来
function versePoints(line) {
  const points = [];
  if (!line || !line.children.length) return points;

  for (let i = 0; i < line.children.length; i++) {
    const r = line.children[i].getBoundingClientRect();
    points.push({ x: r.left + r.width / 2, y: r.top + r.height * 0.58 });
  }

  return points;
}

// 消失：字向上散开，同时撒一把星尘
function fadeVerse(box) {
  if (!box) return;

  if (typeof verseBloom === 'function') {
    verseBloom(versePoints(box.querySelector('.verse-line')), 'out');
  }

  box.classList.remove('is-on');
  box.classList.add('is-out');

  clearTimeout(verseOut);
  verseOut = setTimeout(function () {
    box.classList.remove('is-out');
  }, 1200);
}

function scheduleVerse(delay) {
  clearTimeout(verseTimer);
  verseTimer = setTimeout(showVerse, delay || 40000 + Math.random() * 35000);
}

function hideVerse() {
  const box = document.getElementById('verse');
  clearTimeout(verseHide);
  fadeVerse(box);
}

function humanGap(ms) {
  const mins = Math.floor(ms / 60000);
  if (mins < 2) return '刚才';
  if (mins < 60) return mins + ' 分钟前';
  const hours = Math.floor(mins / 60);
  if (hours < 24) return hours + ' 小时前';
  return Math.floor(hours / 24) + ' 天前';
}

function totalMinutes() {
  try {
    return Math.floor((parseInt(localStorage.getItem('zc-total') || '0', 10) || 0) / 60000);
  } catch (e) {
    return 0;
  }
}

function scrollDown() {
  output.scrollTop = output.scrollHeight;
}

function print(text, className) {
  const line = document.createElement('div');
  line.textContent = text;
  if (className) {
    line.className = className;
  }
  output.appendChild(line);
  scrollDown();
}

// 一行里放多段不同颜色的文字（命令名亮、说明暗）
function printRow(segments, className) {
  const line = document.createElement('div');
  if (className) {
    line.className = className;
  }
  segments.forEach(function (seg) {
    const span = document.createElement('span');
    span.textContent = seg[0];
    if (seg[1]) {
      span.className = seg[1];
    }
    line.appendChild(span);
  });
  output.appendChild(line);
  scrollDown();
}

function printCommand(text) {
  printRow([[PROMPT + ' ', 'ps1'], [text, 'typed']], 'cmd');
}

// 按列宽补空格，让多行文字对齐
/* ---------- 本机档案：同一台电脑上可以有几个"你" ---------- */

const PROFILE_KEY = 'zc-profile';
let profile = '旅人';

function loadProfile() {
  try {
    profile = localStorage.getItem(PROFILE_KEY) || '旅人';
  } catch (e) {
    profile = '旅人';
  }
}

function pkey(suffix) {
  return 'zc-' + profile + '-' + suffix;
}

function readStore(suffix, fallback) {
  try {
    const raw = localStorage.getItem(pkey(suffix));
    if (!raw) return fallback;
    const value = JSON.parse(raw);
    return value == null ? fallback : value;
  } catch (e) {
    return fallback;
  }
}

function writeStore(suffix, value) {
  try {
    localStorage.setItem(pkey(suffix), JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}

loadProfile();

function col(text, width) {
  return (text + '                              ').slice(0, width);
}

function clock(seconds) {
  const total = Math.floor(seconds || 0);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m + ':' + (s < 10 ? '0' + s : s);
}

// 点页面任何地方都能接着打字（否则点了背景，输入框就丢焦点、calm 敲不进去）
document.addEventListener('click', function (event) {
  if (event.target === input) return;
  input.focus();
});

/* ---------- 专注 / 计时 ---------- */

const timerBox = document.getElementById('timer');
const timerTime = timerBox ? timerBox.querySelector('.timer-time') : null;
const timerLabel = timerBox ? timerBox.querySelector('.timer-label') : null;
const pickerBox = document.getElementById('picker');

// 正计时最久 45 分钟点满整片天，再久就保持全亮
const WATCH_FULL_MS = 45 * 60 * 1000;

let timerMode = null; // 'focus' 倒计时 / 'watch' 正计时
let focusTimer = null;
let focusOn = false;
let focusEnd = 0;
let focusTotal = 0;
let watchStart = 0;
let pickerOn = false;

function duration(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = function (n) {
    return n < 10 ? '0' + n : String(n);
  };

  return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : m + ':' + pad(s);
}

// 整片天的明暗（0.5 = 最暗时仍留一点轮廓，1 = 正常）
const stageEl = document.getElementById('stage');

function dimStage(value) {
  if (!stageEl || !stageEl.style) return;

  if (value >= 0.995) {
    stageEl.style.filter = '';
    return;
  }

  stageEl.style.filter = 'brightness(' + value.toFixed(3) + ') saturate(' + (0.86 + value * 0.14).toFixed(3) + ')';
}

function paintTimer() {
  if (timerMode === 'focus') {
    const left = Math.max(0, focusEnd - Date.now());
    const ratio = focusTotal > 0 ? left / (focusTotal * 1000) : 0;

    if (timerTime) timerTime.textContent = duration(left / 1000);

    // 星星一颗颗熄灭：走完就只剩很淡的一点底光
    setSkyClock(0.06 + ratio * 0.94);
    dimStage(0.5 + ratio * 0.5);

    if (timerLabel && left <= 300000) timerLabel.textContent = '快到了';
    if (left <= 0) finishTimer();

    return;
  }

  if (timerMode === 'watch') {
    const elapsed = Date.now() - watchStart;

    if (timerTime) timerTime.textContent = duration(elapsed / 1000);

    // 星星一颗颗点亮：越久，夜空越满
    const filled = Math.min(1, elapsed / WATCH_FULL_MS);
    setSkyClock(0.06 + filled * 0.94);
    dimStage(0.5 + filled * 0.5);
  }
}

function beginTimer(mode) {
  timerMode = mode;
  focusOn = true;

  if (document.body) document.body.classList.add('focus-mode');

  if (timerBox) {
    timerBox.hidden = false;
    timerBox.classList.add('is-on');
  }

  if (timerLabel) timerLabel.textContent = mode === 'focus' ? '专注' : '计时';

  setSkyClock(mode === 'focus' ? 1 : 0.06);
  dimStage(mode === 'focus' ? 1 : 0.5);
  setFocus(true);
  paintTimer();

  clearInterval(focusTimer);
  focusTimer = setInterval(paintTimer, 200);
}

function startFocus(minutes) {
  if (focusOn) {
    print('正在计时中 —— 先敲 stop。', 'hint');
    return;
  }

  focusTotal = minutes * 60;
  focusEnd = Date.now() + focusTotal * 1000;

  beginTimer('focus');

  print('开始专注 ' + minutes + ' 分钟。', 'ok');
  print('这期间页面会安静下来 —— 敲 stop 可以提前结束。', 'hint');
}

function startWatch() {
  if (focusOn) {
    finishTimer(true);
    return;
  }

  watchStart = Date.now();
  beginTimer('watch');

  print('开始计时。再敲一次 timer 或者 stop 就停。', 'ok');
}

function finishTimer(silent) {
  if (!focusOn) return;

  const wasFocus = timerMode === 'focus';
  const minutes = wasFocus
    ? Math.round(focusTotal / 60)
    : Math.max(0, Math.round((Date.now() - watchStart) / 60000));

  clearInterval(focusTimer);
  focusTimer = null;
  focusOn = false;
  timerMode = null;
  focusTotal = 0;
  focusEnd = 0;

  if (document.body) document.body.classList.remove('focus-mode');
  if (timerBox) {
    timerBox.classList.remove('is-on');
    timerBox.hidden = true;
  }
  setFocus(false);
  setSkyClock(1);
  dimStage(1);

  if (silent) {
    print('停在这儿了。', 'hint');
    return;
  }

  if (minutes < 1) {
    print('不到一分钟，先不记了。', 'hint');
    return;
  }

  const done = readStore('focus', []);
  done.push({ at: Date.now(), minutes: minutes });
  writeStore('focus', done);

  focusBloom(window.innerWidth / 2, window.innerHeight / 2);
  chime();

  print(minutes + ' 分钟。' + (wasFocus ? '完成了。' : ''), 'ok');
  print('今天一共 ' + todayFocusMinutes() + ' 分钟，' + done.length + ' 次。', 'hint');
}

function todayFocusMinutes() {
  const done = readStore('focus', []);
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  return done.reduce(function (sum, item) {
    return item.at >= start.getTime() ? sum + item.minutes : sum;
  }, 0);
}

/* ---------- 选时间 ---------- */

function openPicker() {
  if (!pickerBox) {
    startFocus(25);
    return;
  }

  pickerOn = true;
  pickerBox.hidden = false;

  // 先让浏览器画一帧，再挂上 is-on，过渡才会从透明淡进来
  setTimeout(function () {
    pickerBox.classList.add('is-on');
  }, 20);
}

function closePicker() {
  if (!pickerBox || !pickerOn) return;

  pickerOn = false;
  pickerBox.classList.remove('is-on');

  setTimeout(function () {
    pickerBox.hidden = true;
  }, 520);
}

if (pickerBox) {
  pickerBox.addEventListener('click', function (event) {
    const target = event.target;
    const chip = target && target.closest ? target.closest('[data-min]') : null;

    if (chip) {
      closePicker();
      startFocus(parseInt(chip.getAttribute('data-min'), 10));
      return;
    }

    if (target === pickerBox || (target.closest && target.closest('.picker-cancel'))) {
      closePicker();
    }
  });
}

document.addEventListener('keydown', function (event) {
  if (!pickerOn) return;

  if (event.key === 'Escape') {
    closePicker();
    return;
  }

  const n = parseInt(event.key, 10);

  if (n >= 1 && n <= 5 && pickerBox) {
    const chip = pickerBox.querySelectorAll('[data-min]')[n - 1];

    if (chip) {
      closePicker();
      startFocus(parseInt(chip.getAttribute('data-min'), 10));
    }
  }
});

/* ---------- 导入的歌：存在浏览器本地，不上传 ---------- */

const fileInput = document.getElementById('fileinput');
let dbPromise = null;
let sleepTimer = null;

function openDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise(function (resolve, reject) {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('no idb'));
      return;
    }

    const req = indexedDB.open('zc-music', 1);

    req.onupgradeneeded = function () {
      const db = req.result;
      if (!db.objectStoreNames.contains('tracks')) {
        db.createObjectStore('tracks', { keyPath: 'id' });
      }
    };
    req.onsuccess = function () {
      resolve(req.result);
    };
    req.onerror = function () {
      reject(req.error || new Error('idb'));
    };
  });

  return dbPromise;
}

function saveTrack(file) {
  const rec = {
    id: profile + ':' + Date.now() + ':' + Math.random().toString(36).slice(2, 6),
    profile: profile,
    name: file.name.replace(/\.[^.]+$/, ''),
    size: file.size,
    blob: file,
    at: Date.now(),
  };

  openDB()
    .then(function (db) {
      const tx = db.transaction('tracks', 'readwrite');
      tx.objectStore('tracks').put(rec);
      tx.oncomplete = function () {
        const list = readStore('tracks', []);
        list.push({ id: rec.id, name: rec.name, size: rec.size });
        writeStore('tracks', list);
        print('收下了：' + rec.name + '（' + (rec.size / 1048576).toFixed(1) + ' MB）', 'ok');
      };
      tx.onerror = function () {
        print('存不进去，浏览器可能把本地存储关了。', 'err');
      };
    })
    .catch(function () {
      print('这个浏览器不支持把歌存在本地。', 'err');
    });
}

function listTracks() {
  const list = readStore('tracks', []);

  if (!list.length) {
    print('这个档案里还没有歌。', 'hint');
    print('敲 add 选一个本地音频文件，它只存在你这台电脑上。', 'hint');
    return;
  }

  print('「' + profile + '」的歌单：', 'hint');

  list.forEach(function (item, i) {
    printRow([
      [(i + 1) + '  ', 'd'],
      [item.name, ''],
      ['   ' + (item.size / 1048576).toFixed(1) + ' MB', 'hint'],
    ]);
  });

  print('');
  print('播放：music 2　删掉：drop 2', 'hint');
}

function playTrackAt(index) {
  const list = readStore('tracks', []);
  const item = list[index - 1];

  if (!item) {
    print('没有第 ' + index + ' 首。敲 music list 看看。', 'err');
    return;
  }

  openDB()
    .then(function (db) {
      const req = db.transaction('tracks', 'readonly').objectStore('tracks').get(item.id);

      req.onsuccess = function () {
        const rec = req.result;

        if (!rec) {
          print('这首歌的数据不见了，重新 add 一次吧。', 'err');
          return;
        }

        print('放：' + rec.name, 'ok');

        writeStore('lastTrack', index);
        rewindMusic();

        startMusic(rec.blob)
          .then(function () {
            setBoost(true);
            if (document.body) document.body.classList.add('has-music');
            print('播放中。想停就输入 calm。', 'hint');
          })
          .catch(function (err) {
            print('播放失败：' + err.message, 'err');
          });
      };
    })
    .catch(function () {
      print('读不到本地歌库。', 'err');
    });
}

function dropTrack(index) {
  const list = readStore('tracks', []);
  const item = list[index - 1];

  if (!item) {
    print('没有第 ' + index + ' 首。', 'err');
    return;
  }

  list.splice(index - 1, 1);
  writeStore('tracks', list);

  openDB()
    .then(function (db) {
      const tx = db.transaction('tracks', 'readwrite');
      tx.objectStore('tracks').delete(item.id);
      tx.oncomplete = function () {
        print('删掉了：' + item.name, 'ok');
      };
    })
    .catch(function () {});
}

if (fileInput) {
  fileInput.addEventListener('change', function () {
    const files = Array.prototype.slice.call(fileInput.files || []);
    if (!files.length) return;

    files.forEach(saveTrack);
    fileInput.value = '';
  });
}

const commands = {
  help: function () {
    print('能做的事不多，慢慢来：', 'hint');

    const rows = [
      ['help', '看看有什么命令'],
      ['about', '我是谁'],
      ['now', '此刻状态'],
      ['date', '日期 · 农历 · 今年走了多少'],
      ['quote', '今日一句'],
      ['stats', '页面小数据'],
      ['visits', '有几台设备来过'],
      ['focus', '倒计时：选个时长，页面安静下来'],
      ['timer', '计时：正着走，看看用了多久'],
      ['stop', '停下正在走的计时'],
      ['who', '换一个档案名'],
      ['add', '把自己喜欢的歌加进来'],
      ['sleep 30', '半小时后自动安静'],
      ['ls', '列一下这里有什么'],
      ['starfield', '用麦克风驱动星海'],
      ['music', '放你加进来的歌'],
      ['calm', '让音乐停在原地，星海安静下来'],
      ['clear', '清屏'],
    ];

    rows.forEach(function (row) {
      printRow([[col('  ' + row[0], 14), 'k'], [row[1], 'd']]);
    });

    print('');
    print('不知道选哪个？先试 focus 选个时间，或者 add 加一首自己的歌。', 'hint');
    print('↑ ↓ 翻历史 · Tab 补全 · Ctrl+L 清屏', 'hint');
  },

  about: function () {
    print('你好，我是 zc。');
    print('这个网页是我和 DeepSeek 一起写的 —— 我出想法，它写代码。');
    print('它想做的事很简单：陪你待一会儿，听你身边的声音。');
    print('星海会跟着声音动 —— 试试 starfield，或者 music。');
  },

  starfield: function () {
    print('粒子引擎已启动。');
    setBoost(true);
    quiet = false;
    scheduleWhisper();
    print('正在请求麦克风权限…');

    startMic()
      .then(function () {
        print('麦克风已接入。');
        print('说话、吹气，或者放首歌——星海会跟着动。');
      })
      .catch(function (err) {
        print('麦克风不可用：' + err.message, 'err');
        print('（或者试试别的命令？）', 'hint');
      });
  },

  music: function (parts) {
    const arg = (parts[1] || '').toLowerCase();

    if (arg === 'list') {
      listTracks();
      return;
    }

    if (/^\d+$/.test(arg)) {
      playTrackAt(parseInt(arg, 10));
      return;
    }

    quiet = false;
    scheduleWhisper();

    if (musicPlaying()) {
      print('已经在放了 —— 星海跟着鼓点呼吸。', 'hint');
      print('想停就输入 calm。', 'hint');
      setBoost(true);
      if (document.body) document.body.classList.add('has-music');
      return;
    }

    // 之前放过、只是暂停了的，接着往下走
    if (hasTrack() && musicTime() > 0) {
      resumeMusic()
        .then(function () {
          print('接着 ' + clock(musicTime()) + ' 的位置继续放…', 'ok');
          setBoost(true);
          if (document.body) document.body.classList.add('has-music');
        })
        .catch(function (err) {
          print('播放失败：' + err.message, 'err');
        });
      return;
    }

    const list = readStore('tracks', []);

    if (!list.length) {
      print('这个档案里还没有歌。', 'hint');
      print('敲 add 选一个本地音频文件，它只存在你这台电脑上。', 'hint');
      return;
    }

    playTrackAt(Math.min(readStore('lastTrack', 1) || 1, list.length));
  },

  calm: function () {
    const result = calmAudio();
    quiet = true;
    clearTimeout(whisperTimer);
    if (document.body) document.body.classList.remove('has-music');

    if (result.wasPlaying) {
      print('音乐停在 ' + clock(result.pausedAt) + '。');
      print('星海退回呼吸状态 —— 现在安静了。');
      if (result.micWasOn) print('麦克风也关掉了。');
      print('music 从原处接着放，music restart 从头放。');
    } else if (result.micWasOn) {
      print('麦克风已关掉，星海退回呼吸状态 —— 现在安静了。');
      if (result.hadMusic) print('音乐还停在 ' + clock(result.pausedAt) + '，music 可以接着放。');
    } else if (result.hadMusic) {
      print('音乐本来就在停着（停在 ' + clock(result.pausedAt) + '）。');
      print('music 接着放，music restart 从头放。');
    } else {
      print('已经安静了 —— 星海在慢慢呼吸。');
    }
  },

  now: function () {
    const d = new Date();

    printRow([['  此刻   ', 'd'], [clockStamp(d), '']]);
    printRow([['  状态   ', 'd'], [musicPlaying() ? '♪ 正在放你加的歌' : '安静', '']]);
    printRow([['  星海   ', 'd'], [particles.length + ' 颗星 · 这次会话 ' + elapsedText(), '']]);
  },

  date: function () {
    const d = new Date();
    const doy = dayOfYear(d);
    const year = d.getFullYear();
    const total = yearLength(year);
    const lunar = lunarText(d);

    printRow([['  公历   ', 'd'], [fmtDate(d) + '   ' + WEEKDAYS[d.getDay()], '']]);
    if (lunar) {
      printRow([['  农历   ', 'd'], [lunar, '']]);
    }
    printRow([
      ['  今年   ', 'd'],
      ['第 ' + doy + ' 天 · 已过 ' + Math.round((doy / total) * 100) + '%', ''],
    ]);
    printRow([['  剩余   ', 'd'], [total - doy + ' 天', '']]);
  },

  quote: function () {
    const q = QUOTES[dayOfYear(new Date()) % QUOTES.length];

    print('「' + q[0] + '」');
    print('   —— ' + q[1], 'd');
  },

  stats: function () {
    printRow([['  星点   ', 'd'], [particles.length + ' 颗', '']]);
    printRow([['  会话   ', 'd'], [elapsedText(), '']]);
    printRow([['  到访   ', 'd'], ['第 ' + visits + ' 次', '']]);
    printRow([
      ['  全站   ', 'd'],
      [siteVisits.ready ? siteVisits.uv + ' 台设备 · ' + siteVisits.pv + ' 次打开' : '还没连上', ''],
    ]);
    printRow([['  窗口   ', 'd'], [window.innerWidth + ' × ' + window.innerHeight, '']]);
  },

  visits: function () {
    if (siteVisits.ready) {
      print('到这儿来过的：', 'hint');
      printRow([['  设备   ', 'd'], [siteVisits.uv + ' 台', '']]);
      printRow([['  打开   ', 'd'], [siteVisits.pv + ' 次', '']]);
      printRow([['  本机   ', 'd'], ['第 ' + visits + ' 次', '']]);
      print('');
      print('数字来自不蒜子，只记次数，不知道是谁。', 'hint');
    } else if (siteVisits.failed) {
      print('统计服务没连上 —— 可能被网络拦了，或者它自己在抽风。', 'err');
      print('页面本身不受影响，只是这个数字看不到。', 'hint');
    } else {
      print('数字还在路上，等一两秒再敲一次 visits。', 'hint');
    }
  },

  who: function (parts) {
    const name = (parts[1] || '').trim();

    if (!name) {
      print('当前档案：' + profile, 'ok');
      printRow([['  歌单   ', 'd'], [readStore('tracks', []).length + ' 首', '']]);
      printRow([['  专注   ', 'd'], [readStore('focus', []).length + ' 次 · 今天 ' + todayFocusMinutes() + ' 分钟', '']]);
      print('');
      print('换一个：who 名字（第一次用就是新建）', 'hint');
      return;
    }

    if (name.length > 12) {
      print('名字短一点，12 个字以内。', 'err');
      return;
    }

    profile = name;

    try {
      localStorage.setItem(PROFILE_KEY, name);
    } catch (e) {}

    print('现在属于「' + name + '」了。', 'ok');
    print('这里存着它的 ' + readStore('tracks', []).length + ' 首歌、' + readStore('focus', []).length + ' 次专注记录。', 'hint');
  },

  focus: function (parts) {
    const raw = parts[1];

    if (!raw) {
      openPicker();
      return;
    }

    const minutes = parseInt(raw, 10);

    if (!minutes || minutes < 1) {
      print('用法：focus 25（1 到 180 分钟）', 'hint');
      return;
    }

    startFocus(Math.min(180, minutes));
  },

  timer: function () {
    startWatch();
  },

  stop: function () {
    if (!focusOn) {
      print('没有正在计时的东西。', 'hint');
      return;
    }
    finishTimer(true);
  },

  add: function () {
    if (!fileInput) {
      print('这个浏览器不支持选文件。', 'err');
      return;
    }

    fileInput.click();
    print('选一个音频文件 —— 它只存在你这台电脑上。', 'hint');
  },

  drop: function (parts) {
    const index = parseInt(parts[1], 10);

    if (!index) {
      print('用法：drop 2（先敲 music list 看编号）', 'hint');
      return;
    }

    dropTrack(index);
  },

  sleep: function (parts) {
    const minutes = Math.max(1, Math.min(240, parseInt(parts[1], 10) || 30));
    const list = readStore('tracks', []);

    if (!musicPlaying()) {
      if (hasTrack() && musicTime() > 0) {
        resumeMusic().catch(function () {});
      } else if (list.length) {
        playTrackAt(Math.min(readStore('lastTrack', 1) || 1, list.length));
      } else {
        print('还没有歌可以放。', 'hint');
        print('先敲 add 加一首，再敲 sleep ' + minutes + '。', 'hint');
        return;
      }
    }

    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(function () {
      fadeOutMusic(90);
    }, Math.max(0, minutes * 60 * 1000 - 90000));

    if (document.body) document.body.classList.add('has-music');

    print(minutes + ' 分钟后，声音会自己淡掉。', 'ok');
    print('这期间页面会一直亮着，不用管它。', 'hint');
  },

  ls: function () {
    const rows = [
      ['about', '我是谁'],
      ['now', '此刻状态'],
      ['date', '日期 · 农历'],
      ['quote', '今日一句'],
      ['stats', '页面数据'],
      ['visits', '访客数'],
      ['focus', '倒计时'],
      ['timer', '计时'],
      ['who', '档案'],
      ['music', '放你加的歌'],
    ];

    rows.forEach(function (row) {
      printRow([[col('  ' + row[0], 12), 'k'], [row[1], 'd']]);
    });

    print('');
    print('一共 ' + rows.length + ' 个入口，都是只读的。', 'hint');
  },

  clear: function () {
    output.innerHTML = '';
    hideVerse();
  },
};

/* ---------- 命令解析：容错 + 提示 ---------- */

// 等宽字体里小写 l 和数字 1 很像，这两个都当 ls
const ALIASES = {
  '1s': 'ls',
  is: 'ls',
  whoami: 'about',
};

function editDistance(a, b) {
  const dp = [];

  for (let i = 0; i <= a.length; i++) {
    dp.push([i]);
  }
  for (let j = 1; j <= b.length; j++) {
    dp[0][j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }

  return dp[a.length][b.length];
}

function suggest(name) {
  let best = '';
  let score = Infinity;

  Object.keys(commands).forEach(function (key) {
    const d = editDistance(name, key);
    if (d < score) {
      score = d;
      best = key;
    }
  });

  return score <= 2 ? best : '';
}

/* ---------- 命令执行 ---------- */

function runCommand(text) {
  const raw = String(text == null ? '' : text).trim();
  if (raw === '') return;

  history.push(raw);
  histIndex = history.length;
  printCommand(raw);

  const parts = raw.split(' ');
  let name = parts[0].toLowerCase();

  if (ALIASES[name]) {
    name = ALIASES[name];
  }

  const command = commands[name];

  if (command) {
    command(parts);
  } else {
    const guess = suggest(name);

    print('命令不存在：' + name, 'err');
    if (guess) {
      print('是不是想输入 ' + guess + ' ？', 'hint');
    }
    print('输入 help 看看有哪些命令。', 'hint');
  }

  hintUsed = true;
  clearHint();
}

// Tab：唯一匹配就补全，多个匹配就列出来
function completeCommand() {
  const partial = input.value.trim().toLowerCase();

  if (partial === '') {
    scheduleHint();
    return;
  }

  const names = Object.keys(commands).filter(function (key) {
    return key.indexOf(partial) === 0;
  });

  if (names.length === 1) {
    input.value = names[0];
  } else if (names.length > 1) {
    print(names.join('   '), 'hint');
  }
}

/* ---------- 空闲 1 秒，浮出引导按钮 ---------- */

const hintBtn = document.getElementById('hint');

function clearHint() {
  if (hintBtn) hintBtn.hidden = true;
}

function showHint() {
  if (hintUsed) return;
  if (!hintBtn) return;
  if (input.value.trim() !== '') return;
  hintBtn.hidden = false;
}

function scheduleHint() {
  clearTimeout(hintTimer);
  hintTimer = setTimeout(showHint, 1000);
}

if (hintBtn) {
  hintBtn.addEventListener('click', function () {
    runCommand('help');
    input.focus();
  });
}

input.addEventListener('keydown', function (event) {
  const key = event.key;

  if (key === 'ArrowUp') {
    event.preventDefault();
    if (histIndex > 0) {
      histIndex = histIndex - 1;
      input.value = history[histIndex];
    }
    return;
  }

  if (key === 'ArrowDown') {
    event.preventDefault();
    if (histIndex < history.length - 1) {
      histIndex = histIndex + 1;
      input.value = history[histIndex];
    } else {
      histIndex = history.length;
      input.value = '';
    }
    return;
  }

  // Tab 补全
  if (key === 'Tab') {
    event.preventDefault();
    completeCommand();
    return;
  }

  // Ctrl+L 清屏
  if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'l') {
    event.preventDefault();
    commands.clear();
    return;
  }

  // Ctrl+C 丢掉当前这一行
  if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'c') {
    event.preventDefault();
    if (input.value !== '') {
      print(PROMPT + ' ' + input.value + '^C', 'hint');
      input.value = '';
    }
    return;
  }

  if (key !== 'Enter') {
    clearHint();
    scheduleHint();
    return;
  }

  const text = input.value;
  input.value = '';

  runCommand(text);
});

scheduleHint();

/* ---------- 时间与日期 ---------- */

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const CN_NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

const clockRoot = document.getElementById('clock');
const clockGreet = document.querySelector('#clock .clock-greet');
const clockDate = document.querySelector('#clock .clock-date');
const clockWeek = document.querySelector('#clock .clock-week');
const clockLunar = document.querySelector('#clock .clock-lunar');
const clockHm = document.querySelector('#clock .clock-hm');
const clockSec = document.querySelector('#clock .clock-sec');

function pad2(n) {
  return n < 10 ? '0' + n : String(n);
}

function fmtDate(d) {
  return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
}

function clockStamp(d) {
  const t = d || new Date();
  return (
    fmtDate(t) +
    ' ' +
    pad2(t.getHours()) +
    ':' +
    pad2(t.getMinutes()) +
    ':' +
    pad2(t.getSeconds())
  );
}

function dayOfYear(d) {
  const start = Date.UTC(d.getFullYear(), 0, 1);
  const today = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.floor((today - start) / 86400000) + 1;
}

function yearLength(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;
}

function dayPercent(d) {
  const sec = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  return Math.round((sec / 86400) * 100);
}

function greeting(h) {
  if (h < 5) return '凌晨好';
  if (h < 8) return '清晨好';
  if (h < 11) return '上午好';
  if (h < 13) return '午间好';
  if (h < 17) return '午后好';
  if (h < 19) return '傍晚好';
  if (h < 23) return '晚上好';
  return '深夜好';
}

function cnDay(n) {
  if (n === 10) return '初十';
  if (n === 20) return '二十';
  if (n === 30) return '三十';
  if (n < 10) return '初' + CN_NUM[n];
  if (n < 20) return '十' + CN_NUM[n - 10];
  if (n < 30) return '廿' + CN_NUM[n - 20];
  return '三十';
}

let lunarMemo = { key: '', text: '' };

// 用浏览器内置的中国历法，取不到就留空，不硬编码查表
function lunarText(d) {
  const key = d.toDateString();

  if (lunarMemo.key === key) {
    return lunarMemo.text;
  }

  let text = '';

  try {
    const monthFmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long' });
    const dayFmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { day: 'numeric' });
    const mon = monthFmt.format(d);
    const num = parseInt(dayFmt.format(d).replace(/[^0-9]/g, ''), 10);

    if (mon && num) {
      text = mon + cnDay(num);
    }
  } catch (e) {
    text = '';
  }

  lunarMemo = { key: key, text: text };
  return text;
}

function elapsedText() {
  const sec = Math.floor((Date.now() - SESSION_START) / 1000);

  if (sec < 60) return sec + ' 秒';

  const min = Math.floor(sec / 60);
  if (min < 60) return min + ' 分 ' + (sec % 60) + ' 秒';

  return Math.floor(min / 60) + ' 时 ' + (min % 60) + ' 分';
}

function renderClock() {
  const now = new Date();
  const pct = dayPercent(now);
  const lunar = lunarText(now);

  clockGreet.textContent = greeting(now.getHours()) + ' · 今日 ' + pct + '%';
  clockHm.textContent = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
  clockSec.textContent = ':' + pad2(now.getSeconds());
  clockDate.textContent = fmtDate(now);
  clockWeek.textContent = WEEKDAYS[now.getDay()];
  clockLunar.textContent = lunar;

  if (clockRoot) {
    clockRoot.style.setProperty('--day', pct + '%');
  }

  const phase = phaseKey(now.getHours());
  if (document.body && document.body.dataset && document.body.dataset.phase !== phase) {
    document.body.dataset.phase = phase;
  }

  // 跳秒时让柔光轻轻亮一下（先摘掉动画，再触发一次）
  clockSec.classList.remove('tick');
  void clockSec.offsetWidth;
  clockSec.classList.add('tick');
}

// 对齐到下一个整秒再刷新，避免 setInterval 越走越偏
function clockLoop() {
  renderClock();
  setTimeout(clockLoop, 1000 - (Date.now() % 1000) + 8);
}

/* ---------- 开机 ---------- */

function boot() {
  let last = '';
  let gap = 0;
  const now = new Date();

  try {
    visits = (parseInt(localStorage.getItem('zc-visits') || '0', 10) || 0) + 1;
    localStorage.setItem('zc-visits', String(visits));

    last = localStorage.getItem('zc-last-visit') || '';
    const lastAt = parseInt(localStorage.getItem('zc-last-at') || '0', 10) || 0;
    if (lastAt > 0) gap = Date.now() - lastAt;

    localStorage.setItem('zc-last-visit', clockStamp());
    localStorage.setItem('zc-last-at', String(Date.now()));
  } catch (e) {
    visits = visits || 1;
    last = '';
  }

  printRow([['zc', 'k'], ['@portfolio', 'd'], ['   ·   ', 'hint'], ['星海终端', 'k']]);
  print(phaseLine(now.getHours()), 'd');

  if (visits <= 1) {
    print('第一次见。这里会一直亮着，你随时可以回来。', 'd');
  } else if (gap > 0) {
    print('第 ' + visits + ' 次来，上一回是 ' + humanGap(gap) + '。', 'd');
  }

  const mins = totalMinutes();
  if (mins >= 5) {
    print('你在这儿一共待过 ' + mins + ' 分钟了。', 'hint');
  }

  print('');
  print('这儿不用做什么，待着就好 —— 想看看能做什么，敲 help。', 'hint');
  print('想安静一会儿：focus 选个时长倒计时；只想看用了多久：timer 正着计时。', 'hint');

  scheduleWhisper();
  scheduleVerse(12000);
  trackTime();
  loadCounter();
  void last;
}

// 离开/切走的时候，把这次待的时长记下来
function trackTime() {
  let lastMark = Date.now();

  function flush() {
    const nowMs = Date.now();
    const spent = nowMs - lastMark;
    lastMark = nowMs;

    if (spent <= 0 || spent > 12 * 3600 * 1000) return;

    try {
      const prev = parseInt(localStorage.getItem('zc-total') || '0', 10) || 0;
      localStorage.setItem('zc-total', String(prev + spent));
    } catch (e) {}
  }

  window.addEventListener('pagehide', flush);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) flush();
  });
}

if (clockRoot && clockGreet && clockDate && clockWeek && clockLunar && clockHm && clockSec) {
  clockLoop();
}

boot();

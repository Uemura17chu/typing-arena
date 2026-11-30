/* =========================================================
   タイピングアリーナ　共通部品
   ・単語トラベルと同じ保存場所（tangoTravel_v1）にポイントを入れる
     （同じサイト uemura17chu.github.io を Safari で開いているとき）
   ・正しく10文字打つごとに 1ポイント
   ・画面切りかえ、効果音、紙ふぶき、iPad対応、キーボードガイド、結果画面
   ========================================================= */
const A = (function () {
  const KEYS_PER_POINT = 10;               // 何文字で1ポイントか
  const TT_KEY = 'tangoTravel_v1';         // 単語トラベルの保存キー
  const MY_KEY = 'typingArena_v2';         // アリーナ自身の保存キー（自己ベスト・端数・音）
  const BOOK_LABEL = 'タイピングアリーナ';

  const $ = s => document.querySelector(s);
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

  /* ---------- 自分の保存 ---------- */
  function myLoad() { try { const x = JSON.parse(localStorage.getItem(MY_KEY)); if (x) return x; } catch (e) {} return {best: {}, carry: 0, sound: true}; }
  let ME = myLoad();
  function mySave() { try { localStorage.setItem(MY_KEY, JSON.stringify(ME)); } catch (e) {} }
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

  /* ---------- 単語トラベルとのつながり ---------- */
  function tt() { try { const x = JSON.parse(localStorage.getItem(TT_KEY)); if (x && x.v === 1 && x.entryYear) return x; } catch (e) {} return null; }
  function player() {
    const s = tt(); if (!s) return {ok: false};
    const gs = Object.keys(s.nums || {}).map(Number).sort((a, b) => b - a);
    const num = gs.length ? s.nums[gs[0]] : '';
    const lead = s.avatar && s.avatar.lead ? s.avatar.lead : 0;
    let label = '';
    if (/^\d{4}$/.test(num)) label = num[0] + '年' + (+num[1]) + '組' + (+num.slice(2)) + '番';
    return {ok: true, num, label, name: s.name || '', lead, points: s.points || 0};
  }
  // 正しく打った文字数を受け取り、ポイントにして単語トラベルへ入れる。入ったポイントを返す
  function addKeys(n) {
    n = Math.max(0, Math.floor(+n || 0));
    const s = tt(); if (!s || !n) return 0;
    ME.carry = (ME.carry || 0) + n;
    const p = Math.floor(ME.carry / KEYS_PER_POINT); ME.carry -= p * KEYS_PER_POINT; mySave();
    if (p <= 0) return 0;
    s.points = (s.points || 0) + p;
    s.book = s.book || [];
    const d = today();
    if (s.book[0] && s.book[0].d === d && s.book[0].t === BOOK_LABEL) { s.book[0].n += p; s.book[0].b = s.points; }
    else { s.book.unshift({d, t: BOOK_LABEL, n: p, b: s.points}); if (s.book.length > 300) s.book.length = 300; }
    try { localStorage.setItem(TT_KEY, JSON.stringify(s)); } catch (e) { return 0; }
    return p;
  }
  const charSrc = (n, pose) => `img/chars/char${pad(n || 1)}_${pose || 'wave'}.webp`;
  function avatar(pose) { const p = player(); return charSrc(p.lead || 1, pose); }

  /* ---------- 自己ベスト ---------- */
  function best(key) { return ME.best[key] || null; }
  // better(a,b)：a が b よりよいなら true
  function setBest(key, val, better) {
    const old = ME.best[key];
    if (old == null || better(val, old)) { ME.best[key] = val; mySave(); return true; }
    return false;
  }

  /* ---------- 画面 ---------- */
  let CUR = '';
  function show(id) {
    document.querySelectorAll('.scr').forEach(e => e.classList.toggle('on', e.id === id));
    CUR = id; window.scrollTo(0, 0);
    document.body.dataset.scr = id;
  }
  const cur = () => CUR;

  /* ---------- 上の帯 ---------- */
  function header(title) {
    const p = player();
    const h = document.createElement('div'); h.className = 'hd';
    h.innerHTML = `<a class="hd-back" href="index.html">◀ アリーナ</a><div class="hd-t">${title}</div>` +
      `<button class="hd-snd" type="button" aria-label="音">${ME.sound ? '🔊' : '🔇'}</button>` +
      (p.ok ? `<span class="hd-pt"><img src="img/ui/ui_coin.webp" alt=""><b id="hdPt">${p.points}</b></span>` : '');
    document.body.prepend(h);
    h.querySelector('.hd-snd').onclick = e => { ME.sound = !ME.sound; mySave(); e.currentTarget.textContent = ME.sound ? '🔊' : '🔇'; };
  }
  function refreshPt() { const p = player(); const el = $('#hdPt'); if (el && p.ok) el.textContent = p.points; }

  /* ---------- 効果音 ---------- */
  let AC = null;
  function beep(f, d, type, v) {
    if (!ME.sound) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.value = f; g.gain.value = v || .05;
      o.connect(g); g.connect(AC.destination);
      const t = AC.currentTime; g.gain.setValueAtTime(v || .05, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.start(t); o.stop(t + d);
    } catch (e) {}
  }
  const SND = {
    key: () => beep(880, .04, 'square', .02),
    miss: () => beep(160, .12, 'sawtooth', .04),
    ok: () => { beep(660, .08, 'triangle', .06); setTimeout(() => beep(990, .12, 'triangle', .06), 70); },
    clear: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .18, 'triangle', .07), i * 110)),
    boom: () => beep(90, .3, 'sawtooth', .06)
  };

  /* ---------- 紙ふぶき ---------- */
  function confetti(n) {
    const C = ['#ffd25e', '#ff6b9a', '#4cc985', '#3b8ee6', '#a77bff', '#ff9f43'];
    for (let i = 0; i < (n || 60); i++) {
      const d = document.createElement('i'); d.className = 'cf';
      d.style.cssText = `left:${Math.random() * 100}vw;background:${C[i % C.length]};animation-delay:${Math.random() * .6}s;animation-duration:${1.8 + Math.random() * 1.4}s;transform:rotate(${Math.random() * 360}deg)`;
      document.body.appendChild(d); setTimeout(() => d.remove(), 3600);
    }
  }
  function toast(msg, cls) {
    let d = $('#toast'); if (!d) { d = document.createElement('div'); d.id = 'toast'; document.body.appendChild(d); }
    d.className = 'toast on ' + (cls || ''); d.textContent = msg;
    clearTimeout(d._t); d._t = setTimeout(() => d.classList.remove('on'), 2600);
  }

  /* ---------- キーボードガイド ---------- */
  const ROWS = ['1234567890-^', 'qwertyuiop@[', 'asdfghjkl;:]', 'zxcvbnm,./'];
  const FINGER = {}; // 指の色（左小指〜右小指）
  [['1qaz', 'f1'], ['2wsx', 'f2'], ['3edc', 'f3'], ['45rtfgvb', 'f4'], ['67yuhjnm', 'f5'], ['8ik,', 'f6'], ['9ol.', 'f7'], ['0-^p@[;:]/', 'f8']]
    .forEach(([ks, f]) => [...ks].forEach(k => FINGER[k] = f));
  function kbHTML() {
    return '<div class="kb">' + ROWS.map((r, i) => `<div class="kr" style="padding-left:${i * 14}px">` +
      [...r].map(k => `<span class="k ${FINGER[k] || ''}" data-k="${k}">${k === ' ' ? '' : k.toUpperCase()}</span>`).join('') + '</div>').join('') +
      '<div class="kr"><span class="k sp" data-k=" ">スペース</span></div></div>';
  }
  function kbMark(root, ch) {
    (root || document).querySelectorAll('.k.nx').forEach(e => e.classList.remove('nx'));
    if (!ch) return; const e = (root || document).querySelector(`.k[data-k="${CSS.escape(ch.toLowerCase())}"]`); if (e) e.classList.add('nx');
  }

  /* ---------- 入力の受け取り（キーボード・iPad） ---------- */
  let handler = null;
  function onKey(fn) { handler = fn; }
  document.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.target && e.target.tagName === 'INPUT' && e.target.id !== 'kbtrap') return;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape' || e.key === 'Backspace' || e.key === "'" || e.key === '/') e.preventDefault();
    if (handler) handler(e.key, e);
  });
  // iPad：見えない入力欄でキーを受ける（日本語入力ONのときは注意を出す）
  window.addEventListener('DOMContentLoaded', () => {
    const t = document.createElement('input');
    t.id = 'kbtrap'; t.type = 'text'; t.setAttribute('autocomplete', 'off'); t.setAttribute('autocorrect', 'off');
    t.setAttribute('autocapitalize', 'off'); t.setAttribute('spellcheck', 'false'); t.setAttribute('aria-hidden', 'true'); t.tabIndex = -1;
    document.body.appendChild(t);
    const fx = () => { if (document.activeElement !== t) { try { t.focus({preventScroll: true}); } catch (e) { try { t.focus(); } catch (_) {} } } };
    document.addEventListener('click', e => { if (e.target.closest('a,select,textarea,input:not(#kbtrap)')) return; fx(); }, true);
    window.addEventListener('load', fx);
    let last = 0;
    document.addEventListener('keydown', e => { if (e.isTrusted && e.key && e.key.length === 1) last = performance.now(); }, true);
    const IME = '日本語入力がONになっています。英数入力にしてね（iPad：地球儀キー／Windows：半角/全角キー）';
    t.addEventListener('input', () => {
      const v = t.value; t.value = ''; if (!v) return;
      if (/[^\x20-\x7e]/.test(v)) { toast('⚠ ' + IME, 'warn'); return; }
      if (performance.now() - last < 80) return;
      for (const ch of v) document.dispatchEvent(new KeyboardEvent('keydown', {key: ch, bubbles: true, cancelable: true}));
    });
    t.addEventListener('compositionend', () => { t.value = ''; toast('⚠ ' + IME, 'warn'); });
  });

  /* ---------- 結果画面 ---------- */
  // o = {title, emoji, big, sub, stats:[[名前,値]], keys(正しく打った文字数), nb(自己ベスト更新), again(), back()}
  function result(o) {
    const got = addKeys(o.keys || 0), p = player();
    let h = `<div class="res-card">`;
    if (o.img) h += `<img class="res-img" src="${o.img}" alt="">`;
    else if (o.emoji) h += `<div class="res-emo">${o.emoji}</div>`;
    h += `<h2>${o.title}</h2>`;
    if (o.big) h += `<div class="res-big">${o.big}</div>`;
    if (o.sub) h += `<p class="res-sub">${o.sub}</p>`;
    if (o.nb) h += `<div class="res-nb">🔥 自己ベスト更新！</div>`;
    if (o.stats) h += '<div class="res-grid">' + o.stats.map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('') + '</div>';
    if (p.ok) h += `<div class="res-pt"><img src="img/ui/ui_coin.webp" alt=""><span>${got > 0 ? `<b>+${got}</b> ポイント → 単語トラベルへ` : 'もう少し打つとポイントになるよ'}</span><small>いま ${p.points} ポイント</small></div>`;
    else h += `<div class="res-pt off">単語トラベルで出席番号を登録すると、打った分がポイントになるよ</div>`;
    h += `<div class="res-btns"><button class="btn" id="resAgain" type="button">もう一度（Enter）</button><button class="btn gray" id="resBack" type="button">もどる（Esc）</button></div></div>`;
    const r = $('#result'); r.innerHTML = h; show('result'); refreshPt();
    $('#resAgain').onclick = o.again; $('#resBack').onclick = o.back;
    onKey(k => { if (k === 'Enter') o.again(); if (k === 'Escape') o.back(); });
    if (got > 0 || o.nb) { SND.clear(); confetti(o.nb ? 90 : 40); }
  }

  /* ---------- タイトル画面 ---------- */
  // o = {bg, title, lead, how:[...], best, start()}
  function title(o) {
    const p = player();
    const el = $('#title');
    el.innerHTML = `<div class="tt-bg" style="background-image:url(${o.bg})"></div><div class="tt-card">` +
      (o.chara ? `<img class="tt-chara" src="${o.chara}" alt="">` : `<img class="tt-chara" src="${avatar('wave')}" alt="">`) +
      `<h1>${o.title}</h1><p class="tt-lead">${o.lead}</p>` +
      (o.how ? '<ul class="tt-how">' + o.how.map(x => `<li>${x}</li>`).join('') + '</ul>' : '') +
      (o.extra || '') +
      `<p class="tt-best">${o.best || ''}</p>` +
      (o.noStart ? '' : `<button class="btn gold big" id="ttGo" type="button">スタート（Enter）</button>`) +
      (p.ok ? '' : `<p class="tt-note">※ 単語トラベルで登録すると、打った分がポイントになります</p>`) + `</div>`;
    show('title');
    const b = $('#ttGo'); if (b) b.onclick = o.start;
    onKey(k => { if (k === 'Enter' && !o.noStart) o.start(); if (k === 'Escape') location.href = 'index.html'; });
  }

  /* ---------- カウントダウン ---------- */
  function countdown(cb) {
    const d = document.createElement('div'); d.className = 'cd'; document.body.appendChild(d);
    let n = 3; const step = () => {
      if (n === 0) { d.textContent = 'GO!'; beep(1046, .2, 'triangle', .07); setTimeout(() => { d.remove(); cb(); }, 450); return; }
      d.textContent = n; beep(523, .12, 'triangle', .06); n--; setTimeout(step, 650);
    }; step();
    onKey(null);
  }


  /* ---------- 問題の表示と1キー処理 ---------- */
  function qHTML(jt, cls) {
    return `<div class="q ${cls || ''}"><div class="q-text">${escH(jt.text)}</div><div class="q-kana">${jt.kanaHTML()}</div><div class="q-roma">${jt.romaHTML()}</div></div>`;
  }
  // 1キー処理。st = {keys, miss} を数える。戻り値 'ok' | 'miss' | 'done' | ''
  function press(jt, key, st) {
    if (!jt || key.length !== 1 || !/[ -~]/.test(key)) return '';
    if (jt.press(key)) { st.keys++; SND.key(); return jt.done ? 'done' : 'ok'; }
    st.miss++; SND.miss(); return 'miss';
  }
  function quitBtn(fn) {
    const b = document.createElement('button'); b.className = 'quit'; b.type = 'button'; b.textContent = '✕ やめる';
    b.onclick = fn; return b;
  }

  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  // 言葉を、よみの長さでえらぶ
  function wordsByLen(min, max) { return WORDS.filter(w => { const n = toHira(w[1]).length; return n >= min && n <= max; }); }

  return {player, addKeys, avatar, charSrc, best, setBest, show, cur, header, refreshPt, SND, beep, confetti, toast,
    kbHTML, kbMark, onKey, qHTML, press, quitBtn, result, title, countdown, shuffle, pick, wordsByLen, $, today};
})();

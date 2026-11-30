/* =========================================================
   ローマ字入力エンジン（ひらがな → ローマ字）
   どの打ち方でも正解：shi/si、chi/ti、tsu/tu、fu/hu、ji/zi、
   sha/sya、ん＝nn/n'/（次が子音なら）n、っ＝次の子音を重ねる/ltu/xtu など
   ガイド表示はヘボン式（shi・chi・tsu・fu・ji）
   ========================================================= */
const RT = {
  'あ':['a'],'い':['i','yi'],'う':['u','wu','whu'],'え':['e'],'お':['o'],
  'か':['ka','ca'],'き':['ki'],'く':['ku','cu','qu'],'け':['ke'],'こ':['ko','co'],
  'さ':['sa'],'し':['shi','si','ci'],'す':['su'],'せ':['se','ce'],'そ':['so'],
  'た':['ta'],'ち':['chi','ti'],'つ':['tsu','tu'],'て':['te'],'と':['to'],
  'な':['na'],'に':['ni'],'ぬ':['nu'],'ね':['ne'],'の':['no'],
  'は':['ha'],'ひ':['hi'],'ふ':['fu','hu'],'へ':['he'],'ほ':['ho'],
  'ま':['ma'],'み':['mi'],'む':['mu'],'め':['me'],'も':['mo'],
  'や':['ya'],'ゆ':['yu'],'よ':['yo'],
  'ら':['ra'],'り':['ri'],'る':['ru'],'れ':['re'],'ろ':['ro'],
  'わ':['wa'],'を':['wo'],
  'が':['ga'],'ぎ':['gi'],'ぐ':['gu'],'げ':['ge'],'ご':['go'],
  'ざ':['za'],'じ':['ji','zi'],'ず':['zu'],'ぜ':['ze'],'ぞ':['zo'],
  'だ':['da'],'ぢ':['di'],'づ':['du'],'で':['de'],'ど':['do'],
  'ば':['ba'],'び':['bi'],'ぶ':['bu'],'べ':['be'],'ぼ':['bo'],
  'ぱ':['pa'],'ぴ':['pi'],'ぷ':['pu'],'ぺ':['pe'],'ぽ':['po'],'ゔ':['vu'],
  'ぁ':['la','xa'],'ぃ':['li','xi'],'ぅ':['lu','xu'],'ぇ':['le','xe'],'ぉ':['lo','xo'],
  'ゃ':['lya','xya'],'ゅ':['lyu','xyu'],'ょ':['lyo','xyo'],'ゎ':['lwa','xwa'],
  'っ':['ltu','xtu','ltsu','xtsu'],
  'ー':['-'],'、':[','],'。':['.'],'！':['!'],'？':['?'],'　':[' '],' ':[' '],
  '「':['['],'」':[']'],'・':['/'],'〜':['~']
};
const RY = {};
[['き','ky'],['に','ny'],['ひ','hy'],['み','my'],['り','ry'],['ぎ','gy'],['び','by'],['ぴ','py']].forEach(([k, r]) => {
  RY[k + 'ゃ'] = [r + 'a']; RY[k + 'ゅ'] = [r + 'u']; RY[k + 'ょ'] = [r + 'o']; RY[k + 'ぇ'] = [r + 'e'];
});
Object.assign(RY, {
  'しゃ':['sha','sya'],'しゅ':['shu','syu'],'しょ':['sho','syo'],'しぇ':['she','sye'],
  'ちゃ':['cha','tya','cya'],'ちゅ':['chu','tyu','cyu'],'ちょ':['cho','tyo','cyo'],'ちぇ':['che','tye','cye'],
  'じゃ':['ja','zya','jya'],'じゅ':['ju','zyu','jyu'],'じょ':['jo','zyo','jyo'],'じぇ':['je','zye','jye'],
  'ぢゃ':['dya'],'ぢゅ':['dyu'],'ぢょ':['dyo'],
  'ふぁ':['fa'],'ふぃ':['fi'],'ふぇ':['fe'],'ふぉ':['fo'],
  'てぃ':['thi'],'でぃ':['dhi'],'でゅ':['dhu'],'うぃ':['wi'],'うぇ':['we'],'うぉ':['who'],
  'ゔぁ':['va'],'ゔぃ':['vi'],'ゔぇ':['ve'],'ゔぉ':['vo']
});
function toHira(s) { return s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)); }
function rcands(K, p) {
  if (p >= K.length) return [];
  const out = [], c = K[p];
  if (c === 'ん') {
    const nx = K[p + 1];
    if (nx !== undefined && !'あいうえおなにぬねのやゆよんゃゅょ'.includes(nx) && !'ー、。！？　 「」'.includes(nx)) out.push({r: 'n', len: 1});
    out.push({r: 'nn', len: 1}, {r: "n'", len: 1}, {r: 'xn', len: 1});
    return out;
  }
  if (c === 'っ') {
    const seen = new Set();
    rcands(K, p + 1).forEach(n => {
      const f = n.r[0];
      if (f && /[bcdfghjkmpqrstvwxyz]/.test(f)) { const r = f + n.r; if (!seen.has(r)) { seen.add(r); out.push({r, len: 1 + n.len}); } }
      if (n.r.startsWith('ch') && !seen.has('t' + n.r)) { seen.add('t' + n.r); out.push({r: 't' + n.r, len: 1 + n.len}); }
    });
    RT['っ'].forEach(r => out.push({r, len: 1}));
    return out;
  }
  const two = K.substr(p, 2);
  if (RY[two]) RY[two].forEach(r => out.push({r, len: 2}));
  (RT[c] || [c]).forEach(r => out.push({r, len: 1}));
  return out;
}
function rguide(K, p) { let s = ''; while (p < K.length) { const c = rcands(K, p)[0]; s += c.r; p += c.len; } return s; }
function escH(s) { return String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])); }

/* 1問ぶんの入力状態。text＝表示（漢字まじり）、reading＝よみ（ひらがな・カタカナ） */
class JT {
  constructor(text, reading) { this.text = text; this.R = reading; this.K = toHira(reading); this.p = 0; this.b = ''; this.typed = ''; this.miss = 0; }
  /* 1キー入力。正しければ true */
  press(ch) {
    ch = ch.toLowerCase();
    const cs = rcands(this.K, this.p), b2 = this.b + ch, m = cs.filter(c => c.r.startsWith(b2));
    if (!m.length) {
      const ex = this.b && cs.find(c => c.r === this.b);
      if (ex) { this.p += ex.len; this.b = ''; if (this.p >= this.K.length) return false; return this.press(ch); }
      this.miss++; return false;
    }
    this.b = b2; this.typed += ch;
    const exact = m.find(c => c.r === b2);
    if (exact && !m.some(c => c.r.length > b2.length)) { this.p += exact.len; this.b = ''; }
    return true;
  }
  get done() { return this.p >= this.K.length; }
  rest() {
    if (this.b) { const c = rcands(this.K, this.p).find(c => c.r.startsWith(this.b)); return c.r.slice(this.b.length) + rguide(this.K, this.p + c.len); }
    return rguide(this.K, this.p);
  }
  next() { return this.rest()[0]; }
  get total() { return rguide(this.K, 0).length; }
  kanaHTML() { return `<span class="d">${escH(this.R.slice(0, this.p))}</span>${escH(this.R.slice(this.p))}`; }
  romaHTML() { const r = this.rest(); return `<span class="d">${escH(this.typed)}</span>${r ? `<span class="c">${escH(r[0])}</span>${escH(r.slice(1))}` : ''}`; }
}

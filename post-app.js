
import { enqueueNotification } from './notifications-client.js';
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, doc, addDoc, setDoc, updateDoc, deleteDoc, getDocs, getDoc, onSnapshot, query, orderBy, startAfter, limit, where, serverTimestamp, increment, deleteField, writeBatch, runTransaction, Timestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
const db = getFirestore(initializeApp({apiKey:"AIzaSyAmkCOrSaklhUiDdDfZCpSDQNmMYP-Gdw0",authDomain:"qanon-c716d.firebaseapp.com",projectId:"qanon-c716d",storageBucket:"qanon-c716d.firebasestorage.app",messagingSenderId:"757756130875",appId:"1:757756130875:web:63c53534c6843e2a29ce1e"}));
const $ = id => document.getElementById(id);

/* ============ 🔒 الحماية ============ */
{ const q = new URLSearchParams(location.search).get('id'); if (q) location.replace('ard.html?id='+encodeURIComponent(q)); }
if (sessionStorage.getItem('meezan_logged_in') !== 'true') location.replace('login.html');
const uid = sessionStorage.getItem('meezan_user_id') || '', role = sessionStorage.getItem('meezan_role') || 'student';
let me = {}; try { me = JSON.parse(sessionStorage.getItem('meezan_user_data') || '{}') || {}; } catch (e) {}

/* ============ ⚙️ الثوابت (نفس نسخة الأدمن) ============ */
const ADMIN = 'meezan', ADMIN_NAME = 'ميزان', LOGO = 'meezan-logo.v1.webp', PROFILE = 'user.html', OWN = 'sora.html', SELF = 'ard.html', LIST = 'post.html';
const DEF_PRICE = {views1000:50, click:2, follow:5, verify:100}, DEF_LIM = {image:10, video:20, audio:5};
const CATS = [
  {id:'general',name:'عام',icon:'fa-globe'},{id:'edu',name:'تعليم',icon:'fa-graduation-cap'},{id:'fun',name:'ترفيه',icon:'fa-face-laugh'},
  {id:'sport',name:'رياضة',icon:'fa-futbol'},{id:'tech',name:'تقنية',icon:'fa-microchip'},{id:'news',name:'أخبار',icon:'fa-newspaper'},
  {id:'health',name:'صحة',icon:'fa-heart-pulse'},{id:'art',name:'ثقافة وفن',icon:'fa-palette'}];
const CMAP = Object.fromEntries(CATS.map(c => [c.id, c]));
const REACTIONS = [{id:'like',emoji:'👍',label:'أعجبني'},{id:'love',emoji:'❤️',label:'أحببته'},{id:'haha',emoji:'😂',label:'أضحكني'},{id:'wow',emoji:'😮',label:'واو'},{id:'sad',emoji:'😢',label:'أحزنني'},{id:'angry',emoji:'😡',label:'أغضبني'}];
const RMAP = Object.fromEntries(REACTIONS.map(r => [r.id, r]));
const REASONS = {spam:'محتوى مزعج أو ترويجي',abuse:'تحرش أو إساءة',hate:'خطاب كراهية',violence:'عنف أو تهديد',nudity:'محتوى غير لائق',fake:'معلومات مضللة',copyright:'انتهاك حقوق الملكية',other:'سبب آخر'};
const BGS = ['linear-gradient(135deg,#0B3D2E,#1E7A5A)','linear-gradient(135deg,#C9A961,#8a6d1f)','linear-gradient(135deg,#1e3c72,#2a5298)','linear-gradient(135deg,#6a11cb,#2575fc)','linear-gradient(135deg,#c31432,#240b36)','linear-gradient(135deg,#f12711,#f5af19)','linear-gradient(135deg,#134e5e,#71b280)'];
const CTAS = ['اعرف المزيد','سجّل الآن','تسوّق الآن','تواصل معنا','شاهد المزيد','حمّل الآن','احجز الآن'];
const EMOJIS = ['😀','😂','😍','🥰','😎','🤩','🤔','👏','🙏','💪','🔥','✨','🎉','📚','🎓','💡','✅','⭐','❤️','👍'];
const VCATS = ['طالب','معلم','مؤسسة أو جهة','صانع محتوى','شخصية عامة'];

/* ============ 🧰 أدوات ============ */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ar = n => Number(n||0).toLocaleString('ar-EG');
const compact = n => { n = Number(n||0); return n >= 1e6 ? (n/1e6).toFixed(1).replace('.0','')+'M' : n >= 1e3 ? (n/1e3).toFixed(1).replace('.0','')+'K' : String(n); };
const safe = u => /^https?:\/\//i.test(u||'') ? u : '';
const tsd = t => { if (!t) return null; if (t.toDate) return t.toDate(); if (t.seconds) return new Date(t.seconds*1000); const d = new Date(t); return isNaN(d) ? null : d; };
const agoMs = ms => { if (!ms) return 'الآن'; const s = (Date.now()-ms)/1000;
  if (s < 60) return 'الآن'; if (s < 3600) return `منذ ${Math.floor(s/60)} دقيقة`; if (s < 86400) return `منذ ${Math.floor(s/3600)} ساعة`;
  if (s < 604800) return `منذ ${Math.floor(s/86400)} يوم`; return new Date(ms).toLocaleDateString('ar-EG',{year:'numeric',month:'short',day:'numeric'}); };
const ago = t => { const d = tsd(t); return `<span class="ago" data-ts="${d ? d.getTime() : ''}"></span>`; };
function tickAgo(){ document.querySelectorAll('.ago').forEach(e => { const v = agoMs(+e.dataset.ts || 0); if (e.textContent !== v) e.textContent = v; }); }
setInterval(tickAgo, 30000);
const fmt = t => esc(t).replace(/(https?:\/\/[^\s<]+)/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`).replace(/(^|\s)#([\w\u0600-\u06FF]+)/g, '$1<span class="tag">#$2</span>').replace(/(^|\s)@([\w\u0600-\u06FF.\-]+)/g, (m, p, h) => { const id = window.mnFind && window.mnFind(h); return id ? `${p}<a class="mn" href="${profHref(id)}">@${h}</a>` : m; });
const ytId = u => { const m = String(u||'').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/); return m ? m[1] : ''; };
const ytFrame = id => `<div class="vp" data-yt="${id}"></div>`;
/* ===== عرض المزيد: أي وصف أكثر من 3 كلمات يظهر أول 3 كلمات + «عرض المزيد» ===== */
const MZO = new Set();
const mzMore = (text, key) => {
  text = String(text == null ? '' : text);
  /* المعاينة كانت أول ٣ كلمات بس — بقت ٣ سطور تقريبًا، والقطع عند نهاية جملة لو فيه */
  const LIMIT = 165;
  if (text.length <= LIMIT) return fmt(text);
  let head = text.slice(0, LIMIT);
  const sent = head.match(/^[\s\S]*[.!?؟\n]/);
  if (sent && sent[0].trim().length >= 60) head = sent[0];
  else head = head.replace(/\s+\S*$/, '');
  const tail = text.slice(head.length);
  if (!tail.trim()) return fmt(text);
  const open = MZO.has(key);
  /* «عرض المزيد» في سطر لوحده بلون مميز، و«عرض أقل» تحت البوست المفتوح */
  return fmt(head)
    + `<span class="mz-rest"${open ? '' : ' hidden'}>${fmt(tail)}</span>`
    + (open ? '' : '<span class="mz-dots">…</span>')
    + `<button type="button" class="mz-more" data-mz-k="${esc(key)}">${open ? 'عرض أقل' : 'عرض المزيد'}</button>`; };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.mz-more'); if (!b) return; e.preventDefault(); e.stopPropagation();
  const par = b.parentElement, rest = par.querySelector(':scope > .mz-rest'), dots = par.querySelector(':scope > .mz-dots'); if (!rest) return; const open = rest.hidden;
  rest.hidden = !open; if (dots) dots.hidden = open; b.textContent = open ? 'عرض أقل' : 'عرض المزيد'; const k = b.dataset.mzK; if (k) { if (open) MZO.add(k); else MZO.delete(k); }
  const c = b.closest('.rl-tx,.lvtl'); if (c) c.classList.toggle(c.classList.contains('rl-tx') ? 'ex' : 'open', open); }, true);
const fk = s => String(s).replace(/[^\w-]/g, '_');
const postUrl = id => new URL(`${SELF}?id=${encodeURIComponent(id)}`, location.href).href;
let toastT;
function toast(t, type='success'){ const el = $('toast'); $('toastTx').textContent = t; el.className = 'toast show ' + type; $('toastIc').className = type==='error' ? 'fas fa-times-circle' : 'fas fa-check-circle'; clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2800); }

/* ============ 📦 الحالة ============ */
const S = {posts:[], feed:[], adP:[], myAdP:[], live:{}, orderAt:0, users:{}, uids:new Set(), soc:{}, cfg:{}, wal:0, stories:[], polls:[], lives:[], gifts:[], fol:{}, folLoaded:false, tab:"posts", q:"", comments:{}, reply:{}, open:new Set(), drafts:{}, cimg:{}, voice:{}, rec:null, editC:null, reqs:[], sending:new Set(),
  loaded:{posts:false, soc:false}, order:null, limit:20, unsub:{}, one:new URLSearchParams(location.search).get('id')};
const price = () => ({...DEF_PRICE, ...(S.cfg.prices||{})}), lim = () => ({...DEF_LIM, ...(S.cfg.limits||{})});
const P = id => S.posts.find(p => p.id === id);

/* ============ 🔊 الأصوات ============ */
let AC;
const SND = {like:[[784,.09],[1175,.15]], react:[[660,.08],[880,.08],[1320,.15]], comment:[[523,.09],[784,.16]], follow:[[880,.08],[1108,.14]]};
function snd(k){ if (localStorage.getItem('meezan_snd') === '0') return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); let t = AC.currentTime;
    (SND[k]||[]).forEach(([f,d]) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.2,t+.015); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+d+.03); t += d*.8; }); } catch(e){} }

/* ============ 🔊 مؤثرات البث والهدايا (مولَّدة بالكود — بدون ملفات) ============ */
const SFX = (() => {
  const on = () => localStorage.getItem('meezan_snd') !== '0';
  const ctx = () => { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; };
  const env = (g, t, a, d, pk) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); };
  const tone = (c, type, f1, f2, t, d, pk = .2) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t); if (f2 && f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, Math.min(.02, d/4), d, pk); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .05); };
  const noise = (c, t, d, f1, f2, q, pk = .25, type = 'bandpass') => { const n = Math.ceil(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random()*2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, Math.min(.06, d/3), d, pk); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + d + .05); };
  const lfoGain = (c, o, rate, depth, t, d) => { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = rate; lg.gain.value = depth; l.connect(lg); lg.connect(o); l.start(t); l.stop(t + d + .05); };
  const K = {
    lion(c, t){ const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(75, t); o.frequency.linearRampToValueAtTime(155, t + .3); o.frequency.exponentialRampToValueAtTime(52, t + 1.8);
      lp.type = 'lowpass'; lp.Q.value = 5; lp.frequency.setValueAtTime(450, t); lp.frequency.linearRampToValueAtTime(1500, t + .3); lp.frequency.exponentialRampToValueAtTime(280, t + 1.8);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.38, t + .1); g.gain.setValueAtTime(.38, t + .9); g.gain.exponentialRampToValueAtTime(.0001, t + 1.9);
      lfoGain(c, g.gain, 26, .14, t, 1.9); o.connect(lp); lp.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 2);
      noise(c, t, 1.6, 500, 140, .9, .22); },
    elephant(c, t){ const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(620, t + .35); o.frequency.exponentialRampToValueAtTime(380, t + 1.1);
      f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.4; env(g, t, .06, 1.2, .3); lfoGain(c, o.frequency, 18, 22, t, 1.2); o.connect(f); f.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 1.3); },
    eagle(c, t){ [0, .38].forEach(k => { tone(c, 'sawtooth', 2700, 1500, t + k, .32, .14); noise(c, t + k, .3, 4000, 2500, 3, .06); }); },
    rocket(c, t){ noise(c, t, 1.5, 180, 3200, .7, .35, 'lowpass'); tone(c, 'sawtooth', 90, 900, t, 1.4, .1); },
    car(c, t){ const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(55, t); o.frequency.exponentialRampToValueAtTime(210, t + .9); o.frequency.exponentialRampToValueAtTime(90, t + 1.3);
      f.type = 'lowpass'; f.frequency.value = 900; env(g, t, .08, 1.3, .22); lfoGain(c, o.frequency, 24, 12, t, 1.3); o.connect(f); f.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 1.4); },
    heart(c, t){ [0, .2].forEach(k => tone(c, 'sine', 110, 55, t + k, .18, .45)); [1046, 1568].forEach((f, i) => tone(c, 'sine', f, f, t + .45 + i*.1, .35, .12)); },
    crown(c, t){ [523, 659, 784, 1047].forEach((f, i) => tone(c, 'triangle', f, f, t + i*.1, .3, .17)); [523, 659, 784, 1047].forEach(f => tone(c, 'triangle', f, f, t + .46, .8, .1)); },
    gem(c, t){ [2093, 2637, 3136].forEach((f, i) => tone(c, 'sine', f, f, t + i*.07, .6, .1)); tone(c, 'sine', 1568, 1568, t, .8, .12); },
    gift(c, t, seed = 0){ const sh = [1, 1.122, 1.26, 1.335, 1.498, 1.682][seed % 6]; [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(c, 'triangle', f*sh, f*sh, t + i*.08, .28, .13)); },
    pop(c, t){ tone(c, 'sine', 620, 980, t, .09, .05); },
    ping(c, t){ tone(c, 'sine', 880, 880, t, .18, .1); tone(c, 'sine', 1320, 1320, t + .1, .28, .1); },
    end(c, t){ tone(c, 'sine', 660, 660, t, .22, .12); tone(c, 'sine', 440, 440, t + .18, .45, .12); }
  };
  const kind = (name, icon) => { const x = String((name||'') + ' ' + (icon||'')).toLowerCase().replace(/[أإآ]/g, 'ا');
    if (/اسد|ليث|🦁|🐯|lion/.test(x)) return 'lion'; if (/فيل|🐘|elephant/.test(x)) return 'elephant'; if (/نسر|صقر|عقاب|🦅|eagle|falcon/.test(x)) return 'eagle';
    if (/صاروخ|🚀|rocket/.test(x)) return 'rocket'; if (/سيار|🏎|🚗|🚘|car/.test(x)) return 'car'; if (/قلب|حب|❤|💖|💝|💗|heart|love/.test(x)) return 'heart';
    if (/تاج|ملك|👑|crown|king/.test(x)) return 'crown'; if (/الماس|ماس|💎|ذهب|💰|🪙|gem|diamond|gold/.test(x)) return 'gem'; return 'gift'; };
  const play = (k, seed = 0) => { if (!on() || !K[k]) return; try { const c = ctx(); K[k](c, c.currentTime + .02, seed); } catch(_){} };
  const hash = x => { let h = 0; String(x||'').split('').forEach(ch => h = (h*31 + ch.charCodeAt(0)) >>> 0); return h; };
  return { on, play, kind, gift: (name, icon, price) => { const gg = (S.gifts||[]).find(x => x.name === name); if (gg && gg.sound && on()){ try { new Audio(gg.sound).play().catch(() => {}); return 'custom'; } catch(_){} } let k = kind(name, icon); if (k === 'gift' && Number(price) >= 100) k = 'crown'; play(k, hash(name)); return k; } };
})();

/* ============ @ المنشن — المتابَعون فقط ============ */
const mnNorm = x => String(x||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
const mnHandle = id => { const u = S.users[id] || {}; return String(u.username || u.userName || uName(id)).trim().replace(/\s+/g,'_'); };
let mnIdx = null, mnN = -1;
window.mnFind = h => { const ids = Object.keys(S.users); if (!mnIdx || mnN !== ids.length){ mnIdx = new Map(); mnN = ids.length;
    ids.forEach(id => { const u = S.users[id]; [u.username, u.userName, uName(id)].filter(Boolean).forEach(x => mnIdx.set(mnNorm(String(x).trim().replace(/\s+/g,'_')), id)); }); }
  return mnIdx.get(mnNorm(h)); };
function mnNotify(text, ctx){ if (!text) return; const seen = new Set();
  (String(text).match(/(^|\s)@([\w\u0600-\u06FF.\-]+)/g)||[]).forEach(t => { const id = window.mnFind(t.trim().slice(1)); if (id && id !== uid && id !== ADMIN && !seen.has(id)){ seen.add(id); notify(id, 'إشارة جديدة', `${uName(uid)} أشار إليك ${ctx.where}`, {postId:ctx.postId}); } }); }
const mnBox = document.createElement('div'); mnBox.id = 'mnPick'; mnBox.hidden = true; document.body.appendChild(mnBox);
let mnEl = null, mnList = [], mnSel = 0;
const MN_RE = /(^|\s)@([^\s@]{0,30})$/;
const mnOk = el => !!el && (el.id === 'cText' || el.id === 'lvCi' || el.id === 'shTx' || (el.id||'').startsWith('ce-') || el.classList?.contains('c-input'));
const mnClose = () => { mnBox.hidden = true; mnEl = null; mnList = []; };
function mnRender(){ mnBox.innerHTML = mnList.length ? mnList.map((id,i) => `<div class="mi ${i===mnSel?'on':''}" data-id="${esc(id)}">${avatar(uAvatar(S.users[id]), uName(id), 'av34')}<span>${esc(uName(id))}</span><small>@${esc(mnHandle(id))}</small></div>`).join('') : '<div class="me">لا يوجد متابَعون مطابقون</div>'; }
function mnUpdate(el){ if (!mnOk(el)) return mnClose(); const pos = el.selectionStart ?? el.value.length, m = el.value.slice(0,pos).match(MN_RE); if (!m) return mnClose();
  const q = mnNorm(m[2]), fol = S.folLoaded ? Object.keys(S.fol) : Object.keys(following()).filter(k => following()[k]);
  mnList = fol.filter(id => id !== uid && id !== ADMIN && S.users[id] && (!q || mnNorm([uName(id), S.users[id].username, S.users[id].userName, S.users[id].fullName].join(' ')).includes(q))).slice(0,6);
  mnEl = el; mnSel = 0; mnRender(); mnBox.hidden = false;
  const r = el.getBoundingClientRect(), h = mnBox.offsetHeight || 200, below = innerHeight - r.bottom, left = Math.max(8, Math.min(r.left, innerWidth - mnBox.offsetWidth - 8));
  mnBox.style.left = left + 'px'; if (below >= h + 8 || r.top < h + 8){ mnBox.style.top = (r.bottom + 4) + 'px'; mnBox.style.bottom = 'auto'; } else { mnBox.style.bottom = (innerHeight - r.top + 4) + 'px'; mnBox.style.top = 'auto'; } }
function mnPick(id){ const el = mnEl; if (!el || !id) return; const pos = el.selectionStart ?? el.value.length, before = el.value.slice(0,pos), after = el.value.slice(pos), m = before.match(MN_RE); if (!m) return mnClose();
  const h = mnHandle(id), start = before.length - m[2].length - 1; el.value = before.slice(0,start) + '@' + h + ' ' + after; const np = start + h.length + 2;
  mnClose(); el.focus(); try { el.setSelectionRange(np,np); } catch(_){} el.dispatchEvent(new Event('input', {bubbles:true})); }
mnBox.addEventListener('pointerdown', e => { e.preventDefault(); const t = e.target.closest('.mi'); if (t) mnPick(t.dataset.id); });
document.addEventListener('input', e => mnUpdate(e.target));
document.addEventListener('focusout', () => setTimeout(() => { if (mnEl && document.activeElement !== mnEl) mnClose(); }, 120));
document.addEventListener('keydown', e => { if (mnBox.hidden || !mnEl) return;
  if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); mnClose(); }
  else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && mnList.length){ e.preventDefault(); e.stopImmediatePropagation(); mnSel = (mnSel + (e.key === 'ArrowDown' ? 1 : -1) + mnList.length) % mnList.length; mnRender(); }
  else if ((e.key === 'Enter' || e.key === 'Tab') && mnList.length){ e.preventDefault(); e.stopImmediatePropagation(); mnPick(mnList[mnSel]); } }, true);

/* ============ 👥 المستخدمون والمتابعة ============ */
const uName = id => { if (id === ADMIN) return ADMIN_NAME; const u = S.users[id] || (id === uid ? me : null);
  return u ? (u.fullName || u.name || u.displayName || u.username || (u.email||'').split('@')[0] || 'مستخدم') : 'مستخدم'; };
const uAvatar = u => u ? (u.avatarUrl || u.avatar || u.photoURL || u.photo || u.image || '') : '';
const isOff = o => !!o.isPlatform || o.authorId === ADMIN;
function authorOf(o){
  if (isOff(o)) return {id:ADMIN, name:ADMIN_NAME, avatar:LOGO, verified:true, official:true};
  const u = S.users[o.authorId];
  return {id:o.authorId, name:u ? uName(o.authorId) : (o.authorName||'مستخدم'), avatar:u ? uAvatar(u) : (o.authorAvatar||''), verified:!!S.soc[o.authorId]?.verified, creator:!!(u?.creator || S.soc[o.authorId]?.creator), official:false};
}
const avatar = (url, name, cls='av40', logo=false) => `<span class="av ${cls} ${logo?'logo':''}"><b>${esc((name||'م').trim().charAt(0))}</b>${url?`<img src="${esc(url)}" alt="" loading="lazy" onerror="this.style.display='none'">`:''}</span>`;
const badge = a => a.official ? `<span class="vb gold" title="حساب المنصة الموثّق"><i class="fas fa-circle-check"></i></span><span class="tag-off">المنصة</span>`
  : (a.verified ? `<span class="vb" title="حساب موثّق"><i class="fas fa-circle-check"></i></span>` : '') + (a.creator ? `<span class="cb" title="حساب كريتور"><i class="fas fa-star"></i>كريتور</span>` : '');
const profHref = id => id === uid ? OWN : `${PROFILE}?id=${encodeURIComponent(id)}`;
const nameLink = a => a.official ? esc(a.name) : `<a href="${profHref(a.id)}">${esc(a.name)}</a>`;
const avatarLink = (a, cls) => { const h = avatar(a.avatar, a.name, cls, a.official); return a.official ? h : `<a class="av-a" href="${profHref(a.id)}" aria-label="${esc(a.name)}">${h}</a>`; };
const following = () => S.soc[uid]?.following || {};
const isF = id => S.folLoaded ? !!S.fol[id] : !!following()[id];
const followersOf = id => id === ADMIN ? [...S.uids].filter(x => x !== ADMIN).length : Math.max(0, Number(S.soc[id]?.followersCount || 0) + Number(S.soc[id]?.followersAdj || 0));
const followBtn = (target, pid) => `<button class="fbtn ${isF(target)?'on':''}" data-a="follow" data-id="${esc(target)}" data-p="${pid}">${isF(target)?'<i class="fas fa-check"></i> متابَع':'<i class="fas fa-plus"></i> متابعة'}</button>`;
const banned = () => { const b = S.soc[uid]?.postBan; if (!b?.active) return null; const u = tsd(b.until); return u && u < new Date() ? null : b; };
const mediaType = p => (p.media && p.media[0]?.type) || 'text';
function rsum(p){ const r = p.reactions||{}, v = Object.values(r), by = {}; v.forEach(t => by[t] = (by[t]||0)+1);
  return {total:v.length, mine:r[uid]||null, top:Object.entries(by).sort((a,b) => b[1]-a[1]).slice(0,3).map(([t]) => RMAP[t]?.emoji||'👍')}; }
const goalDone = a => a.target>0 && ((a.goal==='views'&&(a.impressions||0)>=a.target)||(a.goal==='clicks'&&(a.clicks||0)>=a.target)||(a.goal==='followers'&&(a.follows||0)>=a.target));
const adOn = p => { const a = p.ad||{}, n = Date.now(); if (!a.active || goalDone(a)) return false;
  return (!a.start || n >= new Date(a.start)) && (!a.end || n <= new Date(a.end+'T23:59:59')) && (!(a.groups||[]).length || a.groups.includes(me.grade||S.users[uid]?.grade||'')); };

/* ============ 💾 كاش المتصفح (IndexedDB) ============ */
const IDB = (() => { let p;
  const open = () => p || (p = new Promise((res,rej) => { try { const r = indexedDB.open('meezan_posts_cache',1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('media'); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch(e){ rej(e); } }).catch(() => null));
  return {
    get:(st,k) => open().then(d => d ? new Promise(res => { try { const q = d.transaction(st).objectStore(st).get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); } catch(e){ res(undefined); } }) : undefined),
    set:(st,k,v) => open().then(d => { if (d) try { d.transaction(st,'readwrite').objectStore(st).put(v,k); } catch(e){} }),
    prune:(st,maxAge) => open().then(d => { if (!d) return; try { const os = d.transaction(st,'readwrite').objectStore(st), lim = Date.now()-maxAge; os.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if ((c.value?.t||0) < lim) c.delete(); c.continue(); }; } catch(e){} }) };
})();
setTimeout(() => IDB.prune('media', 30*864e5), 15000);

/* ============ 📤 وسائط Base64 داخل مستندات Firestore ============ */
const CH = 800000, mediaCache = new Map();
const b2d = b => new Promise((r,j) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = j; f.readAsDataURL(b); });
function shrink(file){ return new Promise((res,rej) => { const im = new Image(), u = URL.createObjectURL(file); im.onload = () => { const k = Math.min(1, 1280/Math.max(im.width,im.height)), c = document.createElement('canvas'); c.width = im.width*k; c.height = im.height*k; c.getContext('2d').drawImage(im,0,0,c.width,c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg',.78)); }; im.onerror = () => rej(new Error('img')); im.src = u; }); }
async function saveMedia(d, onp){ const id = 'm'+Date.now()+Math.random().toString(36).slice(2,7), parts = []; for (let i=0;i<d.length;i+=CH) parts.push(d.slice(i,i+CH));
  const groups = []; for (let i=0;i<parts.length;i+=3) groups.push(parts.slice(i,i+3).map((p,j) => [i+j,p])); let done = 0, next = 0;
  const worker = async () => { while (next < groups.length){ const g = groups[next++], b = writeBatch(db); g.forEach(([i,p]) => b.set(doc(db,'post_media',`${id}_${i}`),{data:p,i,mid:id,createdAt:serverTimestamp()})); await b.commit(); done += g.length; onp && onp(done/parts.length); } };
  await Promise.all(Array.from({length:Math.min(4,groups.length)}, worker)); return `fsm:${id}:${parts.length}`; }
const delFiles = ms => (ms||[]).forEach(m => { const a = String(m.url||'').split(':'); if (a[0]==='fsm') for (let i=0;i<(+a[2]||1);i++) deleteDoc(doc(db,'post_media',`${a[1]}_${i}`)).catch(() => {}); });
const mem = new Map();
const mLoad = ptr => { if (mediaCache.has(ptr)) return mediaCache.get(ptr);
  const r = (async () => {
    const hit = await IDB.get('media', 'm:'+ptr);
    if (hit && (hit.b || hit.d)){ const u = hit.b ? URL.createObjectURL(hit.b) : hit.d; mem.set(ptr,u); return u; }
    const a = ptr.split(':'), m = ptr.startsWith('fsm:');
    const parts = await Promise.all(Array.from({length:+(m?a[2]:a[4])||1}, (_,i) => getDoc(m ? doc(db,'post_media',`${a[1]}_${i}`) : doc(db,a[1],`avatar_${a[2]}_${a[3]}_${i}`)).then(x => x.exists() ? x.data().data : null)));
    if (parts.some(x => x == null)) return '';
    const d = parts.join(''); let blob = null; try { blob = await (await fetch(d)).blob(); } catch(e){}
    IDB.set('media','m:'+ptr, blob ? {b:blob, t:Date.now()} : {d, t:Date.now()});
    const u = blob ? URL.createObjectURL(blob) : d; mem.set(ptr,u); return u;
  })().catch(() => '').then(u => { if (!u) mediaCache.delete(ptr); return u; });
  mediaCache.set(ptr,r); return r; };
function fixM(el){ const s = el.getAttribute('src')||''; if (!/^fs(m|av):/.test(s) || el._b === s) return; el._b = s; el.removeAttribute('onerror'); el.removeAttribute('src');
  const u = mem.get(s); if (u){ el.src = u; el.style.display = ''; return; }
  mLoad(s).then(d => { if (d){ el.src = d; el.style.display = ''; } }); }
const MSEL = 'img[src^="fsm:"],img[src^="fsav:"],video[src^="fsm:"],audio[src^="fsm:"]';
new MutationObserver(ms => ms.forEach(m => { if (m.type==='attributes'){ if (/^(IMG|VIDEO|AUDIO)$/.test(m.target.tagName)) fixM(m.target); return; }
  m.addedNodes.forEach(n => { if (n.nodeType!==1) return; if (/^(IMG|VIDEO|AUDIO)$/.test(n.tagName)) fixM(n); else n.querySelectorAll?.(MSEL).forEach(fixM); }); })).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});

/* ============ 🔔 الإشعارات (نفس منظومة صفحة الإشعارات) ============ */
async function notify(to, title, body, {postId=null, url=null}={}){ if (!to || to === uid || to === ADMIN) return;
  const id = 'notif_'+Date.now()+'_'+Math.random().toString(36).slice(2,7), now = new Date().toISOString(), link = url || (postId ? `${SELF}?id=${postId}` : '');
  try { await setDoc(doc(db,'notifications',id),{id,title,body,type:link?'page':'none',url:link,kind:'posts',mediaType:link?'page':'none',senderId:uid,senderName:uName(uid),createdAt:now,target:'custom',targetLabel:'المنشورات',recipients:[to]});
    await enqueueNotification(db, to, id);
    fetch('https://vercel-server-nine-tau.vercel.app/api/send',{method:'POST',headers:{'Content-Type':'application/json','x-admin-key':'Meezan2026Secret'},body:JSON.stringify({notifId:id,resend:false})}).catch(() => {}); } catch(e){ console.error('notify failed', e); } }

/* ============ 💰 المحفظة ============ */
async function debit(amt, label, source, extra={}){ const w = doc(db,'wallets',uid), tr = doc(db,'wallet_transactions','tx_'+Date.now()+'_'+Math.random().toString(36).slice(2,7));
  await runTransaction(db, async tx => { const s = await tx.get(w), bal = s.exists() ? Number(s.data().balance||0) : 0, nb = Math.round((bal-amt)*100)/100; if (nb < 0) throw new Error(`رصيدك (${bal}) لا يكفي`);
    const now = new Date().toISOString(), rl = s.exists() && s.data().role || role;
    tx.set(w,{userId:uid,userName:uName(uid),role:rl,balance:nb,updatedAt:now},{merge:true});
    tx.set(tr,{userId:uid,userName:uName(uid),role:rl,type:'debit',amount:amt,balanceAfter:nb,label,note:'',source,by:uName(uid),createdAt:now,...extra}); }); }
async function credit(amt, label, source){ const w = doc(db,'wallets',uid), tr = doc(db,'wallet_transactions','tx_'+Date.now()+'_'+Math.random().toString(36).slice(2,7));
  await runTransaction(db, async tx => { const s = await tx.get(w), bal = s.exists() ? Number(s.data().balance||0) : 0, nb = Math.round((bal+amt)*100)/100, now = new Date().toISOString(), rl = s.exists() && s.data().role || role;
    tx.set(w,{userId:uid,userName:uName(uid),role:rl,balance:nb,updatedAt:now},{merge:true});
    tx.set(tr,{userId:uid,userName:uName(uid),role:rl,type:'credit',amount:amt,balanceAfter:nb,label,note:'',source,by:uName(uid),createdAt:now}); }); }

/* ============ 🧠 تتبّع الاهتمامات وترتيب الخلاصة (نفس خوارزمية الأدمن) ============ */
const W = {view:1, react:3, comment:5, share:6}; const pend = {ints:{}, types:{}, auth:{}, dirty:false};
function track(p, kind='view'){ if (!uid || !p) return; const w = W[kind]||1, c = p.category||'general', t = mediaType(p), a = fk(p.authorId||'');
  pend.ints[c] = (pend.ints[c]||0)+w; pend.types[t] = (pend.types[t]||0)+w; if (a && p.authorId !== uid) pend.auth[a] = (pend.auth[a]||0)+w; pend.dirty = true; }
async function flush(){ if (!pend.dirty || !uid) return; const i = {}, t = {}, a = {}; Object.entries(pend.ints).forEach(([k,v]) => i[k] = increment(v)); Object.entries(pend.types).forEach(([k,v]) => t[k] = increment(v)); Object.entries(pend.auth).forEach(([k,v]) => a[k] = increment(v));
  pend.ints = {}; pend.types = {}; pend.auth = {}; pend.dirty = false; try { await setDoc(doc(db,'user_social',uid),{interests:i,interestTypes:t,authorInterests:a},{merge:true}); } catch(e){} }
setInterval(flush, 20000); addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

/* المنشورات التي شاهدها المستخدم فعلاً (تنزل للأسفل في الخلاصة التالية) */
const seenMap = (() => { try { return JSON.parse(localStorage.getItem('meezan_seen')||'{}') || {}; } catch(e){ return {}; } })();
function markSeen(id){ seenMap[id] = Date.now(); const ks = Object.keys(seenMap); if (ks.length > 600) ks.sort((a,b) => seenMap[a]-seenMap[b]).slice(0, ks.length-500).forEach(k => delete seenMap[k]); try { localStorage.setItem('meezan_seen', JSON.stringify(seenMap)); } catch(e){} }

/* ترتيب الخلاصة (مثل فيسبوك): المتابَعون ← الأكثر مشاهدة/تفاعلاً ← الاهتمامات ← الأحدث، وغير المشاهَد قبل المشاهَد، مع لمسة عشوائية تتغير مع كل تحديث */
const ALGO_DEF = {wAge:40, halfLife:48, wEng:8, wReact:1, wComment:2, wShare:3, wInt:60, wType:18, wMine:12, wPin:15, wGroup:20, wNew:15, newHours:2, repPenalty:25, repHide:5, divMax:2, adEvery:5};
const algoCfg = () => ({...ALGO_DEF, ...(S.cfg.algo||{})});
const myGrade = () => me.grade || S.users[uid]?.grade || '';
function rankIds(posts){ const A = algoCfg(), g = myGrade(), u = S.soc[uid]||{}, ints = u.interests||{}, types = u.interestTypes||{}, auth = u.authorInterests||{}, fol = u.following||{};
  const tot = Object.values(ints).reduce((a,b) => a+b,0)||1, ttot = Object.values(types).reduce((a,b) => a+b,0)||1, amax = Math.max(1, ...Object.values(auth).map(Number)), now = Date.now();
  const sc = posts.map(p => { const age = (now-(tsd(p.createdAt)?.getTime()||now))/36e5, a = p.authorId, eng = A.wReact*Object.keys(p.reactions||{}).length + A.wComment*(p.commentsCount||0) + A.wShare*(p.sharesCount||0);
    let s = A.wAge*Math.exp(-age/A.halfLife) + A.wEng*Math.log1p(eng) + A.wInt*((ints[p.category||'general']||0)/tot) + A.wType*((types[mediaType(p)]||0)/ttot)   // نفس معادلة الأدمن
      + (isOff(p)?A.wMine:0) + (p.pinned?A.wPin:0) + ((g && (p.groups||[]).includes(g))?A.wGroup:0) + (age < A.newHours?A.wNew:0);
    if (!isOff(p) && fol[a]) s += 25; s += 12 * Math.min(1, (Number(auth[fk(a||'')])||0) / amax);   // لمسة شخصية: من أتابعهم ومن أتفاعل معهم
    if (a === uid && age < 1) s += 20;
    if (seenMap[p.id] && now - seenMap[p.id] < 3*864e5) s -= 45;         // شاهدته من قبل
    s += Math.random() * 20;                                             // تنويع عند كل تحديث
    return {p, s}; }).sort((x,y) => y.s - x.s).map(x => x.p);
  const out = []; while (sc.length){ const last = out[out.length-1], run = out.slice(-A.divMax), blk = A.divMax > 0 && run.length === A.divMax && run.every(x => (x.category||'general') === (run[0].category||'general'));
    const i = sc.findIndex(p => p.authorId !== last?.authorId && (!blk || (p.category||'general') !== (run[0].category||'general'))); out.push(sc.splice(i < 0 ? 0 : i, 1)[0]); }
  return out.map(p => p.id); }

/* ============ 🪟 النوافذ ============ */
let modals = [];
function openModal(html, {wide=false, bare=false, onClose}={}){
  const ov = document.createElement('div'); ov.className = 'modal-ov';
  ov.innerHTML = `<div class="modal ${wide?'wide':''} ${bare?'lbx':''}" role="dialog">${html}</div>`;
  ov.addEventListener('mousedown', e => { if (e.target === ov) ov._close(); });
  ov._close = () => { ov.classList.remove('show'); setTimeout(() => ov.remove(), 220); modals = modals.filter(m => m !== ov); if (!modals.length) document.body.style.overflow = ''; onClose && onClose(); };
  document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('show')); document.body.style.overflow = 'hidden'; modals.push(ov); return ov;
}
const mh = (t, ic='') => `<div class="mh"><h3>${ic?`<i class="fas ${ic}" style="color:var(--gold-ink,var(--gold));margin-left:8px"></i>`:''}${t}</h3><button class="ic" data-a="closeModal"><i class="fas fa-xmark"></i></button></div>`;
function dialog({title, body='', confirm='تأكيد', cancel='إلغاء', danger=false, input=null, value=''}){
  return new Promise(res => { let done = false;
    const ov = openModal(`${mh(title)}<div class="mb"><p class="dl-p">${body}</p>${input!==null?`<textarea class="inp" id="dlIn" rows="3" placeholder="${esc(input)}">${esc(value)}</textarea>`:''}</div><div class="mf"><button class="btn ghost" data-dl="0">${cancel}</button><button class="btn ${danger?'danger':'primary'}" data-dl="1">${confirm}</button></div>`, {onClose:() => { if (!done){ done = true; res(null); } }});
    ov.querySelectorAll('[data-dl]').forEach(b => b.onclick = () => { if (done) return; done = true; res(b.dataset.dl==='1' ? (input!==null ? ov.querySelector('#dlIn').value.trim() : true) : null); ov._close(); }); }); }

/* ============ 🖼️ عرض المنشور (نفس شكل الأدمن) ============ */
function mediaHtml(p){
  const m = p.media||[], imgs = m.filter(x => x.type==='image'), vids = m.filter(x => x.type==='video'), auds = m.filter(x => x.type==='audio'); let h = '';
  if (imgs.length){ const n = Math.min(imgs.length,5);
    h += `<div class="grid g${n}">${imgs.slice(0,5).map((x,i) => `<div class="gi" data-a="lightbox" data-url="${esc(x.url)}"><img loading="lazy" src="${esc(x.url)}" alt="">${x.aud?`<button class="gi-snd" data-a="imgSnd" data-aud="${esc(x.aud)}" title="تشغيل الصوت" type="button"><i class="fas fa-music"></i></button>`:''}${i===4&&imgs.length>5?`<div class="more">+${imgs.length-5}</div>`:''}</div>`).join('')}</div>`; }
  vids.forEach(v => h += `<div class="vp" data-src="${esc(v.url)}"${v.aud?` data-aud="${esc(v.aud)}"`:''}${v.mute?' data-mute="1"':''}></div>`);
  m.filter(x => x.type==='link').forEach(l => h += l.live ? `<button class="xl-th" data-pv="1" data-a="extLive" data-id="x_${p.id}" data-url="${esc(l.url)}" data-title="${esc((p.text||'').slice(0,80))}"><span class="bd"><i class="fas fa-circle"></i>بث مباشر</span><span class="pl"><i class="fas fa-play"></i></span><span class="tt">${esc((p.text||'بث مباشر').split('\n')[0].slice(0,80))}</span></button>` : ytId(l.url) ? ytFrame(ytId(l.url)) : `<div class="vp" data-link="${esc(l.url)}"></div>`);
  auds.forEach(a => h += `<div class="aud"><i class="fas fa-microphone-lines"></i><audio controls preload="none" src="${esc(a.url)}"></audio></div>`);
  return h; }
function sharedHtml(p){ const s = p.sharedPost; if (!s) return '';
  return `<a class="shared" href="${s.id?SELF+'?id='+encodeURIComponent(s.id):'#'}">${s.thumb?`<img src="${esc(s.thumb)}" alt="" loading="lazy">`:''}<div class="sh-b"><div class="sh-n">${esc(s.authorName||'')}</div>${s.text?`<div>${mzMore(String(s.text).slice(0,280), 's:'+p.id)}</div>`:''}</div></a>`; }
const GN = {views:['مشاهدة','impressions'], clicks:['نقرة','clicks'], followers:['متابع','follows']};
function adInfo(p){ const a = p.ad||{}, g = GN[a.goal]||GN.views, done = Number(a[g[1]]||0), tgt = Number(a.target||0), pct = tgt>0 ? Math.min(100,Math.round(done/tgt*100)) : 0, n = Date.now();
  let st = 'نشط', cls = 'g';
  if (goalDone(a)){ st = 'اكتمل الهدف'; cls = 'o'; } else if (a.end && n > new Date(a.end+'T23:59:59')){ st = 'انتهت المدة'; cls = 'r'; } else if (!a.active){ st = 'بانتظار موافقة الإدارة'; cls = 'y'; } else if (a.start && n < new Date(a.start)){ st = 'مجدول'; cls = 'y'; }
  return {a, noun:g[0], done, tgt, pct, st, cls}; }
const adOwnHtml = p => { const i = adInfo(p); return `<div class="ad-own"><div class="r"><span><i class="fas fa-rectangle-ad" style="color:var(--gold-ink,var(--gold));margin-left:6px"></i>إعلانك الممول</span><span class="tg ${i.cls}">${i.st}</span></div><div class="bar"><i style="width:${i.pct}%"></i></div><div class="m"><span><bdi>${ar(i.done)}</bdi> من <bdi>${ar(i.tgt)}</bdi> ${i.noun} (${i.pct}%)</span><span>الميزانية: <bdi>${ar(i.a.paid||i.a.budget||0)}</bdi> ج.م</span>${i.a.end?`<span>ينتهي: ${esc(i.a.end)}</span>`:''}</div></div>`; };
function myAdsModal(){
  const list = (S.one ? [] : S.posts).concat(S.myAdP).filter(p => p.isAd && p.authorId === uid), seenI = new Set(), mine = list.filter(p => !seenI.has(p.id) && seenI.add(p.id)).sort((a,b) => (tsd(b.createdAt)||0) - (tsd(a.createdAt)||0));
  openModal(`${mh('إعلاناتي','fa-rectangle-ad')}<div class="mb">${mine.length ? mine.map(p => { const i = adInfo(p); return `<div class="adrow"><div class="t">${esc((p.text||'منشور بدون نص').slice(0,70))}</div><div class="r" style="display:flex;justify-content:space-between;align-items:center"><span class="tg ${i.cls}">${i.st}</span><span style="font-size:12.5px;font-weight:800"><bdi>${ar(i.a.paid||i.a.budget||0)}</bdi> ج.م</span></div><div class="bar"><i style="width:${i.pct}%"></i></div><div class="m"><span><bdi>${ar(i.done)}</bdi> من <bdi>${ar(i.tgt)}</bdi> ${i.noun}</span><a class="btn xs" href="${SELF}?id=${encodeURIComponent(p.id)}"><i class="fas fa-eye"></i> عرض المنشور</a></div></div>`; }).join('') : emptyBox('fa-rectangle-ad','لا توجد إعلانات بعد','من قائمة ⋯ على أي منشور لك اختر «ترويج كإعلان ممول»')}</div>`, {wide:true}); }
function statusBar(p){ const st = p.status||'published';
  if (st==='pending') return `<div class="st-bar y"><i class="fas fa-hourglass-half"></i> بانتظار موافقة الإدارة</div>`;
  if (st==='hidden') return `<div class="st-bar"><i class="fas fa-eye-slash"></i> منشور مخفي من الإدارة</div>`;
  if (st==='rejected') return `<div class="st-bar r"><i class="fas fa-ban"></i> مرفوض${p.rejectReason?` — ${esc(p.rejectReason)}`:''}</div>`;
  return ''; }

/* ============ ⭐ صفحة الكريتور ============ */
/* الأرقام كلها من حقول موجودة أصلاً في مستندات المنشورات — مفيش أي كتابة على مشاهدة ولا فتح.
   القراءة بتحصل مرة واحدة بس لما الصفحة تتفتح، مش مع الفيد. */
const creatorCfg = () => (S.cfg && S.cfg.creator) || {};
/* جمع عربي صح: ١ مفرد، ٢ مثنى، ٣-١٠ جمع، ١١+ مفرد */
const plu = (n, one, two, few, many) => { const k = Math.abs(Number(n) || 0); if (k === 1) return one; if (k === 2) return two; const m = k % 100; if (m >= 3 && m <= 10) return few; return many; };
function creatorStats(list){
  const ps = (list||[]).filter(p => !p.isAd && (p.status||'published') === 'published');
  const num = v => Number(v) || 0;
  const likesOf = p => Object.keys(p.reactions || {}).length;
  const out = {posts: ps.length, likes: 0, comments: 0, gifts: 0, giftsMoney: 0, shares: 0, best: null, bestLikes: 0};
  ps.forEach(p => {
    const l = likesOf(p); out.likes += l; out.comments += num(p.commentsCount); out.shares += num(p.sharesCount);
    out.gifts += num(p.giftsCount); out.giftsMoney += num(p.giftsTotal);
    if (l > out.bestLikes){ out.bestLikes = l; out.best = p; }
  });
  out.giftsMoney = Math.round(out.giftsMoney * 100) / 100;
  return out;
}
function creatorReady(st, cfg){
  const need = {posts: Number(cfg.minPosts) || 0, likes: Number(cfg.minLikes) || 0, gifts: Number(cfg.minGifts) || 0};
  const has = {posts: st.posts, likes: st.likes, gifts: st.gifts};
  const ok = need.posts <= has.posts && need.likes <= has.likes && need.gifts <= has.gifts;
  return {ok, need, has};
}
async function creatorPage(target){
  const id = target || uid;
  if (!id) return toast('سجّل الدخول الأول','error');
  const a = authorOf({authorId:id}), own = id === uid, cfg = creatorCfg();
  const ov = openModal(`${mh(own ? 'صفحة الكريتور بتاعتك' : `صفحة الكريتور — ${a.name}`,'fa-star')}<div class="mb" id="crBody">
      <div class="cm-loading"><i class="fas fa-spinner fa-spin"></i> جارٍ حساب أرقامك…</div></div>
      <div class="mf"><button class="btn ghost" data-a="closeModal">إغلاق</button></div>`, {});
  const body = ov.querySelector('#crBody');
  let ps = [];
  try { const sn = await getDocs(query(collection(db,'posts'), where('authorId','==',id), limit(50))); ps = sn.docs.map(d => ({id:d.id, ...d.data({serverTimestamps:'estimate'})})); }
  catch(e){ body.innerHTML = '<p class="dl-p">تعذّر تحميل الأرقام — جرّب تاني.</p>'; return; }
  const st = creatorStats(ps), rd = creatorReady(st, cfg), isCr = !!a.creator;
  const box = (ic, v, t) => `<div class="cr-b"><i class="fas ${ic}"></i><b><bdi>${ar(v)}</bdi></b><span>${t}</span></div>`;
  const lbl = (v, one, two, few, many) => plu(v, one, two, few, many);
  const bar = (label, has, need) => { if (!need) return ''; const pc = Math.min(100, Math.round(has / need * 100));
    return `<div class="cr-p"><div class="cr-pl"><span>${label}</span><b><bdi>${ar(has)}</bdi> / <bdi>${ar(need)}</bdi></b></div><div class="cr-pb"><i style="width:${pc}%"></i></div></div>`; };
  const best = st.best ? `<div class="cr-best"><div class="cr-bt"><i class="fas fa-crown"></i> أفضل منشور</div>
      <div class="cr-bx">${esc(String(st.best.text||'').slice(0,140) || 'منشور بوسائط')}</div>
      <div class="cr-bm"><span><i class="fas fa-thumbs-up"></i> <bdi>${ar(st.bestLikes)}</bdi></span><span><i class="fas fa-comment"></i> <bdi>${ar(Number(st.best.commentsCount)||0)}</bdi></span><button class="btn xs" data-a="openPost" data-id="${esc(st.best.id)}">افتح المنشور</button></div></div>` : '';
  body.innerHTML = `
    <div class="cr-head">${avatar(a.avatar, a.name, 'av48')}<div><b>${esc(a.name)}${badge(a)}</b><small>${isCr ? 'حساب كريتور' : (rd.ok ? 'وصلت لشروط الكريتور' : 'لسه بتبدأ')}</small></div></div>
    <div class="cr-grid">${box('fa-newspaper', st.posts, lbl(st.posts,'منشور واحد','منشورين','منشورات','منشور'))}${box('fa-thumbs-up', st.likes, lbl(st.likes,'إعجاب واحد','إعجابين','إعجابات','إعجاب'))}${box('fa-comment', st.comments, lbl(st.comments,'تعليق واحد','تعليقين','تعليقات','تعليق'))}${box('fa-gift', st.gifts, lbl(st.gifts,'هدية واحدة','هديتين','هدايا','هدية'))}${box('fa-share', st.shares, lbl(st.shares,'مشاركة واحدة','مشاركتين','مشاركات','مشاركة'))}${box('fa-coins', st.giftsMoney, 'قيمة الهدايا')}</div>
    ${(cfg.minPosts||cfg.minLikes||cfg.minGifts) ? `<div class="cr-prog"><div class="cr-pt"><i class="fas fa-bullseye"></i> شروط شارة الكريتور</div>
      ${bar('المنشورات', rd.has.posts, rd.need.posts)}${bar('الإعجابات', rd.has.likes, rd.need.likes)}${bar('الهدايا', rd.has.gifts, rd.need.gifts)}
      <small>${rd.ok ? 'وصلت لكل الشروط — الشارة بتتفعّل من الإدارة.' : 'لسه محتاج تكمّل الشروط اللي فوق.'}</small></div>` : ''}
    ${best}
    <p class="dl-p" style="margin-top:10px">الأرقام محسوبة من آخر <bdi>${ar(ps.length)}</bdi> ${plu(ps.length,'منشور','منشورين','منشورات','منشور')} ليك${ps.length>=50?' (الحد الأقصى للتحميل)':''}. المشاهدات مش محسوبة لأن مفيش عدّاد مشاهدة في المنصة — ومش هنضيف واحد بيكتب مع كل فتح.</p>`;
}
function blockedModal(){
  const m = blkMap(), ids = Object.keys(m).filter(k => m[k]);
  const rows = ids.length ? ids.map(id => `<div data-brow="1" style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)">${avatar(uAvatar(S.users[id]||{}),uName(id),'av34')}<b style="flex:1;font-size:14px;color:var(--text-main)">${esc(uName(id))}</b><button class="btn xs" data-a="unblock" data-id="${esc(id)}"><i class="fas fa-rotate-left"></i> إلغاء الحظر</button></div>`).join('')
    : '<p class="dl-p">مفيش حد محظور. لو حظرت حد، مش هتشوف منشوراته ولا تعليقاته.</p>';
  openModal(`${mh('المحظورين','fa-ban')}<div class="mb">${rows}</div><div class="mf"><button class="btn ghost" data-a="closeModal">إغلاق</button></div>`, {});
}
const giftBtn = (p, id) => { const a = authorOf(p); if (p.isAd || a.official || !p.authorId || p.authorId === uid) return '';
  return `<button class="act" data-a="pgift" data-id="${id}" style="color:var(--gold-ink,var(--gold))"><i class="fas fa-gift"></i>هدية</button>`; };
const giftStat = p => { const n = Number(p.giftsCount) || 0; if (!(n > 0)) return ''; const t = Number(p.giftsTotal) || 0;
  return `<span class="gstat"><i class="fas fa-gift"></i><bdi>${ar(n)}</bdi> هدية${t > 0 ? ` <span class="dot">•</span> <bdi>${ar(r2(t))}</bdi> ج.م` : ''}</span>`; };
function card(p){
  const id = p.id, a = authorOf(p), off = a.official, own = !off && p.authorId === uid, rs = rsum(p), st = p.status||'published', open = S.open.has(id);
  const hasMedia = (p.media||[]).length > 0, bg = (!hasMedia && p.bg && !p.sharedPost && (p.text||'').length < 140) ? p.bg : '', cat = CMAP[p.category], canF = !off && !own, fol = followersOf(a.id);
  const menu = [['copy','fa-link','نسخ رابط المنشور'], (p.media||[]).some(dlOk) ? ['download','fa-download','تحميل'] : null, own&&!p.isAd ? ['edit','fa-pen','تعديل المنشور'] : null, own&&!p.isAd ? ['myCreator','fa-star','صفحة الكريتور'] : null, own&&!p.isAd&&st==='published' ? ['boost','fa-rectangle-ad','ترويج كإعلان ممول'] : null, (!off&&!own&&p.authorId) ? ['pgift','fa-gift','إرسال هدية'] : null, (!off&&!own&&p.authorId&&!isBlocked(p.authorId)) ? ['block','fa-ban','حظر هذا المستخدم'] : null, (!off&&!own&&p.authorId&&isBlocked(p.authorId)) ? ['unblock','fa-ban','إلغاء حظر هذا المستخدم'] : null, (!off&&!own) ? ['report','fa-flag','إبلاغ عن المنشور'] : null]
    .filter(Boolean).map(([k,ic,t]) => `<button data-a="${k}" data-id="${id}"><i class="fas ${ic}"></i>${t}</button>`).join('') + (own ? `<button class="d" data-a="del" data-id="${id}"><i class="fas fa-trash"></i>حذف المنشور</button>` : '');
  const ad = p.ad||{}, adFollow = p.isAd && ad.goal==='followers' && canF;
  return `<article class="post ${off?'official':''} ${p.isAd?'ad':''}" data-post="${id}">
    ${off?`<div class="off-bar"><i class="fas fa-shield-halved"></i> منشور رسمي من المنصة</div>`:''}
    ${p.pinned?`<div class="pin-bar"><i class="fas fa-thumbtack"></i> منشور مثبّت</div>`:''}
    ${st!=='published'?statusBar(p):''}
    <header class="p-head">${avatarLink(a,'av48')}
      <div class="p-meta"><div class="p-name">${nameLink(a)}${badge(a)}${canF?followBtn(a.id,id):''}</div>
        <div class="p-sub">${p.isAd?`<span class="spons">ممول</span><span class="dot">•</span><span>${esc(ad.sponsor||a.name)}</span>`:`<span>${ago(p.createdAt)}</span>`}<span class="dot">•</span><span><i class="fas fa-user-group"></i> <bdi>${compact(fol)}</bdi> متابع</span>
          ${cat&&cat.id!=='general'?`<span class="dot">•</span><span><i class="fas ${cat.icon}"></i> ${cat.name}</span>`:''}<span class="dot">•</span><i class="fas fa-earth-africa" title="عام"></i>${p.edited?`<span>· تم التعديل${p.editedByAdmin?' بواسطة الإدارة':''}</span>`:''}</div></div>
      <div class="menu-wrap"><button class="ic" data-a="menu"><i class="fas fa-ellipsis"></i></button><div class="menu">${menu}</div></div>
    </header>
    ${p.text?`<div class="p-text ${bg?'bgd':''}" ${bg?`style="background:${esc(bg)}"`:''}>${bg ? fmt(p.text) : mzMore(p.text, 'p:'+id)}</div>`:''}
    ${sharedHtml(p)}${mediaHtml(p)}
    ${own&&p.isAd?adOwnHtml(p):''}
    ${p.isAd&&ad.ctaUrl&&ad.goal!=='followers'?`<div class="ad-cta"><div class="u"><b>${esc(ad.sponsor||a.name)}</b>${esc(ad.ctaUrl.replace(/^https?:\/\//,'').slice(0,50))}</div><a class="btn xs gold" data-a="cta" data-id="${id}" href="${esc(safe(ad.ctaUrl))}" target="_blank" rel="noopener noreferrer">${esc(ad.ctaLabel||'اعرف المزيد')}</a></div>`:''}
    ${adFollow?`<div class="ad-cta"><div class="u"><b>${esc(ad.sponsor||a.name)}</b>تابع الحساب ليصلك كل جديد</div><button class="btn xs gold" data-a="follow" data-id="${esc(a.id)}" data-p="${id}">${isF(a.id)?'<i class="fas fa-check"></i> متابَع':'<i class="fas fa-plus"></i> متابعة'}</button></div>`:''}
    <div class="stats">
      <button data-a="rxList" data-id="${id}">${rs.total?`<span class="emo">${rs.top.map(e => `<span>${e}</span>`).join('')}</span><bdi>${ar(rs.total)}</bdi>`:'<span style="opacity:.6">كن أول من يتفاعل</span>'}</button>
      <div style="display:flex;gap:12px;align-items:center">${giftStat(p)}<button data-a="toggleComments" data-id="${id}"><bdi>${ar(p.commentsCount||0)}</bdi> تعليق</button><span><bdi>${ar(p.sharesCount||0)}</bdi> مشاركة</span></div>
    </div>
    <div class="acts">
      <div class="react-wrap"><div class="picker">${REACTIONS.map(r => `<button data-a="react" data-id="${id}" data-t="${r.id}" title="${r.label}">${r.emoji}</button>`).join('')}</div>
        <button class="act ${rs.mine?'on':''}" data-a="like" data-id="${id}">${rs.mine?`<span style="font-size:18px">${RMAP[rs.mine]?.emoji||'👍'}</span>${RMAP[rs.mine]?.label||'أعجبني'}`:'<i class="far fa-thumbs-up"></i>أعجبني'}</button></div>
      <button class="act ${open?'on':''}" data-a="toggleComments" data-id="${id}"><i class="far fa-comment"></i>تعليق</button>
      <button class="act" data-a="share" data-id="${id}"><i class="fas fa-share"></i>مشاركة</button>
      ${giftBtn(p, id)}
    </div>
    ${open?commentsBlock(p):''}
  </article>`;
}
const pgRows = p => { const real = (S.cgifts[p.id]||[]).filter(x => !x.cid), tmp = (S.pgtmp[p.id]||[]);
  return real.concat(tmp).sort((x,y) => (tms(x.createdAt)||Date.now()) - (tms(y.createdAt)||Date.now())); };
const giftRow = x => { const a = authorOf({authorId:x.from}), to = authorOf({authorId:x.to});
  return `<div class="cm" data-d="0">${avatarLink(a,'av34')}<div class="cm-body"><div class="cm-bub" style="background:linear-gradient(135deg,rgba(201,169,97,.28),rgba(201,169,97,.08));border:1px solid var(--gold)"><div class="cm-name">${nameLink(a)}${badge(a)}</div><div class="cm-text"><span class="cgi">${giftIco({img:x.giftImg,icon:x.giftIcon})}<b>×<bdi>${ar(x.qty||1)}</bdi></b></span> أرسل <b>${esc(x.giftName||'هدية')}</b> هدية إلى <b>${esc(to.name)}</b></div></div><div class="cm-acts"><span>${ago(x.createdAt)}</span></div></div></div>`; };
function commentsBlock(p){ const list = S.comments[p.id], gr = pgRows(p);
  const shown = (list||[]).filter(c => (!c.hidden || c.authorId === uid) && !isBlocked(c.authorId));
  return `<div class="cm-wrap">${list===undefined?'<div class="cm-loading"><i class="fas fa-spinner fa-spin"></i> جارٍ تحميل التعليقات…</div>':(shown.length||gr.length)?`<div class="cm-list" data-n="${shown.length+gr.length}">`+threadOrder(shown).map(({c,d}) => commentHtml(p,c,d)).join('')+gr.map(giftRow).join('')+'</div>':'<div class="cm-empty">لا توجد تعليقات بعد</div>'}${commentBox(p)}</div>`; }
function threadOrder(list){ const byId = new Map(list.map(c => [c.id,c])), kids = new Map(), roots = [];
  list.forEach(c => { if (c.parentId && byId.has(c.parentId)){ if (!kids.has(c.parentId)) kids.set(c.parentId,[]); kids.get(c.parentId).push(c); } else roots.push(c); });
  const out = [], walk = (c,d) => { out.push({c,d}); (kids.get(c.id)||[]).forEach(k => walk(k,d+1)); }; roots.forEach(c => walk(c,0)); return out; }
function commentHtml(p, c, d=0){ const a = authorOf(c), own = c.authorId === uid && !a.official, ed = S.editC && S.editC.cid === c.id;
  return `<div class="cm ${c.hidden?'hid':''}" data-d="${Math.min(d,3)}">${avatarLink(a,'av34')}<div class="cm-body">
    <div class="cm-bub"><div class="cm-name">${nameLink(a)}${badge(a)}${c.hidden?'<span class="hid-tag"><i class="fas fa-eye-slash"></i> مخفي من الإدارة</span>':''}</div>
    ${c.parentId&&c.replyToName?`<div class="rp-to"><i class="fas fa-reply"></i> رداً على ${esc(c.replyToName)}</div>`:''}
    ${c.gift?`<div class="cm-text"><span class="cgi">${giftIco({img:c.gift.img,icon:c.gift.icon})}<b>×<bdi>${ar(c.gift.qty||1)}</bdi></b></span> أرسل <b>${esc(c.gift.name||'هدية')}</b> هدية إلى <b>${esc(c.gift.toName||'')}</b></div>`:''}
    ${ed?`<div class="cm-edit"><input id="ce-${c.id}" class="inp" value="${esc(c.text||'')}" style="min-width:180px"><button class="btn xs primary" data-a="saveComment" data-id="${p.id}" data-c="${c.id}">حفظ</button><button class="btn xs ghost" data-a="cancelEdit" data-id="${p.id}">إلغاء</button></div>`:c.text?`<div class="cm-text">${fmt(c.text)}</div>`:''}
    ${c.audioUrl?`<audio controls preload="none" src="${esc(c.audioUrl)}"></audio>`:''}${c.imageUrl?`<img class="cm-img" src="${esc(c.imageUrl)}" data-a="lightbox" data-url="${esc(c.imageUrl)}" alt="">`:''}${c.videoLink&&ytId(c.videoLink)?ytFrame(ytId(c.videoLink)):''}</div>${cgifts(p.id,c.id)}
    <div class="cm-acts"><span>${ago(c.createdAt)}</span>${c.edited?'<span>· عُدّل</span>':''}
      <button data-a="replyC" data-id="${p.id}" data-c="${c.id}">رد</button>
      ${uid&&!own&&!c.gift&&!a.official&&c.authorId?`<button data-a="cGift" data-id="${p.id}" data-c="${c.id}"><i class="fas fa-gift" style="color:var(--gold-ink,var(--gold))"></i> هدية</button>`:''}
      ${own&&c.text&&!ed?`<button data-a="editComment" data-id="${p.id}" data-c="${c.id}">تعديل</button>`:''}
      ${own?`<button class="d" data-a="delComment" data-id="${p.id}" data-c="${c.id}">حذف</button>`:''}</div></div></div>`; }
function commentBox(p){
  if (S.cfg.allowComments === false) return '<div class="cm-empty">التعليقات متوقفة حالياً</div>';
  const rec = S.rec && S.rec.pid === p.id, v = S.voice[p.id], media = S.cfg.allowCommentMedia !== false, mic = S.cfg.allowAudio !== false;
  const rpl = S.reply[p.id], rpBar = rpl ? `<div class="rp-bar"><i class="fas fa-reply"></i><span>الرد على <b>${esc(rpl.name)}</b></span><button data-a="cancelReply" data-id="${p.id}" title="إلغاء الرد"><i class="fas fa-xmark"></i></button></div>` : '';
  return `${rpBar}<div class="cm-box">${avatar(uAvatar(S.users[uid]||me),uName(uid),'av34')}<div class="cm-in">
    ${rec?`<div class="rec-bar"><span class="dot"></span>جارٍ التسجيل <b data-timer="${p.id}">0:00</b></div>`
      : v?`<div class="rec-bar"><audio controls src="${v.url}"></audio><button class="ic xs" data-a="clearVoice" data-id="${p.id}"><i class="fas fa-trash"></i></button></div>`
      : `<input class="c-input" id="ci-${p.id}" data-id="${p.id}" placeholder="اكتب تعليقاً أو الصق رابط يوتيوب…" value="${esc(S.drafts[p.id]||'')}">`}
    ${mic?`<button class="ic ${rec?'recording':''}" data-a="rec" data-id="${p.id}" title="تعليق صوتي"><i class="fas ${rec?'fa-stop':'fa-microphone'}"></i></button>`:''}
    ${S.cimg[p.id]?`<img src="${S.cimg[p.id]}" data-a="cmImgRm" data-id="${p.id}" title="إزالة" style="width:30px;height:30px;border-radius:8px;object-fit:cover;cursor:pointer">`:''}${media?`<button class="ic" data-a="cmImg" data-id="${p.id}" title="صورة"><i class="fas fa-image"></i></button>`:''}
    <button class="ic send" data-a="sendComment" data-id="${p.id}" title="إرسال"><i class="fas fa-paper-plane"></i></button></div></div>`; }

/* ============ 🧭 الخلاصة (تحديث ذكي بدون إعادة رسم كل شيء) ============ */
const trigger0 = () => { const c = S.cfg, ban = banned();
  return `<div class="card trig"><a class="av-a" href="${OWN}" aria-label="ملفي الشخصي">${avatar(uAvatar(S.users[uid]||me),uName(uid),'av44')}</a><button class="trig-in" data-a="newPost">${ban?'أنت ممنوع من النشر حالياً':'بم تفكر؟'}</button>
  <div class="trig-btns">${c.allowImages!==false?'<button data-a="newPost" data-t="image"><i class="fas fa-images" style="color:#2ECC71"></i>صورة</button>':''}${c.allowVideo!==false?'<button data-a="newPost" data-t="video"><i class="fas fa-video" style="color:#E74C3C"></i>فيديو</button>':''}${c.allowAudio!==false?'<button data-a="newPost" data-t="audio"><i class="fas fa-microphone" style="color:#3498DB"></i>صوت</button>':''}</div></div>`; };
const trigger = () => { const h = trigger0(), k = h.lastIndexOf('</div></div>'); return h.slice(0,k) + '<button data-a="newPoll"><i class="fas fa-square-poll-vertical" style="color:#9B59B6"></i>استطلاع</button>' + h.slice(k); };
const emptyBox = (ic, t, d='') => `<div class="empty"><i class="fas ${ic}"></i><div style="font-size:16px;color:var(--text-main)">${t}</div>${d?`<div style="font-size:13px;margin-top:6px">${d}</div>`:''}</div>`;
/* قراءة فاشلة ≠ قائمة فاضية: لو القراءة فشلت نقول كده، ما نقولش «مفيش منشورات» */
let feedErr = false, oneErr = false, feedEmptyT = null;
const feedErrBox = () => emptyBox('fa-triangle-exclamation','تعذّر تحميل المنشورات','مش قادرين نوصل للسيرفر دلوقتي — المنشورات مش ناقصة، القراءة هي اللي فشلت.<div style="margin-top:10px"><button class="btn xs" onclick="location.reload()"><i class="fas fa-rotate-right"></i> تحديث الصفحة</button></div>');
function feedItems(){
  if (S.one){ const p = P(S.one);
    if (!p && oneErr) return [{key:'back',html:`<a class="btn xs" href="${LIST}" style="margin-bottom:12px"><i class="fas fa-arrow-right"></i> كل المنشورات</a>`}, {key:'err',html:feedErrBox()}];
    return [{key:'back',html:`<a class="btn xs" href="${LIST}" style="margin-bottom:12px"><i class="fas fa-arrow-right"></i> كل المنشورات</a>`}, p ? {key:p.id,html:card(p)} : {key:'gone',html:emptyBox('fa-ghost','المنشور غير متاح أو تم حذفه')}]; }
  if (feedErr && !S.posts.length) return [{key:'trig',html:trigger()}, {key:'err',html:feedErrBox()}];
  if (!S.loaded.posts || !S.loaded.soc) { const sk = '<div class="card sk"><div class="h"><div class="c l" style="margin:0"></div><div style="flex:1"><div class="l" style="width:40%"></div><div class="l" style="width:25%;margin:0"></div></div></div><div class="l" style="width:90%"></div><div class="l" style="width:65%"></div><div class="img"></div></div>'; return [{key:'trig',html:trigger()}, ...(S.stories.length ? [{key:'stories',html:safeStories()}] : []), {key:'sk1',html:sk},{key:'sk2',html:sk}]; }
  if (S.tab==='live') return [...topBar(), ...liveItems()]; if (S.tab==='polls') return [...topBar(), ...pollItems()];
  const org = S.posts.filter(p => (!p.isAd || p.authorId === uid) && (p.authorId === uid || !(p.groups||[]).length || p.groups.includes(myGrade())));
  if (!S.order){ S.order = rankIds(org); S.orderAt = Date.now(); }
  const map = new Map(org.map(p => [p.id,p])), known = new Set(S.order), byDate = (a,b) => (tsd(b.createdAt)||Date.now()) - (tsd(a.createdAt)||Date.now());
  const fresh = org.filter(p => !known.has(p.id)); S.pendingNew = fresh.filter(p => p.authorId !== uid).length;
  let ps = [...fresh.filter(p => p.authorId === uid).sort(byDate), ...S.order.map(i => map.get(i)).filter(Boolean)];
  if (S.q.trim()) ps = ps.filter(searchOk);
  const A = algoCfg(), searching = !!S.q.trim();
  const ads = S.posts.filter(p => p.isAd && p.authorId !== uid && (p.status||'published')==='published' && adOn(p)), items = [{key:'trig',html:trigger()}, ...(searching?[]:[{key:'stories',html:safeStories()}]), ...topBar()];
  const offs = searching ? [] : ps.filter(isOff), rest = searching ? ps : ps.filter(p => !isOff(p));   // منشورات الأدمن غير مثبّتة: تظهر بأولوية وتتكرر بين المنشورات
  const rot = ads.length ? Math.floor(S.orderAt/60000) % ads.length : 0, ordAds = ads.slice(rot).concat(ads.slice(0,rot)), topAds = ordAds.slice(0,2), restAds = ordAds.slice(2);
  const rnd = (() => { let t = (S.orderAt||1) >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ t>>>15, 1|t); r ^= r + Math.imul(r ^ r>>>7, 61|r); return ((r ^ r>>>14)>>>0)/4294967296; }; })();
  const GAPS = [3,5,4,8,5,10,6,12,20,7,4,9], gap = () => rnd() < .12 ? 25 + Math.floor(rnd()*35) : GAPS[Math.floor(rnd()*GAPS.length)];   // كل كم منشور يظهر منشور الأدمن (5/10/20 وأحياناً 50-60)
  const lvq = searching ? [] : liveNow().slice(); const pq = searching ? [] : S.polls.filter(p => pollVisible(p) && pOpen(p)).slice(0,6); const show = rest.slice(0, S.limit); let k = 0, oi = 0, cnt = 0, nextOff = 2 + Math.floor(rnd()*2);
  topAds.forEach(ad => items.push({key:ad.id+':top',html:card(ad)}));
  if (offs.length && !show.length) offs.slice(0, S.limit).forEach(p => items.push({key:p.id,html:card(p)}));
  show.forEach((p,i) => { items.push({key:p.id,html:card(p)}); cnt++;
    if (pq.length && (i === 1 || (i > 1 && (i-1) % 5 === 0))){ const pl = pq.shift(); items.push({key:'pl'+pl.id, html:pollCard(pl)}); }
    if (lvq.length && (i === 2 || (i > 2 && (i-2) % 6 === 0))){ const LV = lvq.shift(); items.push({key:'lvf'+LV.id, html:liveVideoCard(LV)}); }
    if (offs.length && cnt >= nextOff){ const o = offs[oi % offs.length]; items.push({key:o.id+':o'+oi,html:card(o)}); oi++; cnt = 0; nextOff = gap(); }
    if (restAds.length && A.adEvery > 0 && (i+1)%A.adEvery===0){ const ad = restAds[k++ % restAds.length]; items.push({key:ad.id+':'+i,html:card(ad)}); } });
  lvq.forEach(LV => items.push({key:'lvf'+LV.id, html:liveVideoCard(LV)}));
  pq.forEach(pl => items.push({key:'pl'+pl.id, html:pollCard(pl)}));
  if (!show.length) items.push({key:'empty',html:S.q.trim()?emptyBox('fa-magnifying-glass','لا توجد نتائج مطابقة','جرّب كلمات أخرى'):emptyBox('fa-newspaper','لا توجد منشورات بعد','كن أول من ينشر!')});
  if (rest.length > show.length || feedMore) items.push({key:'more',html:'<div class="more-sentinel" style="text-align:center;padding:22px;color:var(--text-sub)"><i class="fas fa-spinner fa-spin"></i></div>'});
  return items; }
function morphBar(wrap, html){
  const t = document.createElement('div'); t.innerHTML = html.trim(); const nb = t.firstElementChild, ob = wrap.firstElementChild;
  const ex = new Map([...ob.children].map(c => [c.dataset.k, c])); let prev = null;
  [...nb.children].forEach(n => { const k = n.dataset.k, h = n.outerHTML; let el = ex.get(k);
    if (el && el._h === h) ex.delete(k);
    else { n._h = h; if (el){ el.replaceWith(n); ex.delete(k); } el = n; }
    const want = prev ? prev.nextElementSibling : ob.firstElementChild; if (want !== el) ob.insertBefore(el, want); prev = el; });
  ex.forEach(e => e.remove()); }
function patch(R, items){
  const ex = new Map([...R.children].map(e => [e.dataset.k, e])); let prev = null;
  items.forEach(it => { let el = ex.get(it.key);
    if (el && it.key === 'stories' && el.firstElementChild && el.firstElementChild.classList.contains('stbar')){ if (el._h !== it.html){ morphBar(el, it.html); el._h = it.html; } ex.delete(it.key); }
    else if (el && el._h === it.html) ex.delete(it.key);
    else { const t = document.createElement('div'); t.innerHTML = it.html.trim(); const n = t.firstElementChild; n.dataset.k = it.key; n._h = it.html; if (it.key === 'stories' && n.firstElementChild) [...n.firstElementChild.children].forEach(c => c._h = c.outerHTML); if (el){ el.replaceWith(n); ex.delete(it.key); } el = n; }
    const want = prev ? prev.nextElementSibling : R.firstElementChild; if (want !== el) R.insertBefore(el, want); prev = el; });
  ex.forEach(e => e.remove()); }
let rt;
const draw = () => { clearTimeout(rt); rt = setTimeout(() => { paint(); navPaint(); }, 50); };
function paint(){
  if (document.querySelector('.lvx:not(.mini)')) return;
  if (document.querySelector('.rlx:not(.mini)')){ rlSync(); return; }
  if (document.querySelector('.rlx.mini')) rlSync();
  { const sk = $('skel'); if (sk && (S.loaded.posts || (S.posts && S.posts.length))) sk.remove(); }
  const R = $('root'), ae = document.activeElement, aid = ae && ae.id && R.contains(ae) ? ae.id : null, pos = aid ? ae.selectionStart : null;
  const cmS = cmSave(); patch(R, feedItems()); observe(); tickAgo(); observeVids(); fitCm(); cmRestore(cmS);
  { const sn = R.querySelector('.more-sentinel'); if (sn && mio){ mio.unobserve(sn); mio.observe(sn); } }
  if (imgIO){ document.querySelectorAll('#root .gi-snd:not([data-io])').forEach(b => { b.dataset.io = '1'; imgIO.observe(b); }); try { paintSnd(); } catch(_){} }
  { const np = $('newPill'); if (np){ const n = S.one ? 0 : (S.pendingNew||0); np.hidden = !n; if (n) np.innerHTML = `<i class="fas fa-arrow-up"></i> <bdi>${ar(n)}</bdi> ${n===1?'منشور جديد':'منشورات جديدة'}`; } }
  if (aid){ const ni = $(aid); if (ni && document.activeElement !== ni){ ni.focus(); try { ni.setSelectionRange(pos,pos); } catch(e){} } } }

/* تحميل المزيد تلقائياً عند الوصول لآخر الصفحة (بدون زر) */
var mio = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && !S.one){ S.limit += 20; loadOlderFeed(); draw(); } }, {rootMargin:'500px'});
/* ============ 👁️ رصد المشاهدات والإعلانات ============ */
const seen = new Set(), adSeen = new Set(), vt = new Map();
const io = new IntersectionObserver(es => es.forEach(e => { const el = e.target, id = el.dataset.post;
  if (e.isIntersecting){
    if (el.classList.contains('ad') && !adSeen.has(id)){ adSeen.add(id); const p = P(id); if (p?.isAd && p.authorId !== uid) updateDoc(doc(db,'posts',id),{'ad.impressions':increment(1)}).catch(() => {}); }
    if (!seen.has(id) && !vt.has(id)) vt.set(id, setTimeout(() => { seen.add(id); vt.delete(id); markSeen(id); track(P(id),'view'); }, 1500));
  } else if (vt.has(id)){ clearTimeout(vt.get(id)); vt.delete(id); } }), {threshold:.55});
function observe(){ document.querySelectorAll('article.post:not([data-ob])').forEach(a => { a.dataset.ob = '1'; io.observe(a); }); }

/* ============ ✍️ إنشاء منشور ============ */
function openComposer({pick=null}={}){
  const ban = banned(); if (ban) return toast('أنت ممنوع من النشر'+(ban.reason?` — ${ban.reason}`:''),'error');
  const c = S.cfg, LIM = lim(), C = {files:[], existing:[], bg:'', busy:false};
  const ov = openModal(`${mh('إنشاء منشور','fa-pen-to-square')}
    <div class="mb"><div class="who">${avatar(uAvatar(S.users[uid]||me),uName(uid),'av44')}<div><b>${esc(uName(uid))}${badge({verified:!!S.soc[uid]?.verified})}</b><select class="sel" id="cCat">${CATS.map(x => `<option value="${x.id}">${x.name}</option>`).join('')}</select></div></div>
      <textarea class="inp" id="cText" placeholder="بم تفكر يا ${esc(uName(uid).split(' ')[0])}؟"></textarea>
      <div class="bgs" id="cBgs"></div><div class="prev" id="cPrev"></div>
      <div class="emorow" id="cEmo">${EMOJIS.map(e => `<button type="button" data-c="emo" data-e="${e}">${e}</button>`).join('')}</div>
      <div class="addbar"><span>أضف إلى منشورك</span>${c.allowImages!==false?'<button data-c="pick" data-k="image" title="صور" style="color:#2ECC71"><i class="fas fa-images"></i></button><button data-c="cam" title="كاميرا" style="color:#0284C7"><i class="fas fa-camera"></i></button>':''}${c.allowVideo!==false?'<button data-c="pick" data-k="video" title="فيديو" style="color:#E74C3C"><i class="fas fa-video"></i></button>':''}${c.allowVideoLink!==false?'<button data-c="link" title="رابط فيديو" style="color:#E67E22"><i class="fas fa-link"></i></button><button data-c="liveLink" title="رابط بث مباشر" style="color:#E11D48"><i class="fas fa-tower-broadcast"></i></button>':''}${c.allowAudio!==false?'<button data-c="music" title="مكتبة الموسيقى" style="color:#8E44AD"><i class="fas fa-music"></i></button><button data-c="pick" data-k="audio" title="مقطع صوتي" style="color:#3498DB"><i class="fas fa-microphone"></i></button>':''}<button data-a="newPoll" title="استطلاع" style="color:#9B59B6"><i class="fas fa-square-poll-vertical"></i></button><button data-c="emoT" title="رموز" style="color:#F5B041"><i class="far fa-face-smile"></i></button></div>
      <input type="file" id="fimage" accept="image/*" multiple hidden><input type="file" id="fvideo" accept="video/*" hidden><input type="file" id="faudio" accept="audio/*" hidden>
      <div class="prog" id="cProg" hidden><div></div><span></span></div></div>
    <div class="mf"><button class="btn ghost" data-a="closeModal">إلغاء</button><button class="btn primary" id="cGo" style="min-width:150px"><i class="fas fa-paper-plane"></i> نشر</button></div>`, {wide:true});
  const $$ = s => ov.querySelector(s), tx = $$('#cText'), hasMedia = () => C.existing.length + C.files.length > 0;
  function paintC(){
    $$('#cBgs').style.display = !hasMedia() ? 'flex' : 'none';
    $$('#cBgs').innerHTML = [''].concat(BGS).map(b => `<button type="button" data-c="bg" data-b="${esc(b)}" class="${C.bg===b?'on':''}" style="background:${b||'var(--bg-input)'};${b?'':'border:2px solid var(--border)'}" title="${b?'خلفية':'بدون'}">${b?'':'<i class="fas fa-xmark" style="font-size:12px"></i>'}</button>`).join('');
    const pv = (m, k, i) => `<div class="pv">${m.type==='image'?`<img src="${esc(m.url)}" alt="">`:m.type==='video'?`<video src="${esc(m.url)}" muted></video><i class="fas fa-play" style="position:relative;color:#fff;font-size:22px;text-shadow:0 2px 8px #000"></i>`:m.type==='link'?`<i class="fas fa-link big"></i><span>${esc(m.url.slice(0,28))}</span>`:`<i class="fas fa-microphone-lines big"></i><span>${esc(m.name||'مقطع صوتي')}</span>`}${(m.type==='image'||m.type==='video')?`<button class="x ed" data-c="edit" data-k="${k}" data-i="${i}" type="button" title="${m.type==='image'?'قص / كتابة':'قص الفيديو'}"><i class="fas ${m.type==='image'?'fa-crop-simple':'fa-scissors'}"></i></button>`:''}${k==='f'&&(m.type==='image'||m.type==='video')?`<button class="x au ${m.aud?'on':''}" data-c="aud" data-k="f" data-i="${i}" type="button" title="${m.aud?'إزالة الصوت':'إضافة صوت'}"><i class="fas fa-music"></i></button>`:''}${k==='f'&&m.type==='video'?`<button class="x mt ${m.mute?'on':''}" data-c="mute" data-k="f" data-i="${i}" type="button" title="${m.mute?'تشغيل صوت الفيديو':'كتم صوت الفيديو'}"><i class="fas ${m.mute?'fa-volume-xmark':'fa-volume-high'}"></i></button>`:''}<button class="x" data-c="rm" data-k="${k}" data-i="${i}" type="button"><i class="fas fa-xmark"></i></button></div>`;
    $$('#cPrev').innerHTML = C.existing.map((m,i) => pv(m,'e',i)).join('') + C.files.map((m,i) => pv(m,'f',i)).join('');
    const on = !hasMedia() && C.bg; tx.style.fontSize = on ? '24px' : ''; tx.style.background = on ? C.bg : ''; tx.style.color = on ? '#fff' : ''; tx.style.textAlign = on ? 'center' : ''; tx.style.padding = on ? '28px 14px' : '4px'; tx.style.borderRadius = '14px'; }
  paintC();
  async function addFiles(kind, list){ const mx = c.maxVideoSec||60;
    for (let f of list){ if (kind!=='video' && f.size > LIM[kind]*1048576){ toast(`حجم الملف أكبر من ${LIM[kind]}MB (الحد الذي حددته الإدارة)`,'error'); continue; }
      if (kind==='video'){ const u = URL.createObjectURL(f), dur = await vidDur(u);
        if (dur > mx+.5 || f.size > LIM.video*1048576){ toast(dur > mx+.5 ? `الفيديو أطول من ${mx} ثانية — حدّد الجزء المطلوب` : `الفيديو أكبر من ${LIM.video}MB — قُصّه لتصغيره`,'error');
          const b = await openVideoTrimmer(u,{maxLen:mx}); URL.revokeObjectURL(u); if (!b) continue;
          if (b.size > LIM.video*1048576){ toast(`حجم الفيديو بعد القص ما زال أكبر من ${LIM.video}MB`,'error'); continue; }
          f = new File([b],'video-trim.webm',{type:b.type||'video/webm'}); } else URL.revokeObjectURL(u); }
      if (kind==='image'){ if (C.files.filter(x => x.type==='image').length >= (c.maxImages||10)){ toast('وصلت للحد الأقصى للصور','error'); continue; } }
      else { C.files = C.files.filter(x => x.type!==kind); C.existing = C.existing.filter(x => x.type!==kind); }
      C.files.push({type:kind, file:f, url:URL.createObjectURL(f), name:f.name}); }
    paintC(); }
  async function editMedia(k, i){ const it = k==='f' ? C.files[i] : C.existing[i]; if (!it) return; let src = it.url;
    if (k==='e' && String(src).startsWith('fsm:')){ toast('جارٍ تحميل الملف…'); src = await mLoad(src); if (!src) return toast('تعذر تحميل الملف','error'); }
    const blob = it.type==='image' ? await openImageEditor(src) : await openVideoTrimmer(src,{maxLen:c.maxVideoSec||60}); if (!blob) return;
    if (it.type==='video' && blob.size > LIM.video*1048576) return toast(`حجم الفيديو بعد القص أكبر من ${LIM.video}MB`,'error');
    const file = new File([blob], it.type==='image'?'edit.jpg':'edit.webm', {type:blob.type}), n = {type:it.type, file, url:URL.createObjectURL(file), name:file.name, aud:it.aud, audUrl:it.audUrl, mute:it.mute};
    if (k==='f'){ URL.revokeObjectURL(it.url); C.files[i] = n; } else { C.existing.splice(i,1); C.files.push(n); } paintC(); toast(it.type==='image'?'تم تعديل الصورة':'تم قص الفيديو'); }
  ['image','video','audio'].forEach(k => $$('#f'+k).addEventListener('change', e => { addFiles(k, [...e.target.files]); e.target.value = ''; }));
  ov.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; const k = b.dataset.c;
    if (k==='cam'){ (async () => { const f = await openCamera(); if (f) await addFiles('image', [f]); })(); }
    else if (k==='music'){ openMusicSheet(tr => { const it = C.files[0]; if (!it) return toast('أضف صورة أو فيديو الأول — الموسيقى بتركب على الوسائط','error');
      it.audUrl = tr.src; it.aud = null; paintC(); toast(`تمت إضافة «${tr.t}»`); }); }
    else if (k==='pick') $$('#f'+b.dataset.k).click();
    else if (k==='bg'){ C.bg = b.dataset.b; paintC(); }
    else if (k==='link' || k==='liveLink'){ const lv = k==='liveLink'; dialog({title: lv?'رابط بث مباشر':'رابط فيديو', body: lv?'ألصق رابط البث المباشر (يوتيوب أو أي رابط بث)':'ألصق رابط يوتيوب أو رابط فيديو', input:'https://', confirm:'إضافة'}).then(u => { if (!u) return; if (!safe(u)) return toast('الرابط غير صالح','error'); C.existing = C.existing.filter(x => x.type!=='link' || !!x.live !== lv); C.existing.push(lv ? {type:'link',url:u,live:true} : {type:'link',url:u}); paintC(); }); }
    else if (k==='emoT') $$('#cEmo').classList.toggle('show');
    else if (k==='emo'){ const s = tx.selectionStart ?? tx.value.length; tx.value = tx.value.slice(0,s)+b.dataset.e+tx.value.slice(s); tx.focus(); tx.setSelectionRange(s+2,s+2); }
    else if (k==='edit') editMedia(b.dataset.k, +b.dataset.i);
    else if (k==='aud'){ const it = C.files[+b.dataset.i]; if (!it) return; if (it.aud){ it.aud = null; paintC(); return toast('تمت إزالة الصوت'); }
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*';
      inp.onchange = () => { const f = inp.files[0]; if (!f) return; if (f.size > LIM.audio*1048576) return toast(`حجم الملف الصوتي أكبر من ${LIM.audio}MB`,'error'); it.aud = f; paintC(); toast('تمت إضافة الصوت'); }; inp.click(); }
    else if (k==='mute'){ const it = C.files[+b.dataset.i]; if (it){ it.mute = !it.mute; paintC(); toast(it.mute ? 'تم كتم صوت الفيديو الأصلي' : 'تم تشغيل صوت الفيديو'); } }
    else if (k==='rm'){ const i = +b.dataset.i; if (b.dataset.k==='e') C.existing.splice(i,1); else { URL.revokeObjectURL(C.files[i].url); C.files.splice(i,1); } paintC(); } });
  if (pick) setTimeout(() => $$('#f'+pick).click(), 60);
  $$('#cGo').onclick = () => {
    if (C.busy) return; const text = tx.value.trim(); if (!text && !hasMedia()) return toast('اكتب نصاً أو أضف وسائط','error');
    C.busy = true;
    publishJob({text, cat:$$('#cCat').value, bg:C.bg, existing:[...C.existing], files:[...C.files]});
    ov._close(); };
}
/* النشر في الخلفية: تضغط "نشر" فتُغلق النافذة ويكمل الرفع وأنت تتصفح */
const jobs = new Set();
addEventListener('beforeunload', e => { if (jobs.size){ e.preventDefault(); e.returnValue = ''; } });
function publishJob(job){
  const c = S.cfg, box = $('jobs'), el = document.createElement('div'); el.className = 'job';
  const set = (ic, t, sub, p) => { el.innerHTML = `<div class="ji"><i class="fas ${ic}"></i></div><div class="jt">${t}${sub?`<small>${sub}</small>`:''}</div>${job.failed?'<button class="btn xs primary" data-j="retry">إعادة المحاولة</button><button class="ic xs" data-j="drop" aria-label="إلغاء"><i class="fas fa-xmark"></i></button>':''}<div class="jb" style="width:${Math.round((p||0)*100)}%"></div>`; };
  el.addEventListener('click', e => { const b = e.target.closest('[data-j]'); if (!b) return; if (b.dataset.j==='retry') run(); else { job.files.forEach(f => URL.revokeObjectURL(f.url)); jobs.delete(job); el.remove(); } });
  box.appendChild(el); jobs.add(job); job.media = job.media || job.existing.map(({type,url,live}) => live ? {type,url,live:true} : {type,url}); job.up = job.up || {};
  async function run(){
    job.failed = false; el.className = 'job'; set('fa-spinner fa-spin','جاري النشر…','يمكنك متابعة التصفح',.02);
    try {
      const n = job.files.length, pr = new Array(n).fill(0), upd = () => set('fa-spinner fa-spin','جاري النشر…', n ? `رفع الملفات ${Math.round(pr.reduce((a,b) => a+b,0)/n*100)}% — يمكنك متابعة التصفح` : 'يمكنك متابعة التصفح', .05+.9*(n?pr.reduce((a,b) => a+b,0)/n:1));
      await Promise.all(job.files.map(async (it,i) => { if (job.up[i]){ pr[i] = 1; return; }
        const d = it.type==='image' ? await shrink(it.file) : await b2d(it.file);
        const mu = await saveMedia(d, q => { pr[i] = q*.9; upd(); }); const au = it.aud ? await saveMedia(await b2d(it.aud)) : (it.audUrl || '');
        job.up[i] = {type:it.type, url:mu, ...(au?{aud:au}:{}), ...(it.mute&&it.type==='video'?{mute:true}:{})}; pr[i] = 1; upd(); }));
      const media = job.media.concat(job.files.map((_,i) => job.up[i]));
      set('fa-spinner fa-spin','جاري النشر…','لحظات…',.97);
      const nref = await addDoc(collection(db,'posts'),{text:job.text, category:job.cat, bg:media.length?'':job.bg, media, authorId:uid, authorName:uName(uid), authorVerified:!!S.soc[uid]?.verified, status:c.requireApproval?'pending':'published', pinned:false, reactions:{}, commentsCount:0, sharesCount:0, viewsCount:0, createdAt:serverTimestamp(), updatedAt:serverTimestamp()});
      if (!c.requireApproval) mnNotify(job.text, {postId:nref.id, where:'في منشور'});
      job.files.forEach(f => URL.revokeObjectURL(f.url)); jobs.delete(job); el.className = 'job done'; set('fa-circle-check', c.requireApproval ? 'تم الإرسال وبانتظار موافقة الإدارة' : 'تم النشر بنجاح', '', 1); setTimeout(() => el.remove(), 3500);
    } catch(err){ console.error(err); job.failed = true; el.className = 'job err'; set('fa-triangle-exclamation','فشل النشر', esc(err.code||err.message||'تحقق من الاتصال'), 0); } }
  run(); }
function editPost(p){
  const ov = openModal(`${mh('تعديل المنشور','fa-pen')}<div class="mb"><select class="sel" id="eCat" style="margin-bottom:10px">${CATS.map(x => `<option value="${x.id}" ${(p.category||'general')===x.id?'selected':''}>${x.name}</option>`).join('')}</select><textarea class="inp" id="eTx" rows="5">${esc(p.text||'')}</textarea></div><div class="mf"><button class="btn ghost" data-a="closeModal">إلغاء</button><button class="btn primary" id="eGo"><i class="fas fa-floppy-disk"></i> حفظ</button></div>`);
  ov.querySelector('#eGo').onclick = async () => { const text = ov.querySelector('#eTx').value.trim(); if (!text && !(p.media||[]).length) return toast('اكتب نصاً','error');
    try { await updateDoc(doc(db,'posts',p.id),{text, category:ov.querySelector('#eCat').value, edited:true, editedAt:serverTimestamp()}); toast('تم حفظ التعديل'); ov._close(); } catch(e){ toast('فشل الحفظ','error'); } }; }

/* ============ 📣 الإعلان الممول (الأسعار تحددها الإدارة) ============ */
function boost(p){
  if (S.cfg.adsEnabled === false) return toast('الإعلانات الممولة متوقفة حالياً','error');
  const pr = price(), G = {
    views:{t:'مشاهدات أكثر', unit:`كل 1000 مشاهدة = <bdi>${ar(pr.views1000)}</bdi> ج.م`, calc:b => Math.floor(b/pr.views1000*1000), noun:'مشاهدة'},
    clicks:{t:'نقرات على رابط', unit:`كل نقرة = <bdi>${ar(pr.click)}</bdi> ج.م`, calc:b => Math.floor(b/pr.click), noun:'نقرة'},
    followers:{t:'متابعون جدد', unit:`كل متابع = <bdi>${ar(pr.follow)}</bdi> ج.م`, calc:b => Math.floor(b/pr.follow), noun:'متابع'}};
  const ov = openModal(`${mh('ترويج كإعلان ممول','fa-rectangle-ad')}<div class="mb">
    <div class="dli"><i class="fas fa-wallet" style="color:var(--gold-ink,var(--gold))"></i><span>رصيدك الحالي: <b><bdi>${ar(S.wal)}</bdi> ج.م</b></span></div>
    <div class="adf"><h4><i class="fas fa-bullseye"></i> ماذا تريد من الإعلان؟</h4>
      <select class="sel" id="bGoal">${Object.entries(G).map(([k,g]) => `<option value="${k}">${g.t}</option>`).join('')}</select><div class="lbl" id="bUnit" style="margin-top:6px"></div>
      <label class="lbl" style="margin-top:10px">الميزانية (تُخصم من محفظتك)</label><input class="inp" type="number" min="1" id="bBud" placeholder="مثال: 100"><div class="est" id="bEst">أدخل الميزانية لمعرفة النتيجة المتوقعة</div>
      <div class="fr"><div><label>تاريخ الانتهاء</label><input class="inp" type="date" id="bEnd" value="${new Date(Date.now()+30*864e5).toISOString().slice(0,10)}"></div><div><label>نص الزر</label><select class="sel" id="bCta">${CTAS.map(x => `<option>${x}</option>`).join('')}</select></div></div>
      <div id="bUrlBox"><label class="lbl" id="bUrlL">رابط الوجهة (https://)</label><input class="inp" id="bUrl" dir="ltr" placeholder="https://"></div>
    </div></div><div class="mf"><button class="btn ghost" data-a="closeModal">إلغاء</button><button class="btn gold" id="bOk"><i class="fas fa-bolt"></i> دفع وتفعيل</button></div>`, {wide:true});
  const $$ = s => ov.querySelector(s), upd = () => { const g = G[$$('#bGoal').value], b = +$$('#bBud').value||0, n = g.calc(b), k = $$('#bGoal').value;
    $$('#bUnit').textContent = g.unit; $$('#bUrlBox').style.display = k==='followers' ? 'none' : ''; $$('#bUrlL').textContent = k==='clicks' ? 'رابط الوجهة (مطلوب)' : 'رابط الوجهة (اختياري)';
    $$('#bEst').innerHTML = b>0 ? (n>0 ? `ستحصل على نحو <b><bdi>${ar(n)}</bdi></b> ${g.noun} — ويتوقف الإعلان عند اكتمالها` : 'الميزانية قليلة جداً لهذا الهدف') : 'أدخل الميزانية لمعرفة النتيجة المتوقعة'; };
  ov.addEventListener('input', upd); ov.addEventListener('change', upd); upd();
  $$('#bOk').onclick = async () => { const k = $$('#bGoal').value, g = G[k], amt = Math.round((+$$('#bBud').value||0)*100)/100, url = $$('#bUrl').value.trim(), target = g.calc(amt);
    if (!(amt>0)) return toast('أدخل ميزانية صحيحة','error'); if (target < 1) return toast('الميزانية قليلة جداً لهذا الهدف','error');
    if (k==='clicks' && !safe(url)) return toast('أدخل رابط الوجهة (https://)','error'); if (url && !safe(url)) return toast('الرابط يجب أن يبدأ بـ https://','error');
    const b = $$('#bOk'); b.disabled = true; let paid = false;
    try { await debit(amt, 'دفع إعلان ممول', 'ad', {postId:p.id}); paid = true;
      await updateDoc(doc(db,'posts',p.id),{isAd:true, ad:{sponsor:uName(uid), ctaLabel:$$('#bCta').value, ctaUrl:k==='followers'?'':url, start:new Date().toISOString().slice(0,10), end:$$('#bEnd').value, budget:amt, paid:amt, goal:k, target, active:!S.cfg.requireApproval, groups:[], impressions:0, clicks:0, follows:0}});
      toast(`تم خصم ⁦${ar(amt)}⁩ ج.م — تابع إعلانك من زر «إعلاناتي»`); ov._close();
    } catch(er){ if (paid){ try { await credit(amt,'استرداد مبلغ إعلان (فشل التفعيل)','refund'); } catch(_){} } toast(er.message||'فشل','error'); b.disabled = false; } }; }

/* ============ ✅ طلب التوثيق (مدفوع — السعر من الأدمن) ============ */
function verifyModal(){
  const vp = price().verify, mine = S.reqs.slice().sort((a,b) => (tsd(b.createdAt)||Date.now()) - (tsd(a.createdAt)||Date.now())), last = mine[0];
  if (S.soc[uid]?.verified) return openModal(`${mh('توثيق الحساب','fa-circle-check')}<div class="mb" style="text-align:center;padding:30px 20px"><div style="font-size:54px;color:#1d9bf0"><i class="fas fa-circle-check"></i></div><div style="font-weight:900;font-size:18px;margin-top:10px">حسابك موثّق بالفعل</div></div>`);
  if (last && (last.status||'pending')==='pending') return openModal(`${mh('توثيق الحساب','fa-circle-check')}<div class="mb" style="text-align:center;padding:30px 20px"><div style="font-size:48px;color:var(--warn)"><i class="fas fa-hourglass-half"></i></div><div style="font-weight:900;font-size:17px;margin-top:10px">طلبك قيد المراجعة</div><div class="dl-p" style="margin-top:8px">سيصلك إشعار فور قرار الإدارة.</div></div>`);
  const F = {docs:[]};
  const ov = openModal(`${mh('طلب توثيق الحساب','fa-circle-check')}<div class="mb">
    ${last&&last.status==='rejected'?`<div class="dli" style="background:rgba(192,57,43,.1);color:var(--error)"><i class="fas fa-circle-info"></i><span>رُفض طلبك السابق${last.rejectReason?` — ${esc(last.rejectReason)}`:''}${last.refunded?' (تم رد المبلغ إلى محفظتك)':''}</span></div>`:''}
    <div class="dli"><i class="fas fa-coins" style="color:var(--gold-ink,var(--gold))"></i><span>رسوم التوثيق: <b>${vp>0?ar(vp)+' ج.م':'مجاني'}</b> · رصيدك: <b><bdi>${ar(S.wal)}</bdi> ج.م</b></span></div>
    <div class="adf"><h4><i class="fas fa-id-badge"></i> بيانات الطلب</h4>
      <label class="lbl">نوع الحساب</label><select class="sel" id="vCat" style="margin-bottom:10px">${VCATS.map(x => `<option>${x}</option>`).join('')}</select>
      <label class="lbl">لماذا تريد التوثيق؟</label><textarea class="inp" id="vWhy" rows="3" placeholder="اكتب سبب طلبك…"></textarea>
      <label class="lbl" style="margin-top:10px">صور إثبات الهوية أو الصفة (اختياري — حتى صورتين)</label><div class="vdocs" id="vDocs"></div><button class="btn xs" id="vAdd"><i class="fas fa-image"></i> إضافة صورة</button><input type="file" id="vFile" accept="image/*" hidden>
    </div>${vp>0?'<div class="dl-p" style="font-size:12.5px;color:var(--text-sub)">يُخصم المبلغ عند إرسال الطلب، ويُرد إلى محفظتك تلقائياً إذا رُفض الطلب.</div>':''}</div>
    <div class="mf"><button class="btn ghost" data-a="closeModal">إلغاء</button><button class="btn gold" id="vGo"><i class="fas fa-paper-plane"></i> ${vp>0?`دفع <bdi>${ar(vp)}</bdi> ج.م وإرسال`:'إرسال الطلب'}</button></div>`);
  const $$ = s => ov.querySelector(s), pd = () => { $$('#vDocs').innerHTML = F.docs.map((d,i) => `<div class="pv"><img src="${d}" alt=""><button class="x" data-i="${i}" type="button"><i class="fas fa-xmark"></i></button></div>`).join(''); };
  $$('#vAdd').onclick = () => { if (F.docs.length >= 2) return toast('الحد الأقصى صورتان','error'); $$('#vFile').click(); };
  $$('#vFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { F.docs.push(await shrink(f)); pd(); } catch(_){ toast('تعذّر قراءة الصورة','error'); } };
  $$('#vDocs').onclick = e => { const b = e.target.closest('.x'); if (b){ F.docs.splice(+b.dataset.i,1); pd(); } };
  $$('#vGo').onclick = async () => { const why = $$('#vWhy').value.trim(); if (!why) return toast('اكتب سبب طلب التوثيق','error');
    const b = $$('#vGo'); b.disabled = true; let paid = false;
    try { if (vp > 0){ await debit(vp, 'رسوم طلب توثيق الحساب', 'verify'); paid = true; }
      const docs = []; for (const d of F.docs) docs.push(await saveMedia(d));
      await addDoc(collection(db,'verifyRequests'),{uid, userId:uid, name:uName(uid), reason:why, category:$$('#vCat').value, documents:docs, paid:vp>0?vp:0, status:'pending', createdAt:serverTimestamp()});
      toast('تم إرسال طلب التوثيق'); ov._close();
    } catch(er){ if (paid){ try { await credit(vp,'استرداد رسوم التوثيق (فشل الإرسال)','refund'); } catch(_){} } toast(er.message||'فشل إرسال الطلب','error'); b.disabled = false; } }; }

/* ============ 🚩 بلاغ / مشاركة / تفاعلات ============ */
function reportModal(p){
  const ov = openModal(`${mh('الإبلاغ عن المنشور','fa-flag')}<div class="mb"><label class="lbl">سبب البلاغ</label><select class="sel" id="rSel" style="margin-bottom:10px">${Object.entries(REASONS).map(([k,t]) => `<option value="${k}">${t}</option>`).join('')}</select><label class="lbl">تفاصيل إضافية (اختياري)</label><textarea class="inp" id="rTx" rows="3"></textarea></div><div class="mf"><button class="btn ghost" data-a="closeModal">إلغاء</button><button class="btn danger" id="rGo"><i class="fas fa-flag"></i> إرسال البلاغ</button></div>`);
  ov.querySelector('#rGo').onclick = async () => { try { await addDoc(collection(db,'reports'),{postId:p.id, postAuthorId:p.authorId||'', reason:ov.querySelector('#rSel').value, details:ov.querySelector('#rTx').value.trim(), reporterId:uid, reporterName:uName(uid), status:'open', createdAt:serverTimestamp()}); toast('تم إرسال البلاغ للإدارة'); ov._close(); } catch(e){ toast('فشل إرسال البلاغ','error'); } }; }
function shareModal(p){
  const url = postUrl(p.id); let counted = false; const bump = () => { if (counted) return; counted = true; updateDoc(doc(db,'posts',p.id),{sharesCount:increment(1)}).catch(() => {}); track(p,'share'); if (!isOff(p)) notify(p.authorId,'مشاركة منشورك',`${uName(uid)} شارك منشورك`,{postId:p.id}); };
  const ov = openModal(`${mh('مشاركة المنشور','fa-share')}<div class="mb"><div class="dli"><span dir="ltr" style="text-align:left;word-break:break-all">${esc(url)}</span><button class="btn xs" data-s="copy"><i class="fas fa-copy"></i> نسخ</button></div>
    <textarea class="inp" id="shTx" rows="3" placeholder="أضف تعليقاً على المشاركة (اختياري)…" style="margin:10px 0"></textarea><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn gold" data-s="page"><i class="fas fa-share"></i> مشاركة في صفحتي</button>${navigator.share?`<button class="btn" data-s="native"><i class="fas fa-share-nodes"></i> مشاركة عبر…</button>`:''}<a class="btn" data-s="wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent((p.text||'').slice(0,80)+' '+url)}"><i class="fab fa-whatsapp"></i> واتساب</a></div></div>`);
  ov.addEventListener('click', async e => { const b = e.target.closest('[data-s]'); if (!b) return; const k = b.dataset.s;
    if (k==='copy'){ await navigator.clipboard.writeText(url).catch(() => {}); toast('تم نسخ الرابط'); bump(); }
    if (k==='wa') bump();
    if (k==='native'){ try { await navigator.share({title:ADMIN_NAME, text:(p.text||'').slice(0,100), url}); bump(); } catch(_){} }
    if (k==='page'){ const ban = banned(); if (ban) return toast('أنت ممنوع من النشر','error');
      try { const a = authorOf(p), first = (p.media||[]).find(m => m.type==='image');
        await addDoc(collection(db,'posts'),{authorId:uid, authorName:uName(uid), authorVerified:!!S.soc[uid]?.verified, text:ov.querySelector('#shTx').value.trim(), category:p.category||'general', media:[], sharedPost:{id:p.id, authorName:a.name, text:p.text||'', thumb:first?.url||''}, status:S.cfg.requireApproval?'pending':'published', pinned:false, reactions:{}, commentsCount:0, sharesCount:0, createdAt:serverTimestamp()});
        bump(); toast(S.cfg.requireApproval?'تم الإرسال وبانتظار موافقة الإدارة':'تمت المشاركة في صفحتك'); ov._close(); } catch(e2){ toast('فشلت المشاركة','error'); } } }); }

/* ============ 🎙️ تعليقات ============ */
async function toggleRec(pid){
  if (S.rec && S.rec.pid === pid){ S.rec.mr.stop(); return; } if (S.rec) return toast('أوقف التسجيل الحالي أولاً','error');
  try { const stream = await navigator.mediaDevices.getUserMedia({audio:true}), mr = new MediaRecorder(stream), chunks = [], t0 = Date.now();
    mr.ondataavailable = e => chunks.push(e.data);
    mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); clearInterval(S.rec?.timer); const blob = new Blob(chunks,{type:mr.mimeType||'audio/webm'}); S.voice[pid] = {blob, url:URL.createObjectURL(blob)}; S.rec = null; draw(); };
    S.rec = {pid, mr, timer:setInterval(() => { const s = Math.floor((Date.now()-t0)/1000), el = document.querySelector(`[data-timer="${pid}"]`); if (el) el.textContent = `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; if (s >= 180) mr.stop(); }, 400)};
    mr.start(); draw();
  } catch(e){ toast('تعذر الوصول إلى الميكروفون','error'); } }
async function sendComment(pid){
  const p = P(pid); if (!p || S.sending.has(pid)) return; const text = (S.drafts[pid]||'').trim(), v = S.voice[pid], im = S.cimg[pid];
  if (S.rec?.pid === pid) return toast('أوقف التسجيل أولاً','error'); if (!text && !v && !im) return;
  S.sending.add(pid); const rp = S.reply[pid];
  try { const x = {}; toast('جارٍ الإرسال…');
    if (v) x.audioUrl = await saveMedia(await b2d(v.blob)); if (im) x.imageUrl = await saveMedia(im);
    const yl = (text.match(/https?:\/\/\S+/g)||[]).find(ytId); if (yl) x.videoLink = yl;
    await addDoc(collection(db,'posts',pid,'comments'),{authorId:uid, authorName:uName(uid), authorVerified:!!S.soc[uid]?.verified, text, hidden:false, createdAt:serverTimestamp(), ...x, ...(rp ? {parentId:rp.cid, replyToName:rp.name} : {})});
    updateDoc(doc(db,'posts',pid),{commentsCount:increment(1)}).catch(() => {}); mnNotify(text, {postId:pid, where:'في تعليق'});
    S.cmStick = {pid, n:(S.comments[pid]||[]).length + pgRows(p).length}; S.drafts[pid] = ''; delete S.reply[pid]; delete S.voice[pid]; delete S.cimg[pid]; S.open.add(pid); snd('comment'); track(p,'comment'); draw();
    if (rp && rp.aid && rp.aid !== p.authorId) notify(rp.aid,'رد جديد',`${uName(uid)} ردّ على تعليقك${text?`: «${text.slice(0,60)}»`:''}`,{postId:pid});
    notify(p.authorId,'تعليق جديد',`${uName(uid)} علّق على منشورك${text?`: «${text.slice(0,60)}»`:''}`,{postId:pid});
  } catch(e){ console.error(e); toast('فشل إرسال التعليق — '+(e.code||e.message||'تحقق من الاتصال والصلاحيات'),'error'); }
  finally { S.sending.delete(pid); } }
function closeCommentStreams(pid){
  S.open.delete(pid);
  for(const key of [pid,pid+':g']){if(S.unsub[key]){S.unsub[key]();delete S.unsub[key];}}
  if(S.gOK)delete S.gOK[pid];
}
function openComments(pid){
  S.open.add(pid);
  if (!S.unsub[pid]) S.unsub[pid] = onSnapshot(query(collection(db,'posts',pid,'comments'), orderBy('createdAt','desc'), limit(200)), s => { S.comments[pid] = s.docs.map(d => ({id:d.id, ...d.data({serverTimestamps:'estimate'})})).reverse(); draw(); }, e => { console.error('comments',e); if (S.comments[pid]===undefined) S.comments[pid] = []; draw(); });
  if (!S.unsub[pid+':g']) S.unsub[pid+':g'] = onSnapshot(query(collection(db,'comment_gifts'), where('pid','==',pid), limit(200)), s => { S.cgifts[pid] = s.docs.map(d => ({id:d.id, ...d.data({serverTimestamps:'estimate'})}));
    if (S.gOK && S.gOK[pid]) s.docChanges().forEach(c => { if (c.type === 'added'){ const x = c.doc.data({serverTimestamps:'estimate'}); if (x.from !== uid && Date.now() - (tms(x.createdAt)||Date.now()) < 60000){ giftFx(gOf(x), `${x.fromName||'مستخدم'}: ${x.giftName||'هدية'}${x.qty>1?' ×'+ar(x.qty):''}`, x.unitPrice||0); } } });
    (S.gOK = S.gOK || {})[pid] = true; draw(); }, () => { S.cgifts[pid] = S.cgifts[pid] || []; });
  draw(); }
async function setReaction(p, type){ const cur = p.reactions?.[uid]; await updateDoc(doc(db,'posts',p.id),{[`reactions.${uid}`]: cur===type ? deleteField() : type}); return cur===type ? null : type; }
async function toggleFollow(target, pid){
  if (!target || target === uid || target === ADMIN) return; const was = isF(target), p = P(pid), fromAd = p?.isAd && p.authorId === target;
  const b = writeBatch(db);
  b.set(doc(db,'user_social',uid),{following:{[target]: was ? deleteField() : true}, followingCount:increment(was?-1:1)},{merge:true});
  b.set(doc(db,'user_social',target),{followersCount:increment(was?-1:1)},{merge:true});
  { const fr = doc(db,'follows',uid+'_'+target); if (was) b.delete(fr); else b.set(fr,{followerId:uid, followedId:target, by:'user', createdAt:serverTimestamp()}); }
  if (fromAd && !was && !p.ad?.fby?.[fk(uid)]) b.update(doc(db,'posts',pid),{'ad.follows':increment(1), ['ad.fby.'+fk(uid)]:true});
  await b.commit(); if (!was){ snd('follow'); notify(target,'متابع جديد',`${uName(uid)} بدأ بمتابعتك`,{url:`${PROFILE}?id=${encodeURIComponent(uid)}`}); } }

/* ============ 🖱️ الأحداث ============ */
const H = {
  closeModal:t => t.closest('.modal-ov')?._close(),
  theme:() => { const n = document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark'; document.documentElement.setAttribute('data-theme',n); localStorage.setItem('meezan_theme',n); $('themeIc').className = n==='dark'?'fas fa-sun':'fas fa-moon'; },
  sound:() => { const on = localStorage.getItem('meezan_snd') === '0'; localStorage.setItem('meezan_snd', on?'1':'0'); $('sndIc').className = on?'fas fa-volume-high':'fas fa-volume-xmark'; if (on) snd('like'); toast(on?'تم تشغيل الأصوات':'تم كتم الأصوات'); },
  menu:(t,e) => { const w = t.closest('.menu-wrap'), was = w.classList.contains('open'); document.querySelectorAll('.menu-wrap.open').forEach(x => x.classList.remove('open')); if (!was) w.classList.add('open'); e.stopPropagation(); },
  more:() => { S.limit += 20; loadOlderFeed(); draw(); },
  myAds:myAdsModal,
  refreshFeed:() => { S.order = null; scrollTo({top:0, behavior:'smooth'}); draw(); },
  home: () => { location.href = 'index.html'; }, newPost:t => openComposer({pick:t.dataset.t||null}), verifyReq:verifyModal, blocked:blockedModal,
  creatorPage:() => creatorPage(uid), myCreator:t => creatorPage(uid),
  openPost:t => { const id = t.dataset.id; const p = P(id); if (!p) return; S.open.add(id); S.tab='posts'; draw(); const el = document.querySelector(`article.post[data-post="${id}"]`); if (el) el.scrollIntoView({behavior:'smooth', block:'center'}); },
  block: async t => { const p = P(t.dataset.id); if (!p) return; const a = authorOf(p); if (!a.id) return;
    const yes = await dialog({title:`حظر ${a.name}`, body:`مش هتشوف منشورات ${esc(a.name)} ولا تعليقاته. تقدر ترجع عن الحظر في أي وقت من قائمة «المحظورين».`, confirm:'حظر', danger:true});
    if (!yes) return;
    try { await setBlock(a.id, true); toast(`تم حظر ${a.name} — مش هتشوف منشوراته تاني`); } catch(e){ toast('تعذر الحظر','error'); } },
  unblock: async t => { const id = t.dataset.id; try { await setBlock(id, false); toast(`تم إلغاء حظر ${uName(id)} — هتشوف منشوراته تاني`); const row = t.closest('[data-brow]'); if (row) row.remove(); } catch(e){ toast('تعذر إلغاء الحظر','error'); } },
  copy:async t => { await navigator.clipboard.writeText(postUrl(t.dataset.id)).catch(() => {}); toast('تم نسخ رابط المنشور'); },
  edit:t => { const p = P(t.dataset.id); if (p) editPost(p); }, boost:t => { const p = P(t.dataset.id); if (p) boost(p); }, report:t => { const p = P(t.dataset.id); if (p) reportModal(p); },
  del:async t => { const p = P(t.dataset.id); if (!p || !(await dialog({title:'حذف المنشور', body:'سيتم حذف المنشور مع جميع تعليقاته نهائياً ولا يمكن التراجع.', confirm:'حذف نهائي', danger:true}))) return;
    try { const cs = await getDocs(collection(db,'posts',p.id,'comments')); await Promise.all(cs.docs.map(d => deleteDoc(d.ref))); delFiles(p.media); delFiles((p.media||[]).filter(m => m.aud).map(m => ({url:m.aud}))); await deleteDoc(doc(db,'posts',p.id)); toast('تم الحذف'); if (S.one) location.replace(LIST); } catch(e){ toast('فشل الحذف','error'); } },
  like:async t => { const p = P(t.dataset.id), m = p.reactions?.[uid]; const r = await setReaction(p, m ? m : 'like');
    if (r){ snd('like'); track(p,'react'); notify(p.authorId,'تفاعل جديد',`${uName(uid)} أعجبه منشورك`,{postId:p.id}); } },
  react:async t => { const p = P(t.dataset.id), r = await setReaction(p, t.dataset.t); { const w = t.closest('.react-wrap'); w?.classList.remove('pk'); w?.classList.add('done'); }
    if (r){ snd('react'); track(p,'react'); notify(p.authorId,'تفاعل جديد',`${uName(uid)} تفاعل ${RMAP[r].emoji} مع منشورك`,{postId:p.id}); } },
  rxList:t => { const p = P(t.dataset.id), e = Object.entries(p.reactions||{}); if (!e.length) return;
    openModal(`${mh('التفاعلات')}<div class="mb">${e.map(([id,tp]) => { const a = authorOf({authorId:id}); return `<div class="rxl">${avatar(a.avatar,a.name,'av34',a.official)}<span style="flex:1">${esc(a.name)}</span><em>${RMAP[tp]?.emoji||'👍'}</em></div>`; }).join('')}</div>`); },
  toggleComments:t => { const id = t.dataset.id; if (S.open.has(id)){ closeCommentStreams(id); draw(); } else openComments(id); },
  share:t => { const p = P(t.dataset.id); if (p) shareModal(p); },
  follow:t => toggleFollow(t.dataset.id, t.dataset.p),
  cta:t => { const p = P(t.dataset.id); if (p?.isAd && p.authorId !== uid && !p.ad?.cby?.[fk(uid)]) updateDoc(doc(db,'posts',p.id),{'ad.clicks':increment(1), ['ad.cby.'+fk(uid)]:true}).catch(() => {}); },
  lightbox:t => openModal(`<img src="${esc(t.dataset.url)}" alt="">`,{bare:true}),
  rec:t => toggleRec(t.dataset.id), clearVoice:t => { delete S.voice[t.dataset.id]; draw(); },
  sendComment:t => sendComment(t.dataset.id),
  cmImg:t => { S.cmT = t.dataset.id; $('cmFile').click(); }, cmImgRm:t => { delete S.cimg[t.dataset.id]; draw(); },
  editComment:t => { S.editC = {pid:t.dataset.id, cid:t.dataset.c}; draw(); setTimeout(() => $('ce-'+t.dataset.c)?.focus(), 120); },
  cancelEdit:() => { S.editC = null; draw(); },
  replyC:t => { const pid = t.dataset.id, c = (S.comments[pid]||[]).find(x => x.id === t.dataset.c); if (!c) return; S.reply[pid] = {cid:c.id, name:authorOf(c).name, aid:c.authorId}; S.open.add(pid); draw(); setTimeout(() => $('ci-'+pid)?.focus(), 150); },
  cancelReply:t => { delete S.reply[t.dataset.id]; draw(); },
  saveComment:async t => { const v = $('ce-'+t.dataset.c)?.value.trim(); if (!v) return toast('التعليق لا يمكن أن يكون فارغاً','error'); await updateDoc(doc(db,'posts',t.dataset.id,'comments',t.dataset.c),{text:v, edited:true, editedAt:serverTimestamp()}); S.editC = null; toast('تم تعديل التعليق'); },
  delComment:async t => { if (!(await dialog({title:'حذف التعليق', body:'هل تريد حذف هذا التعليق؟', confirm:'حذف', danger:true}))) return; const c = S.comments[t.dataset.id]?.find(x => x.id===t.dataset.c);
    await deleteDoc(doc(db,'posts',t.dataset.id,'comments',t.dataset.c)); await updateDoc(doc(db,'posts',t.dataset.id),{commentsCount:increment(-1)}); delFiles([{url:c?.audioUrl},{url:c?.imageUrl}]); toast('تم حذف التعليق'); }
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-a]');
  if (!e.target.closest('.menu-wrap')) document.querySelectorAll('.menu-wrap.open').forEach(x => x.classList.remove('open'));
  if (!t || !H[t.dataset.a]) return; if (t.dataset.a !== 'menu') document.querySelectorAll('.menu-wrap.open').forEach(x => x.classList.remove('open'));
  Promise.resolve(H[t.dataset.a](t, e)).catch(err => { console.error(err); toast('حدث خطأ — '+(err.code||err.message||''),'error'); }); });
document.addEventListener('input', e => { const t = e.target; if (t.classList.contains('c-input')) S.drafts[t.dataset.id] = t.value; });
document.addEventListener('change', async e => { const t = e.target;
  if (t.id === 'cmFile'){ const f = t.files[0], pid = S.cmT; t.value = ''; if (f && pid){ try { S.cimg[pid] = await shrink(f); toast('تمت إضافة الصورة — اضغط إرسال'); draw(); } catch(_){ toast('تعذّر قراءة الصورة','error'); } } } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') modals[modals.length-1]?._close();
  if (e.key === 'Enter'){ if (e.target.classList?.contains('c-input')){ e.preventDefault(); sendComment(e.target.dataset.id); } else if (e.target.id?.startsWith('ce-')){ e.preventDefault(); document.querySelector(`[data-a="saveComment"][data-c="${e.target.id.slice(3)}"]`)?.click(); } } });
// ضغطة مطولة على زر الإعجاب (لمس) لإظهار التفاعلات
let lp; document.addEventListener('pointerdown', e => { const w = e.target.closest('.react-wrap'); if (w && e.pointerType==='touch') lp = setTimeout(() => w.classList.add('pk'), 420); });
['pointerup','pointercancel'].forEach(ev => document.addEventListener(ev, () => clearTimeout(lp)));
document.addEventListener('pointerdown', e => { if (!e.target.closest('.react-wrap')) document.querySelectorAll('.react-wrap.pk').forEach(x => x.classList.remove('pk')); });

/* صورة مكسورة ما تسيبش أيقونة مكسورة: بديل واضح بدل الإطار الفاضي */
document.addEventListener('error', e => {
  const i = e.target;
  if (!i || i.tagName !== 'IMG' || i.dataset.mzFb) return;
  i.dataset.mzFb = '1';
  i.title = 'الصورة مش بتحمّل';
  if (i.closest('.av')) return;
  i.alt = 'الصورة مش بتحمّل';
  i.style.background = 'repeating-linear-gradient(45deg, rgba(0,0,0,.06) 0 10px, rgba(0,0,0,.02) 10px 20px)';
  i.style.minHeight = '120px';
  i.style.borderRadius = '12px';
}, true);

/* ============ 📡 البيانات اللحظية ============ */
const th = localStorage.getItem('meezan_theme') || 'light';
document.documentElement.setAttribute('data-theme', th); $('themeIc').className = th==='dark' ? 'fas fa-sun' : 'fas fa-moon';
$('sndIc').className = localStorage.getItem('meezan_snd')==='0' ? 'fas fa-volume-xmark' : 'fas fa-volume-high';
function rebuild(){ if (S.one) return; const m = new Map(); [S.feed, S.adP, S.myAdP].forEach(l => l.forEach(p => m.set(p.id, p))); S.posts = [...m.values()].filter(ok); syncSocialSubscriptions(); updAdCnt(); draw(); saveCache(); }
function updAdCnt(){ const n = S.myAdP.filter(p => adOn(p)).length, e = $('adCnt'); e.hidden = !n; e.textContent = ar(n); }
const J = x => JSON.parse(JSON.stringify(x, (k,v) => v && typeof v.toDate === 'function' ? {seconds:v.seconds, nanoseconds:v.nanoseconds} : v));
let sct;
function saveCache(){ if (S.one || document.querySelector('.lvx:not(.mini)')) return; clearTimeout(sct); sct = setTimeout(() => { try {
  const ps = S.posts.filter(p => p.isAd || S.feed.slice(0,40).some(f => f.id === p.id)), ids = new Set([uid, ADMIN, ...ps.map(p => p.authorId)]), users = {}, soc = {};
  ids.forEach(i => { if (S.users[i]) users[i] = S.users[i]; if (S.soc[i]) soc[i] = S.soc[i]; });
  IDB.set('kv','feed:'+uid, JSON.stringify(J({v:1, t:Date.now(), feed:S.feed.slice(0,40), adP:S.adP, myAdP:S.myAdP, users, soc, uids:[...S.uids], cfg:S.cfg, wal:S.wal, order:S.order, orderAt:S.orderAt}))); } catch(e){} }, 1500); }
async function loadCache(){ if (S.one) return; const raw = await IDB.get('kv','feed:'+uid); if (!raw || S.live.posts) return;
  try { const c = JSON.parse(raw); if (!c || c.v !== 1) return;
    S.feed = c.feed||[]; S.adP = c.adP||[]; S.myAdP = c.myAdP||[]; if (!S.live.users){ S.users = {...c.users, ...S.users}; S.uids = new Set(c.uids||[]); } if (!S.live.soc){ S.soc = c.soc||{}; S.loaded.soc = true; } if (!S.live.cfg) S.cfg = c.cfg||{};
    
    S.posts = [...new Map([...S.feed, ...S.adP, ...S.myAdP].map(p => [p.id,p])).values()].filter(ok); S.loaded.posts = true; $('bal').textContent = ar(c.wal||0); updAdCnt(); paint();
  } catch(e){} }
/* ============ 🚫 الحظر: على العميل بس — القائمة جاية مع user_social، مفيش أي قراءة زيادة ============ */
const blkMap = () => (S.soc[uid] && S.soc[uid].blocked) || {};
const isBlocked = id => !!(id && blkMap()[id]);
async function setBlock(target, on){
  if (!target || target === uid || target === ADMIN) return;
  await setDoc(doc(db,'user_social',uid), { blocked: { [target]: on ? true : deleteField() } }, { merge:true });
  S.soc[uid] = S.soc[uid] || {}; S.soc[uid].blocked = S.soc[uid].blocked || {};
  if (on) S.soc[uid].blocked[target] = true; else delete S.soc[uid].blocked[target];
  rebuild(); }
const ok = p => ((p.status||'published') === 'published' || p.authorId === uid) && !isBlocked(p.authorId);
function safeStories(){ try { return storiesBar(); } catch (e) { return ''; } }
loadCache();
const FEED_PAGE = 25;
let feedHead = [], feedCursor = null, feedMore = true, feedBusy = false;
const feedHistory = new Map();
function mergeFeed(){
  const merged = new Map([...feedHistory, ...feedHead.map(post => [post.id, post])]);
  S.feed = [...merged.values()].sort((a,b) => (tsd(b.createdAt)?.getTime()||0) - (tsd(a.createdAt)?.getTime()||0));
  S.loaded.posts = true;
  rebuild();
}
async function loadOlderFeed(){
  if (S.one || feedBusy || !feedMore || !feedCursor) return;
  feedBusy = true;
  let loaded = false;
  try {
    const snap = await getDocs(query(collection(db,'posts'), orderBy('createdAt','desc'), startAfter(feedCursor), limit(FEED_PAGE)));
    snap.docs.forEach(item => { feedHistory.set(item.id, {id:item.id, ...item.data()}); if (S.order && !S.order.includes(item.id)) S.order.push(item.id); });
    if (snap.docs.length) feedCursor = snap.docs[snap.docs.length-1];
    feedMore = snap.docs.length === FEED_PAGE;
    loaded = true;
    mergeFeed();
  } catch (error) { toast('تعذّر تحميل المنشورات الأقدم','error'); }
  finally { feedBusy = false; if (loaded && S.q.trim() && feedMore && S.feed.length < 100) loadOlderFeed(); }
}
const mapDocs = s => s.docs.map(d => ({id:d.id, ...d.data({serverTimestamps:'estimate'})}));
onSnapshot(doc(db,'users','all'), s => { S.live.users = true; const it = s.exists() ? s.data().items||[] : []; S.uids = new Set(it.map(u => u.id)); it.forEach(u => S.users[u.id] = u); draw(); saveCache(); });
onSnapshot(doc(db,'teachers','all'), s => { (s.exists() ? s.data().items||[] : []).forEach(u => S.users[u.id] = u); draw(); });
const socialSubscriptions = new Map();
function watchSocial(id){
  if (!id || socialSubscriptions.has(id)) return;
  socialSubscriptions.set(id, onSnapshot(doc(db,'user_social',id), snap => {
    S.soc[id] = snap.exists() ? snap.data() : {};
    if (id === uid) { S.live.soc = true; S.loaded.soc = true; backfill(); }
    draw(); saveCache();
  }, () => { if (id === uid) { S.loaded.soc = true; draw(); } }));
}
function syncSocialSubscriptions(){
  const needed=new Set([uid,...S.posts.map(post=>post.authorId)]);
  for(const [id,stop] of socialSubscriptions){if(!needed.has(id)){stop();socialSubscriptions.delete(id);}}
  needed.forEach(watchSocial);
}
watchSocial(uid);

cfgWatch(db, 'settings/postsConfig', s => { S.live.cfg = true; S.cfg = s.exists() ? s.data() : {}; const na = JSON.stringify(S.cfg.algo||{}); if (S._na !== undefined && S._na !== na) S.order = null; S._na = na; draw(); });
if (uid){
  onSnapshot(doc(db,'wallets',uid), s => { S.wal = s.exists() ? Number(s.data().balance||0) : 0; $('bal').textContent = ar(S.wal); walCb && walCb(); });
  onSnapshot(query(collection(db,'verifyRequests'), where('uid','==',uid)), s => { S.reqs = s.docs.map(d => ({id:d.id, ...d.data({serverTimestamps:'estimate'})})); }, () => {});
  /* إعلاناتي: تُجلب دائماً حتى لو كان المنشور خارج آخر 100 منشور */
  onSnapshot(query(collection(db,'posts'), where('authorId','==',uid), where('isAd','==',true)), s => { const cached = !!(s.metadata && s.metadata.fromCache); S.myAdP = mapDocs(s); if (cached && !S.myAdP.length && !S.live.posts) return; rebuild(); if (S.one) updAdCnt(); }, () => {});
}
if (S.one){ document.title = 'ميزان | منشور';
  onSnapshot(doc(db,'posts',S.one), s => { oneErr = false; const p = s.exists() ? {id:s.id, ...s.data({serverTimestamps:'estimate'})} : null; S.posts = p && ok(p) ? [p] : []; if (p) watchSocial(p.authorId); S.loaded.posts = true; if (S.posts.length && !S.open.has(S.one)) openComments(S.one); else draw(); }, () => { oneErr = true; S.posts = []; S.loaded.posts = true; draw(); });
} else {
  onSnapshot(query(collection(db,'posts'), orderBy('createdAt','desc'), limit(FEED_PAGE)), snap => {
    /* لقطة فاضية جاية من الكاش مش دليل إن مفيش منشورات: نستنى رد السيرفر */
    if (!S.live.posts && !snap.docs.length && snap.metadata && snap.metadata.fromCache) return;
    /* وأول رد فاضي مش دليل برضه: لو إحنا offline دي قراءة فاشلة، ولو مش offline نستنى ١٢ ثانية */
    if (!S.live.posts && !snap.docs.length) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) { feedErr = true; S.loaded.posts = true; draw(); return; }
      clearTimeout(feedEmptyT);
      feedEmptyT = setTimeout(() => { if (!S.live.posts) { S.live.posts = true; S.loaded.posts = true; draw(); } }, 12000);
      return;
    }
    if (!S.live.posts) S.order = null;
    S.live.posts = true;
    feedErr = false;
    const live = mapDocs(snap);
    const next = new Map(live.map(post => [post.id, post]));
    // An item removed from the live window may have shifted into history.
    feedHead.filter(post => !next.has(post.id)).forEach(post => {
      getDoc(doc(db, 'posts', post.id)).then(item => {
        if (item.exists()) feedHistory.set(item.id, {id:item.id, ...item.data()}); else feedHistory.delete(post.id);
        mergeFeed();
      }).catch(() => {});
    });
    feedHead = live;
    if (!feedCursor && snap.docs.length) feedCursor = snap.docs[snap.docs.length - 1];
    if (!feedHistory.size) feedMore = snap.docs.length === FEED_PAGE;
    mergeFeed();
  }, () => { if (!S.posts.length) { feedErr = true; S.loaded.posts = true; toast('تعذّر تحميل المنشورات','error'); draw(); } });
  /* كل الإعلانات المفعّلة (حتى القديمة) تُعرض للمستخدمين الآخرين ضمن الخلاصة */
  onSnapshot(query(collection(db,'posts'), where('isAd','==',true), limit(60)), s => { const cached = !!(s.metadata && s.metadata.fromCache); S.adP = mapDocs(s); /* لقطة كاش فاضية مش دليل إن مفيش منشورات */ if (cached && !S.adP.length && !S.live.posts) return; rebuild(); }, () => {});
}

/* ============ ➕ إضافات التوافق مع نسخة الأدمن: حالات + استطلاعات + بث + هدايا + بحث + محرر ============ */
const dd = d => ({id:d.id, ...d.data({serverTimestamps:'estimate'})});
const tms = x => tsd(x)?.getTime() || 0;
const clk = sec => `${Math.floor(sec/3600)?Math.floor(sec/3600)+':':''}${String(Math.floor(sec%3600/60)).padStart(2,'0')}:${String(Math.floor(sec%60)).padStart(2,'0')}`;
const blobToDataUrl = b => new Promise((r,j) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = j; f.readAsDataURL(b); });
const loadImg = src => new Promise((res, rej) => { const im = new Image(); if (/^https?:/i.test(src)) im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => rej(new Error('img')); im.src = src; });
/* ============ 📷 كاميرا من جوه التطبيق (من غير أي خدمة خارجية) ============ */
function camPickDevice(res){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture','environment');
  let done = false; const fin = f => { if (done) return; done = true; res(f || null); };
  inp.onchange = () => fin(inp.files && inp.files[0]);
  window.addEventListener('focus', () => setTimeout(() => { if (!done && !(inp.files && inp.files.length)) fin(null); }, 900), {once:true});
  inp.click();
}
function openCamera(){
  return new Promise(resolve => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return camPickDevice(resolve);
    let done = false, stream = null, facing = 'environment', shot = null, pvUrl = null;
    const ov = document.createElement('div'); ov.className = 'camx';
    ov.innerHTML = `
      <div class="cam-top">
        <button class="cam-ic" data-k="close" title="إغلاق"><i class="fas fa-xmark"></i></button>
        <div class="cam-t"><i class="fas fa-camera"></i> الكاميرا</div>
        <button class="cam-ic" data-k="grid" title="خطوط الشبكة"><i class="fas fa-border-all"></i></button>
      </div>
      <div class="cam-stage">
        <video id="camV" autoplay playsinline muted></video>
        <img id="camP" alt="">
        <div class="cam-grid" id="camG"></div>
        <div class="cam-msg" id="camM" hidden></div>
      </div>
      <div class="cam-bar" id="camBar">
        <button class="cam-ic" data-k="flip" title="تبديل الكاميرا"><i class="fas fa-camera-rotate"></i></button>
        <button class="cam-shutter" data-k="shot" title="التقاط صورة"><span></span></button>
        <button class="cam-ic" data-k="lib" title="من الجهاز"><i class="fas fa-images"></i></button>
      </div>
      <div class="cam-bar" id="camDone" hidden>
        <button class="btn ghost" data-k="retake"><i class="fas fa-rotate-left"></i> صورة تانية</button>
        <button class="btn primary" data-k="use"><i class="fas fa-check"></i> استخدام الصورة</button>
      </div>`;
    document.body.appendChild(ov);
    const V = ov.querySelector('#camV'), P = ov.querySelector('#camP'), M = ov.querySelector('#camM'),
          G = ov.querySelector('#camG'), bar = ov.querySelector('#camBar'), bar2 = ov.querySelector('#camDone');
    const say = t => { M.innerHTML = t || ''; M.hidden = !t; };
    const stop = () => { try { if (stream) stream.getTracks().forEach(t => t.stop()); } catch(_){} stream = null; };
    const fin = f => { if (done) return; done = true; stop(); if (pvUrl) { try { URL.revokeObjectURL(pvUrl); } catch(_){} } ov.remove(); resolve(f || null); };
    const live = () => { V.style.display = 'block'; P.style.display = 'none'; bar.hidden = false; bar2.hidden = true; say(''); };
    async function start(f){
      stop(); say('');
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio:false, video:{ facingMode:{ideal:f}, width:{ideal:1920}, height:{ideal:1080} } });
      } catch(err){
        const n = (err && err.name) || '';
        if (n === 'NotAllowedError' || n === 'SecurityError'){
          say('<b>المتصفح رفض فتح الكاميرا</b><br>لو ظهر لك طلب إذن اضغط «سماح». ولو رفضته قبل كده، افتحها من إعدادات الموقع (أيقونة القفل جنب العنوان) وحدّث الصفحة.<br><button class="btn xs primary" data-k="lib">صورة من كاميرا الجهاز</button>');
        } else if (n === 'NotFoundError' || n === 'OverconstrainedError'){
          say('<b>مفيش كاميرا متاحة على الجهاز</b><br><button class="btn xs primary" data-k="lib">صورة من الجهاز</button>');
        } else if (n === 'NotReadableError' || n === 'TrackStartError'){
          say('<b>الكاميرا مستخدمة في تطبيق تاني</b><br>اقفل التطبيق الآخر وجرّب تاني.<br><button class="btn xs primary" data-k="retry">إعادة المحاولة</button>');
        } else {
          say('<b>تعذر فتح الكاميرا</b><br><button class="btn xs primary" data-k="lib">صورة من كاميرا الجهاز</button>');
        }
        bar.hidden = true; return;
      }
      V.srcObject = stream; facing = f;
      V.style.transform = f === 'user' ? 'scaleX(-1)' : '';
      live();
      try { await V.play(); } catch(_){}
    }
    async function shoot(){
      if (!stream) return;
      const W = V.videoWidth || 1280, H = V.videoHeight || 720;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d');
      if (facing === 'user'){ x.translate(W, 0); x.scale(-1, 1); }
      try { x.drawImage(V, 0, 0, W, H); } catch(_){ return say('تعذر التقاط الصورة — جرّب تاني'); }
      const b = await new Promise(r => { try { c.toBlob(r, 'image/jpeg', .92); } catch(_){ r(null); } });
      if (!b) return say('تعذر التقاط الصورة — جرّب تاني');
      if (pvUrl) { try { URL.revokeObjectURL(pvUrl); } catch(_){} }
      pvUrl = URL.createObjectURL(b);
      shot = new File([b], 'camera-' + Date.now() + '.jpg', { type:'image/jpeg' });
      P.src = pvUrl; P.style.display = 'block'; V.style.display = 'none';
      bar.hidden = true; bar2.hidden = false; say('');
      stop();
    }
    ov.addEventListener('click', async e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k;
      if (k === 'close') fin(null);
      else if (k === 'grid') G.classList.toggle('on');
      else if (k === 'flip') start(facing === 'environment' ? 'user' : 'environment');
      else if (k === 'retake'){ shot = null; start(facing); }
      else if (k === 'shot') shoot();
      else if (k === 'use'){ if (shot) fin(shot); }
      else if (k === 'lib'){ stop(); camPickDevice(f => fin(f)); }
      else if (k === 'retry') start(facing);
    });
    start(facing);
  });
}
async function openImageEditor(src){
  let im; try { im = await loadImg(src); } catch(_){ toast('تعذر فتح الصورة للتعديل','error'); return null; }
  return new Promise(resolve => {
    const k0 = Math.min(1, 1600/Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width*k0); cv.height = Math.round(im.height*k0);
    const ctx = cv.getContext('2d'); ctx.drawImage(im,0,0,cv.width,cv.height);
    const COLORS = ['#E74C3C','#F5B041','#2ECC71','#3498DB','#9B59B6','#FFFFFF','#000000'], cl = v => Math.min(1, Math.max(0, v));
    let mode = 'draw', color = COLORS[0], size = 6, hist = [], drawing = false, last = null, crop = null, ratio = 0, done = false, filt = '', thumbs = null;
    const FILTERS = [['بدون',''],['حيوي','saturate(1.45) contrast(1.08)'],['كلاسيك','sepia(.35) saturate(1.25) contrast(1.05)'],['سينمائي','contrast(1.18) saturate(1.1) brightness(.94)'],['دافئ','sepia(.28) saturate(1.3) brightness(1.04)'],['بارد','hue-rotate(-14deg) saturate(1.15) brightness(1.03)'],['أبيض وأسود','grayscale(1) contrast(1.08)'],['ناعم','brightness(1.1) contrast(.9) saturate(1.06)'],['قديم','sepia(.6) contrast(1.12) brightness(1.02)'],['فينتاج','sepia(.3) contrast(1.22) saturate(.8) brightness(.95)'],['ليلي','brightness(.88) contrast(1.28) saturate(1.12)'],['صيفي','saturate(1.35) brightness(1.08) hue-rotate(9deg)'],['نيون','hue-rotate(200deg) saturate(1.5)']];
    const canFilt = (() => { try { return 'filter' in document.createElement('canvas').getContext('2d'); } catch(_){ return false; } })();
    if (!canFilt){ const fb = ov.querySelector('#ieF'); if (fb) fb.remove(); }
    const makeThumbs = () => { if (thumbs) return thumbs; const T = 96, k = Math.min(T/Math.max(im.width, im.height), 1);
      const base = document.createElement('canvas'); base.width = Math.max(1, Math.round(im.width*k)); base.height = Math.max(1, Math.round(im.height*k));
      const bx = base.getContext('2d'); bx.drawImage(im, 0, 0, base.width, base.height);
      thumbs = FILTERS.map(([n, f]) => { if (!f) { try { return [n, f, base.toDataURL('image/jpeg', .7)]; } catch(_){ return [n, f, src]; } }
        try { const c = document.createElement('canvas'); c.width = base.width; c.height = base.height; const x = c.getContext('2d'); x.filter = f; x.drawImage(base, 0, 0); return [n, f, c.toDataURL('image/jpeg', .7)]; }
        catch(_){ return [n, f, src]; } }); return thumbs; };
    const filterStrip = () => { const ts = makeThumbs();
      return `<div class="ie-fil">${ts.map(([n, f, u]) => `<button class="${filt === f ? 'on' : ''}" data-ie="filt:${esc(f)}" title="${esc(n)}"><img src="${u}" alt="${esc(n)}"${f && u === src ? ` style="filter:${esc(f)}"` : ''}><span>${esc(n)}</span></button>`).join('')}</div>`; };
    const ov = openModal(`${mh('تعديل الصورة — قص ورسم','fa-crop-simple')}<div class="mb">
      <div class="ie-tools"><button class="btn xs primary" id="ieD" data-ie="mode:draw"><i class="fas fa-pen"></i> رسم</button><button class="btn xs" id="ieC" data-ie="mode:crop"><i class="fas fa-crop-simple"></i> قص</button><button class="btn xs" data-ie="rot"><i class="fas fa-rotate-right"></i> تدوير</button><button class="btn xs" id="ieF" data-ie="mode:filter"><i class="fas fa-wand-magic-sparkles"></i> فلاتر</button><button class="btn xs" data-ie="undo"><i class="fas fa-rotate-left"></i> تراجع</button></div>
      <div class="ie-opts" id="ieO"></div><div class="ie-stage"><div class="ie-wrap" id="ieW"></div></div></div>
      <div class="mf"><button class="btn ghost" data-a="closeModal">إلغاء</button><button class="btn primary" id="ieOk"><i class="fas fa-check"></i> حفظ التعديل</button></div>`, {wide:true, onClose:() => { if (!done){ done = true; resolve(null); } }});
    const w = ov.querySelector('#ieW'); w.appendChild(cv);
    const pt = e => { const r = cv.getBoundingClientRect(); return {x:(e.clientX-r.left)*cv.width/r.width, y:(e.clientY-r.top)*cv.height/r.height, px:cl((e.clientX-r.left)/r.width), py:cl((e.clientY-r.top)/r.height)}; };
    const lw = () => size*cv.width/cv.getBoundingClientRect().width;
    const snap = () => { hist.push({w:cv.width, h:cv.height, d:ctx.getImageData(0,0,cv.width,cv.height)}); if (hist.length > 12) hist.shift(); };
    const box = () => { let b = w.querySelector('.ie-box'); if (!crop || mode!=='crop'){ b?.remove(); return; } if (!b){ b = document.createElement('div'); b.className = 'ie-box'; w.appendChild(b); }
      Object.assign(b.style, {left:Math.min(crop.x0,crop.x1)*100+'%', top:Math.min(crop.y0,crop.y1)*100+'%', width:Math.abs(crop.x1-crop.x0)*100+'%', height:Math.abs(crop.y1-crop.y0)*100+'%'}); };
    const fit = () => { if (!ratio || !crop) return; const W = cv.width, H = cv.height, dx = (crop.x1-crop.x0)*W, dy = (crop.y1-crop.y0)*H, sx = dx<0?-1:1, sy = dy<0?-1:1;
      let aw = Math.abs(dx), ah = aw/ratio; const mw = sx>0 ? (1-crop.x0)*W : crop.x0*W, mh2 = sy>0 ? (1-crop.y0)*H : crop.y0*H;
      if (ah > mh2){ ah = mh2; aw = ah*ratio; } if (aw > mw){ aw = mw; ah = aw/ratio; } crop.x1 = crop.x0 + sx*aw/W; crop.y1 = crop.y0 + sy*ah/H; };
    const opts = () => { ov.querySelector('#ieO').innerHTML = mode==='filter'
        ? filterStrip() + `<small style="font-weight:700;color:var(--text-sub)">الفلتر بيتحرق في الصورة وقت الحفظ — اللي هيتبعت هو اللي شايفه</small>`
        : mode==='draw'
        ? COLORS.map(c => `<span class="ie-sw ${c===color?'on':''}" data-ie="col:${c}" style="background:${c}"></span>`).join('') + `<input type="range" id="ieS" min="2" max="40" value="${size}" style="flex:1;min-width:100px;accent-color:var(--primary-lighter)">`
        : [['0','حر'],['1','1:1'],['1.3333','4:3'],['1.7778','16:9'],['0.75','3:4']].map(([v,t]) => `<button class="chip ${+v===ratio?'on':''}" data-ie="ratio:${v}">${t}</button>`).join('') + `<button class="btn xs ok" data-ie="apply"><i class="fas fa-check"></i> تطبيق القص</button><small style="font-weight:700;color:var(--text-sub)">اسحب على الصورة لتحديد المنطقة</small>`;
      ov.querySelector('#ieD').classList.toggle('primary', mode==='draw'); ov.querySelector('#ieC').classList.toggle('primary', mode==='crop'); const fb = ov.querySelector('#ieF'); if (fb) fb.classList.toggle('primary', mode==='filter');
      w.style.cursor = mode==='draw' ? 'crosshair' : mode==='crop' ? 'cell' : 'default'; };
    const undo = () => { const h = hist.pop(); if (!h) return toast('لا يوجد ما يُتراجع عنه','error'); cv.width = h.w; cv.height = h.h; ctx.putImageData(h.d,0,0); crop = null; box(); };
    const rot = () => { snap(); const t = document.createElement('canvas'); t.width = cv.height; t.height = cv.width; const c2 = t.getContext('2d'); c2.translate(t.width/2, t.height/2); c2.rotate(Math.PI/2); c2.drawImage(cv, -cv.width/2, -cv.height/2); cv.width = t.width; cv.height = t.height; ctx.drawImage(t,0,0); crop = null; box(); };
    const applyCrop = () => { if (!crop) return toast('حدّد منطقة القص بالسحب على الصورة','error');
      const l = Math.round(Math.min(crop.x0,crop.x1)*cv.width), t = Math.round(Math.min(crop.y0,crop.y1)*cv.height), cw = Math.round(Math.abs(crop.x1-crop.x0)*cv.width), ch = Math.round(Math.abs(crop.y1-crop.y0)*cv.height);
      if (cw < 10 || ch < 10) return toast('منطقة القص صغيرة جداً','error'); snap(); const d = ctx.getImageData(l,t,cw,ch); cv.width = cw; cv.height = ch; ctx.putImageData(d,0,0); crop = null; box(); };
    w.addEventListener('pointerdown', e => { w.setPointerCapture(e.pointerId); const p = pt(e); drawing = true;
      if (mode==='draw'){ snap(); last = p; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, lw()/2, 0, Math.PI*2); ctx.fill(); } else { crop = {x0:p.px, y0:p.py, x1:p.px, y1:p.py}; box(); } });
    w.addEventListener('pointermove', e => { if (!drawing) return; const p = pt(e);
      if (mode==='draw'){ ctx.strokeStyle = color; ctx.lineWidth = lw(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; }
      else { crop.x1 = p.px; crop.y1 = p.py; fit(); box(); } });
    ['pointerup','pointercancel'].forEach(ev => w.addEventListener(ev, () => { drawing = false; }));
    ov.addEventListener('click', e => { const b = e.target.closest('[data-ie]'); if (!b) return; const [k,v] = b.dataset.ie.split(':');
      if (k==='mode'){ mode = v; crop = null; box(); opts(); } else if (k==='col'){ color = v; opts(); } else if (k==='ratio'){ ratio = +v; fit(); box(); opts(); }
      else if (k==='filt'){ filt = v; cv.style.filter = filt || ''; opts(); const sb = ov.querySelector('.ie-fil button.on'); if (sb) try { sb.scrollIntoView({inline:'center', block:'nearest'}); } catch(_){} }
      else if (k==='rot') rot(); else if (k==='undo') undo(); else if (k==='apply') applyCrop(); });
    ov.addEventListener('input', e => { if (e.target.id==='ieS') size = +e.target.value; });
    ov.querySelector('#ieOk').onclick = () => { if (done) return; if (mode==='crop' && crop) applyCrop();
      let out = cv;
      if (filt){ try { const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; const tx2 = t.getContext('2d'); tx2.filter = filt; tx2.drawImage(cv, 0, 0); out = t; } catch(_){ toast('تعذر تطبيق الفلتر','error'); } }
      try { out.toBlob(b => { if (!b) return toast('تعذر حفظ الصورة','error'); done = true; resolve(b); ov._close(); }, 'image/jpeg', .92); } catch(_){ toast('تعذر حفظ الصورة (مصدر خارجي)','error'); } };
    opts();
  });
}
function vidDur(src){ return new Promise(res => { const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; const t = setTimeout(() => res(0), 10000);
  v.onloadedmetadata = () => { if (isFinite(v.duration)){ clearTimeout(t); res(v.duration); } else { v.ontimeupdate = () => { v.ontimeupdate = null; clearTimeout(t); const d = v.duration; v.currentTime = 0; res(isFinite(d) ? d : 0); }; v.currentTime = 1e7; } };
  v.onerror = () => { clearTimeout(t); res(0); }; v.src = src; }); }
async function openVideoTrimmer(src, {maxLen = Infinity} = {}){
  const dur = await vidDur(src); if (!dur){ toast('تعذر قراءة الفيديو','error'); return null; }
  return new Promise(resolve => {
    let done = false, busy = false, abort = false, s = 0, e = Math.min(dur, maxLen);
    const ov = openModal(`${mh('قص الفيديو','fa-scissors')}<div class="mb"><video id="vtV" src="${esc(src)}" controls playsinline preload="auto" style="width:100%;max-height:44vh;border-radius:14px;background:#000"></video>
      <div class="vt-r"><label>البداية <b id="vtSl"></b></label><input type="range" id="vtS" min="0" max="${dur}" step="0.1" value="0"></div>
      <div class="vt-r"><label>النهاية <b id="vtEl"></b></label><input type="range" id="vtE" min="0" max="${dur}" step="0.1" value="${e}"></div>
      <p class="dl-p" id="vtI" style="margin-top:10px"></p><div class="prog" id="vtP" hidden><div></div><span></span></div></div>
      <div class="mf"><button class="btn ghost" data-a="closeModal">إلغاء</button><button class="btn" id="vtPre"><i class="fas fa-play"></i> معاينة الجزء</button><button class="btn primary" id="vtOk"><i class="fas fa-scissors"></i> قص وحفظ</button></div>`, {wide:true, onClose:() => { abort = true; if (!done){ done = true; resolve(null); } }});
    const V = ov.querySelector('#vtV'), S = ov.querySelector('#vtS'), E = ov.querySelector('#vtE'), prog = ov.querySelector('#vtP'), okb = ov.querySelector('#vtOk');
    const lbl = () => { ov.querySelector('#vtSl').textContent = clk(s); ov.querySelector('#vtEl').textContent = clk(e); ov.querySelector('#vtI').innerHTML = `المدة المحددة: <b>${clk(e-s)}</b> من ${clk(dur)}${isFinite(maxLen) ? ` — الحد الأقصى ${clk(Math.min(maxLen,dur))}` : ''}`; };
    S.oninput = () => { s = +S.value; if (s > e-.5){ s = Math.max(0, e-.5); S.value = s; } if (e-s > maxLen){ e = s+maxLen; E.value = e; } V.currentTime = s; lbl(); };
    E.oninput = () => { e = +E.value; if (e < s+.5){ e = Math.min(dur, s+.5); E.value = e; } if (e-s > maxLen){ s = e-maxLen; S.value = s; } V.currentTime = Math.max(0, e-.1); lbl(); };
    ov.querySelector('#vtPre').onclick = () => { V.currentTime = s; V.play(); const chk = () => { if (V.currentTime >= e-.03){ V.pause(); V.removeEventListener('timeupdate', chk); } }; V.addEventListener('timeupdate', chk); };
    okb.onclick = async () => { if (busy) return; busy = true; okb.disabled = true;
      if (s < .05 && e >= dur-.05){ try { const b = await fetch(src).then(r => r.blob()); done = true; resolve(b); ov._close(); } catch(_){ toast('تعذر قراءة الفيديو','error'); busy = false; okb.disabled = false; } return; }
      const R = document.createElement('video'); R.src = src; R.playsInline = true; R.preload = 'auto'; R.style.cssText = 'position:fixed;left:-9999px;top:0;width:4px;height:4px;opacity:0'; document.body.appendChild(R);
      const cap = R.captureStream || R.mozCaptureStream;
      if (!cap || !window.MediaRecorder){ R.remove(); toast('متصفحك لا يدعم قص الفيديو — استخدم Chrome أو Firefox','error'); busy = false; okb.disabled = false; return; }
      prog.hidden = false; const setP = p => { prog.firstElementChild.style.width = (p*100)+'%'; prog.lastElementChild.textContent = `${Math.round(p*100)}% — لا تغلق النافذة`; }; setP(0);
      try {
        await new Promise((ok,no) => { R.onloadedmetadata = ok; R.onerror = no; if (R.readyState >= 1) ok(); });
        R.currentTime = s; await new Promise(ok => { R.onseeked = ok; setTimeout(ok,1500); });
        const stream = cap.call(R); let ac = null;
        try { ac = new (window.AudioContext || window.webkitAudioContext)(); await ac.resume(); const node = ac.createMediaElementSource(R), dest = ac.createMediaStreamDestination(); node.connect(dest);
          stream.getAudioTracks().forEach(t => stream.removeTrack(t)); dest.stream.getAudioTracks().forEach(t => stream.addTrack(t)); } catch(_){}
        const mime = ['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(m => MediaRecorder.isTypeSupported(m)) || '', ch = [];
        const mr = new MediaRecorder(stream, {...(mime?{mimeType:mime}:{}), videoBitsPerSecond:1400000, audioBitsPerSecond:96000});
        mr.ondataavailable = x => x.data.size && ch.push(x.data); const fin = new Promise(ok => mr.onstop = ok);
        mr.start(500); await R.play();
        await new Promise(ok => { const iv = setInterval(() => { setP(Math.min(1, Math.max(0, (R.currentTime-s)/(e-s)))); if (abort || R.currentTime >= e-.02 || R.ended){ clearInterval(iv); ok(); } }, 80); });
        R.pause(); if (mr.state !== 'inactive') mr.stop(); await fin; ac?.close().catch(() => {}); R.remove();
        if (abort) return; const blob = new Blob(ch, {type:(mime || 'video/webm').split(';')[0]}); done = true; resolve(blob); ov._close();
      } catch(err){ console.error(err); R.remove(); if (!abort){ toast('تعذر قص الفيديو','error'); busy = false; okb.disabled = false; prog.hidden = true; } }
    };
    lbl();
  });
}


const b64Blob = (d, type) => { d = String(d||''); const i = d.indexOf(';base64,'), bin = atob(i >= 0 ? d.slice(i+8) : d.split(',').pop()), u = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k); return new Blob([u], {type}); };
const liveOn = L => L.status === 'live' && (L.external || Date.now() - (tsd(L.lastAt || L.startedAt)?.getTime() || Date.now())) < 45000;
const liveBase = L => String(L.mime || 'video/webm').split(';')[0];
const chunkQ = id => query(collection(db,'live_chunks'), where('sid','==',id));
async function loadLiveBlob(id, type){
  const s = await getDocs(chunkQ(id)), a = s.docs.map(d => d.data()).sort((x,y) => x.i - y.i), parts = [];
  for (let j = 0; j < a.length; j++){ if (a[j].i !== j) break; parts.push(b64Blob(a[j].data, type)); }
  return {blob:new Blob(parts, {type}), n:parts.length, total:a.length};
}

const giftIco = g => g.img ? `<img src="${esc(g.img)}" alt="">` : `<span class="ic">${esc(g.icon||'🎁')}</span>`;
let giftsCb = null, walCb = null;
S.cgifts = {}; S.pgtmp = {};
const r2 = n => Math.round(n*100)/100;
const needChargeG = async () => { if (await dialog({title:'رصيد المحفظة لا يكفي', body:'رصيدك الحالي لا يكفي لإرسال هذه الهدية — اشحن المحفظة أولاً.', confirm:'شحن المحفظة'})) location.href = 'stor.html'; };
/* طابور الإرسال: الضغط السريع لا يضيع — الإرسالات المتتالية لنفس الهدية تُدمج في إرسال واحد */
const GQ = {list:[], busy:false, cost:0};
function gqAdd(job){ const same = GQ.list.find(x => x.key === job.key && !x.started);
  if (same){ same.qty += job.qty; same.total = r2(same.total + job.total); } else GQ.list.push({...job, started:false});
  GQ.cost = r2(GQ.cost + job.total); gqRun(); }
async function gqRun(){ if (GQ.busy) return; GQ.busy = true;
  while (GQ.list.length){ const j = GQ.list[0]; j.started = true;
    try { await j.run(j.qty, j.total); } catch(err){ console.error(err); if (/لا يكفي/.test(err.message||'')) toast('رصيدك لا يكفي — اشحن المحفظة','error'); else toast('تعذر إرسال الهدية'+(err.code?' — '+err.code:''),'error'); }
    GQ.list.shift(); GQ.cost = Math.max(0, r2(GQ.cost - j.total)); }
  GQ.busy = false; }
function giftPop(m){ giftFx({name:m.giftName||'', icon:m.giftIcon, img:m.giftImg}, m.text||'', 0); }
/* ============ 🎵 مكتبة الموسيقى (ملفات من إنتاجنا — مفيش أغاني تجارية) ============
   لو فيه كولكشن music في Firestore بيتقرا هو بدل الملفات، من غير أي تغيير في باقي الكود. */
const MUSIC_LOCAL = [
  {id:'lofi-study', t:'دراسة هادية', g:'lofi هادي مذاكرة', d:24},
  {id:'lofi-night', t:'ليل طويل', g:'lofi هادي ليل', d:24},
  {id:'chill-rain', t:'مطر خفيف', g:'chill هادي مطر', d:22},
  {id:'focus-drive', t:'تركيز', g:'focus تركيز', d:22},
  {id:'morning', t:'صباح', g:'صباح هادي morning', d:22},
  {id:'warm-keys', t:'كيبورد دافي', g:'كيبورد دافي chill', d:24},
  {id:'study-beat', t:'بيت مذاكرة', g:'بيت مذاكرة beat', d:24},
  {id:'quiet-room', t:'أوضة هادية', g:'هادي أوضة quiet', d:24}
];
let MUSIC = null;
const arNorm = v => String(v||'').toLowerCase()
  .replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
  .replace(/\s+/g,' ').trim();
async function lzMusic(){
  if (MUSIC) return MUSIC;
  try { const sn = await getDocs(query(collection(db,'music'), limit(60)));
    if (!sn.empty){ MUSIC = sn.docs.map(d => { const x = d.data()||{}; return {id:d.id, t:x.title||x.name||'', g:x.tags||x.genre||'', src:x.url||x.src||'', artist:x.artist||''}; }).filter(x => x.src);
      if (MUSIC.length) return MUSIC; } } catch(_){}
  MUSIC = MUSIC_LOCAL.map(x => ({...x, src:'music/'+x.id+'.mp3', artist:'ميزان'}));
  return MUSIC;
}
function openMusicSheet(onPick){
  const ov = openModal(`${mh('مكتبة الموسيقى','fa-music')}<div class="mb">
    <div class="ms-srch"><i class="fas fa-magnifying-glass"></i><input id="msQ" type="search" placeholder="ابحث باسم التراك أو النوع (lofi، هادي، مذاكرة…)"></div>
    <div id="msList"><div class="cm-loading"><i class="fas fa-spinner fa-spin"></i> جارٍ تحميل المكتبة…</div></div>
    <p class="dl-p" id="msN" style="margin-top:10px"></p></div>
    <div class="mf"><button class="btn ghost" data-a="closeModal">إغلاق</button></div>`, {});
  const list = ov.querySelector('#msList'), q = ov.querySelector('#msQ'), note = ov.querySelector('#msN');
  let all = [], audio = null, curId = null, playing = false;
  const stop = () => { if (audio){ try { audio.pause(); } catch(_){} } playing = false; curId = null; paintRows(); };
  const row = m => `<div class="msr" data-mid="${esc(m.id)}">
      <button class="ms-play" data-ms="play" data-id="${esc(m.id)}" aria-label="معاينة"><i class="fas ${curId===m.id&&playing?'fa-pause':'fa-play'}"></i></button>
      <div class="ms-i"><b>${esc(m.t)}</b><small>${esc(m.g||'')}${m.artist?` · ${esc(m.artist)}`:''}</small></div>
      <button class="btn xs primary" data-ms="add" data-id="${esc(m.id)}"><i class="fas fa-plus"></i> إضافة</button></div>`;
  function paintRows(){
    const k = arNorm(q.value);
    const res = !k ? all : all.filter(m => arNorm(m.t).includes(k) || arNorm(m.g).includes(k) || arNorm(m.artist||'').includes(k));
    list.innerHTML = res.length ? res.map(row).join('') : '<p class="dl-p">مفيش تراك بالاسم ده — جرّب كلمة تانية.</p>';
    note.textContent = res.length ? `${res.length} تراك متاح` : '';
  }
  lzMusic().then(m => { all = m; paintRows(); });
  q.addEventListener('input', paintRows);
  ov.addEventListener('click', async e => {
    const b = e.target.closest('[data-ms]'); if (!b) return;
    const m = all.find(x => x.id === b.dataset.id); if (!m) return;
    if (b.dataset.ms === 'play'){
      if (curId === m.id && playing){ stop(); return; }
      if (audio){ try { audio.pause(); } catch(_){} }
      audio = audio || new Audio(); audio.src = m.src; curId = m.id; playing = true;
      try { await audio.play(); } catch(_){ toast('تعذر تشغيل المعاينة','error'); playing = false; }
      audio.onended = () => { playing = false; paintRows(); };
      paintRows(); return;
    }
    if (b.dataset.ms === 'add'){ stop(); onPick && onPick(m); ov._close && ov._close(); }
  });
}
function giftSheet(o){
  if (!uid) return toast('سجّل الدخول أولاً','error');
  lzGifts();
  const prevG = giftsCb, ov = document.createElement('div'); ov.className = 'gsx'; let sel = null, qty = 1;
  const avail = () => r2(S.wal - GQ.cost);
  ov.innerHTML = `<div class="gsh"><div class="gsh-h"><div class="gsh-t"><i class="fas fa-gift"></i>${esc(o.title||'أرسل هدية')}</div><span class="gsh-w"><i class="fas fa-wallet"></i> <b id="gsW"></b> ج.م</span><button class="gsh-x" data-g="close" aria-label="إغلاق"><i class="fas fa-xmark"></i></button></div>${o.sub?`<div class="gsh-s">${o.sub}</div>`:''}<div class="gsh-g" id="gsG"></div><div class="gsh-q" id="gsQ" hidden></div></div>`;
  document.body.appendChild(ov);
  const G = ov.querySelector('#gsG'), Q = ov.querySelector('#gsQ'), q$ = x => ov.querySelector(x);
  const upd = () => { q$('#gsW').textContent = ar(avail()); if (!sel) return; const total = r2((Number(sel.price)||0) * qty), t = q$('#gsT'); if (t) t.textContent = ar(total); const r = q$('#gsR'); if (r) r.textContent = `يصل للمستلم ⁦${ar(r2(total/2))}⁩ ج.م`; };
  const grid = () => { G.innerHTML = S.gifts.map(g => `<button class="gsg ${sel && sel.id===g.id ? 'on' : ''}" data-g="pick:${esc(g.id)}">${giftIco(g)}<b>${esc(g.name)}</b><span class="gsp"><bdi>${ar(g.price)}</bdi> ج.م</span></button>`).join('') || '<div class="gs-empty">لا توجد هدايا متاحة حالياً</div>'; };
  const panel = () => { if (!sel){ Q.hidden = true; return; } Q.hidden = false;
    Q.innerHTML = `<div class="gq-top"><div class="gq-pv">${giftIco(sel)}</div><div class="gq-i"><b>${esc(sel.name)}</b><small><bdi>${ar(sel.price)}</bdi> ج.م للواحدة</small></div></div>
      <div class="gq-n"><button data-g="dec" aria-label="أقل">−</button><input id="gsN" type="number" min="1" max="999" value="${qty}" inputmode="numeric"><button data-g="inc" aria-label="أكثر">+</button></div>
      <div class="gq-chips">${[1,5,10,20,50,100].map(n => `<button class="${qty===n?'on':''}" data-g="set:${n}">×<bdi>${ar(n)}</bdi></button>`).join('')}</div>
      <div class="gq-sum">الإجمالي <b id="gsT"></b> ج.م${o.split ? '<small id="gsR"></small>' : ''}</div>
      <button class="gq-go" id="gsGo" data-g="send"><i class="fas fa-paper-plane"></i> إرسال</button>`; upd(); };
  const setQty = n => { qty = Math.max(1, Math.min(999, Math.floor(Number(n)) || 1)); panel(); };
  const close = () => { ov.remove(); giftsCb = prevG; walCb = null; document.removeEventListener('keydown', onK, true); };
  const onK = e => { if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  document.addEventListener('keydown', onK, true);
  giftsCb = () => { if (sel) sel = S.gifts.find(x => x.id === sel.id) || null; grid(); panel(); }; walCb = upd;
  ov.addEventListener('click', e => { if (e.target === ov) return close(); const b = e.target.closest('[data-g]'); if (!b) return; const [a, v] = b.dataset.g.split(':');
    if (a === 'close') close();
    else if (a === 'pick'){ sel = S.gifts.find(x => x.id === v) || null; qty = 1; grid(); panel(); }
    else if (a === 'inc') setQty(qty + 1); else if (a === 'dec') setQty(qty - 1); else if (a === 'set') setQty(v);
    else if (a === 'send' && sel){ const price = Number(sel.price)||0, total = r2(price*qty); if (!(price > 0)) return; if (avail() < total){ needChargeG(); return; }
      o.onSend(sel, qty, total); const go = q$('#gsGo'); if (o.keepOpen){ go.classList.remove('pulse'); void go.offsetWidth; go.classList.add('pulse'); upd(); } else close(); } });
  ov.addEventListener('input', e => { if (e.target.id === 'gsN'){ qty = Math.max(1, Math.min(999, Math.floor(Number(e.target.value)) || 1)); upd(); ov.querySelectorAll('.gq-chips button').forEach(b => b.classList.toggle('on', b.dataset.g === 'set:'+qty)); } });
  grid(); upd(); }
const cgifts = (pid, cid) => { const m = new Map(); (S.cgifts[pid]||[]).filter(x => x.cid === cid).forEach(x => { const k = x.giftId||x.giftName, e = m.get(k) || {n:0, img:x.giftImg, icon:x.giftIcon, name:x.giftName}; e.n += Number(x.qty)||1; m.set(k, e); });
  return m.size ? `<div class="cgf">${[...m.values()].map(e => `<span class="cgi" title="${esc(e.name||'')}">${giftIco({img:e.img, icon:e.icon})}<b>×<bdi>${ar(e.n)}</bdi></b></span>`).join('')}</div>` : ''; };
/* إرسال هدية لصاحب تعليق: يُخصم الكامل من المرسل ويُضاف النصف فقط لصاحب التعليق (معاملة واحدة) */
async function transferGift(toUid, g, qty, total, p, cid){
  const half = r2(total/2), id = Date.now()+'_'+Math.random().toString(36).slice(2,7), wS = doc(db,'wallets',uid), wR = doc(db,'wallets',toUid),
    tS = doc(db,'wallet_transactions','tx_'+id+'_s'), tR = doc(db,'wallet_transactions','tx_'+id+'_r'), gD = doc(db,'comment_gifts','cg_'+id), lbl = `${g.name}${qty>1?' ×'+qty:''}`;
  await runTransaction(db, async tx => { const a = await tx.get(wS), b = await tx.get(wR), bal = a.exists() ? Number(a.data().balance||0) : 0;
    if (bal - total < 0) throw new Error(`رصيدك (${bal}) لا يكفي`);
    const nb = r2(bal - total), rb = r2((b.exists() ? Number(b.data().balance||0) : 0) + half), now = new Date().toISOString(), rl = a.exists() && a.data().role || role, rr = (b.exists() && b.data().role) || S.users[toUid]?.role || null;
    tx.set(wS,{userId:uid,userName:uName(uid),role:rl,balance:nb,updatedAt:now},{merge:true});
    tx.set(wR,{userId:toUid,userName:uName(toUid),...(rr?{role:rr}:{}),balance:rb,updatedAt:now},{merge:true});
    tx.set(tS,{userId:uid,userName:uName(uid),role:rl,type:'debit',amount:total,balanceAfter:nb,label:`هدية تعليق: ${lbl}`,note:`إلى ${uName(toUid)}`,source:'comment_gift',by:uName(uid),createdAt:now,toUid,giftId:g.id,qty});
    tx.set(tR,{userId:toUid,userName:uName(toUid),...(rr?{role:rr}:{}),type:'credit',amount:half,balanceAfter:rb,label:`هدية مستلمة: ${lbl}`,note:`من ${uName(uid)} — ٥٠٪ من ${total} ج.م`,source:'comment_gift_received',by:uName(uid),createdAt:now,fromUid:uid,giftId:g.id,qty});
    tx.set(gD,{pid:p.id,cid,from:uid,fromName:uName(uid),to:toUid,giftId:g.id,giftName:g.name,giftIcon:g.icon||'',giftImg:g.img||'',qty,unitPrice:Number(g.price)||0,total,received:half,createdAt:serverTimestamp()});
    /* عدّاد الهدايا جوه نفس المعاملة — منشور قديم من غير الرقم بيتعامل كصفر وبيتكتب أول مرة بس لما تيجي هدية */
    if (!cid) tx.update(doc(db,'posts',p.id), { giftsCount: increment(1), giftsTotal: increment(r2(total)) }); });
  return half; }

/* ---------- البيانات اللحظية: كل تاب بيحمّل بياناته أول ما يتفتح ---------- */
/* قبل كده كانت أربع مستمعات شغالة مع كل فتح للصفحة (٢٠٠ حالة + ١٠٠ استطلاع + ٤٠ بث + كل الهدايا)
   حتى لو الطالب مش هيفتحهم. دلوقتي كل واحد بيبدأ عند الحاجة وبيقف لما تخرج من التاب. */
const LZ = {stories:null, storiesN:0, polls:null, pollsN:0, live:null, gifts:null};
function lzOff(k){ const u = LZ[k]; if (u){ try { u(); } catch(_){} LZ[k] = null; } }
function lzStories(n=80){ if (LZ.stories && LZ.storiesN === n) return; lzOff('stories'); LZ.storiesN = n;
  LZ.stories = onSnapshot(query(collection(db,'stories'), orderBy('createdAt','desc'), limit(n)), s => { S.live.stories = true; S.stories = s.docs.map(dd); draw(); saveStories(); }, () => {}); }
function lzPolls(n=20){ if (LZ.polls && LZ.pollsN === n) return; lzOff('polls'); LZ.pollsN = n;
  LZ.polls = onSnapshot(query(collection(db,'polls'), orderBy('createdAt','desc'), limit(n)), s => { S.polls = s.docs.map(dd); draw(); }, () => {}); }
function lzLive(){ if (LZ.live) return;
  LZ.live = onSnapshot(query(collection(db,'live_streams'), orderBy('startedAt','desc'), limit(40)), s => { S.lives = s.docs.map(dd); draw(); }, () => {}); }
function lzGifts(){ if (LZ.gifts) return;
  LZ.gifts = onSnapshot(collection(db,'live_gifts'), s => { S.gifts = s.docs.map(dd).sort((a,b) => (a.price||0)-(b.price||0)); S.gifts.forEach(g => { if (g.anim && String(g.anim).startsWith('fsm:')){ mLoad(g.anim); if (g.animType !== 'image') gfxVideoUrl(g.anim); } }); giftsCb && giftsCb(); }, () => {}); }
function lzSync(){ const t = S.tab || 'posts';
  lzPolls(t === 'polls' ? 20 : 8);            /* الفيد بيحتاج ٦ كروت، والتاب بيبدأ بـ٢٠ و«شوف أقدم» بتزوّد */
  if (t === 'live') lzLive(); else lzOff('live');
  if (t === 'posts') lzStories(25);            /* شريط الحالات: أحدث ٢٥ حالة كفاية للدايرة */
}
lzSync();
setInterval(() => { if (!document.hidden) draw(); }, 45000);

/* ---------- 🔗 المتابعة: توافق كامل مع نسخة الأدمن (follows + followersAdj) ---------- */
var bfDone = false;
function backfill(){ if (bfDone || !uid || !S.folLoaded || !S.loaded.soc) return; bfDone = true;
  const miss = Object.keys(following()).filter(t => following()[t] && t !== ADMIN && !S.fol[t]); if (!miss.length) return;
  for (let i = 0; i < miss.length; i += 400){ const b = writeBatch(db); miss.slice(i,i+400).forEach(t => b.set(doc(db,'follows',uid+'_'+t),{followerId:uid, followedId:t, by:'user', createdAt:serverTimestamp()},{merge:true})); b.commit().catch(() => {}); } }
if (uid) onSnapshot(query(collection(db,'follows'), where('followerId','==',uid)), s => { S.fol = {}; s.forEach(d => { const x = d.data(); if (x.followedId) S.fol[x.followedId] = true; }); S.folLoaded = true; backfill(); draw(); }, () => { S.folLoaded = false; });
// backfill runs in the existing user_social listener above.

/* ---------- 🔎 البحث + التبويبات ---------- */
const norm = s => String(s||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
const searchOk = p => { const q = norm(S.q).replace(/@/g,'').trim(); if (!q) return true; const a = authorOf(p), u = S.users[p.authorId] || {}, so = S.soc[p.authorId] || {}, em = String(u.email||'').split('@')[0],
  hay = norm([p.text, a.name, p.authorName, u.fullName, u.full_name, u.name, u.displayName, u.username, u.userName, u.user_name, u.handle, u.nickname, so.username, so.fullName, em, CMAP[p.category]?.name, p.sharedPost?.text, p.sharedPost?.authorName].join(' ')), flat = hay.replace(/\s+/g,'');
  return q.split(/\s+/).every(w => hay.includes(w)) || flat.includes(q.replace(/\s+/g,'')); };
const liveNow = () => S.lives.filter(liveOn);
const topBar = () => { const ln = liveNow().length, T = (k,ic,t) => `<button class="${S.tab===k?'on':''}" data-a="tab" data-t="${k}"><i class="fas ${ic}"></i>${t}${k==='live'&&ln?'<span class="dot"></span>':''}</button>`;
  const items = [];
  if (S.tab === 'posts') items.push({key:'srch', html:`<div class="card srch"><i class="fas fa-magnifying-glass"></i><input id="sq" type="search" placeholder="ابحث عن منشور (نص، اسم، تصنيف)…" autocomplete="off" enterkeyhint="search"><button id="sqx" data-a="sqClear" hidden aria-label="مسح"><i class="fas fa-xmark"></i></button></div>`});
  return items; };
const feedExtras = () => { const out = [];
  S.polls.filter(p => pollVisible(p) && pOpen(p)).slice(0,2).forEach(p => out.push({key:'pl'+p.id, html:pollCard(p)}));
  return out; };

/* ---------- 🔵 الحالات ---------- */
const stActive = st => tms(st.expiresAt) > Date.now();
const seenLocal = () => { try { return JSON.parse(localStorage.getItem('meezan_st_seen')||'{}'); } catch(_){ return {}; } };
const stSeen = st => st.authorId === uid || !!st.vby?.[fk(uid)] || !!seenLocal()[st.id];
function storyGroups(){ const g = new Map();
  S.stories.filter(stActive).sort((a,b) => tms(a.createdAt) - tms(b.createdAt)).forEach(st => { const k = isOff(st) ? ADMIN : st.authorId; if (!g.has(k)) g.set(k, []); g.get(k).push(st); });
  return [...g.entries()].map(([k,list]) => ({key:k, list, last:list[list.length-1], author:authorOf({authorId:k, isPlatform:k===ADMIN}), unseen:list.some(s => !stSeen(s))}))
    .sort((a,b) => (b.key===uid)-(a.key===uid) || (b.key===ADMIN)-(a.key===ADMIN) || (b.unseen-a.unseen) || tms(b.last.createdAt)-tms(a.last.createdAt)); }
const stBg = st => st.type==='text' ? `background:${esc(st.bg||BGS[0])}` : 'background:#111';
const stThumb = st => { const m = st.media?.[0];
  if (st.type==='image' && m) return `<img src="${esc(m.url)}" alt="" decoding="async">`;
  if (st.type==='video' && m) return `<video src="${esc(m.url)}" muted preload="metadata" playsinline></video>`;
  if (st.type==='audio') return '<i class="fas fa-microphone-lines"></i>';
  return esc((st.text||'').slice(0,50)); };
const storiesBar = () => { const gs = storyGroups();
  return `<div class="stbar"><button class="stcd mk" data-a="stNew" data-k="__mk"><div class="top">${avatar(uAvatar(S.users[uid]||me), uName(uid), 'av44')}</div><span class="plus"><i class="fas fa-plus"></i></span><b>إنشاء حالة</b></button>${gs.map(g => `<button class="stcd" data-a="stOpen" data-k="${esc(g.key)}"><div class="pvw" style="${stBg(g.last)}">${stThumb(g.last)}</div><span class="ring ${g.unseen?'new':''}">${avatar(g.author.avatar, g.author.name, 'av34', g.author.official)}</span><b>${g.key===uid?'حالتك':esc(g.author.name)}</b></button>`).join('')}</div>`; };

function openStories(key){
  const gs = storyGroups(), g0 = gs.findIndex(g => g.key === key); if (g0 < 0) return;
  let held = false, cur = null, hTm = null, noClickUntil = 0, gi = g0, si = Math.max(0, gs[g0].list.findIndex(s => !stSeen(s))), tm = null, closed = false;
  const ov = document.createElement('div'); ov.className = 'stvx'; document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  const stop = () => { clearTimeout(tm); tm = null; };
  const pause = () => { if (held || closed || !cur) return; held = true; clearTimeout(tm); tm = null;
    if (cur.M) cur.M.pause();
    else { cur.remain = Math.max(0, cur.remain - (Date.now() - cur.at)); cur.bar.style.transition = 'none'; cur.bar.style.width = ((1 - cur.remain/cur.total)*100)+'%'; } };
  const resume = () => { if (!held || closed || !cur) return; held = false;
    if (cur.M){ cur.M.play().catch(() => {}); tm = setTimeout(next, 95000); }
    else { cur.at = Date.now(); void cur.bar.offsetWidth; cur.bar.style.transition = `width ${cur.remain}ms linear`; cur.bar.style.width = '100%'; tm = setTimeout(next, cur.remain); } };
  const close = () => { if (closed) return; closed = true; stop(); clearTimeout(hTm); document.removeEventListener('keydown', onKey); ov.remove(); if (!modals.length) document.body.style.overflow = ''; draw(); };
  const next = () => { if (si < gs[gi].list.length-1){ si++; show(); } else if (gi < gs.length-1){ gi++; si = 0; show(); } else close(); };
  const prev = () => { if (si > 0){ si--; show(); } else if (gi > 0){ gi--; si = gs[gi].list.length-1; show(); } else show(); };
  const onKey = e => { if (e.key==='Escape') close(); else if (e.key==='ArrowLeft') next(); else if (e.key==='ArrowRight') prev(); };
  document.addEventListener('keydown', onKey);
  const foot = st => { const mine = st.authorId === uid, cur = st.reactions?.[uid];
    return mine ? `<span><i class="fas fa-eye"></i> <bdi>${ar(st.viewsCount||0)}</bdi> مشاهدة</span><span>${Object.values(st.reactions||{}).map(t => RMAP[t]?.emoji||'').join(' ')||'لا تفاعلات بعد'}</span>`
      : REACTIONS.map(r => `<button class="${cur===r.id?'on':''}" data-s="react:${r.id}" title="${r.label}">${r.emoji}</button>`).join(''); };
  function show(){ stop(); const g = gs[gi], st = g.list[si]; if (!st) return close(); const a = g.author, m = st.media?.[0], mine = st.authorId === uid;
    let body = '';
    if (st.type==='image' && m) body = `<img src="${esc(m.url)}" alt="">`;
    else if (st.type==='video' && m) body = `<video id="stM" src="${esc(m.url)}" autoplay playsinline></video>`;
    else if (st.type==='audio' && m) body = `<div class="au"><i class="fas fa-microphone-lines"></i><audio id="stM" src="${esc(m.url)}" autoplay controls></audio></div>`;
    else body = esc(st.text||'');
    ov.innerHTML = `<div class="stbars">${g.list.map((x,i) => `<i class="${i<si?'d':''}"><b id="stb${i}"></b></i>`).join('')}</div>
      <div class="sthd">${avatar(a.avatar, a.name, 'av34', a.official)}<div><b>${esc(a.name)}</b><small>${ago(st.createdAt)}</small></div><span style="flex:1"></span>${mine?'<button class="stbtn" data-s="del" title="حذف"><i class="fas fa-trash"></i></button>':''}<button class="stbtn" data-s="close"><i class="fas fa-xmark"></i></button></div>
      <div class="stbody" style="${stBg(st)}">${body}${st.type!=='text'&&st.text?`<div class="cap">${esc(st.text)}</div>`:''}</div>
      <button class="stnav l" data-s="next" aria-label="التالي"></button><button class="stnav r" data-s="prev" aria-label="السابق"></button>
      <div class="stft" id="stFt">${foot(st)}</div>`; tickAgo();
    const bar = ov.querySelector('#stb'+si), M = ov.querySelector('#stM'); held = false; cur = {bar, M, total:6000, remain:6000, at:Date.now()};
    if (M){ M.onended = next; M.ontimeupdate = () => { if (M.duration) bar.style.width = (M.currentTime/M.duration*100)+'%'; }; M.onerror = () => { if (!held) tm = setTimeout(next, 4000); }; tm = setTimeout(next, 95000); }
    else { requestAnimationFrame(() => requestAnimationFrame(() => { if (held || cur.bar !== bar) return; cur.at = Date.now(); bar.style.transition = 'width 6s linear'; bar.style.width = '100%'; })); tm = setTimeout(next, 6000); }
    if (!mine && !st.vby?.[fk(uid)] && !seenLocal()[st.id]){ const sl = seenLocal(); sl[st.id] = 1; const ks = Object.keys(sl); if (ks.length > 400) delete sl[ks[0]]; localStorage.setItem('meezan_st_seen', JSON.stringify(sl));
      updateDoc(doc(db,'stories',st.id),{viewsCount:increment(1), ['vby.'+fk(uid)]:true}).catch(() => {}); } }
  ov.addEventListener('pointerdown', e => { if (e.target.closest('.stbtn,.stft,.sthd,audio')) return; clearTimeout(hTm); hTm = setTimeout(() => { hTm = null; pause(); }, 140); });
  const rel = () => { clearTimeout(hTm); hTm = null; if (held){ resume(); noClickUntil = Date.now() + 350; } };
  ['pointerup','pointercancel','pointerleave'].forEach(n => ov.addEventListener(n, rel));
  ov.addEventListener('contextmenu', e => e.preventDefault());
  ov.addEventListener('click', async e => { if (Date.now() < noClickUntil) return; const b = e.target.closest('[data-s]'); if (!b) return; const [k, v] = b.dataset.s.split(':'), st = gs[gi].list[si];
    if (k==='close') close(); else if (k==='next') next(); else if (k==='prev') prev();
    else if (k==='react'){ const cur = st.reactions?.[uid]; try { await updateDoc(doc(db,'stories',st.id),{[`reactions.${uid}`]: cur===v ? deleteField() : v}); st.reactions = {...(st.reactions||{})}; if (cur===v) delete st.reactions[uid]; else { st.reactions[uid] = v; snd('react'); notify(st.authorId,'تفاعل جديد',`${uName(uid)} تفاعل ${RMAP[v].emoji} مع حالتك`,{url:LIST}); } ov.querySelector('#stFt').innerHTML = foot(st); } catch(_){ toast('تعذر التفاعل','error'); } }
    else if (k==='del'){ stop(); const ok = await dialog({title:'حذف الحالة', body:'سيتم حذف حالتك نهائياً.', confirm:'حذف', danger:true}); if (!ok){ show(); return; }
      try { delFiles(st.media); await deleteDoc(doc(db,'stories',st.id)); toast('تم حذف الحالة'); close(); } catch(_){ toast('فشل الحذف','error'); show(); } } });
  show(); }

let sst; const stKey = 'stories:'+uid;
function saveStories(){ clearTimeout(sst); sst = setTimeout(() => { try { const act = S.stories.filter(stActive), users = {}; act.forEach(x => { if (S.users[x.authorId]) users[x.authorId] = S.users[x.authorId]; });
  IDB.set('kv', stKey, JSON.stringify(J({v:1, stories:act, users}))); } catch(e){} }, 800); }
(async () => { try { const raw = await IDB.get('kv', stKey); if (!raw || S.live.stories) return; const c = JSON.parse(raw); if (!c || c.v !== 1) return;
  S.stories = c.stories || []; S.users = {...(c.users||{}), ...S.users}; draw(); } catch(e){} })();

function storyForm(){
  const ban = banned(); if (ban) return toast('أنت ممنوع من النشر'+(ban.reason?` — ${ban.reason}`:''),'error');
  const LIM = lim(), mx = Math.min(30, S.cfg.maxVideoSec||60); let type = 'text', bg = BGS[0], blob = null, rec = null, tm = null, busy = false;
  const ov = openModal(`${mh('إنشاء حالة','fa-circle-notch')}<div class="mb" id="sfRoot"></div><div class="mf"><button class="btn ghost" data-a="closeModal">إلغاء</button><button class="btn primary" id="sfGo"><i class="fas fa-paper-plane"></i> نشر الحالة</button></div><div class="prog" id="sfP" hidden style="margin:0 16px 14px"><div></div><span></span></div>`, {wide:true, onClose:() => { clearInterval(tm); try { rec?.state==='recording' && rec.stop(); } catch(_){} }}), root = ov.querySelector('#sfRoot');
  const TY = {text:['نص','fa-font'], image:['صورة','fa-image'], video:['فيديو','fa-video'], audio:['صوت','fa-microphone']};
  const draw0 = () => { const keep = root.querySelector('#sfTx')?.value || '';
    root.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${Object.entries(TY).map(([k,[t,ic]]) => `<button class="btn xs ${type===k?'primary':''}" data-ty="${k}"><i class="fas ${ic}"></i> ${t}</button>`).join('')}</div>
    ${type==='image'||type==='video' ? `<input class="inp" type="file" id="sfFile" accept="${type}/*"><div id="sfPrev" style="margin:8px 0"></div>` : ''}
    ${type==='audio' ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn danger" id="sfRec"><i class="fas fa-microphone"></i> بدء التسجيل</button><span id="sfTm" style="font-weight:800"></span><input class="inp" type="file" id="sfFile" accept="audio/*" style="flex:1;min-width:160px"></div><div id="sfPrev" style="margin:8px 0"></div>` : ''}
    <textarea class="inp" id="sfTx" rows="${type==='text'?4:2}" placeholder="${type==='text'?'اكتب حالتك…':'تعليق (اختياري)'}" style="margin:8px 0">${esc(keep)}</textarea>
    ${type==='text' ? `<div style="display:flex;gap:8px;flex-wrap:wrap">${BGS.map(b => `<span class="sfsw ${b===bg?'on':''}" data-bg="${esc(b)}" style="background:${b}"></span>`).join('')}</div>` : ''}
    <p class="dl-p" style="margin-top:10px;font-size:12.5px">تظهر الحالة لمدة ٢٤ ساعة ثم تختفي تلقائياً.</p>`; };
  const prev = () => { const p = root.querySelector('#sfPrev'); if (!p || !blob) return; const u = URL.createObjectURL(blob);
    p.innerHTML = type==='image' ? `<img src="${u}" style="max-width:100%;max-height:230px;border-radius:12px"><br><button class="btn xs" data-ed="1" style="margin-top:6px"><i class="fas fa-crop-simple"></i> قص / كتابة</button>`
      : type==='video' ? `<video src="${u}" controls style="max-width:100%;max-height:230px;border-radius:12px"></video><br><button class="btn xs" data-ed="1" style="margin-top:6px"><i class="fas fa-scissors"></i> قص الفيديو</button>` : `<audio src="${u}" controls></audio>`; };
  root.addEventListener('click', async e => { const t = e.target.closest('[data-ty],[data-bg],#sfRec,[data-ed]'); if (!t) return;
    if (t.dataset.ty){ type = t.dataset.ty; blob = null; draw0(); }
    else if (t.dataset.bg){ bg = t.dataset.bg; root.querySelectorAll('.sfsw').forEach(x => x.classList.toggle('on', x.dataset.bg===bg)); }
    else if (t.dataset.ed){ const u = URL.createObjectURL(blob), b = type==='image' ? await openImageEditor(u) : await openVideoTrimmer(u,{maxLen:mx}); if (b){ if (type==='video' && b.size > LIM.video*1048576) return toast(`الفيديو أكبر من ${LIM.video}MB`,'error'); blob = b; prev(); } }
    else if (t.id==='sfRec'){ if (rec){ rec.stop(); return; }
      try { const ms = await navigator.mediaDevices.getUserMedia({audio:true}); rec = new MediaRecorder(ms); const ch = []; let sec = 0; rec.ondataavailable = x => ch.push(x.data);
        rec.onstop = () => { clearInterval(tm); ms.getTracks().forEach(x => x.stop()); blob = new Blob(ch,{type:rec.mimeType||'audio/webm'}); rec = null; t.innerHTML = '<i class="fas fa-microphone"></i> إعادة التسجيل'; prev(); };
        rec.start(); t.innerHTML = '<i class="fas fa-stop"></i> إيقاف'; tm = setInterval(() => { sec++; const el = root.querySelector('#sfTm'); if (el) el.textContent = `${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`; if (sec >= 90) rec?.stop(); }, 1000);
      } catch(_){ toast('تعذر الوصول للميكروفون','error'); } } });
  root.addEventListener('change', async e => { if (e.target.id !== 'sfFile') return; let f = e.target.files[0]; if (!f) return;
    if (type==='image' && f.size > LIM.image*1048576) return toast(`الصورة أكبر من ${LIM.image}MB`,'error');
    if (type==='audio' && f.size > LIM.audio*1048576) return toast(`الملف الصوتي أكبر من ${LIM.audio}MB`,'error');
    if (type==='video'){ const u = URL.createObjectURL(f), dur = await vidDur(u);
      if (dur > mx+.5 || f.size > LIM.video*1048576){ toast(dur > mx+.5 ? `الحالة لا تزيد عن ${mx} ثانية — حدّد الجزء المطلوب` : `الفيديو أكبر من ${LIM.video}MB — قُصّه لتصغيره`,'error'); const b = await openVideoTrimmer(u,{maxLen:mx}); if (!b) return; if (b.size > LIM.video*1048576) return toast(`الفيديو بعد القص ما زال أكبر من ${LIM.video}MB`,'error'); f = b; } }
    blob = f; prev(); });
  ov.querySelector('#sfGo').onclick = async function(){ if (busy) return; const text = root.querySelector('#sfTx').value.trim(), b = this;
    if (type==='text' && !text) return toast('اكتب نص الحالة','error'); if (type!=='text' && !blob) return toast('اختر أو سجّل الملف أولاً','error');
    busy = true; b.disabled = true; b.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جارٍ النشر…'; const P0 = ov.querySelector('#sfP');
    try { let media = []; if (type!=='text'){ P0.hidden = false; const d = type==='image' ? await shrink(blob) : await blobToDataUrl(blob);
        media = [{type, url: await saveMedia(d, p => { P0.firstElementChild.style.width = (p*100)+'%'; P0.lastElementChild.textContent = Math.round(p*100)+'%'; })}]; }
      await addDoc(collection(db,'stories'),{authorId:uid, authorName:uName(uid), authorAvatar:uAvatar(S.users[uid]||me), isPlatform:false, type, text, bg, media, expiresAt:Timestamp.fromMillis(Date.now()+864e5), reactions:{}, viewsCount:0, createdAt:serverTimestamp()});
      toast('تم نشر الحالة'); ov._close(); } catch(err){ console.error(err); toast('فشل النشر — حاول مرة أخرى','error'); busy = false; b.disabled = false; b.innerHTML = 'إعادة المحاولة'; } };
  draw0(); }

/* ---------- 📊 الاستطلاعات ---------- */
const pvotes = (p,o) => Object.values(p.votes||{}).filter(a => (a||[]).includes(o)).length;
const pOpen = p => p.status !== 'closed' && (!p.expiresAt || tms(p.expiresAt) > Date.now());
const pollVisible = p => p.authorId === uid || !(p.groups||[]).length || p.groups.includes(me.grade || S.users[uid]?.grade || '');
function pollCard(p){ const tot = Object.keys(p.votes||{}).length, op = pOpen(p), mv = p.votes?.[uid] || [], show = mv.length > 0 || !op, a = authorOf({authorId:p.authorId, isPlatform:p.authorId===ADMIN}), own = p.authorId === uid;
  return `<article class="card pollc"><div class="ph">${avatarLink(a,'av40')}<div class="pm"><b>${nameLink(a)}${badge(a)}</b><small>${ago(p.createdAt)} · استطلاع رأي</small></div><span class="lvb ${op?'on':''}" style="${op?'background:var(--success)':''}">${op?'مفتوح':'مغلق'}</span></div>
  <h4 class="pq">${esc(p.question)}</h4>${p.multi?'<small style="color:var(--text-sub)">يمكنك اختيار أكثر من إجابة</small>':''}
  ${(p.options||[]).map(o => { const n = pvotes(p,o.id), pc = tot ? Math.round(n/tot*100) : 0, sel = mv.includes(o.id);
    return `<button class="popt ${sel?'on':''}" data-a="pvote" data-id="${p.id}" data-o="${esc(o.id)}" ${op?'':'disabled'}>${show?`<i class="pfill" style="width:${pc}%"></i>`:''}<span class="pt">${sel?'<i class="fas fa-circle-check" style="color:var(--primary-lighter)"></i> ':''}${esc(o.text)}</span>${show?`<span class="pn"><bdi>${ar(pc)}٪</bdi> <span class="dot">•</span> <bdi>${ar(n)}</bdi></span>`:''}</button>`; }).join('')}
  <div class="pf"><small><bdi>${ar(tot)}</bdi> مصوّت${p.expiresAt&&op?` · ينتهي ${new Date(tms(p.expiresAt)).toLocaleDateString('ar-EG',{day:'numeric',month:'short'})}`:''}</small>${own?`<button class="btn xs" data-a="pclose" data-id="${p.id}"><i class="fas ${op?'fa-lock':'fa-lock-open'}"></i> ${op?'إغلاق':'فتح'}</button><button class="btn xs danger" data-a="pdel" data-id="${p.id}"><i class="fas fa-trash"></i></button>`:''}</div></article>`; }
const pollItems = () => { const l = S.polls.filter(pollVisible), out = [{key:'newpoll', html:`<button class="btn primary" data-a="newPoll" style="width:100%;margin-bottom:12px"><i class="fas fa-plus"></i> إنشاء استطلاع رأي</button>`}];
  l.forEach(p => out.push({key:'pl'+p.id, html:pollCard(p)})); if (!l.length) out.push({key:'pe', html:emptyBox('fa-square-poll-vertical','لا توجد استطلاعات بعد','أنشئ أول استطلاع رأي!')});
  const lim = LZ.pollsN || 20;
  if (S.polls.length >= lim && lim < 100) out.push({key:'plmore', html:`<button class="btn" data-a="morePolls" style="width:100%;margin:12px 0"><i class="fas fa-chevron-down"></i> شوف استطلاعات أقدم</button>`});
  return out; };
function pollForm(){
  const ban = banned(); if (ban) return toast('أنت ممنوع من النشر','error');
  let opts = [{id:'o1',text:''},{id:'o2',text:''}];
  const ov = openModal(`${mh('استطلاع رأي جديد','fa-square-poll-vertical')}<div class="mb"><input class="inp" id="pqQ" placeholder="اكتب سؤال الاستطلاع" maxlength="200" style="margin-bottom:10px"><div id="pqO"></div><button class="btn xs" id="pqAdd"><i class="fas fa-plus"></i> إضافة خيار</button>
    <label style="display:flex;gap:8px;align-items:center;margin:12px 0;font-weight:800;cursor:pointer"><input type="checkbox" id="pqM"> السماح باختيارات متعددة</label>
    <label style="font-size:12.5px;font-weight:800;color:var(--text-sub)">مدة الاستطلاع</label><select class="sel" id="pqD" style="margin-top:6px"><option value="86400000">يوم واحد</option><option value="259200000">٣ أيام</option><option value="604800000" selected>أسبوع</option><option value="0">بدون حد زمني</option></select></div>
    <div class="mf"><button class="btn ghost" data-a="closeModal">إلغاء</button><button class="btn primary" id="pqGo"><i class="fas fa-paper-plane"></i> نشر</button></div>`), ob = ov.querySelector('#pqO');
  const draw1 = () => { ob.innerHTML = opts.map((o,k) => `<div class="poll-opt-row"><input class="inp" data-k="${k}" value="${esc(o.text)}" maxlength="80" placeholder="الخيار ${ar(k+1)}"><button class="btn xs danger" data-rm="${k}"><i class="fas fa-xmark"></i></button></div>`).join(''); };
  ob.addEventListener('input', e => { if (e.target.dataset.k != null) opts[+e.target.dataset.k].text = e.target.value; });
  ob.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; if (opts.length <= 2) return toast('لابد من خيارين على الأقل','error'); opts.splice(+b.dataset.rm,1); draw1(); });
  ov.querySelector('#pqAdd').onclick = () => { if (opts.length >= 8) return toast('الحد الأقصى ٨ خيارات','error'); opts.push({id:'o'+Date.now().toString(36), text:''}); draw1(); };
  ov.querySelector('#pqGo').onclick = async function(){ const question = ov.querySelector('#pqQ').value.trim(), clean = opts.filter(o => o.text.trim()).map(o => ({id:o.id, text:o.text.trim()}));
    if (!question) return toast('اكتب سؤال الاستطلاع','error'); if (clean.length < 2) return toast('أضف خيارين على الأقل','error');
    const dur = +ov.querySelector('#pqD').value; this.disabled = true;
    try { await addDoc(collection(db,'polls'),{question, options:clean, multi:ov.querySelector('#pqM').checked, groups:[], expiresAt:dur ? Timestamp.fromMillis(Date.now()+dur) : null, status:'open', votes:{}, authorId:uid, authorName:uName(uid), authorAvatar:uAvatar(S.users[uid]||me), createdAt:serverTimestamp()});
      toast('تم نشر الاستطلاع'); S.tab = 'polls'; ov._close(); lzSync(); draw(); } catch(e){ console.error(e); toast('فشل النشر','error'); this.disabled = false; } };
  draw1(); }

/* ============ 🎙️ بث المستخدم: طلب موافقة ← استوديو البث ============ */
const sleepMs = ms => new Promise(r => setTimeout(r, ms));
S.lreqs = [];
if (uid) onSnapshot(query(collection(db,'live_requests'), where('uid','==',uid)), s => { S.lreqs = s.docs.map(dd); draw(); }, () => {});
const needLive = () => S.cfg.requireLiveApproval === true;
const myLR = () => (S.lreqs||[]).slice().sort((a,b) => tms(b.createdAt) - tms(a.createdAt));
const lrPending = () => myLR().find(r => r.status === 'pending');
const lrApproved = () => myLR().find(r => r.status === 'approved');
/* تحقق نهائي لحظة بدء البث (يقرأ الإعداد والموافقة من السيرفر مباشرة) */
async function liveGateCheck(reqId){
  if (!uid) return {ok:false, msg:'سجّل الدخول أولاً'};
  if (banned()) return {ok:false, msg:'أنت ممنوع من النشر حالياً ولا يمكنك بدء بث'};
  let need = needLive();
  try { const c = await getDoc(doc(db,'settings','postsConfig')); if (c.exists()) need = c.data().requireLiveApproval === true; } catch(_){}
  if (!need) return {ok:true};
  if (!reqId) return {ok:false, msg:'يلزم الحصول على موافقة الإدارة أولاً'};
  try { const r = await getDoc(doc(db,'live_requests',reqId)); if (!r.exists() || r.data().uid !== uid || r.data().status !== 'approved') return {ok:false, msg:'لم تعد هذه الموافقة صالحة — أرسل طلباً جديداً'}; }
  catch(_){ return {ok:false, msg:'تعذّر التحقق من الموافقة — حاول مرة أخرى'}; }
  return {ok:true};
}
function liveGate(){
  if (!uid) return toast('سجّل الدخول أولاً','error');
  if (banned()) return toast('أنت ممنوع من النشر حالياً ولا يمكنك بدء بث','error');
  if (!needLive()) return userLiveStudio(null);
  const ap = lrApproved(); if (ap) return userLiveStudio(ap.id);
  const pe = lrPending(); if (pe) return liveReqPending(pe);
  liveReqForm();
}
function liveReqForm(){
  const last = myLR()[0], rej = last && last.status === 'rejected' ? last : null;
  const ov = openModal(`${mh('طلب بث مباشر','fa-tower-broadcast')}<div class="mb">
    ${rej?`<div class="dli" style="background:rgba(192,57,43,.1);color:var(--error)"><i class="fas fa-circle-info"></i><span>رُفض طلبك السابق${rej.rejectReason?` — ${esc(rej.rejectReason)}`:''}</span></div>`:''}
    <div class="dli"><i class="fas fa-circle-info"></i><span>لا يمكنك فتح البث إلا بعد موافقة الإدارة، وكل موافقة تصلح لبث واحد. سيصلك إشعار بالرد.</span></div>
    <label class="lbl">عنوان البث (اختياري)</label><input class="inp" id="lrT" maxlength="80" placeholder="عن ماذا سيكون البث؟"></div>
    <div class="mf"><button class="btn ghost" data-a="closeModal">إلغاء</button><button class="btn gold" id="lrGo"><i class="fas fa-paper-plane"></i> إرسال الطلب</button></div>`);
  ov.querySelector('#lrGo').onclick = async function(){
    if (lrPending()){ toast('لديك طلب قيد المراجعة بالفعل','error'); return ov._close(); }
    this.disabled = true;
    try { await addDoc(collection(db,'live_requests'),{uid, name:uName(uid), avatar:uAvatar(S.users[uid]||me), title:ov.querySelector('#lrT').value.trim().slice(0,80), status:'pending', createdAt:serverTimestamp()}); toast('تم إرسال طلب البث للإدارة'); ov._close(); }
    catch(e){ console.error(e); toast('تعذّر إرسال الطلب','error'); this.disabled = false; } };
}
function liveReqPending(pe){
  const ov = openModal(`${mh('طلب البث','fa-tower-broadcast')}<div class="mb" style="text-align:center;padding:26px 18px"><div style="font-size:46px;color:var(--warn)"><i class="fas fa-hourglass-half"></i></div><h3 style="margin:10px 0 6px">طلبك بانتظار موافقة الإدارة</h3><p style="color:var(--text-sub);font-size:13.5px;line-height:1.7">سيصلك إشعار فور الرد، وبعدها تضغط «بدء بث مباشر».</p></div>
    <div class="mf"><button class="btn ghost" data-a="closeModal">إغلاق</button><button class="btn danger" id="lrCx"><i class="fas fa-ban"></i> سحب الطلب</button></div>`);
  ov.querySelector('#lrCx').onclick = async () => { try { await deleteDoc(doc(db,'live_requests',pe.id)); toast('تم سحب الطلب'); ov._close(); } catch(_){ toast('تعذّر سحب الطلب','error'); } };
}
function liveStartCard(){
  if (!uid) return '';
  const need = needLive(), ap = need && lrApproved(), pe = need && !ap && lrPending(), last = myLR()[0], rej = need && !ap && !pe && last && last.status === 'rejected' ? last : null;
  let tt = 'ابدأ بثك المباشر', sub = 'افتح الكاميرا أو الميكروفون وتحدّث مع المشاهدين مباشرة', bt = '<i class="fas fa-circle"></i> بدء بث مباشر', cls = 'danger';
  if (need){
    if (ap){ tt = 'تمت الموافقة على بثك ✅'; sub = 'يمكنك بدء البث الآن'; }
    else if (pe){ tt = 'طلبك قيد المراجعة'; sub = 'سيصلك إشعار فور رد الإدارة'; bt = '<i class="fas fa-hourglass-half"></i> عرض الطلب'; cls = ''; }
    else { tt = 'اطلب إذن البث'; sub = rej ? `رُفض طلبك السابق${rej.rejectReason?' — '+esc(rej.rejectReason):''}` : 'يحتاج البث إلى موافقة الإدارة أولاً'; bt = '<i class="fas fa-paper-plane"></i> إرسال طلب بث'; cls = 'gold'; } }
  return `<div class="card lsc"><div class="lsc-i"><i class="fas fa-tower-broadcast"></i></div><div class="lsc-t"><b>${tt}</b><small>${sub}</small></div><button class="btn ${cls}" data-a="liveStart">${bt}</button></div>`;
}
function userLiveStudio(reqId){
{ const mm = document.querySelector('.lvx.mini'); if (mm && mm._close) mm._close(); const rm = document.querySelector('.rlx.mini'); if (rm) closeReels(); }
if (document.querySelector('.lvx')) return; try { window.__stopAll && window.__stopAll(); } catch(_){}
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ toast(window.isSecureContext ? 'المتصفح لا يدعم تشغيل الكاميرا — استخدم Chrome' : 'البث يحتاج فتح الصفحة عبر رابط آمن (https) وليس كملف مباشر', 'error'); return; }
const ov = document.createElement('div'); ov.className = 'lvx';
let ms = null, rec = null, sid = null, k = 0, t0 = 0, pausedMs = 0, pAt = 0, tm = null, hb = null, cd = null, q = Promise.resolve(), face = 'user', backlog = 0, starting = false, muted = false, camOff = false, paused = false, unsubC = null, closed = false, audioOnly = false, cover = '', mode = 'video', vsrc = null, scrS = null, coverImg = null, cv = null, cctx = null, out = null, tick = null, wk = null, unsubS = null, onHide = null;
  ov.dataset.host = '1'; ov.innerHTML = `<video id="lvV" autoplay muted playsinline></video><div class="lvcv" id="lvCv"><div class="ph" id="lvPh"><i class="fas fa-headphones"></i><div>بث صوتي فقط<br><small>اضغط زر الصورة لإضافة صورة تظهر للمشاهدين</small></div></div><img id="lvCvI" alt="" style="display:none"></div><div class="lvshade"></div>
    <div class="lvctr" id="lvCd"><div class="big" id="lvCn">10</div><div>يبدأ البث بعد لحظات… استعد</div></div>
    <div class="lvctr" id="lvPz"><i class="fas fa-circle-pause"></i><div>البث متوقف مؤقتاً</div></div>
    <div class="lvctr" id="lvCo"><i class="fas fa-video-slash"></i><div>الكاميرا مغلقة</div></div>
    <div class="lvtop"><button class="rb" id="lvX" title="إغلاق"><i class="fas fa-xmark"></i></button><span class="lvt" id="lvT">جاهز</span><button class="lvvw" id="lvVw" title="المشاهدون"><i class="fas fa-eye"></i> <b id="lvVn">٠</b></button><input class="lvn" id="lvN" placeholder="عنوان البث…" maxlength="80"><button class="lvend" id="lvEnd">إنهاء</button></div>
    <div class="lvside"><button class="rb" id="lvAu" title="بث صوتي فقط"><i class="fas fa-headphones"></i></button><button class="rb" id="lvSc" title="مشاركة الشاشة"><i class="fas fa-desktop"></i></button><button class="rb" id="lvIm" title="تغيير الصورة" style="display:none"><i class="fas fa-image"></i></button><input type="file" id="lvFile" accept="image/*" hidden><button class="rb" id="lvF" title="تبديل الكاميرا"><i class="fas fa-camera-rotate"></i></button><button class="rb" id="lvM" title="كتم/تشغيل الصوت"><i class="fas fa-microphone"></i></button><button class="rb" id="lvC" title="إغلاق/تشغيل الكاميرا"><i class="fas fa-video"></i></button><button class="rb" id="lvP" title="إيقاف مؤقت" style="display:none"><i class="fas fa-pause"></i></button></div>
    <div class="lvcm" id="lvCm"></div>
    <div class="lvbar"><button class="lvgo" id="lvGo"></button><div class="lvin" id="lvIn"><input id="lvCi" placeholder="اكتب تعليقاً…" maxlength="300"><button id="lvCs" title="إرسال"><i class="fas fa-paper-plane"></i></button></div></div>
    <div class="lvsh" id="lvSh"></div>`;
  document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  const $$ = s => ov.querySelector(s), v = $$('#lvV'), go = $$('#lvGo'), T = $$('#lvT'), feed = $$('#lvCm'), sh = $$('#lvSh');
  const GO = '<i class="fas fa-circle"></i> بدء البث';  go.innerHTML = GO;
  const elapsed = () => (Date.now() - t0 - pausedMs - (paused ? Date.now() - pAt : 0)) / 1000;
  const upd = d => sid ? updateDoc(doc(db,'live_streams',sid), d).catch(() => {}) : null;
  async function cam(){
    try { if (!ms){ const raw = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true}}); ms = MIX.wrap(raw); MIX.micOn(!muted); } }
    catch(_){ toast('تعذر تشغيل الميكروفون — اسمح بالصلاحيات','error'); return; }
    await showSrc(); }
  function stopVis(){ try { MIX.sysOn(null); } catch(_){} [vsrc, scrS].forEach(x => x && x.getTracks().forEach(t => { t.onended = null; t.stop(); })); vsrc = null; scrS = null; }
  async function showSrc(){
    stopVis(); if (mode === 'audio'){ v.srcObject = null; return; }
    try {
      if (mode === 'screen'){
        if (!navigator.mediaDevices.getDisplayMedia) throw new Error('nodisplay');
        scrS = await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:15, max:24}}, audio:true}); vsrc = scrS; MIX.sysOn(scrS);
        const vt = scrS.getVideoTracks()[0]; if (vt) vt.onended = () => { if (mode === 'screen') setMode('video'); };
      } else vsrc = await navigator.mediaDevices.getUserMedia({video:{facingMode:face, width:{ideal:854}, height:{ideal:480}, frameRate:{ideal:24, max:30}}});
      v.srcObject = vsrc; v.style.objectFit = mode === 'screen' ? 'contain' : ''; v.classList.toggle('mir', mode === 'video' && face === 'user');
    } catch(_){ if (mode === 'screen'){ toast('تعذر مشاركة الشاشة — اسمح بها أو جرّب من الكمبيوتر','error'); setMode('video'); } else toast('تعذر تشغيل الكاميرا — اسمح بالصلاحيات','error'); } }
  function loadCover(){ if (cover){ coverImg = new Image(); coverImg.src = cover; } else coverImg = null; }
  function drawFrame(){ if (!cctx) return; const W = cv.width, H = cv.height, c = cctx; c.fillStyle = '#000'; c.fillRect(0,0,W,H);
    const fit = (el, w, h, cov) => { const k = cov ? Math.max(W/w, H/h) : Math.min(W/w, H/h), dw = w*k, dh = h*k; c.drawImage(el, (W-dw)/2, (H-dh)/2, dw, dh); };
    try {
      if (mode === 'audio'){ const g = c.createRadialGradient(W/2, H*.4, 10, W/2, H*.4, Math.max(W,H)*.7); g.addColorStop(0,'#1d2a24'); g.addColorStop(1,'#050505'); c.fillStyle = g; c.fillRect(0,0,W,H);
        if (coverImg && coverImg.complete && coverImg.naturalWidth) fit(coverImg, coverImg.naturalWidth, coverImg.naturalHeight, false);
        else { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = Math.round(Math.min(W,H)*.28) + 'px sans-serif'; c.fillText('🎧', W/2, H*.42); c.fillStyle = '#C9A961'; c.font = '700 ' + Math.round(Math.min(W,H)*.06) + 'px sans-serif'; c.fillText('بث صوتي', W/2, H*.66); } }
      else if (mode === 'video' && camOff){ }
      else if (v.videoWidth) fit(v, v.videoWidth, v.videoHeight, mode === 'video');
    } catch(_){} }
  function startOut(){ stopOut(); const portrait = (v.videoHeight > v.videoWidth) || (!v.videoWidth && innerHeight > innerWidth);
    cv = document.createElement('canvas'); cv.width = portrait ? 480 : 854; cv.height = portrait ? 854 : 480; cctx = cv.getContext('2d'); drawFrame();
    out = new MediaStream([...cv.captureStream(24).getVideoTracks(), ...ms.getAudioTracks()]);
    try { const bl = new Blob(['setInterval(function(){postMessage(0)},42)'], {type:'text/javascript'}); wk = new Worker(URL.createObjectURL(bl)); wk.onmessage = drawFrame; } catch(_){ tick = setInterval(drawFrame, 42); } }
  function stopOut(){ try { wk && wk.terminate(); } catch(_){} wk = null; clearInterval(tick); tick = null; try { out && out.getVideoTracks().forEach(t => t.stop()); } catch(_){} out = null; cctx = null; cv = null; }
  /* ---- 🎧 بث صوتي فقط + صورة العرض ---- */
  const showCover = () => { const i = $$('#lvCvI'); if (cover){ i.src = cover; i.style.display = 'block'; $$('#lvPh').style.display = 'none'; } else { i.style.display = 'none'; $$('#lvPh').style.display = 'flex'; } };
  const imgToCover = file => new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const M = 720, r = Math.min(M/im.width, M/im.height, 1), c = document.createElement('canvas'); c.width = Math.max(1,Math.round(im.width*r)); c.height = Math.max(1,Math.round(im.height*r)); c.getContext('2d').drawImage(im,0,0,c.width,c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg',0.8)); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); }; im.src = u; });
  function setMode(m){ if (mode === m) return; mode = m; audioOnly = m === 'audio'; const a = m === 'audio';
    $$('#lvCv').style.display = a ? 'flex' : 'none'; $$('#lvF').style.display = m === 'video' ? '' : 'none'; $$('#lvC').style.display = m === 'video' ? '' : 'none'; $$('#lvIm').style.display = a ? '' : 'none'; $$('#lvCo').style.display = 'none';
    const b = $$('#lvAu'), sc = $$('#lvSc'); b.classList.toggle('on', a); b.title = a ? 'العودة للبث بالفيديو' : 'بث صوتي فقط'; sc.classList.toggle('on', m === 'screen'); sc.title = m === 'screen' ? 'إيقاف مشاركة الشاشة' : 'مشاركة الشاشة';
    if (a){ showCover(); loadCover(); } camOff = false; const cb = $$('#lvC'); cb.classList.remove('off'); cb.innerHTML = '<i class="fas fa-video"></i>';
    upd({mode:m, camOff:false, lastAt:serverTimestamp()}); showSrc(); }
  $$('#lvAu').onclick = () => setMode(mode === 'audio' ? 'video' : 'audio');
  $$('#lvSc').onclick = () => setMode(mode === 'screen' ? 'video' : 'screen'); if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) $$('#lvSc').style.display = 'none';
  $$('#lvIm').onclick = () => $$('#lvFile').click();
  $$('#lvFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { cover = await imgToCover(f); showCover(); loadCover(); if (sid){ await updateDoc(doc(db,'live_streams',sid),{cover, coverAt:serverTimestamp(), lastAt:serverTimestamp()}); toast('تم تغيير الصورة'); } } catch(_){ toast('تعذّر قراءة الصورة','error'); } };
  /* ---- التحكم: كاميرا / صوت / إيقاف مؤقت ---- */
  $$('#lvF').onclick = () => { face = face==='user' ? 'environment' : 'user'; if (mode === 'video') showSrc(); };
  $$('#lvM').onclick = () => { muted = !muted; MIX.micOn(!muted); const b = $$('#lvM'); b.classList.toggle('off', muted); b.innerHTML = `<i class="fas ${muted?'fa-microphone-slash':'fa-microphone'}"></i>`; upd({muted}); };
  $$('#lvC').onclick = () => { camOff = !camOff; ms?.getVideoTracks().forEach(t => t.enabled = !camOff); const b = $$('#lvC'); b.classList.toggle('off', camOff); b.innerHTML = `<i class="fas ${camOff?'fa-video-slash':'fa-video'}"></i>`; $$('#lvCo').style.display = camOff ? 'flex' : 'none'; upd({camOff}); };
  $$('#lvP').onclick = () => { if (!rec) return; paused = !paused;
    try { paused ? rec.pause() : rec.resume(); } catch(_){}
    if (paused) pAt = Date.now(); else pausedMs += Date.now() - pAt;
    const b = $$('#lvP'); b.classList.toggle('on', paused); b.innerHTML = `<i class="fas ${paused?'fa-play':'fa-pause'}"></i>`; b.title = paused ? 'استئناف البث' : 'إيقاف مؤقت'; $$('#lvPz').style.display = paused ? 'flex' : 'none';
    T.className = 'lvt ' + (paused ? 'pz' : 'live'); upd({paused, lastAt:serverTimestamp()}); toast(paused ? 'تم إيقاف البث مؤقتاً' : 'تم استئناف البث'); };
  /* ---- العدّ التنازلي وبدء البث ---- */
  function cancelCd(){ clearInterval(cd); cd = null; $$('#lvCd').style.display = 'none'; go.innerHTML = GO; T.textContent = 'جاهز'; }
  async function startCd(){
    if (starting || cd || rec) return; if (!ms) await cam(); if (!ms) return;
    let n = 10; $$('#lvCn').textContent = n; $$('#lvCd').style.display = 'flex'; T.textContent = 'العدّ التنازلي'; go.innerHTML = '<i class="fas fa-xmark"></i> إلغاء العدّ';
    cd = setInterval(() => { n--; if (n <= 0){ clearInterval(cd); cd = null; $$('#lvCd').style.display = 'none'; begin(); } else $$('#lvCn').textContent = n; }, 1000);
  }
  async function begin(){
    if (starting || rec) return; if (!ms || !window.MediaRecorder){ go.innerHTML = GO; return toast('المتصفح لا يدعم البث — استخدم Chrome','error'); }
    starting = true; let id = null;
    const mime = ['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(m => MediaRecorder.isTypeSupported(m)) || '', dmime = 'video/webm', base = (mime || dmime).split(';')[0], title = $$('#lvN').value.trim();
    try {
      const gate = await liveGateCheck(reqId); if (!gate.ok){ starting = false; go.innerHTML = GO; T.textContent = 'جاهز'; return toast(gate.msg,'error'); }
      const ref = await addDoc(collection(db,'live_streams'),{title:title||(mode==='audio'?'بث صوتي':mode==='screen'?'مشاركة شاشة':'بث مباشر'), hostId:uid, hostName:uName(uid), hostAvatar:uAvatar(S.users[uid]||me), hostRole:'user', status:'live', paused:false, camOff:mode==='video'?camOff:false, muted, audioOnly:false, mode, cover:'', mime:mime||dmime, chunks:0, duration:0, startedAt:serverTimestamp(), lastAt:serverTimestamp()});
      id = sid = ref.id; if (reqId) updateDoc(doc(db,'live_requests',reqId),{status:'used', sid:id, usedAt:serverTimestamp()}).catch(() => {});
      k = 0; t0 = Date.now(); pausedMs = 0; paused = false; backlog = 0;
      startOut(); const r = new MediaRecorder(out, {...(mime?{mimeType:mime}:{}), videoBitsPerSecond:600000, videoKeyFrameIntervalDuration:1000, audioBitsPerSecond:64000}); rec = r;
      /* رفع الأجزاء: 3 بالتوازي + مهلة 15ث + إعادة محاولة — جزء واحد معلّق ما يوقفش البث */
      const LIMIT = 4; let run = 0; const wq = [], doneS = new Set(); let front = -1; const markDone = n => { doneS.add(n); while (doneS.has(front+1)) front++; };
      const slot = () => new Promise(res => { const g2 = () => { run++; res(); }; run < LIMIT ? g2() : wq.push(g2); }), free = () => { run--; wq.shift()?.(); };
      const sendChunk = async (n, blob) => { for (let a = 0; a < 5; a++){ try { const d = await blobToDataUrl(new Blob([blob], {type:base})), b = writeBatch(db);
            b.set(doc(db,'live_chunks',`${id}_${n}`),{sid:id, i:n, data:d, createdAt:serverTimestamp()});
            await Promise.race([b.commit(), new Promise((_,rej) => setTimeout(() => rej(new Error('timeout')), 10000))]); markDone(n); return true;
          } catch(err){ console.warn('chunk retry', n, a, err); await sleepMs(700*(a+1)); } } console.error('chunk lost', n); markDone(n); return false; };
      r.ondataavailable = e => { if (!e.data.size) return; const n = k++; backlog++;
        const pr = (async () => { await slot(); try { await sendChunk(n, e.data); } finally { free(); backlog--; } })(); q = Promise.all([q, pr.catch(() => {})]);
        if (n === 0) upd({chunks:1, lastAt:serverTimestamp()}); };
      r.start(1000);
      unsubS = onSnapshot(doc(db,'live_streams',id), s => { if (rec && sid === id && s.exists() && s.data().status === 'ended'){ toast('أنهت الإدارة هذا البث','error'); closeAll(); } }, () => {});
      onHide = () => { if (sid) updateDoc(doc(db,'live_streams',sid),{status:'ended', paused:false, endedAt:serverTimestamp(), duration:Math.round(elapsed())}).catch(() => {}); }; addEventListener('pagehide', onHide);
      hb = setInterval(() => upd({lastAt:serverTimestamp(), chunks:k, head:front, duration:Math.round(elapsed())}), 15000);   // يُبقي البث "مباشراً" حتى أثناء الإيقاف المؤقت
      listenComments(id); listenViewers(id);
      go.style.display = 'none'; $$('#lvIn').style.display = 'flex'; $$('#lvEnd').style.display = 'inline-block'; $$('#lvP').style.display = 'flex'; $$('#lvN').readOnly = true;
      T.className = 'lvt live';
      tm = setInterval(() => { T.textContent = (paused ? '⏸ متوقف ' : '● مباشر ') + clk(elapsed()); if (!paused && backlog > 3) T.textContent += ' ⚠️'; }, 500);
    } catch(e){ console.error(e); toast('فشل بدء البث — تحقق من الصلاحيات','error'); if (id) updateDoc(doc(db,'live_streams',id),{status:'ended', endedAt:serverTimestamp()}).catch(() => {}); rec = null; sid = null; go.innerHTML = GO; }
    starting = false;
  }
  function endNow(){   // إنهاء فوري: الحالة تتغير الآن، وآخر جزء يُحفظ في الخلفية
    clearInterval(tm); clearInterval(cd); clearInterval(hb); clearInterval(vtk); cd = null; unsubC?.(); unsubC = null; unsubV?.(); unsubV = null; unsubS?.(); unsubS = null; if (onHide){ removeEventListener('pagehide', onHide); onHide = null; }
    const r = rec, id = sid, dur = Math.round(elapsed()); rec = null; sid = null;
    const fin = new Promise(res => r ? r.addEventListener('stop', res, {once:true}) : res());
    try { if (r && r.state !== 'inactive') r.stop(); } catch(_){}
    stopOut(); stopVis(); ms?.getTracks().forEach(x => x.stop()); ms = null;
    if (!id) return;
    updateDoc(doc(db,'live_streams',id),{status:'ended', paused:false, endedAt:serverTimestamp(), duration:dur}).catch(() => {});
    Promise.race([fin, new Promise(res => setTimeout(res,3000))]).then(() => Promise.race([q, new Promise(res => setTimeout(res,20000))])).then(() => updateDoc(doc(db,'live_streams',id),{chunks:k, duration:dur, finalized:true})).catch(() => {});
  }
  function closeAll(){ if (closed) return; closed = true; endNow(); document.removeEventListener('keydown', onKey); ov.remove(); if (!modals.length) document.body.style.overflow = ''; }
  const askClose = () => { if (rec && !confirm('هل تريد إنهاء البث؟ سيتم حفظه تلقائياً لإعادة مشاهدته.')) return; if (rec) toast('انتهى البث وتم حفظه'); closeAll(); };
  const onKey = e => { if (e.key === 'Escape'){ if (sh.style.display !== 'none') sh.style.display = 'none'; else askClose(); } };
  document.addEventListener('keydown', onKey);
  $$('#lvX').onclick = askClose; $$('#lvEnd').onclick = askClose;
  go.onclick = async () => { if (cd){ cancelCd(); return; } await startCd(); };
  /* ---- 👁️ المشاهدون: العدد + قائمة بحث + «فلان دخل» ---- */
  let vw = new Map(), joined = new Map(), unsubV = null, vtk = null, vMode = false;
  const nq = x => String(x||'').toLowerCase().replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
  const onl = x => x.at && Date.now() - x.at < 55000;
  const vList = () => { const m = new Map(); joined.forEach((x,k) => m.set(k,{...x,online:false})); vw.forEach((x,k) => m.set(k,{...(m.get(k)||{}),...x,online:onl(x)})); return [...m.entries()].map(([id,x]) => ({id,...x})); };
  const fillV = () => { const L = sh.querySelector('#vwL'); if (!L) return; const q = nq(sh.querySelector('#vwQ')?.value), all = vList(), list = all.filter(x => !q || nq(x.name).includes(q)).sort((a,b) => (b.online-a.online) || String(a.name).localeCompare(String(b.name),'ar'));
    sh.querySelector('#vwC').textContent = `⁦${ar(all.filter(x => x.online).length)}⁩ متصل الآن · ⁦${ar(all.length)}⁩ دخلوا`;
    L.innerHTML = list.map(x => `<div class="vwr">${avatar(x.avatar, x.name, 'av34')}<span>${esc(x.name||'مستخدم')}</span><small class="${x.online?'on':''}">${x.online?'● متصل الآن':'غادر'}</small></div>`).join('') || '<div class="cm-empty">لا يوجد مشاهدون مطابقون</div>'; };
  const showV = () => { const n = [...vw.values()].filter(onl).length, c = $$('#lvVn'); if (c) c.textContent = ar(n); $$('#lvVw').style.display = 'inline-flex'; if (vMode) fillV(); };
  function listenViewers(id){ unsubV?.(); clearInterval(vtk);
    unsubV = onSnapshot(query(collection(db,'live_viewers'), where('sid','==',id)), s => { vw = new Map(s.docs.map(d => { const x = d.data({serverTimestamps:'estimate'}); return [x.uid||d.id, {name:x.name||'مستخدم', avatar:x.avatar||'', at:tsd(x.lastAt)?.getTime()||Date.now()}]; })); showV(); }, e => console.error('live_viewers', e));
    vtk = setInterval(showV, 8000); }
  $$('#lvVw').onclick = () => { vMode = true; sh.style.display = 'flex';
    sh.innerHTML = `<div class="shh"><b style="font-size:16px"><i class="fas fa-eye" style="color:var(--gold-ink,var(--gold))"></i> المشاهدون</b><span id="vwC" style="font-size:12.5px;font-weight:800;color:var(--text-sub)"></span><span style="flex:1"></span><button class="rb2" data-g="close"><i class="fas fa-xmark"></i></button></div><div class="shb"><input class="inp" id="vwQ" placeholder="ابحث في المشاهدين…" autocomplete="off" style="margin-bottom:8px"><div id="vwL"></div></div>`; fillV(); };
  sh.addEventListener('input', e => { if (e.target.id === 'vwQ') fillV(); });
  /* ---- التعليقات (المستخدمون يكتبون من تطبيقهم في live_comments) ---- */
    function addMsg(m){ if (m.type === 'gift') return; const el = document.createElement('div'); el.className = 'lvm';
    const fresh = Date.now() - (tsd(m.createdAt)?.getTime() || Date.now()) < 60000;
    if (m.uid && m.uid !== uid && !m.host){ joined.set(m.uid, {name:m.name||'مستخدم', avatar:m.avatar||''}); if (vMode) fillV(); }
    if (m.type === 'join'){ el.className = 'lvm join'; el.innerHTML = `<span>👋 <b>${esc(m.name||'مستخدم')}</b> دخل البث</span>`; feed.appendChild(el); feed.scrollTop = feed.scrollHeight; if (fresh) SFX.play('pop'); return; }
    {
      el.innerHTML = `${m.avatar?`<img class="mav" src="${esc(m.avatar)}" alt="">`:`<span class="mav">${esc(String(m.name||'؟').slice(0,1))}</span>`}<span><b>${esc(m.name||'مستخدم')}${m.host?' <i class="fas fa-circle-check" style="color:var(--gold-ink,var(--gold))"></i>':''}</b> ${esc(m.text||'')}</span>`;
    }
    feed.appendChild(el); while (feed.children.length > 80) feed.firstChild.remove(); feed.scrollTop = feed.scrollHeight; }
  function listenComments(id){ unsubC?.();
    unsubC = onSnapshot(query(collection(db,'live_comments'), where('sid','==',id)), s => { const a = []; s.docChanges().forEach(c => { if (c.type === 'added') a.push(c.doc.data({serverTimestamps:'estimate'})); });
      a.sort((x,y) => (tsd(x.createdAt)?.getTime()||Date.now()) - (tsd(y.createdAt)?.getTime()||Date.now())).forEach(addMsg); }, e => console.error('live_comments', e)); }
  const sendC = async () => { const inp = $$('#lvCi'), t = inp.value.trim(); if (!t || !sid) return; inp.value = '';
    try { await addDoc(collection(db,'live_comments'),{sid, uid, name:uName(uid), avatar:uAvatar(S.users[uid]||me), text:t.slice(0,300), type:'comment', host:true, createdAt:serverTimestamp()}); } catch(e){ console.error(e); toast('تعذّر إرسال التعليق','error'); } };
  $$('#lvCs').onclick = sendC; $$('#lvCi').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); sendC(); } });
  cam();
}

/* ===== 🎵 خلط الصوت (ميكروفون + صوت الشاشة + الأغاني) — لاستوديو البث فقط ===== */
(() => {
const MIX=window.MIX={ctx:null,
  ensure(){if(this.ctx)return;const c=this.ctx=new(window.AudioContext||window.webkitAudioContext)();this.dest=c.createMediaStreamDestination();this.mic=c.createGain();this.mus=c.createGain();this.mic.connect(this.dest);this.mus.connect(this.dest);this.mus.connect(c.destination);this.el=new Audio();this.src=c.createMediaElementSource(this.el);this.src.connect(this.mus)},
  wrap(raw){this.ensure();this.ctx.resume();try{this.ms&&this.ms.disconnect()}catch(_){}this.ms=this.ctx.createMediaStreamSource(raw);this.ms.connect(this.mic);
    const at=this.dest.stream.getAudioTracks()[0].clone(),st=at.stop.bind(at);at.stop=()=>{st();raw.getTracks().forEach(t=>t.stop())};return new MediaStream([...raw.getVideoTracks(),at])},
  micOn(b){this.mic&&(this.mic.gain.value=b?1:0)},
  sysOn(raw){this.ensure();try{this.sysS&&this.sysS.disconnect()}catch(_){}this.sysS=null;if(raw&&raw.getAudioTracks().length){this.sysS=this.ctx.createMediaStreamSource(new MediaStream(raw.getAudioTracks()));this.sysS.connect(this.dest)}},
  close(){try{this.el&&this.el.pause();this.ctx&&this.ctx.close()}catch(_){}this.ctx=null}};
const DB=()=>new Promise((r,j)=>{const q=indexedDB.open('mzMusic',1);q.onupgradeneeded=()=>q.result.createObjectStore('pl',{keyPath:'name'});q.onsuccess=()=>r(q.result);q.onerror=j});
const dbDo=async(mode,f)=>{const d=await DB();return new Promise((r,j)=>{const t=d.transaction('pl',mode),q=f(t.objectStore('pl'));t.oncomplete=()=>r(q&&q.result);t.onerror=j})};
function music(ov){
  const side=ov.querySelector('.lvside');if(!side||ov.querySelector('#mzB'))return;
  const b=document.createElement('button');b.className='rb';b.id='mzB';b.title='الأغاني';b.innerHTML='<i class="fas fa-music"></i>';side.appendChild(b);
  const P=document.createElement('div');P.className='mzp';P.hidden=true;ov.appendChild(P);
  let tr=[],i=-1,shuf=false,rep=0,view='q';const fi=document.createElement('input');fi.type='file';fi.accept='audio/*';fi.multiple=true;fi.hidden=true;ov.appendChild(fi);
  const au=()=>{MIX.ensure();MIX.ctx.resume();return MIX.el};
  function play(n){if(n<0||n>=tr.length)return;i=n;const a=au();a.src=tr[n].url||(tr[n].url=URL.createObjectURL(tr[n].blob));a.play().catch(()=>{});a.onended=next;draw()}
  function next(){if(!tr.length)return;if(rep===2)return play(i);let n=shuf?Math.floor(Math.random()*tr.length):i+1;if(n>=tr.length){if(rep===1)n=0;else return draw()}play(n)}
  const prev=()=>{const a=au();a.currentTime>3?a.currentTime=0:play(Math.max(0,i-1))};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  async function draw(){const a=MIX.el,pl=a&&!a.paused&&i>=0;let lists='';
    if(view==='l'){const all=await dbDo('readonly',s=>s.getAll());lists=(all||[]).map(l=>'<div class="t" data-l="'+esc(l.name)+'"><i class="fas fa-folder"></i><span>'+esc(l.name)+' ('+l.tracks.length+')</span><button data-d="'+esc(l.name)+'"><i class="fas fa-trash"></i></button></div>').join('')||'<div style="opacity:.6;padding:8px">لا توجد قوائم محفوظة</div>'}
    P.innerHTML='<h4><span><i class="fas fa-music" style="color:#C9A961"></i> الأغاني</span><button id="mzX"><i class="fas fa-xmark"></i></button></h4>'+
    '<div class="r"><button id="mzP"><i class="fas fa-backward-step"></i></button><button id="mzPl" class="on"><i class="fas fa-'+(pl?'pause':'play')+'"></i></button><button id="mzN"><i class="fas fa-forward-step"></i></button><button id="mzS" class="'+(shuf?'on':'')+'"><i class="fas fa-shuffle"></i></button><button id="mzR" class="'+(rep?'on':'')+'"><i class="fas fa-'+(rep===2?'1':'repeat')+'"></i></button><span style="flex:1"></span><button id="mzA"><i class="fas fa-plus"></i> إضافة أغاني</button></div>'+
    '<div class="r"><i class="fas fa-volume-high"></i><input type="range" id="mzV" min="0" max="100" value="'+Math.round((MIX.mus?MIX.mus.gain.value:.8)*100)+'"><button id="mzSv">حفظ كقائمة</button><button id="mzL" class="'+(view==='l'?'on':'')+'">القوائم</button></div>'+
    (view==='l'?lists:tr.map((t,n)=>'<div class="t '+(n===i?'cur':'')+'" data-n="'+n+'"><i class="fas fa-'+(n===i&&pl?'volume-high':'music')+'"></i><span>'+esc(t.name)+'</span><button data-r="'+n+'"><i class="fas fa-xmark"></i></button></div>').join('')||'<div style="opacity:.6;padding:8px">أضف أغاني من جهازك ثم اضغط تشغيل — الصوت يُبثّ مع صوتك</div>');
    const q=s=>P.querySelector(s);q('#mzX').onclick=()=>P.hidden=true;q('#mzA').onclick=()=>fi.click();q('#mzPl').onclick=()=>{const a=au();if(i<0)return play(0);a.paused?a.play():a.pause();setTimeout(draw,50)};q('#mzN').onclick=next;q('#mzP').onclick=prev;
    q('#mzS').onclick=()=>{shuf=!shuf;draw()};q('#mzR').onclick=()=>{rep=(rep+1)%3;draw()};q('#mzL').onclick=()=>{view=view==='l'?'q':'l';draw()};q('#mzV').oninput=e=>{au();MIX.mus.gain.value=e.target.value/100};
    q('#mzSv').onclick=async()=>{if(!tr.length)return;const n=prompt('اسم القائمة؟');if(!n)return;await dbDo('readwrite',s=>s.put({name:n,tracks:tr.map(t=>({name:t.name,blob:t.blob}))}));view='l';draw()};
    P.querySelectorAll('[data-n]').forEach(e=>e.onclick=()=>play(+e.dataset.n));P.querySelectorAll('[data-r]').forEach(e=>e.onclick=ev=>{ev.stopPropagation();const n=+e.dataset.r;tr.splice(n,1);if(n<i)i--;else if(n===i){au().pause();i=-1}draw()});
    P.querySelectorAll('[data-l]').forEach(e=>e.onclick=async()=>{const l=await dbDo('readonly',s=>s.get(e.dataset.l));if(l){tr=l.tracks.map(t=>({name:t.name,blob:t.blob}));i=-1;view='q';draw()}});
    P.querySelectorAll('[data-d]').forEach(e=>e.onclick=async ev=>{ev.stopPropagation();await dbDo('readwrite',s=>s.delete(e.dataset.d));draw()})}
  fi.onchange=()=>{[...fi.files].forEach(f=>tr.push({name:f.name.replace(/\.[^.]+$/,''),blob:f}));fi.value='';view='q';draw()};
  b.onclick=()=>{P.hidden=!P.hidden;if(!P.hidden)draw()};
  new MutationObserver(()=>{if(!ov.isConnected){MIX.close();tr.forEach(t=>t.url&&URL.revokeObjectURL(t.url))}}).observe(document.body,{childList:true});
}
new MutationObserver(ms => ms.forEach(x => x.addedNodes.forEach(n => { if (n.nodeType === 1 && n.classList && n.classList.contains('lvx') && n.dataset.host === '1') music(n); }))).observe(document.documentElement, {childList:true, subtree:true});
})();

/* ---------- 🔴 البث المباشر (مشاهدة) ---------- */
const liveCard = L => { const on = liveOn(L), cut = L.status==='live' && !on;
  return `<div class="card lvc"><div style="display:flex;align-items:center;gap:8px"><span class="lvb ${on?'on':''}"><i class="fas fa-circle" style="font-size:8px"></i> ${on?'مباشر الآن':cut?'انقطع':'انتهى'}</span><small style="flex:1;text-align:left;color:var(--text-sub)">${ago(L.startedAt)}</small></div>
  <b style="font-size:16px">${esc(L.title||'بث مباشر')}</b><small style="color:var(--text-sub)">${esc(L.hostName||ADMIN_NAME)}${L.duration?` · المدة ${clk(L.duration)}`:''}</small>
  <button class="btn xs primary" data-a="${L.external?'extLive':'liveOpen'}" data-id="${L.id}" data-url="${esc(L.url||'')}" data-title="${esc(L.title||'بث مباشر')}" style="align-self:flex-start"><i class="fas ${on?'fa-tower-broadcast':'fa-play'}"></i> ${on?'شاهد البث':'مشاهدة الإعادة'}</button></div>`; };
const liveItems = () => { const l = S.lives.filter(L => L.status==='live' || L.chunks > 0 || L.status==='ended'), out = [...extLives().map(x => ({key:'xl'+x.p.id, html:extLiveCard(x)})), ...l.map(L => ({key:'lv'+L.id, html:liveCard(L)}))];
  if (!out.length) out.push({key:'le', html:emptyBox('fa-tower-broadcast','لا توجد بثوث حالياً','سيصلك إشعار عند بدء بث مباشر جديد')}); const sc = liveStartCard(); if (sc) out.unshift({key:'lvstart', html:sc}); return out; };

async function liveView(id, X){
  { const ex = document.querySelector('.lvx.mini'); if (ex && ex.dataset.sid === id && ex._expand){ ex._expand(); return; } document.querySelectorAll('.lvx.mini').forEach(o => o._close && o._close()); if (document.querySelector('.rlx.mini')) closeReels(); }
  const L0 = X ? {id, external:true, status:'live', title:X.title||'بث مباشر', hostName:X.host||'ميزان', url:X.url} : S.lives.find(x => x.id === id); if (!L0) return;
  let vwStop = null, vwList = [], vMode = false, vwFill = null; const live = X ? true : liveOn(L0), base = liveBase(L0), full = L0.mime || 'video/webm'; let dead = false, objUrl = null, iv = null, unsub = null, unsubC = null, replyTo = null, msgs = [], first = true, sending = false, cvIv = null, lastCv = null;
  const ov = document.createElement('div'); ov.className = 'lvx';
  ov.innerHTML = `${X ? xlStage(X.url, uName(uid)) : '<video id="lrV" playsinline autoplay></video>'}${L0.audioOnly?'<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,#1d2a24,#050505)"><i class="fas fa-headphones" id="lvPh" style="font-size:72px;color:#C9A961"></i><img id="lvCvI" alt="" style="display:none;max-width:100%;max-height:100%;object-fit:contain"></div>':''}<div class="lvshade"></div>
    <div class="lvtop"><button class="rb" id="lvX" title="إغلاق"><i class="fas fa-xmark"></i></button><button class="rb mzs" id="lvMn" title="تصغير البث"><i class="fas fa-chevron-down"></i></button><span class="lvt ${live?'live':''}" id="lrB">${live?'● مباشر':'إعادة'}</span><button class="lvvw" id="lvVw" title="المشاهدون" style="border:0;color:#fff;font:inherit;cursor:pointer"><i class="fas fa-eye"></i> <b id="lvVn">٠</b></button><span class="lvtl">${mzMore(L0.title||'بث مباشر', 'lt:'+id)}</span><span class="lvchip" id="lvTot"></span></div>
    <div class="lvst" id="lrS">جارٍ التحميل…</div>
    <div class="lvside"><button class="rb mzs" id="lvCmT" title="إخفاء التعليقات"><i class="fas fa-comment-slash"></i></button><button class="rb" id="lvG" title="إرسال هدية"${L0.hostId&&L0.hostId!==ADMIN?' style="display:none"':''}><i class="fas fa-gift"></i></button>${X ? xlSide(X.url) : ''}</div>
    <div class="lvcm" id="lvCm"></div><div class="lvrp" id="lvRp"></div>
    <div class="lvbar"><div class="lvin"><input id="lvCi" placeholder="اكتب تعليقاً…" maxlength="300"><button id="lvCs" title="إرسال"><i class="fas fa-paper-plane"></i></button></div></div><div class="lvsh" id="lvSh"></div>`;
  document.body.appendChild(ov); document.body.style.overflow = 'hidden'; if (live) SFX.play('ping');
  const $$ = s => ov.querySelector(s), v = $$('#lrV') || document.createElement('video'), ST = $$('#lrS'), B = $$('#lrB'), feed = $$('#lvCm'), sh = $$('#lvSh');
  if (L0.audioOnly){ const syncCv = () => { const L = S.lives.find(x => x.id===id) || L0, i = $$('#lvCvI'), p = $$('#lvPh'); if (!i || L.cover === lastCv) return; lastCv = L.cover; if (L.cover){ i.src = L.cover; i.style.display = 'block'; p.style.display = 'none'; } else { i.style.display = 'none'; p.style.display = ''; } }; syncCv(); cvIv = setInterval(syncCv, 1500); }
  const closeAll = () => { if (dead) return; dead = true; clearInterval(iv); clearInterval(cvIv); unsub?.(); unsubC?.(); giftsCb = null; document.removeEventListener('keydown', onKey); if (objUrl) URL.revokeObjectURL(objUrl); v.pause(); try { ov._hls && ov._hls.destroy(); } catch(_){} ov.remove(); draw(); vwStop && vwStop(); if (!modals.length) document.body.style.overflow = ''; };
  const onKey = e => { if (e.key==='Escape' && !modals.length && !ov.classList.contains('mini')){ if (sh.style.display==='flex') sh.style.display = 'none'; else closeAll(); } };
  document.addEventListener('keydown', onKey); $$('#lvX').onclick = closeAll;
  /* ---- إخفاء التعليقات (زر + سحب لليمين) + العرض المصغّر ---- */
  ov.dataset.sid = id; ov._close = closeAll;
  { const nb = $$('#lvCmT'); let hid = false; try { hid = localStorage.getItem('mz_lv_nocm') === '1'; } catch(_){}
    const setHid = (h, save = true) => { hid = h; ov.classList.toggle('nocm', h); nb.classList.toggle('on', h); nb.title = h ? 'إظهار التعليقات' : 'إخفاء التعليقات'; nb.innerHTML = `<i class="fas fa-comment${h ? '' : '-slash'}"></i>`;
      if (h){ try { const a = document.activeElement; if (a && ov.contains(a)) a.blur(); } catch(_){} } if (save){ try { localStorage.setItem('mz_lv_nocm', h ? '1' : '0'); } catch(_){} } };
    setHid(hid, false); nb.onclick = () => setHid(!hid);
    let sx = 0, sy = 0, st = 0, sOk = false;
    ov.addEventListener('pointerdown', e => { sOk = e.isPrimary && !ov.classList.contains('mini') && !e.target.closest('input,textarea,.lvsh,.xlsv,.lvctr'); sx = e.clientX; sy = e.clientY; st = Date.now(); });
    ov.addEventListener('pointercancel', () => { sOk = false; });
    ov.addEventListener('pointerup', e => { if (!sOk) return; sOk = false; const dx = e.clientX - sx, dy = e.clientY - sy; if (Date.now() - st > 900 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return; if (dx > 0 && !hid) setHid(true); else if (dx < 0 && hid) setHid(false); }); }
  { let fpl = true;
    const xm = () => ov.querySelector('video[data-xl]');
    const mk = mzMiniKit(ov, { land: !!X, close: closeAll, onEnter: () => { sh.style.display = 'none'; vMode = false; },
      media: () => xm() || (L0.audioOnly ? null : v),
      pp: X ? () => { const m = xm(); if (m){ if (m.paused) m.play().catch(() => {}); else m.pause(); return; } const fr = ov.querySelector('iframe[data-xl]'); if (fr && fr.contentWindow){ fpl = !fpl; fr.contentWindow.postMessage(JSON.stringify({event:'command', func: fpl ? 'playVideo' : 'pauseVideo', args:''}), '*'); } } : null,
      paused: () => { const m = xm(); return m ? m.paused : !fpl; } });
    ov._expand = () => mk.exit(); $$('#lvMn').onclick = () => mk.enter(); }
  { const chipV = $$('#lvVw'), nEl = $$('#lvVn'); let vw = [], vok = false, hb = null, tk = null, vu = null; const vdoc = uid ? doc(db,'live_viewers', id+'_'+uid) : null;
    const showV = () => { if (!vok) return; const n = vw.filter(x => !x.at || Date.now() - x.at < 55000).length; nEl.textContent = ar(Math.max(1, n)); chipV.style.display = 'inline-flex'; };
    if (live){ vu = onSnapshot(query(collection(db,'live_viewers'), where('sid','==',id)), s => { vok = true; vw = s.docs.map(d => { const x = d.data({serverTimestamps:'estimate'}); return {uid:x.uid||d.id, name:x.name||'مستخدم', avatar:x.avatar||'', at:tms(x.lastAt)}; }); vwList = vw; showV(); if (vMode && vwFill) vwFill(); }, () => { vok = false; });
      if (vdoc){ const beat = () => setDoc(vdoc, {sid:id, uid, name:uName(uid), avatar:uAvatar(S.users[uid]||me), lastAt:serverTimestamp()}).catch(() => {}); beat(); hb = setInterval(beat, 20000);
        const jk = 'lvj_'+id+'_'+uid; if (!sessionStorage.getItem(jk)){ sessionStorage.setItem(jk,'1'); addDoc(collection(db,'live_comments'),{sid:id, uid, name:uName(uid), avatar:uAvatar(S.users[uid]||me), type:'join', text:'', createdAt:serverTimestamp()}).catch(() => {}); } }
      tk = setInterval(showV, 8000); }
    vwStop = () => { clearInterval(hb); clearInterval(tk); vu && vu(); vu = null; if (vdoc && live) deleteDoc(vdoc).catch(() => {}); };
    addEventListener('pagehide', () => vwStop && vwStop(), {once:true}); }
  { const fillV = () => { const L = sh.querySelector('#vwL'); if (!L) return; const q = norm(sh.querySelector('#vwQ')?.value), m = new Map();
      msgs.forEach(x => { if (x.uid && !x.host && x.uid !== ADMIN) m.set(x.uid, {name:x.name, avatar:x.avatar||'', online:false}); });
      vwList.forEach(x => m.set(x.uid, {name:x.name || m.get(x.uid)?.name, avatar:x.avatar || m.get(x.uid)?.avatar || '', online:!x.at || Date.now() - x.at < 55000}));
      const all = [...m.values()], list = all.filter(x => !q || norm(x.name).includes(q)).sort((a,b) => (b.online-a.online) || String(a.name).localeCompare(String(b.name),'ar'));
      sh.querySelector('#vwC').textContent = `⁦${ar(all.filter(x => x.online).length)}⁩ متصل الآن · ⁦${ar(all.length)}⁩ دخلوا`;
      L.innerHTML = list.map(x => `<div class="rxl">${avatar(x.avatar, x.name, 'av34')}<span style="flex:1">${esc(x.name||'مستخدم')}</span><small style="font-weight:700;color:${x.online?'var(--success)':'var(--text-sub)'}">${x.online?'● متصل الآن':'غادر'}</small></div>`).join('') || '<div class="cm-empty">لا يوجد مشاهدون مطابقون</div>'; };
    vwFill = fillV;
    $$('#lvVw').onclick = () => { vMode = true; sh.style.display = 'flex';
      sh.innerHTML = `<div class="shh"><b style="font-size:16px"><i class="fas fa-eye" style="color:var(--gold-ink,var(--gold))"></i> المشاهدون</b><span id="vwC" style="font-size:12.5px;font-weight:800;color:var(--text-sub)"></span><span style="flex:1"></span><button class="rb2" data-g="close"><i class="fas fa-xmark"></i></button></div><div class="shb"><input class="inp" id="vwQ" placeholder="ابحث في المشاهدين…" autocomplete="off" style="margin-bottom:8px"><div id="vwL"></div></div>`; fillV(); };
    sh.addEventListener('input', e => { if (e.target.id === 'vwQ') fillV(); }); }
  { const HR = ['❤️','🌹','💖','💕','🌸','😍','🔥','💐','✨']; let lastTap = 0, lx = 0, ly = 0, combo = 0;
    const burst = (x, y) => { if (ov.querySelectorAll('.lvhrt').length > 60) return; for (let i = 0; i < 7; i++){ const e = document.createElement('div'); e.className = 'lvhrt'; e.textContent = HR[Math.random()*HR.length|0];
        e.style.left = (x + (Math.random()*70-35)) + 'px'; e.style.top = (y - 20) + 'px'; e.style.setProperty('--dx', (Math.random()*160-80)+'px'); e.style.setProperty('--rot', (Math.random()*50-25)+'deg'); e.style.fontSize = (26+Math.random()*26)+'px'; e.style.animationDelay = (i*40)+'ms';
        ov.appendChild(e); setTimeout(() => e.remove(), 1900); } SFX.play('pop'); };
    ov.addEventListener('pointerup', e => { if (ov.classList.contains('mini') || e.target.closest('button,input,.lvsh,.lvcm,.lvbar,.lvtop,.lvside,.lvrp')) return; const now = Date.now(), near = Math.hypot(e.clientX-lx, e.clientY-ly) < 60;
      if ((now - lastTap < 320 && near) || now < combo){ burst(e.clientX, e.clientY); combo = now + 700; lastTap = 0; } else lastTap = now; lx = e.clientX; ly = e.clientY; }); }
  const msgHtml = m => { if (m.type==='join') return `<div class="lvm join" data-mid="${m.id}"><span>👋 <b>${esc(m.name||'مستخدم')}</b> دخل البث</span></div>`;
    if (m.type==='gift') return `<div class="lvm gift" data-mid="${m.id}"><span class="gic">${giftIco({img:m.giftImg, icon:m.giftIcon})}</span><span><b>${esc(m.name||'مستخدم')}</b> أرسل <b>${esc(m.giftName||'هدية')}</b>${m.qty>1?` ×<bdi>${ar(m.qty)}</bdi>`:''}${m.price?` · <bdi>${ar(m.price)}</bdi> ج.م`:''}</span></div>`;
    return `<div class="lvm" data-mid="${m.id}">${m.avatar?`<img class="mav" src="${esc(m.avatar)}" alt="">`:`<span class="mav">${esc(String(m.name||'؟').slice(0,1))}</span>`}<span style="flex:1;min-width:0">${m.replyTo?`<small class="lvrq">↪ رد على ${esc(m.replyTo.name||'')}</small><br>`:''}<b>${esc(m.name||'مستخدم')}${m.host?' <i class="fas fa-circle-check" style="color:var(--gold-ink,var(--gold))"></i>':''}</b> ${esc(m.text||'')}</span><span class="lva"><button data-lv="reply:${m.id}" title="رد"><i class="fas fa-reply"></i></button>${m.uid===uid?`<button data-lv="del:${m.id}" title="حذف"><i class="fas fa-trash"></i></button>`:''}</span></div>`; };
  const fly = m => { const k = SFX.kind(m.giftName, m.giftIcon), el = document.createElement('div'); el.className = 'lvfly' + (k==='lion' ? ' lion' : ''); el.innerHTML = `${giftIco({img:m.giftImg, icon:m.giftIcon})}<div>${esc(m.name||'مستخدم')} أرسل ${esc(m.giftName||'هدية')}${m.qty>1?' ×'+ar(m.qty):''}</div>`; ov.appendChild(el); setTimeout(() => el.remove(), 2900);
    if (k==='lion'){ ov.classList.add('shk'); setTimeout(() => ov.classList.remove('shk'), 600); } };
  const effect = m => { const gg = gOf(m); giftFx(gg, `${m.name||'مستخدم'} أرسل ${m.giftName||'هدية'}${m.qty>1?' ×'+ar(m.qty):''}`, m.price/(m.qty||1)); if (!gg.anim && SFX.kind(m.giftName, m.giftIcon) === 'lion'){ ov.classList.add('shk'); setTimeout(() => ov.classList.remove('shk'), 600); } if (m.qty >= 10) setTimeout(() => SFX.play('crown'), 240); };
  const shown = new Set();
  let sum = 0; const kT = m => tms(m.createdAt) || Date.now(), idx = mid => { for (let i = msgs.length-1; i >= 0; i--) if (msgs[i].id === mid) return i; return -1; };
  unsubC = onSnapshot(query(collection(db,'live_comments'), where('sid','==',id)), s => { const freshM = []; let removed = false;
    s.docChanges().forEach(c => { const m = dd(c.doc);
      if (c.type==='added'){ freshM.push(m); if (first) msgs.push(m); else { let i = msgs.length; while (i > 0 && kT(msgs[i-1]) > kT(m)) i--; msgs.splice(i, 0, m); } if (m.type==='gift') sum += Number(m.price)||0; }
      else if (c.type==='removed'){ const i = idx(m.id); if (i >= 0){ if (msgs[i].type==='gift') sum -= Number(msgs[i].price)||0; msgs.splice(i, 1); } removed = true; }
      else { const i = idx(m.id); if (i >= 0) msgs[i] = m; } });
    if (first) msgs.sort((x,y) => kT(x) - kT(y));
    if (!first && !freshM.length && !removed) return;
    const chip = $$('#lvTot'); chip.style.display = sum > 0 ? 'inline-block' : 'none'; chip.textContent = '🎁 '+ar(r2(sum))+' ج.م';
    if (first || removed){ const last = msgs.slice(-80); feed.innerHTML = last.map(msgHtml).join(''); shown.clear(); last.forEach(m => shown.add(m.id)); }
    else { const add = freshM.filter(m => !shown.has(m.id)); if (add.length){ feed.insertAdjacentHTML('beforeend', add.map(msgHtml).join('')); add.forEach(m => shown.add(m.id)); while (feed.children.length > 80) feed.firstElementChild.remove(); } }
    feed.scrollTop = feed.scrollHeight;
    if (!first){ const nw = freshM.filter(m => m.uid !== uid && Date.now() - (tms(m.createdAt)||Date.now()) < 60000), gf = nw.filter(m => m.type==='gift');
      if (gf.length) gf.slice(-4).forEach(effect); else if (nw.length) SFX.play('pop'); }
    first = false; }, () => {});
  const setReply = m => { replyTo = m ? {id:m.id, name:m.name||''} : null; const rp = $$('#lvRp'); rp.style.display = m ? 'flex' : 'none'; rp.innerHTML = m ? `<span>↪ رد على <b>${esc(m.name||'')}</b></span><button data-lv="cancel"><i class="fas fa-xmark"></i></button>` : ''; if (m) $$('#lvCi').focus(); };
  feed.addEventListener('click', async e => { const b = e.target.closest('[data-lv]'); if (!b) return; const [k, cid] = b.dataset.lv.split(':'), m = msgs.find(x => x.id === cid);
    if (k==='reply' && m) setReply(m);
    else if (k==='del' && m){ try { await deleteDoc(doc(db,'live_comments',cid)); toast('تم حذف التعليق'); } catch(_){ toast('تعذر حذف التعليق','error'); } } });
  $$('#lvRp').addEventListener('click', e => { if (e.target.closest('[data-lv="cancel"]')) setReply(null); });
  const sendC = async () => { const inp = $$('#lvCi'), t = inp.value.trim(); if (!t || sending) return; if (banned()) return toast('أنت ممنوع من التعليق','error'); sending = true; inp.value = '';
    try { await addDoc(collection(db,'live_comments'),{sid:id, uid, name:uName(uid), avatar:uAvatar(S.users[uid]||me), text:t.slice(0,300), type:'comment', replyTo:replyTo||null, createdAt:serverTimestamp()}); snd('comment'); setReply(null); } catch(err){ console.error(err); toast('تعذّر إرسال التعليق','error'); } sending = false; };
  $$('#lvCs').onclick = sendC; $$('#lvCi').addEventListener('keydown', e => { if (e.key==='Enter'){ e.preventDefault(); sendC(); } });
  /* ---- 🎁 الهدايا: الخصم من المحفظة ---- */
  const drawGifts = () => { if (sh.style.display !== 'flex' || vMode) return;
    sh.innerHTML = `<div class="shh"><b style="font-size:16px"><i class="fas fa-gift" style="color:var(--gold-ink,var(--gold))"></i> أرسل هدية</b><span style="flex:1"></span><span style="font-weight:800;font-size:13px"><i class="fas fa-wallet" style="color:var(--gold-ink,var(--gold))"></i> <bdi>${ar(S.wal)}</bdi> ج.م</span><button class="rb2" data-g="close"><i class="fas fa-xmark"></i></button></div>
      <div class="shb"><div class="gg">${S.gifts.map(g => `<div class="gi" data-g="send:${g.id}">${giftIco(g)}<b>${esc(g.name)}</b><small><bdi>${ar(g.price)}</bdi> ج.م</small></div>`).join('') || '<div class="cm-empty" style="grid-column:1/-1">لا توجد هدايا متاحة حالياً</div>'}</div></div>`; };
  giftsCb = drawGifts; let gbusy = false;
  const needCharge = async () => { if (await dialog({title:'رصيد المحفظة لا يكفي', body:'رصيدك الحالي لا يكفي لإرسال هذه الهدية — اشحن المحفظة أولاً.', confirm:'شحن المحفظة'})) location.href = 'stor.html'; };
  $$('#lvG').onclick = () => giftSheet({title:'أرسل هدية للبث', keepOpen:true, onSend:(g, qty, total) => {
    effect({giftName:g.name, giftIcon:g.icon||'', giftImg:g.img||'', name:uName(uid), price:total, qty});
    gqAdd({key:'live:'+id+':'+g.id, g, qty, total, run: async (q, t) => { await debit(t, `هدية بث مباشر: ${g.name}${q>1?' ×'+q:''}`, 'live_gift', {liveId:id, giftId:g.id, qty:q});
      await addDoc(collection(db,'live_comments'),{sid:id, uid, name:uName(uid), avatar:uAvatar(S.users[uid]||me), type:'gift', giftId:g.id, giftName:g.name, giftIcon:g.icon||'', giftImg:g.img||'', qty:q, unitPrice:Number(g.price)||0, price:t, createdAt:serverTimestamp()}); snd('react'); } }); } });
  sh.addEventListener('click', async e => { const t = e.target.closest('[data-g]'); if (!t) return; const [a, gid] = t.dataset.g.split(':');
    if (a==='close'){ sh.style.display = 'none'; vMode = false; return; }
    const g = S.gifts.find(x => x.id === gid); if (!g || gbusy) return; const price = Number(g.price)||0; if (!(price > 0)) return;
    if (!uid) return toast('سجّل الدخول أولاً','error'); if (S.wal < price) return needCharge();
    gbusy = true; effect({giftName:g.name, giftIcon:g.icon||'', giftImg:g.img||'', name:uName(uid), price}); sh.style.display = 'none';
    try { await debit(price, `هدية بث مباشر: ${g.name}`, 'live_gift', {liveId:id, giftId:g.id});
      await addDoc(collection(db,'live_comments'),{sid:id, uid, name:uName(uid), avatar:uAvatar(S.users[uid]||me), type:'gift', giftId:g.id, giftName:g.name, giftIcon:g.icon||'', giftImg:g.img||'', price, createdAt:serverTimestamp()});
      snd('react'); toast(`تم إرسال هدية «${g.name}» وخصم ⁦${ar(price)}⁩ ج.م`); sh.style.display = 'none'; }
    catch(err){ if (/لا يكفي/.test(err.message||'')) await needCharge(); else { console.error(err); toast('تعذر إرسال الهدية','error'); } }
    gbusy = false; });
  if (X){ ST.style.display = 'none'; const sh0 = $$('#xlSh'), svb = $$('#xlSv'), ct = $$('#xlCt'), mu = $$('#xlMu'), SV = xlServers(X.url); let cur = 0, mt = false;
    const mountSv = () => { ov.querySelectorAll('.xlbox [data-xl]').forEach(e => e.remove()); try { ov._hls && ov._hls.destroy(); } catch(_){} ov._hls = null; sh0.insertAdjacentHTML('beforebegin', xlMedia(X.url, false, cur)); xlAttach(ov, X.url);
      sh0.classList.toggle('off', !!SV[cur].open); if (ct) ct.classList.toggle('on', !!SV[cur].open);
      svb.innerHTML = (SV.length > 1 ? SV.map((s2, i) => `<button data-sv="${i}" class="${i===cur?'on':''}">${s2.l}</button>`).join('') : '') + '<button data-sv="r" title="تحديث"><i class="fas fa-rotate"></i> تحديث</button>'; };
    svb.addEventListener('click', e => { const b = e.target.closest('[data-sv]'); if (!b) return; if (b.dataset.sv !== 'r') cur = +b.dataset.sv; mountSv(); });
    if (ct) ct.onclick = () => ct.classList.toggle('on', sh0.classList.toggle('off'));
    if (mu) mu.onclick = () => { mt = !mt; mu.innerHTML = `<i class=\"fas fa-volume-${mt?'xmark':'high'}\"></i>`; const fr = ov.querySelector('iframe[data-xl]'), vd = ov.querySelector('video[data-xl]'); if (fr && fr.contentWindow) fr.contentWindow.postMessage(JSON.stringify({event:'command', func:mt?'mute':'unMute', args:''}), '*'); if (vd) vd.muted = mt; };
    mountSv();
    const qi = setInterval(() => { if (!ov.isConnected) return clearInterval(qi); document.querySelectorAll('video,audio').forEach(md => { if (!ov.contains(md) && !md.paused) md.pause(); }); }, 1500);
    return; }
    const fixDur = () => { v.onloadedmetadata = () => { if (v.duration === Infinity){ v.currentTime = 1e101; v.ontimeupdate = () => { v.ontimeupdate = null; v.currentTime = 0; }; } }; };
  const load = async keep => { try { const {blob, n, total} = await loadLiveBlob(id, base); if (dead) return;
      if (!n){ ST.textContent = 'لا توجد بيانات محفوظة لهذا البث'; return; }
      const t = keep ? v.currentTime : 0, old = objUrl; objUrl = URL.createObjectURL(blob); fixDur(); v.src = objUrl; if (keep) v.addEventListener('loadedmetadata', () => { try { v.currentTime = t; } catch(_){} }, {once:true});
      v.play().catch(() => {}); if (old) setTimeout(() => URL.revokeObjectURL(old), 2000);
      ST.textContent = clk(L0.duration||0);
    } catch(e){ console.error(e); ST.textContent = 'تعذر تحميل البث'; } };
  if (!live) return load(false);
  const mt = window.MediaSource ? (MediaSource.isTypeSupported(full) ? full : MediaSource.isTypeSupported(base) ? base : '') : '';
  const watchEnd = onEnd => { iv = setInterval(() => { const L = S.lives.find(x => x.id===id); if (L && !liveOn(L)){ clearInterval(iv); B.className = 'lvt'; B.textContent = 'انتهى البث'; ST.textContent = 'انتهى البث'; SFX.play('end'); onEnd(); } }, 1500); };
  if (!mt){ ST.textContent = 'مشاهدة مباشرة — يتحدّث الفيديو تلقائياً كل بضع ثوانٍ'; await load(false); iv = setInterval(() => load(true), 8000); return; }
  const mse = new MediaSource(); objUrl = URL.createObjectURL(mse); v.src = objUrl;
  const got = new Map(); let nxt = 0, busy = false, sb = null, started = false, ended = false, bad = 0, gapAt = 0, fb = false, wd = null, lastT = -1, lastProg = Date.now(); const Lh = S.lives.find(x => x.id===id) || L0, jump = Math.max(1, (Lh.head ?? Lh.chunks ?? 0) - 1), subs = new Map();
  const toBuf = d => { d = String(d||''); return fetch(d.startsWith('data:') ? d : 'data:application/octet-stream;base64,' + d).then(r => r.arrayBuffer()).catch(() => b64Blob(d,'').arrayBuffer()); };
  const appendBuf = buf => new Promise((res, rej) => { const ok = () => { sb.removeEventListener('error', er); res(); }, er = e => { sb.removeEventListener('updateend', ok); rej(e); };
    sb.addEventListener('updateend', ok, {once:true}); sb.addEventListener('error', er, {once:true});
    try { sb.appendBuffer(buf); } catch(e){ sb.removeEventListener('updateend', ok); sb.removeEventListener('error', er); rej(e); } });
  const idle = () => sb && sb.updating ? new Promise(r => sb.addEventListener('updateend', () => r(), {once:true})) : Promise.resolve();
  /* تنظيف الذاكرة دائماً (حتى قبل بدء التشغيل) عشان البث الطويل ما يملّى المخزن ويعلّق */
  const trimBuf = async force => { try { await idle(); if (!v.buffered.length) return; const s0 = v.buffered.start(0), e = v.buffered.end(v.buffered.length-1), to = Math.min(v.currentTime - 4, e - (force ? 8 : 25)); if (to - s0 < (force ? 2 : 8)) return; sb.remove(s0, to); await idle(); } catch(_){} };
  const safeAppend = async buf => { try { await appendBuf(buf); } catch(e){ if (e && e.name === 'QuotaExceededError'){ await trimBuf(true); await appendBuf(buf); } else throw e; } };
  /* خطة بديلة: لو المشغّل اللحظي تعطّل نتحول لتحديث الفيديو كل بضع ثوانٍ بدل ما يفضل معلّق */
  const fallback = async why => { if (fb || dead) return; fb = true; clearInterval(wd); clearInterval(iv); unsub?.(); unsub = null; console.warn('live fallback:', why); ST.textContent = 'جارٍ تحسين الاتصال…';
    const old = objUrl; objUrl = null; try { v.pause(); } catch(_){} await load(false); if (old) setTimeout(() => URL.revokeObjectURL(old), 2000);
    iv = setInterval(() => { const L = S.lives.find(x => x.id === id), over = L && !liveOn(L); if (over){ clearInterval(iv); B.className = 'lvt'; B.textContent = 'انتهى البث'; SFX.play('end'); } load(true); }, 6000); };
  const want = n => { if (subs.has(n)) return; subs.set(n, onSnapshot(doc(db,'live_chunks',`${id}_${n}`), d => { if (d.exists() && !got.has(n)){ got.set(n, d.data().data); subs.get(n)?.(); pump(); } }, () => {})); };
  const ahead = () => { if (nxt === 0 && jump > 1) return; for (let n = nxt; n < nxt + 4; n++) want(n); if (!ended && !fb) ST.textContent = ''; };
  const pump = async () => { if (busy || !sb || dead || fb) return; busy = true;
    try { while (!dead && !fb){ ahead();
        if (!got.has(nxt)){ if (!got.size) break; if (!gapAt) gapAt = Date.now(); if (Date.now() - gapAt > 2500){ nxt = Math.min(...got.keys()); gapAt = 0; } else break; }
        gapAt = 0; const parts = []; let size = 0;
        while (got.has(nxt) && (!parts.length || size < 8e5)){ const d = got.get(nxt); got.delete(nxt); nxt = (nxt === 0 && jump > 1) ? jump : nxt + 1; size += d.length; parts.push(d); }
        const bufs = await Promise.all(parts.map(toBuf)), tot = bufs.reduce((a,b) => a + b.byteLength, 0), u8 = new Uint8Array(tot); let off = 0; bufs.forEach(b => { u8.set(new Uint8Array(b), off); off += b.byteLength; });
        await safeAppend(u8.buffer); bad = 0; if (got.has(nxt)) await new Promise(r => setTimeout(r, 0));
        if (v.buffered.length){ const e = v.buffered.end(v.buffered.length-1), lag = e - v.currentTime;
          if (!started && (jump <= 1 || nxt > jump)){ started = true; v.currentTime = Math.max(v.buffered.start(v.buffered.length-1), e - 1); v.play().catch(() => {}); }
          else if (started && lag > 3.5){ v.currentTime = e - 1; v.playbackRate = 1; }
          else if (started) v.playbackRate = lag > 2 ? 1.1 : 1; }
        await trimBuf(); }
    } catch(e){ console.error(e); if (++bad >= 3){ busy = false; return fallback('append'); } }
    busy = false; if (got.has(nxt)) pump(); else if (ended && mse.readyState === 'open'){ try { mse.endOfStream(); } catch(_){} } };
  /* حارس: يفك التعليق لو الفيديو وقف أو خرج عن النطاق أو توقف التحميل */
  const guard = () => { if (dead){ clearInterval(wd); return; } if (fb) return;
    try { if (got.size) pump();
      if (v.buffered.length){ const r = v.buffered.length-1, s0 = v.buffered.start(r), e = v.buffered.end(r);
        if (v.currentTime < s0 - .1 || v.currentTime > e + .5) v.currentTime = Math.max(s0, e - 1);
        if (v.paused && started && !v.ended) v.play().catch(() => {});
        if (Math.abs(v.currentTime - lastT) > .05){ lastT = v.currentTime; lastProg = Date.now(); }
        else if (!v.paused && e - v.currentTime > .3){ const st = Date.now() - lastProg;
          if (st > 12000) return fallback('stuck');
          if (st > 3000){ v.currentTime = Math.max(s0, e - .6); v.play().catch(() => {}); } }
        else lastProg = Date.now(); }
    } catch(e){ console.error(e); } };
  v.addEventListener('error', () => { if (!dead && !fb && started) fallback('video error'); });
  mse.addEventListener('sourceopen', () => { if (sb) return;
    try { sb = mse.addSourceBuffer(mt); } catch(e){ fallback('addSourceBuffer'); return; }
    unsub = () => subs.forEach(f => f()); getDoc(doc(db,'live_chunks',`${id}_0`)).then(d => { if (d.exists()) got.set(0, d.data().data); pump(); }).catch(() => fallback('chunk0')); ahead();
    wd = setInterval(guard, 1500);
    watchEnd(() => setTimeout(() => { ended = true; pump(); }, 4000)); });
}

/* ---------- 🖱️ الأحداث الجديدة ---------- */
Object.assign(H, {
  cGift:t => { const pid = t.dataset.id, cid = t.dataset.c, p = P(pid), c = (S.comments[pid]||[]).find(x => x.id === cid); if (!p || !c) return; if (!uid) return toast('سجّل الدخول أولاً','error');
    const a = authorOf(c); if (a.official || !c.authorId || c.authorId === uid) return toast('لا يمكن إرسال هدية لهذا التعليق','error');
    giftSheet({title:`هدية لـ ${a.name}`, sub:`<i class="fas fa-circle-info"></i> يحصل <b>${esc(a.name)}</b> على <b>٥٠٪</b> من قيمة الهدية`, split:true, onSend:(g, qty, total) => {
      giftFx(g, `${qty>1?ar(qty)+'× ':''}${g.name} ← ${a.name}`, g.price);
      gqAdd({key:`c:${cid}:${g.id}`, g, qty, total, run: async (q, tt) => { const half = await transferGift(c.authorId, g, q, tt, p, cid);
        notify(c.authorId, 'هدية جديدة', `${uName(uid)} أرسل لك ${q>1?ar(q)+'× ':''}${g.name} — أُضيف ⁦${ar(half)}⁩ ج.م لمحفظتك`, {postId:pid}); toast(`تم إرسال الهدية — وصل ⁦${ar(half)}⁩ ج.م إلى ${a.name}`); } }); } }); },
  pgift:t => { const pid = t.dataset.id, p = P(pid); if (!p) return; if (!uid) return toast('سجّل الدخول أولاً','error');
    const a = authorOf(p); if (a.official || !p.authorId || p.authorId === uid) return toast('لا يمكن إرسال هدية لهذا المنشور','error');
    giftSheet({title:`هدية لـ ${a.name}`, sub:`<i class="fas fa-circle-info"></i> يحصل <b>${esc(a.name)}</b> على <b>٥٠٪</b> من قيمة الهدية — وتظهر في تعليقات المنشور`, split:true, onSend:(g, qty, total) => {
      giftFx(g, `${qty>1?ar(qty)+'× ':''}${g.name} ← ${a.name}`, g.price);
      /* تظهر فوراً في التعليقات (صف مؤقت) ثم يحل محلها الصف الحقيقي */
      const tid = 'tmp_'+Date.now()+Math.random().toString(36).slice(2,5); (S.pgtmp[pid] = S.pgtmp[pid]||[]).push({id:tid, from:uid, to:p.authorId, giftName:g.name, giftIcon:g.icon||'', giftImg:g.img||'', qty, createdAt:new Date()});
      openComments(pid); draw();
      gqAdd({key:`p:${pid}:${g.id}`, g, qty, total, run: async (q, tt) => { let half;
        try { half = await transferGift(p.authorId, g, q, tt, p, ''); }
        finally { setTimeout(() => { S.pgtmp[pid] = []; draw(); }, 1200); }
        track(p,'comment');
        const snip = (p.text||'').trim().slice(0,40);
        await notify(p.authorId, 'هدية جديدة 🎁', `${uName(uid)} أرسل لك ${q>1?ar(q)+'× ':''}${g.name} على منشورك${snip?` «${snip}${(p.text||'').length>40?'…':''}»`:''} — أُضيف ⁦${ar(half)}⁩ ج.م لمحفظتك`, {postId:pid});
        toast(`تم إرسال الهدية — وصل ⁦${ar(half)}⁩ ج.م إلى ${a.name}`); } }); } }); },
  tab:t => { S.tab = t.dataset.t; S.q = ''; S.limit = 20; lzSync(); draw(); scrollTo({top:0}); },
  extLive:t => extLiveView(t.dataset.url, t.dataset.title, t.dataset.id), sqToggle:() => { S.tab = 'posts'; const on = !document.body.classList.contains('sq-on'); document.body.classList.toggle('sq-on', on); if (!on) S.q = ''; S.limit = 20; draw(); scrollTo({top:0}); if (on) setTimeout(() => { const i = $('sq'); if (i) i.focus(); }, 160); navPaint(); },
  sqClear:() => { const i = $('sq'); if (i){ i.value = ''; i.focus(); } S.q = ''; const x = $('sqx'); if (x) x.hidden = true; draw(); },
  stNew:storyForm, stOpen:t => openStories(t.dataset.k), newPoll:pollForm, morePolls:() => { const n = Math.min((LZ.pollsN||20)+20,100); lzPolls(n); draw(); },
  liveOpen:t => { if (document.querySelector('.lvx[data-host="1"]')) return toast('أنت تبث الآن','error'); liveView(t.dataset.id); }, liveStart:() => liveGate(),
  pvote:async t => { const p = S.polls.find(x => x.id === t.dataset.id); if (!p || !pOpen(p)) return; if (!uid) return toast('سجّل الدخول أولاً','error');
    const o = t.dataset.o, cur = p.votes?.[uid] || []; let nv = p.multi ? (cur.includes(o) ? cur.filter(x => x !== o) : [...cur, o]) : (cur.includes(o) ? [] : [o]);
    p.votes = {...(p.votes||{})}; if (nv.length) p.votes[uid] = nv; else delete p.votes[uid]; draw();
    const firstVote = !cur.length && nv.length > 0;
    try { await updateDoc(doc(db,'polls',p.id),{[`votes.${uid}`]: nv.length ? nv : deleteField()}); snd('like');
      /* إشعار لصاحب الاستطلاع أول مرة بس — مش مع كل تغيير صوت */
      if (firstVote && p.authorId && p.authorId !== uid){
        const qs = String(p.question || '').trim(); const snip = qs.length > 60 ? qs.slice(0, 60) + '…' : qs;
        notify(p.authorId, 'صوت جديد في استطلاعك', `${uName(uid)} صوّت في استطلاعك${snip ? ` «${snip}»` : ''}`, {url: 'post.html'});
      }
    } catch(_){ toast('تعذر تسجيل صوتك','error'); } },
  pclose:async t => { const p = S.polls.find(x => x.id === t.dataset.id); if (!p || p.authorId !== uid) return; await updateDoc(doc(db,'polls',p.id), pOpen(p) ? {status:'closed'} : {status:'open', expiresAt:null}); toast(pOpen(p) ? 'تم إغلاق الاستطلاع' : 'تم فتح الاستطلاع'); },
  pdel:async t => { const p = S.polls.find(x => x.id === t.dataset.id); if (!p || p.authorId !== uid) return; if (!(await dialog({title:'حذف الاستطلاع', body:'سيُحذف الاستطلاع مع كل الأصوات.', confirm:'حذف', danger:true}))) return; await deleteDoc(doc(db,'polls',p.id)); toast('تم الحذف'); }
});
document.addEventListener('input', e => { if (e.target.id === 'sq'){ S.q = e.target.value; if (S.q.trim() && S.feed.length < 100) loadOlderFeed(); const x = $('sqx'); if (x) x.hidden = !S.q; S.limit = 20; draw(); } });

/* ============ 🎬 هدايا متحركة شفافة + مدة الظهور = مدة الصوت (نفس نسخة الأدمن) ============ */
const gOf = m => (S.gifts||[]).find(x => (m.giftId && x.id === m.giftId) || (m.giftName && x.name === m.giftName)) || {name:m.giftName||'', icon:m.giftIcon||'', img:m.giftImg||''};
const soundDur = src => new Promise(res => { try { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => res(isFinite(a.duration) ? a.duration : 0); a.onerror = () => res(0); a.src = src; } catch(_){ res(0); } });
const gfxBlobs = new Map();
async function gfxVideoUrl(ptr){ const k = ptr.length < 120 ? ptr : ''; if (k && gfxBlobs.has(k)) return gfxBlobs.get(k);
  const d = ptr.startsWith('fsm:') ? await mLoad(ptr) : ptr; if (!d) return ''; let u = d; if (d.startsWith('data:')){ try { u = URL.createObjectURL(await (await fetch(d)).blob()); } catch(_){} } if (k) gfxBlobs.set(k, u); return u; }
function startKey(v, cv, mode, thr){
  const ctx = cv.getContext('2d', {willReadFrequently:true}); let w = 0, h = 0, stop = false; const lo = (Number(thr)||40)*.5, hi = (Number(thr)||40)*1.6, sp = Math.max(1, hi - lo);
  const frame = () => { if (stop) return; if (v.videoWidth && v.readyState >= 2){
      if (!w){ const k = Math.min(1, 512/Math.max(v.videoWidth, v.videoHeight)); w = cv.width = Math.round(v.videoWidth*k); h = cv.height = Math.round(v.videoHeight*k); }
      ctx.drawImage(v, 0, 0, w, h); const im = ctx.getImageData(0, 0, w, h), d = im.data;
      for (let i = 0; i < d.length; i += 4){ const r = d[i], g = d[i+1], b = d[i+2]; let a = 255;
        if (mode === 'black'){ const m = Math.max(r, g, b); a = m <= lo ? 0 : m >= hi ? 255 : (m - lo)*255/sp; }
        else if (mode === 'white'){ const m = 255 - Math.min(r, g, b); a = m <= lo ? 0 : m >= hi ? 255 : (m - lo)*255/sp; }
        else { const mx = Math.max(r, b), dm = g - mx; a = dm <= lo ? 255 : dm >= hi ? 0 : 255*(1 - (dm - lo)/sp); if (dm > 0) d[i+1] = mx + dm*.25; }
        d[i+3] = a; }
      ctx.putImageData(im, 0, 0); }
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(frame); else requestAnimationFrame(frame); };
  frame(); return () => { stop = true; };
}
let gfxQ = Promise.resolve(), gfxN = 0;
function giftFx(g, text, price){ g = g || {};
  if (g.anim){ if (gfxN >= 6) return; gfxN++; gfxQ = gfxQ.then(() => gfxPlay(g, text, price)).catch(e => console.error(e)).then(() => { gfxN--; }); }
  else gfxPlay(g, text, price).catch(e => console.error(e)); }
async function gfxPlay(g, text, price){
  const box = document.getElementById('gfxBox') || document.body.appendChild(Object.assign(document.createElement('div'), {id:'gfxBox'}));
  const el = document.createElement('div'); el.className = 'gfx'; let media = null, v = null, cv = null, stopKey = null, aud = null;
  if (g.anim){
    if (g.animType === 'image'){ const d = g.anim.startsWith('fsm:') ? await mLoad(g.anim) : g.anim; if (d){ media = document.createElement('img'); media.className = 'ga'; media.src = d; } }
    else { const u = await gfxVideoUrl(g.anim); if (u){ v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.src = u; v.className = 'ga';
        if ((g.animBg || 'alpha') === 'alpha') media = v; else { cv = document.createElement('canvas'); cv.className = 'ga'; media = cv; } } }
  }
  if (media) el.appendChild(media); else el.innerHTML = g.img ? `<img class="gs" src="${esc(g.img)}" alt="">` : `<span class="ic">${esc(g.icon||'🎁')}</span>`;
  if (text){ const t = document.createElement('div'); t.className = 'gt'; t.textContent = text; el.appendChild(t); }
  const snd0 = SFX.on() ? (g.sound || '') : '';
  let dur = 0; if (snd0) dur = (await soundDur(snd0)) || Number(g.sndDur) || 0;
  if (!dur) dur = Number(g.dur) || (g.anim ? 3 : 2.8);
  if (v) await new Promise(r => { if (v.readyState >= 2) return r(); v.onloadeddata = r; v.onerror = r; setTimeout(r, 2500); });
  box.appendChild(el); if (cv) stopKey = startKey(v, cv, g.animBg, g.animThr);
  if (snd0){ aud = new Audio(snd0); aud.play().catch(() => {}); } else SFX.gift(g.name, g.icon, price);
  if (v) v.play().catch(() => {});
  const f = Math.min(.3, dur*.15)/dur, T = 'translate(-50%,-50%) scale(', an = el.animate([{opacity:0, transform:T+'.7)'}, {opacity:1, transform:T+'1)', offset:f}, {opacity:1, transform:T+'1)', offset:1-f}, {opacity:0, transform:T+'1)'}], {duration:dur*1000, fill:'forwards'});
  await new Promise(r => { an.onfinish = r; if (aud) aud.onended = r; });
  stopKey && stopKey(); v && v.pause(); aud && aud.pause(); el.remove(); }

/* ============ 💬 صندوق التعليقات: سكرول داخلي بعد ٥ تعليقات ============ */
function cmSave(){ const m = new Map(); try { document.querySelectorAll('#root .cm-list').forEach(l => { const k = l.closest('[data-post]')?.dataset.post; if (k) m.set(k, {t:l.scrollTop, bot:l.scrollTop + l.clientHeight >= l.scrollHeight - 6}); }); } catch(_){} return m; }
function fitCm(root = document){ try { root.querySelectorAll('.cm-list').forEach(l => { if (l.closest('.rlsh')) return; const rows = [...l.children].filter(x => x.classList.contains('cm'));
    if (rows.length <= 3){ l.classList.remove('scr'); l.style.maxHeight = ''; return; }
    const h = rows[3].offsetTop - rows[0].offsetTop; if (h > 60){ l.style.maxHeight = Math.min(Math.max(h, 150), 560) + 'px'; l.classList.add('scr'); } }); } catch(_){} }
function cmRestore(m){ try { document.querySelectorAll('#root .cm-list').forEach(l => { const k = l.closest('[data-post]')?.dataset.post, s = k && m.get(k), st = S.cmStick;
    if (st && st.pid === k && Number(l.dataset.n) > st.n){ l.scrollTop = l.scrollHeight; S.cmStick = null; } else if (s) l.scrollTop = s.t; }); } catch(_){} }
addEventListener('resize', () => fitCm());
document.addEventListener('load', e => { if (e.target && e.target.closest && e.target.closest('.cm-list')) fitCm(); }, true);

/* ============ ▶️ تشغيل فيديوهات المنشورات تلقائياً أثناء السكرول ============ */
S.feedMuted = false; const vpos = new Map(), vUser = new Set();
function vPlay(v){ const k = v.dataset.vk || ''; if (vUser.has(k) || !v.isConnected) return; v._prog = S.feedMuted; v.muted = S.feedMuted; const pr = v.play(); if (pr && pr.catch) pr.catch(() => { if (!v.muted){ v._prog = true; v.muted = true; v.play().catch(() => {}); } }); }
function vStop(v){ v._byUs = true; try { v.pause(); } catch(_){} setTimeout(() => { v._byUs = false; }, 60); }
const vio = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (document.querySelector('.rlx,.lvx.mini')) return;
  if (e.isIntersecting && e.intersectionRatio >= .6){ v._act = true; vPlay(v); } else if (!e.isIntersecting || e.intersectionRatio < .35){ v._act = false; vStop(v); } }), {threshold:[0, .35, .6, .9]});
function observeVids(){ try { document.querySelectorAll('#root video.vid:not([data-vo])').forEach(v => { v.dataset.vo = '1'; const k = v.dataset.vk || ''; let lt = 0;
    v.addEventListener('loadedmetadata', () => { const p = vpos.get(k); if (p && p > 1 && p < (v.duration||1e9) - 1) v.currentTime = p; });
    v.addEventListener('canplay', () => { if (v._act && !document.querySelector('.rlx,.lvx.mini')) vPlay(v); });
    v.addEventListener('timeupdate', () => { const n = Date.now(); if (n - lt > 800){ lt = n; if (v.currentTime > 0) vpos.set(k, v.currentTime); } });
    v.addEventListener('ended', () => vpos.delete(k));
    v.addEventListener('play', () => { vUser.delete(k); document.querySelectorAll('#root video.vid').forEach(o => { if (o !== v && !o.paused) vStop(o); }); });
    v.addEventListener('pause', () => { if (!v._byUs && v._act && !v.ended) vUser.add(k); });
    v.addEventListener('volumechange', () => { if (v._prog === v.muted){ v._prog = undefined; return; } S.feedMuted = v.muted; });
    vio.observe(v); }); } catch(_){} }
let hidAt = 0; document.addEventListener('visibilitychange', () => { if (document.hidden){ hidAt = Date.now(); document.querySelectorAll('#root video.vid').forEach(vStop); if (!document.pictureInPictureElement && !document.querySelector('.rlx')) rlPauseAll(); else mzAutoPip(); } else { rlResume(); if (hidAt && Date.now()-hidAt > 60000 && !S.one && !document.querySelector('.rlx')){ S.order = null; draw(); } } });

/* ============ 🎞️ الريلز ============ */
S.rlMuted = false;
const vidsOf = p => (p.media||[]).filter(m => (m.type === 'video' || m.type === 'link') && !m.live);
const reelsPosts = () => S.posts.filter(p => (p.status||'published') === 'published' && !p.isAd && !p.deleted && vidsOf(p).length);
const rlFind = pid => S.posts.find(p => p.id === pid);
const rlIt = (p, m, i) => { const a = authorOf(p), id = p.id, yt = m.type === 'link' ? ytId(m.url) : '', own = !a.official && p.authorId === uid, canF = !a.official && !own && p.authorId, canG = !a.official && !own && p.authorId, rs = rsum(p);
  const media = yt ? `<iframe class="rl-m" data-yt="${yt}" style="opacity:0" allow="autoplay; encrypted-media" allowfullscreen></iframe>` : `<video class="rl-m" playsinline loop preload="metadata" data-vk="${esc(m.url)}" data-src="${esc(m.url)}"${m.mute?' data-mute="1"':''}></video>`;
  return `<section class="rl-it" data-pid="${id}" data-i="${i}"${yt?` style="background:#000 url(https://i.ytimg.com/vi/${yt}/hqdefault.jpg) center/contain no-repeat"`:''}>${media}<div class="rl-ld"></div><div class="rl-tap"></div><div class="rl-shade"></div>
    <div class="rl-info"><div class="rl-au">${avatarLink(a,'av34')}<span>${nameLink(a)}${badge(a)}</span>${canF?`<button class="fbtn ${isF(a.id)?'on':''}" data-rl="follow" data-id="${esc(a.id)}">${isF(a.id)?'<i class="fas fa-check"></i> متابَع':'<i class="fas fa-plus"></i> متابعة'}</button>`:''}</div>
      ${p.text?`<div class="rl-tx${MZO.has('r:'+id+':'+i)?' ex':''}">${mzMore(p.text, 'r:'+id+':'+i)}</div>`:''}</div>
    <div class="rl-side"><div><button class="rl-btn rl-lk ${rs.mine?'on':''}" data-rl="like" data-id="${id}" aria-label="أعجبني">${rs.mine?(RMAP[rs.mine]?.emoji||'👍'):'<i class="far fa-thumbs-up"></i>'}</button><small class="rl-lc"><bdi>${compact(rs.total)}</bdi></small><div class="rl-pk"></div></div>
      <div><button class="rl-btn" data-rl="cm" data-id="${id}" aria-label="تعليقات"><i class="far fa-comment"></i></button><small class="rl-cc"><bdi>${compact(p.commentsCount||0)}</bdi></small></div>
      ${canG?`<div><button class="rl-btn" data-rl="gift" data-id="${id}" aria-label="هدية"><i class="fas fa-gift" style="color:var(--accent,#C9A961)"></i></button><small>هدية</small></div>`:''}
      <div><button class="rl-btn" data-rl="share" data-id="${id}" aria-label="مشاركة"><i class="fas fa-share"></i></button><small class="rl-sc2"><bdi>${compact(p.sharesCount||0)}</bdi></small></div>
      <div><button class="rl-btn" data-rl="more" data-id="${id}" aria-label="المزيد"><i class="fas fa-ellipsis"></i></button></div></div>
    <div class="rl-pb" data-rl="seek"><i></i></div></section>`; };
function rlCmd(f, fn, args = []){ try { f.contentWindow.postMessage(JSON.stringify({event:'command', func:fn, args}), '*'); } catch(_){} }
function rlLoad(it){ if (!it || !it.querySelector || it._ld) return; it._ld = true; const v = it.querySelector('video'), f = it.querySelector('iframe');
  if (v){ v.preload = 'auto'; v.setAttribute('src', v.dataset.src); }
  else if (f && !f.getAttribute('src')){ f.onload = () => { f._ok = true; f.style.opacity = 1; it.querySelector('.rl-ld')?.remove(); try { f.contentWindow.postMessage(JSON.stringify({event:'listening', id:1, channel:'widget'}), '*'); } catch(_){} if (it._want && !it._paused){ rlCmd(f, 'playVideo'); rlCmd(f, S.rlMuted ? 'mute' : 'unMute'); } };
    f.setAttribute('src', `https://www.youtube.com/embed/${f.dataset.yt}?enablejsapi=1&autoplay=0&playsinline=1&controls=0&disablekb=1&fs=0&rel=0&modestbranding=1&iv_load_policy=3&loop=1&playlist=${f.dataset.yt}`); } }
function rlPause(it){ const v = it.querySelector('video'), f = it.querySelector('iframe'); it._want = false; if (v){ v._byUs = true; v.pause(); setTimeout(() => { v._byUs = false; }, 60); } if (f && f._ok) rlCmd(f, 'pauseVideo'); }
function rlStop(it){ rlPause(it); const v = it.querySelector('video'), f = it.querySelector('iframe'); if (v && it._ld){ v.removeAttribute('src'); v._b = null; try { v.load(); } catch(_){} } if (f){ f.removeAttribute('src'); f._ok = false; f.style.opacity = 0; } it._ld = false; }
function rlPlay(it){ if (!it) return; const v = it.querySelector('video'), f = it.querySelector('iframe'); it._want = true; it._paused = false;
  if (v){ rlLoad(it); v.muted = S.rlMuted || v.dataset.mute === '1'; const pr = v.play(); if (pr && pr.catch) pr.catch(() => { v.muted = true; v._fm = true; v.play().catch(() => {}); }); }
  else if (f){ f._pl = true; rlLoad(it); if (f._ok){ rlCmd(f, S.rlMuted ? 'mute' : 'unMute'); rlCmd(f, 'playVideo'); setTimeout(() => { if (it._want && !it._paused && f._ok && f._st !== 1 && f._st !== 3 && !S.rlMuted){ f._fm = true; rlCmd(f, 'mute'); rlCmd(f, 'playVideo'); } }, 1400); } } }
['pointerdown','keydown','touchstart'].forEach(ev => addEventListener(ev, () => { if (S.rlMuted) return; document.querySelectorAll('.rlx video').forEach(v => { if (v._fm){ v._fm = false; v.muted = v.dataset.mute === '1'; } }); const c = S.rlCur, f = c && c.querySelector('iframe'); if (f && f._ok && f._fm){ f._fm = false; rlCmd(f, 'unMute'); } }, true));
addEventListener('message', e => { if (e.origin !== 'https://www.youtube.com' || typeof e.data !== 'string' || e.data[0] !== '{') return; let d; try { d = JSON.parse(e.data); } catch(_){ return; } if (d.event !== 'infoDelivery' || !d.info) return;
  const f = [...document.querySelectorAll('.rlx iframe.rl-m')].find(x => x.contentWindow === e.source); if (!f) return; if (d.info.playerState != null) f._st = d.info.playerState; if (d.info.currentTime != null) f._t = d.info.currentTime; if (d.info.duration) f._d = d.info.duration;
  const pb = f.closest('.rl-it')?.querySelector('.rl-pb i'); if (pb && f._d) pb.style.width = (f._t/f._d*100) + '%'; });
function rlToggle(it){ if (!it) return; const v = it.querySelector('video'), f = it.querySelector('iframe'); let pl;
  if (v){ if (v.paused){ it._paused = false; rlPlay(it); pl = true; } else { it._paused = true; it._want = false; v._byUs = true; v.pause(); setTimeout(() => { v._byUs = false; }, 60); pl = false; } }
  else if (f){ const playing = f._pl !== false; f._pl = !playing; rlCmd(f, playing ? 'pauseVideo' : 'playVideo'); it._paused = playing; pl = !playing; }
  const e = document.createElement('div'); e.className = 'rl-pp'; e.innerHTML = `<i class="fas ${pl ? 'fa-play' : 'fa-pause'}"></i>`; it.appendChild(e); setTimeout(() => e.remove(), 650); }
function rlMuteIc(){ const b = document.querySelector('.rlx [data-rl="mute"] i'); if (b) b.className = 'fas ' + (S.rlMuted ? 'fa-volume-xmark' : 'fa-volume-high'); }
function rlPauseAll(){ document.querySelectorAll('.rlx video').forEach(v => { v._byUs = true; v.pause(); }); document.querySelectorAll('.rlx iframe[src]').forEach(f => rlCmd(f, 'pauseVideo')); }
function rlResume(){ const it = S.rlCur; if (it && it.isConnected && !it._paused && document.querySelector('.rlx')) rlPlay(it); }
function rlSetActive(it){ if (!it || S.rlCur === it) return; const old = S.rlCur; S.rlCur = it; const prev = it.previousElementSibling, next = it.nextElementSibling, next2 = next && next.nextElementSibling;
  document.querySelectorAll('.rlx .rl-it').forEach(x => { if (x === it) return; if (x === prev || x === next || x === next2) rlPause(x); else rlStop(x); });
  rlPlay(it); rlLoad(next); rlLoad(prev); rlLoad(next2); const p = rlFind(it.dataset.pid);
  clearTimeout(S.rlVt); S.rlVt = setTimeout(() => { if (S.rlCur === it && p){ markSeen(p.id); track(p, 'view'); } }, 1500); }
async function rlLike(it, ev){ const p = rlFind(it.dataset.pid); if (!p) return; const r = it.getBoundingClientRect(), b = document.createElement('div'); b.className = 'rl-burst'; b.textContent = '❤️';
  b.style.left = ((ev?.clientX ?? (r.left + r.width/2)) - r.left) + 'px'; b.style.top = ((ev?.clientY ?? (r.top + r.height/2)) - r.top) + 'px'; it.appendChild(b); setTimeout(() => b.remove(), 900);
  if (p.reactions?.[uid]) return; try { await setReaction(p, 'love'); snd('like'); track(p, 'react'); notify(p.authorId, 'تفاعل جديد', `${uName(uid)} أعجبه الفيديو في منشورك`, {postId:p.id}); } catch(_){ toast('تعذر تسجيل الإعجاب','error'); } }
function rlSync(){ const ov = document.querySelector('.rlx'); if (!ov) return;
  ov.querySelectorAll('.rl-it').forEach(it => { const p = rlFind(it.dataset.pid); if (!p){ if (!it.dataset.gone){ it.dataset.gone = '1'; rlStop(it); it.innerHTML = '<div class="rl-em"><i class="fas fa-ghost"></i>هذا الفيديو لم يعد متاحاً</div>'; } return; }
    const rs = rsum(p), lk = it.querySelector('.rl-lk'); if (lk){ const h = rs.mine ? (RMAP[rs.mine]?.emoji||'👍') : '<i class="far fa-thumbs-up"></i>'; if (lk.innerHTML !== h) lk.innerHTML = h; lk.classList.toggle('on', !!rs.mine); }
    const set = (s, v) => { const e = it.querySelector(s); if (e && e.textContent !== v) e.textContent = v; }; set('.rl-lc', compact(rs.total)); set('.rl-cc', compact(p.commentsCount||0)); set('.rl-sc2', compact(p.sharesCount||0));
    const fb = it.querySelector('.fbtn'); if (fb){ const on = isF(fb.dataset.id), h = on ? '<i class="fas fa-check"></i> متابَع' : '<i class="fas fa-plus"></i> متابعة'; if (fb.innerHTML !== h){ fb.innerHTML = h; fb.classList.toggle('on', on); } } });
  const sh = ov.querySelector('.rlsh'); if (sh) rlSheetPaint(); }
function rlSheetPaint(){ const sh = document.querySelector('.rlx .rlsh'); if (!sh) return; const p = rlFind(sh.dataset.pid), b = sh.querySelector('.rlsh-b'); if (!p || !b) return;
  const ae = document.activeElement, aid = ae && ae.id && b.contains(ae) ? ae.id : null, pos = aid ? ae.selectionStart : null, l0 = b.querySelector('.cm-list'), t0 = l0 ? l0.scrollTop : 0, nb = l0 ? l0.scrollTop + l0.clientHeight >= l0.scrollHeight - 6 : true;
  b.innerHTML = commentsBlock(p); const l1 = b.querySelector('.cm-list'), st = S.cmStick;
  if (l1){ if (st && st.pid === p.id && Number(l1.dataset.n) > st.n){ l1.scrollTop = l1.scrollHeight; S.cmStick = null; } else l1.scrollTop = t0; }
  if (aid){ const ni = document.getElementById(aid); if (ni){ ni.focus(); try { ni.setSelectionRange(pos, pos); } catch(_){} } } }
function rlSheetClose(){ const sh = document.querySelector('.rlx .rlsh'); if (!sh) return; if (!sh._was) closeCommentStreams(sh.dataset.pid); sh.remove(); }

/* ===== بث خارجي + بطاقة بث بشكل فيديو + فتح فيديو في الريلز ===== */
function extLives(){ const out = []; S.posts.forEach(p => { if ((p.status||'published') !== 'published' || p.deleted) return; const m = (p.media||[]).find(x => x.type === 'link' && x.live); if (m) out.push({p, url:m.url}); }); return out.sort((a,b) => (tsd(b.p.createdAt)||Date.now()) - (tsd(a.p.createdAt)||Date.now())); }
function extLiveCard(x){ const p = x.p, a = authorOf(p), t = (p.text||'بث مباشر').split('\n')[0].slice(0,80);
  return `<div class="card lvv"><div class="lvv-h">${avatarLink(a,'av40')}<div style="flex:1;min-width:0"><b>${nameLink(a)}${badge(a)}</b><small>${ago(p.createdAt)}</small></div></div><button class="xl-th" data-a="extLive" data-id="x_${x.p.id}" data-url="${esc(x.url)}" data-title="${esc(t)}"><span class="bd"><i class="fas fa-circle"></i>مباشر الآن</span><span class="pl"><i class="fas fa-play"></i></span><span class="tt">${esc(t)}</span></button></div>`; }
function liveVideoCard(L){ const hd = `<div class="lvv-h"><img src="${esc(L.hostAvatar||LOGO)}" alt="" onerror="this.onerror=null;this.src='${LOGO}'"><div style="flex:1;min-width:0"><b>${esc(L.hostName||ADMIN_NAME)}</b><small>${ago(L.startedAt)}</small></div></div>`;
  if (L.external && L.url) return `<article class="card lvv">${hd}<button class="xl-th" data-pv="1" data-a="extLive" data-id="${L.id}" data-url="${esc(L.url)}" data-title="${esc(L.title||'بث مباشر')}"><span class="bd"><i class="fas fa-circle"></i>مباشر الآن</span><span class="pl"><i class="fas fa-play"></i></span><span class="tt">${esc(L.title||'بث مباشر')}</span></button></article>`;
  return `<article class="card lvv">${hd}<div class="xl-th" data-a="liveOpen" data-id="${L.id}" role="button"><span class="bd"><i class="fas fa-circle"></i>مباشر الآن</span><span class="pl"><i class="fas fa-tower-broadcast"></i></span><span class="tt">انقر لمشاهدة البث</span></div></article>`; }
/* ===== بث الرابط: مدمج بالكامل داخل منصة ميزان ===== */
const xlKind = url => { const yt = ytId(url); return yt ? {k:'yt', yt} : /\.m3u8(\?|$)/i.test(url) ? {k:'hls'} : /\.(mp4|webm|ogg|mov)(\?|$)/i.test(url) ? {k:'file'} : {k:'web'}; };
const XL_SB = 'allow-scripts allow-same-origin allow-presentation';
function xlServers(url){ const K = xlKind(url), og = encodeURIComponent(location.origin), SR = 'strict-origin-when-cross-origin';
  if (K.k==='yt'){ const q = `autoplay=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1&origin=${og}`;
    return [{l:'سيرفر 1', u:`https://www.youtube.com/embed/${K.yt}?${q}&controls=0&disablekb=1&fs=0`, ref:SR}, {l:'سيرفر 2', u:`https://www.youtube-nocookie.com/embed/${K.yt}?${q}&controls=0&disablekb=1&fs=0`, ref:SR}, {l:'سيرفر 3', u:`https://www.youtube.com/embed/${K.yt}?${q}&controls=1&mute=1`, ref:'origin', open:true}]; }
  if (K.k==='web') return [{l:'سيرفر 1', u:url, ref:SR}, {l:'سيرفر 2', u:url, ref:'no-referrer'}];
  return [{l:'سيرفر 1', video:1}]; }
function xlMedia(url, pv, i){ const A = xlServers(url), S = A[i||0] || A[0];
  if (S.video) return `<video data-xl="v" playsinline autoplay ${pv?'muted':''} disablepictureinpicture controlslist="nodownload noplaybackrate noremoteplayback"></video>`;
  return `<iframe data-xl="f" sandbox="${XL_SB}" referrerpolicy="${S.ref}" allow="autoplay; encrypted-media" src="${esc(S.u)}${pv && /youtube/.test(S.u) ? '&mute=1' : ''}"></iframe>`; }
function xlAttach(root, url){ const v = root.querySelector('video[data-xl]'); if (!v) return; if (v.hasAttribute('muted')) v.muted = true;
  if (xlKind(url).k==='file' || v.canPlayType('application/vnd.apple.mpegurl')){ v.src = url; v.play().catch(() => {}); return; }
  const go = () => { if (window.Hls && Hls.isSupported()){ const h = new Hls(); h.loadSource(url); h.attachMedia(v); h.on(Hls.Events.MANIFEST_PARSED, () => v.play().catch(() => {})); root._hls = h; } else v.src = url; };
  if (window.Hls) return go(); const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.13/hls.min.js'; sc.onload = go; sc.onerror = () => { v.src = url; }; document.head.appendChild(sc); }
const xlStage = (url, name) => `<div class="xlstage"><div class="xlbox">${xlMedia(url)}<div class="xlshield" id="xlSh"></div><i class="xlm t"></i><i class="xlm b"></i><div class="xlwm w1"><img src="${LOGO}" alt=""><span>ميزان</span></div><div class="xlwm w2">${esc(name||'')} · منصة ميزان</div></div></div><div class="xlsv" id="xlSv"></div>`;
const xlSide = url => `<button class="rb" id="xlCt" title="تفعيل التحكم بالمشغّل"><i class="fas fa-hand-pointer"></i></button>${xlKind(url).k==='web'?'':'<button class="rb" id="xlMu" title="كتم / تشغيل الصوت"><i class="fas fa-volume-high"></i></button>'}`;
function extLiveView(url, title, sid){ if (document.querySelector('.lvx:not(.mini)')) return; try { window.__stopAll && window.__stopAll(); } catch(_){}
  if (!url) return; let h = 0; for (const c of url) h = (h*31 + c.charCodeAt(0)) | 0;
  liveView(sid || ('x_' + Math.abs(h).toString(36)), {url, title, host:'منصة ميزان'}); }
/* معاينة تعمل تلقائياً داخل المنشورات فقط (كأن البث شغّال) */
const xlIO = new IntersectionObserver(es => es.forEach(e => { const b = e.target;
  if (e.isIntersecting){ if (b._pv && b.contains(b._pv)) return; const d = document.createElement('div'); d.className = 'xlpv'; d.innerHTML = xlMedia(b.dataset.url, true); b.prepend(d); b._pv = d; xlAttach(d, b.dataset.url); }
  else if (b._pv){ try { b._pv._hls && b._pv._hls.destroy(); } catch(_){} b._pv.remove(); b._pv = null; } }), {rootMargin:'120px', threshold:.35});
const xlScan = () => document.querySelectorAll('.xl-th[data-pv]').forEach(b => { if (!b.dataset.ob){ b.dataset.ob = '1'; xlIO.observe(b); } else if (b._pv && !b.contains(b._pv)){ b._pv = null; xlIO.unobserve(b); xlIO.observe(b); } });
new MutationObserver(xlScan).observe(document.body, {childList:true, subtree:true}); xlScan();
window.__rlFromVp = el => { try { if (el.closest('.modal,.modal-ov,.cm-list,.rlx')) return false; const card = el.closest('[data-post]'); if (!card) return false; const p = P(card.dataset.post); if (!p) return false;
  if (!reelsPosts().some(x => x.id === p.id)) return false; const vs = vidsOf(p), key = el.dataset.yt || el.dataset.src || el.dataset.link;
  const i = vs.findIndex(m => el.dataset.yt ? ytId(m.url) === key : m.url === key); if (i < 0) return false; try { window.__stopAll && window.__stopAll(); } catch(_){} openReels(false, {pid:p.id, i}); return true; } catch(_){ return false; } };
/* ===== العرض المصغّر (زي يوتيوب): نافذة صغيرة عايمة تتسحب وتكبّر وتتقفل — + نافذة خارج الصفحة (Picture-in-Picture) ===== */
function mzMiniKit(ov, o){
  const mc = document.createElement('div'); mc.className = 'mzmc';
  mc.innerHTML = '<div class="mzr"><button type="button" data-mz="expand" title="تكبير"><i class="fas fa-up-right-and-down-left-from-center"></i></button><button type="button" data-mz="close" title="إغلاق"><i class="fas fa-xmark"></i></button></div><div class="mzr"><button type="button" data-mz="pp" title="إيقاف / تشغيل" hidden><i class="fas fa-pause"></i></button><button type="button" data-mz="pip" title="نافذة عائمة خارج الصفحة" hidden><i class="fas fa-window-restore"></i></button></div>';
  ov.appendChild(mc); const ppB = mc.querySelector('[data-mz="pp"]'), pipB = mc.querySelector('[data-mz="pip"]'); let tm = 0, pos = null;
  const canPip = () => { try { const m = o.media && o.media(); return !!(m && m.tagName === 'VIDEO' && document.pictureInPictureEnabled && !m.disablePictureInPicture && m.readyState > 0); } catch(_){ return false; } };
  const upd = () => { if (!ov.isConnected){ clearInterval(tm); return; } ppB.hidden = !o.pp; if (o.pp) ppB.innerHTML = `<i class="fas fa-${o.paused && o.paused() ? 'play' : 'pause'}"></i>`; pipB.hidden = !canPip(); };
  const place = () => { if (!pos) return; const w = ov.offsetWidth, h = ov.offsetHeight; ov.style.left = Math.max(6, Math.min(innerWidth - w - 6, pos.x)) + 'px'; ov.style.top = Math.max(6, Math.min(innerHeight - h - 6, pos.y)) + 'px'; ov.style.right = 'auto'; ov.style.bottom = 'auto'; };
  const api = {
    enter(){ if (ov.classList.contains('mini')) return; try { const a = document.activeElement; if (a && ov.contains(a)) a.blur(); } catch(_){}
      o.onEnter && o.onEnter(); ov.classList.add('mini'); ov.classList.toggle('land', !!o.land); place(); if (!modals.length) document.body.style.overflow = '';
      o.onEntered && o.onEntered(); clearInterval(tm); tm = setInterval(upd, 600); upd(); navPaint(); draw(); },
    exit(){ if (!ov.classList.contains('mini')) return; const r = ov.getBoundingClientRect(); pos = {x:r.left, y:r.top};
      ov.style.left = ov.style.top = ov.style.right = ov.style.bottom = ''; ov.classList.remove('mini', 'land', 'mzdrag'); clearInterval(tm); document.body.style.overflow = 'hidden'; o.onExit && o.onExit(); } };
  mc.addEventListener('click', e => { const b = e.target.closest('[data-mz]'); if (!b) return; e.stopPropagation(); const a = b.dataset.mz;
    if (a === 'expand') api.exit(); else if (a === 'close') o.close();
    else if (a === 'pp'){ o.pp && o.pp(); setTimeout(upd, 150); }
    else if (a === 'pip'){ const m = o.media && o.media(); if (m && m.requestPictureInPicture) m.requestPictureInPicture().catch(() => toast('المتصفح لا يدعم النافذة العائمة','error')); } });
  let down = false, moved = false, sx = 0, sy = 0, ox = 0, oy = 0;
  ov.addEventListener('pointerdown', e => { if (!ov.classList.contains('mini') || e.target.closest('[data-mz]')) return; down = true; moved = false; sx = e.clientX; sy = e.clientY; const r = ov.getBoundingClientRect(); ox = r.left; oy = r.top; try { ov.setPointerCapture(e.pointerId); } catch(_){} });
  ov.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (!moved && Math.hypot(dx, dy) < 6) return; moved = true; ov.classList.add('mzdrag');
    pos = {x:ox + dx, y:oy + dy}; place(); });
  const up = e => { if (!down) return; down = false; try { ov.releasePointerCapture(e.pointerId); } catch(_){}
    if (moved){ ov.classList.remove('mzdrag'); const w = ov.offsetWidth, cx = parseFloat(ov.style.left) + w/2; pos = {x: cx < innerWidth/2 ? 8 : innerWidth - w - 8, y: parseFloat(ov.style.top)}; place(); return; }
    if (e.type === 'pointerup') api.exit(); };
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
  addEventListener('resize', () => { if (ov.classList.contains('mini')) place(); });
  return api; }
function mzActiveVideo(){ try { const o = document.querySelector('.lvx:not([data-host]),.rlx'); if (!o) return null; const v = o.classList.contains('rlx') ? (S.rlCur && S.rlCur.querySelector('video')) : (o.querySelector('video[data-xl]') || o.querySelector('#lrV')); return v && !v.paused && v.readyState > 0 ? v : null; } catch(_){ return null; } }
function mzAutoPip(){ try { const v = mzActiveVideo(); if (v && document.pictureInPictureEnabled && !v.disablePictureInPicture && !document.pictureInPictureElement) v.requestPictureInPicture().catch(() => {}); } catch(_){} }
try { if ('mediaSession' in navigator) navigator.mediaSession.setActionHandler('enterpictureinpicture', () => mzAutoPip()); } catch(_){}
const rlMinimize = () => { const ov = document.querySelector('.rlx:not(.mini)'); if (ov && ov._mk) ov._mk.enter(); };
const rlExpand = () => { const ov = document.querySelector('.rlx.mini'); if (ov && ov._mk) ov._mk.exit(); };
window.__mzMini = rlMinimize; window.__rlClose = closeReels;

/* ============ 🔊 صوت الصورة: يشتغل تلقائياً مع ظهور الصورة، وتقدر توقفه بالزر ============ */
let IA = null, IAk = '', IAtok = 0; const imgRat = new Map(), imgStop = new Set();
window.__imgAudOn = () => !!(IA && !IA.paused);
window.__imgAudStop = () => { IAtok++; try { IA && IA.pause(); } catch(_){} paintSnd(); };
function paintSnd(){ const on = !!(IA && !IA.paused); document.querySelectorAll('.gi-snd').forEach(b => b.classList.toggle('on', on && b.dataset.aud === IAk)); }
async function imgStart(k){ const tok = ++IAtok; const u = await mLoad(k); if (tok !== IAtok || !u) return;
  if (!IA){ IA = new Audio(); IA.loop = true; IA.addEventListener('play', paintSnd); IA.addEventListener('pause', paintSnd); }
  IA.src = u; IAk = k; try { await IA.play(); } catch(_){} paintSnd(); }
const OVSEL = '.modal-ov,.stvx,.lvx:not(.mini),.rlx:not(.mini),.gsx';
function imgPick(){ if (document.hidden) return; const ov = document.querySelector(OVSEL), playing = !!(IA && !IA.paused); let best = null, br = .5;
  imgRat.forEach((r, b) => { if (!b.isConnected){ imgRat.delete(b); return; } if (r < .1) imgStop.delete(b.dataset.aud); if (r > br){ br = r; best = b; } });
  if (ov) return;
  if (!best){ if (playing){ let r = 0; imgRat.forEach((v, b) => { if (b.dataset.aud === IAk) r = Math.max(r, v); }); if (r < .25) window.__imgAudStop(); } return; }
  const k = best.dataset.aud; if (imgStop.has(k)){ if (playing && IAk === k) window.__imgAudStop(); return; }
  if (playing && IAk === k) return;
  if (window.__vpAnyPlaying && window.__vpAnyPlaying()) return;
  imgStart(k); }
var imgIO = new IntersectionObserver(es => { es.forEach(e => imgRat.set(e.target, e.intersectionRatio)); imgPick(); }, {threshold:[0,.1,.25,.5,.75,1]});
setInterval(imgPick, 600);
H.imgSnd = t => { const k = t.dataset.aud;
  if (IA && !IA.paused && IAk === k){ imgStop.add(k); window.__imgAudStop(); toast('تم إيقاف الصوت'); }
  else { imgStop.delete(k); window.__vpPauseAll && window.__vpPauseAll(); document.querySelectorAll('#root .vp').forEach(e => { e._want = false; e._try = false; }); imgStart(k); } };

/* ============ ⬇️ تحميل الصور والفيديوهات: علامة مائية مجانية أو بدونها مقابل ٥–١٠٠ ج.م ============ */
const rrect = (x,a,b,w,h,r) => { x.beginPath(); x.moveTo(a+r,b); x.arcTo(a+w,b,a+w,b+h,r); x.arcTo(a+w,b+h,a,b+h,r); x.arcTo(a,b+h,a,b,r); x.arcTo(a,b,a+w,b,r); x.closePath(); };
let wmLogoP = null; const wmLogo = () => wmLogoP || (wmLogoP = loadImg(LOGO).catch(() => null));
function dlOk(m){ return m.type === 'image' || m.type === 'video' || (m.type === 'link' && !m.live && !ytId(m.url) && /\.(mp4|webm|ogg|mov)(\?|$)/i.test(m.url||'')); }
function drawWM(x, W, H, t, logo, moving, ph){
  const u = Math.max(13, Math.min(W,H)*.042);
  if (ph === undefined){ x.save(); x.globalAlpha = .075; x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 3; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${u}px Cairo, sans-serif`;
  x.translate(W/2, H/2); x.rotate(-Math.PI/7); const sx = u*6, sy = u*4, n = Math.ceil(Math.hypot(W,H)/Math.min(sx,sy)) + 1, dr = moving ? (t*u*1.2) % sx : 0;
  for (let r = -n; r <= n; r++) for (let c = -n; c <= n; c++) x.fillText(ADMIN_NAME, c*sx + (r%2 ? sx/2 : 0) + dr, r*sy);
  x.restore(); }
  x.save(); x.font = `900 ${u*1.05}px Cairo, sans-serif`; const tw = x.measureText(ADMIN_NAME).width, h = u*2.2, d = h*.78, w = h/2 + d/2 + u*.5 + tw + u*.9, gap = u;
  const phs = +ph || 0, px = ph === 'tl' ? gap : moving ? (W - w - gap*2)*(.5 + .5*Math.sin(t*.55 + phs)) + gap : W - w - gap, py = ph === 'tl' ? gap : moving ? (H - h - gap*2)*(.5 + .5*Math.sin(t*.37 + 1.2 + phs)) + gap : H - h - gap;
  x.globalAlpha = .34; x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = u*.4; const g = x.createLinearGradient(px, py, px + w, py + h); g.addColorStop(0, '#0B3D2E'); g.addColorStop(1, '#1E7A5A');
  x.fillStyle = g; rrect(x, px, py, w, h, h/2); x.fill(); x.shadowBlur = 0; x.lineWidth = Math.max(1.5, u*.1); x.strokeStyle = '#C9A961'; x.stroke();
  const cx = px + h/2, cy = py + h/2; x.save(); x.beginPath(); x.arc(cx, cy, d/2, 0, Math.PI*2); x.closePath(); x.clip(); x.fillStyle = '#fff'; x.fillRect(cx-d/2, cy-d/2, d, d);
  if (logo) x.drawImage(logo, cx-d/2, cy-d/2, d, d); x.restore();
  x.fillStyle = '#F3E2B0'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(ADMIN_NAME, cx + d/2 + u*.5, cy + u*.05); x.restore(); }
function saveBlob(b, name){ const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
async function wmImage(src, mark){
  if (!mark) return (await fetch(src)).blob();
  const im = await loadImg(src), k = Math.min(1, 2048/Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width*k); c.height = Math.round(im.height*k);
  const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height); const lg = await wmLogo(); drawWM(x, c.width, c.height, 0, lg, false); drawWM(x, c.width, c.height, 0, lg, false, 'tl');
  return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('تعذر تجهيز الصورة')), 'image/jpeg', .92)); }
async function wmVideo(src, o, onp){
  const dur0 = await vidDur(src); if (!dur0) throw new Error('تعذر قراءة الفيديو');
  const v = document.createElement('video'); v.playsInline = true; v.preload = 'auto'; if (/^https?:/i.test(src)) v.crossOrigin = 'anonymous'; v.src = src; v.style.cssText = 'position:fixed;left:-9999px;top:0;width:4px;height:4px;opacity:0'; document.body.appendChild(v);
  let ac = null, au = null, tick = null; const done = () => { clearInterval(tick); try { v.pause(); au && au.pause(); } catch(_){} try { ac && ac.close(); } catch(_){} v.remove(); };
  try {
    await new Promise((ok, no) => { if (v.readyState >= 1) return ok(); v.onloadedmetadata = ok; v.onerror = () => no(new Error('تعذر قراءة الفيديو')); });
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) throw new Error('متصفحك لا يدعم هذه الميزة — استخدم Chrome');
    const k = Math.min(1, 1280/Math.max(v.videoWidth, v.videoHeight)), W = Math.max(2, Math.round(v.videoWidth*k/2)*2), H = Math.max(2, Math.round(v.videoHeight*k/2)*2);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), logo = o.mark ? await wmLogo() : null;
    ac = new (window.AudioContext || window.webkitAudioContext)(); await ac.resume(); const dest = ac.createMediaStreamDestination();
    if (o.mute) v.muted = true; else ac.createMediaElementSource(v).connect(dest);
    if (o.aud){ au = new Audio(); au.src = o.aud; au.loop = true; ac.createMediaElementSource(au).connect(dest); }
    const stream = cv.captureStream(30); dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    const mime = ['video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '', ch = [];
    const mr = new MediaRecorder(stream, {...(mime ? {mimeType:mime} : {}), videoBitsPerSecond:2500000, audioBitsPerSecond:96000}); mr.ondataavailable = e => e.data.size && ch.push(e.data); const fin = new Promise(r => mr.onstop = r);
    const frame = () => { x.drawImage(v, 0, 0, W, H); if (o.mark){ drawWM(x, W, H, v.currentTime, logo, true); drawWM(x, W, H, v.currentTime, logo, true, 3.1); } };
    v.currentTime = 0; frame(); mr.start(500);
    try { await v.play(); } catch(_){ throw new Error('تعذر تشغيل الفيديو للتجهيز — حاول مرة أخرى'); }
    au && au.play().catch(() => {});
    await new Promise(res => { tick = setInterval(() => { frame(); onp && onp(Math.min(1, v.currentTime/dur0)); if (v.ended || v.currentTime >= dur0 - .04) res(); }, 33); v.onended = res; setTimeout(res, (dur0 + 15)*1000); });
    if (mr.state !== 'inactive') mr.stop(); await fin; done();
    return new Blob(ch, {type:(mime || 'video/webm').split(';')[0]});
  } catch(e){ done(); throw e; } }
function downloadModal(p){
  const items = (p.media||[]).filter(dlOk);
  if (!items.length) return toast('لا توجد صور أو فيديوهات للتحميل','error');
  let busy = false, ni = 0, nv = 0; const lbl = items.map(m => m.type === 'image' ? 'صورة '+ar(++ni) : 'فيديو '+ar(++nv));
  const ov = openModal(`${mh('تحميل من المنشور','fa-download')}<div class="mb">
    <div class="dli"><i class="fas fa-wallet" style="color:var(--gold-ink,var(--gold))"></i><span>رصيدك: <b><bdi>${ar(S.wal)}</bdi> ج.م</b></span></div>
    <label class="dlo"><input type="radio" name="dlm" value="free" checked><span class="dlt"><b>مع العلامة المائية</b><small>مجاناً — تظهر علامة «${esc(ADMIN_NAME)}» على الصورة أو الفيديو</small></span></label>
    <label class="dlo"><input type="radio" name="dlm" value="pay"><span class="dlt"><b>بدون علامة مائية</b><small>ادفع المبلغ الذي تراه مناسباً (من ٥ إلى ١٠٠ ج.م) ويُخصم من رصيدك</small></span></label>
    <div class="dlam" id="dlAm" hidden><input type="range" id="dlR" min="5" max="100" step="1" value="5"><div class="dln"><input class="inp" type="number" id="dlN" min="5" max="100" value="5" inputmode="numeric"><span>ج.م</span></div><div class="gq-chips">${[5,10,25,50,100].map(n => `<button type="button" data-amt="${n}"><bdi>${ar(n)}</bdi></button>`).join('')}</div></div>
    <div class="lbl" style="margin:14px 0 6px">اختر الملف:</div>
    ${items.map((m,i) => `<div class="dli"><i class="fas ${m.type==='image'?'fa-image':'fa-video'}" style="color:var(--primary-lighter)"></i><span>${lbl[i]}</span><button class="btn xs primary" data-dl="${i}"><i class="fas fa-download"></i> تحميل</button></div>`).join('')}
    <div class="prog" id="dlP" hidden><div></div><span></span></div></div>`);
  const $$ = s => ov.querySelector(s), setAmt = n => { n = Math.max(5, Math.min(100, Math.round(+n) || 5)); $$('#dlN').value = n; $$('#dlR').value = n; };
  ov.addEventListener('change', e => { if (e.target.name === 'dlm') $$('#dlAm').hidden = e.target.value !== 'pay'; });
  ov.addEventListener('input', e => { if (e.target.id === 'dlR') $$('#dlN').value = e.target.value; else if (e.target.id === 'dlN'){ const n = Math.round(+e.target.value); if (n >= 5 && n <= 100) $$('#dlR').value = n; } });
  ov.addEventListener('focusout', e => { if (e.target.id === 'dlN') setAmt(e.target.value); });
  ov.addEventListener('click', async e => { const ch = e.target.closest('[data-amt]'); if (ch){ setAmt(ch.dataset.amt); return; } const b = e.target.closest('[data-dl]'); if (!b || busy) return;
    const m = items[+b.dataset.dl], pay = $$('input[name=dlm]:checked').value === 'pay', amt = Math.round(+$$('#dlN').value || 0);
    if (pay){ if (!(amt >= 5 && amt <= 100)) return toast('المبلغ يجب أن يكون بين ٥ و١٠٠ ج.م','error'); if (S.wal < amt) return needChargeG(); }
    busy = true; const P = $$('#dlP'), setP = (q, t) => { P.hidden = false; P.firstElementChild.style.width = Math.round(q*100)+'%'; P.lastElementChild.textContent = t || (Math.round(q*100)+'%'); };
    ov.querySelectorAll('[data-dl]').forEach(x => x.disabled = true); let paid = false;
    try { setP(.03, 'جارٍ التجهيز…');
      if (pay){ await debit(amt, 'تحميل بدون علامة مائية', 'download', {postId:p.id}); paid = true; }
      const src = String(m.url).startsWith('fsm:') ? await mLoad(m.url) : m.url; if (!src) throw new Error('تعذر تحميل الملف');
      let blob, ext;
      if (m.type === 'image'){ blob = await wmImage(src, !pay); ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg'; }
      else if (!pay || m.mute || m.aud){ const aud = m.aud ? (String(m.aud).startsWith('fsm:') ? await mLoad(m.aud) : m.aud) : '';
        blob = await wmVideo(src, {mark:!pay, mute:!!m.mute, aud}, q => setP(q, `${Math.round(q*100)}% — لا تغلق الصفحة`)); ext = 'webm'; }
      else { blob = await (await fetch(src)).blob(); ext = (blob.type.split('/')[1] || 'mp4').split(';')[0]; }
      saveBlob(blob, `meezan-${Date.now()}.${ext}`); toast(pay ? `تم التحميل وخصم ⁦${ar(amt)}⁩ ج.م` : 'تم التحميل'); ov._close();
    } catch(err){ console.error(err); if (paid){ try { await credit(amt, 'استرداد رسوم تحميل (فشل التحميل)', 'refund'); } catch(_){} } toast(m.type === 'link' ? 'هذا الرابط لا يسمح بتحميل الفيديو منه' : ((err && err.message) || 'فشل التحميل'), 'error'); busy = false; ov.querySelectorAll('[data-dl]').forEach(x => x.disabled = false); P.hidden = true; } }); }
H.download = t => { const p = P(t.dataset.id); if (p) downloadModal(p); };
function openReels(keep, start){
  { const ex = document.querySelector('.rlx'); if (ex){ if (!ex.classList.contains('mini')) return; if (!start){ rlExpand(); return; } closeReels(true); } }
  document.querySelectorAll('.lvx.mini').forEach(o => o._close && o._close());
  document.querySelectorAll('#root video.vid').forEach(vStop);
  const ps = reelsPosts(), ord = rankIds(ps), map = new Map(ps.map(p => [p.id, p])), items = []; ord.forEach(id => { const p = map.get(id); vidsOf(p).forEach((m, i) => items.push(rlIt(p, m, i))); });
  const ov = document.createElement('div'); ov.className = 'rlx';
  ov.innerHTML = `<div class="rl-top"><button class="rl-btn" data-rl="close" aria-label="رجوع"><i class="fas fa-arrow-right"></i></button><b><i class="fas fa-clapperboard" style="color:var(--accent,#C9A961);margin-left:8px"></i>الريلز</b><button class="rl-btn" data-rl="mute" aria-label="الصوت"><i class="fas ${S.rlMuted ? 'fa-volume-xmark' : 'fa-volume-high'}"></i></button></div>
    <div class="rl-sc">${items.join('') || '<div class="rl-em"><i class="fas fa-film"></i>لا توجد فيديوهات منشورة بعد</div>'}</div>`;
  document.body.appendChild(ov); document.body.style.overflow = 'hidden'; S.rlCur = null; navPaint();
  const sc = ov.querySelector('.rl-sc'); PR.attach(sc, () => sc.scrollTop <= 1 && !ov.querySelector('.rlsh') && !ov.classList.contains('mini'), rlRefresh);
  { let cur = null; const its = () => [...sc.querySelectorAll('.rl-it')];
    ov._mk = mzMiniKit(ov, { close: () => closeReels(),
      onEnter: () => { rlSheetClose(); cur = S.rlCur || its()[Math.round(sc.scrollTop / Math.max(1, sc.clientHeight))] || null; },
      onEntered: () => { if (cur){ sc.style.scrollSnapType = 'none'; sc.scrollTop = cur.offsetTop; } },
      onExit: () => { sc.style.scrollSnapType = ''; if (cur) sc.scrollTop = cur.offsetTop; if (!(history.state && history.state.rl)) history.pushState({rl:1}, ''); setTimeout(rlResume, 60); navPaint(); },
      media: () => S.rlCur && S.rlCur.querySelector('video'),
      pp: () => rlToggle(S.rlCur),
      paused: () => { const c = S.rlCur; if (!c) return false; const vv = c.querySelector('video'); if (vv) return vv.paused; const f = c.querySelector('iframe'); return f ? f._pl === false : false; } }); }
  const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio >= .6) rlSetActive(e.target); }), {root:sc, threshold:[.6]});
  ov.querySelectorAll('.rl-it').forEach(it => {
    io2.observe(it); const v = it.querySelector('video');
    if (v){ const pb = it.querySelector('.rl-pb i'); v.addEventListener('loadeddata', () => { it.querySelector('.rl-ld')?.remove(); v.classList.toggle('cv', v.videoHeight > v.videoWidth*1.15); if (it._want && !it._paused) rlPlay(it); });
      v.addEventListener('waiting', () => { if (!it.querySelector('.rl-ld') && it === S.rlCur){ const d = document.createElement('div'); d.className = 'rl-ld'; it.insertBefore(d, it.querySelector('.rl-tap')); } }); v.addEventListener('playing', () => it.querySelector('.rl-ld')?.remove());
      v.addEventListener('timeupdate', () => { if (v.duration) pb.style.width = (v.currentTime/v.duration*100) + '%'; }); }
    const tap = it.querySelector('.rl-tap'); let lp = 0, held = false, lt = 0, ls = 0, tt = 0, hb = null, moved = false, px = 0, py = 0;
    const vf = () => [it.querySelector('video'), it.querySelector('iframe')], sideOf = e => { const r = (e.clientX - tap.getBoundingClientRect().left) / tap.offsetWidth; return r > .67 ? 1 : r < .33 ? -1 : 0; };
    const rate = r => { const [v, f] = vf(); if (v) v.playbackRate = r; else if (f) rlCmd(f, 'setPlaybackRate', [r]); };
    const badge = (t, keep) => { const e = document.createElement('div'); e.className = 'rl-pp'; e.textContent = t; e.style.cssText = 'font-size:24px;font-weight:900;' + (keep ? 'animation:none' : ''); it.appendChild(e); if (!keep) setTimeout(() => e.remove(), 650); return e; };
    const skip = d => { const [v, f] = vf(); if (v && v.duration) v.currentTime = Math.max(0, Math.min(v.duration - .2, v.currentTime + d)); else if (f && f._t != null) rlCmd(f, 'seekTo', [Math.max(0, f._t + d), true]); else return; badge((d > 0 ? '+' : '−') + '10'); };
    const endHold = () => { clearTimeout(lp); if (!held) return false; held = false; rate(1); hb?.remove(); hb = null; return true; };
    tap.addEventListener('pointerdown', e => { held = false; moved = false; px = e.clientX; py = e.clientY; try { tap.setPointerCapture(e.pointerId); } catch(_){} lp = setTimeout(() => { held = true; rate(2); hb = badge('2x', true); }, 420); });
    tap.addEventListener('pointermove', e => { if (!held && Math.hypot(e.clientX - px, e.clientY - py) > 12){ moved = true; clearTimeout(lp); } });
    tap.addEventListener('pointerup', e => { if (endHold()) return; if (moved){ moved = false; return; } const sd = sideOf(e), n = Date.now(); if (n - lt < 330 && sd === ls){ clearTimeout(tt); lt = n; if (sd === 0) rlLike(it, e); else skip(sd*10); } else { lt = n; ls = sd; clearTimeout(tt); tt = setTimeout(() => { lt = 0; rlToggle(it); }, 330); } });
    tap.addEventListener('pointercancel', endHold); tap.addEventListener('contextmenu', e => e.preventDefault());
    const lk = it.querySelector('.rl-lk'), pk = it.querySelector('.rl-pk'); let lpT = 0, lpD = false;
    pk.innerHTML = REACTIONS.map(r => `<button data-rl="react" data-id="${it.dataset.pid}" data-t="${r.id}" title="${r.label}">${r.emoji}</button>`).join('');
    lk.addEventListener('pointerdown', () => { lpD = false; lpT = setTimeout(() => { lpD = true; pk.classList.add('show'); }, 420); });
    ['pointerup','pointerleave','pointercancel'].forEach(ev => lk.addEventListener(ev, () => clearTimeout(lpT)));
    lk.addEventListener('click', e => { if (lpD){ e.stopPropagation(); e.preventDefault(); lpD = false; } }, true); });
  const first = (start && ov.querySelector(`.rl-it[data-pid="${start.pid}"][data-i="${start.i}"]`)) || ov.querySelector('.rl-it'); if (first){ if (start && first !== ov.querySelector('.rl-it')) sc.scrollTop = first.offsetTop; rlLoad(first); requestAnimationFrame(() => rlSetActive(first)); }
  if (!keep) history.pushState({rl:1}, ''); ov._hist = true;
  ov.addEventListener('click', async e => { const b = e.target.closest('[data-rl]'); if (!b){ ov.querySelectorAll('.rl-pk.show').forEach(x => x.classList.remove('show')); return; } const k = b.dataset.rl, pid = b.dataset.id, p = pid && rlFind(pid), it = b.closest('.rl-it');
    if (!['like'].includes(k)) ov.querySelectorAll('.rl-pk.show').forEach(x => x.classList.remove('show'));
    if (k === 'close') closeReels(); else if (k === 'mute'){ S.rlMuted = !S.rlMuted; rlMuteIc(); const c = S.rlCur; if (c){ const v = c.querySelector('video'), f = c.querySelector('iframe'); if (v) v.muted = S.rlMuted || v.dataset.mute === '1'; if (f && f.getAttribute('src')) rlCmd(f, S.rlMuted ? 'mute' : 'unMute'); } }
    else if (k === 'like' && p) H.like({dataset:{id:pid}}).catch(() => toast('تعذر تسجيل الإعجاب','error'));
    else if (k === 'react' && p) H.react(b).catch(() => {});
    else if (k === 'cm' && p){ rlSheetClose(); const sh = document.createElement('div'); sh.className = 'rlsh'; sh.dataset.pid = pid; sh._was = S.open.has(pid); sh.innerHTML = `<div class="rlsh-h"><b>التعليقات</b><button class="rl-btn" data-rl="shx" aria-label="إغلاق"><i class="fas fa-xmark"></i></button></div><div class="rlsh-b"></div>`; ov.appendChild(sh); openComments(pid); rlSheetPaint(); }
    else if (k === 'shx') rlSheetClose();
    else if (k === 'gift' && p) H.pgift({dataset:{id:pid}});
    else if (k === 'share' && p) shareModal(p);
    else if (k === 'follow') toggleFollow(b.dataset.id, it?.dataset.pid);
    else if (k === 'more' && p) { const o = openModal(`${mh('خيارات الفيديو','fa-ellipsis')}<div class="mb" style="display:flex;flex-direction:column;gap:8px"><button class="btn" data-m="copy"><i class="fas fa-link"></i> نسخ رابط المنشور</button>${(p.media||[]).some(dlOk) ? '<button class="btn" data-m="dl"><i class="fas fa-download"></i> تحميل</button>' : ''}${p.authorId !== uid && !isOff(p) ? '<button class="btn danger" data-m="rep"><i class="fas fa-flag"></i> إبلاغ عن الفيديو</button>' : ''}</div>`);
      o.addEventListener('click', async ev => { const mb = ev.target.closest('[data-m]'); if (!mb) return; if (mb.dataset.m === 'copy'){ await navigator.clipboard.writeText(postUrl(p.id)).catch(() => {}); toast('تم نسخ رابط المنشور'); o._close(); } else if (mb.dataset.m === 'dl'){ o._close(); downloadModal(p); } else { o._close(); reportModal(p); } }); }
    else if (k === 'seek'){ const v = it?.querySelector('video'); const r = b.getBoundingClientRect(), fr = Math.min(1, Math.max(0, (e.clientX - r.left)/r.width)); if (v && v.duration) v.currentTime = fr * v.duration; else { const f = it?.querySelector('iframe'); if (f && f._d) rlCmd(f, 'seekTo', [fr * f._d, true]); } } });
  sc.addEventListener('scroll', () => { ov.querySelectorAll('.rl-pk.show').forEach(x => x.classList.remove('show')); }, {passive:true});
}
function closeReels(fromPop){ const ov = document.querySelector('.rlx'); if (!ov) return; clearTimeout(S.rlVt); ov.querySelectorAll('.rl-it').forEach(rlStop); rlSheetClose(); S.rlCur = null; ov.remove(); if (!modals.length) document.body.style.overflow = ''; if (!fromPop && history.state && history.state.rl) history.back(); draw(); }
addEventListener('popstate', () => { if (document.querySelector('.rlx:not(.mini)')) closeReels(); });
/* لما الطالب يخرج من المنصة (التطبيق يروح للخلفية) الفيديو يكمل في PiP برّه المنصة، ولما يرجع يرجع مكانه.
   ولو المتصفح مش بيدعم PiP (زي آيفون) الفيديو بيقف عادي — من غير أي مربع عائم جوه المنصة. */
document.addEventListener('visibilitychange', () => {
  const v = document.querySelector('.rlx video');
  if (document.hidden){
    if (v && !v.paused && document.pictureInPictureEnabled && v.requestPictureInPicture && !v.disablePictureInPicture){ try { v.requestPictureInPicture().catch(() => {}); } catch(_){} }
  } else if (document.pictureInPictureElement){ try { document.exitPictureInPicture().catch(() => {}); } catch(_){} }
});
document.addEventListener('keydown', e => { const ov = document.querySelector('.rlx'); if (!ov || ov.classList.contains('mini') || modals.length) return; if (e.key === 'Escape') closeReels(); else if (e.key === ' ' && !/INPUT|TEXTAREA/.test(e.target.tagName)){ e.preventDefault(); rlToggle(S.rlCur); }
  else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !/INPUT|TEXTAREA/.test(e.target.tagName)){ e.preventDefault(); const c = S.rlCur, n = c && (e.key === 'ArrowDown' ? c.nextElementSibling : c.previousElementSibling); if (n && n.classList.contains('rl-it')) n.scrollIntoView({behavior:'smooth'}); } });
Object.assign(H, {reels:() => openReels()});

/* ============ ⬇️ سحب للتحديث + شريط التنقل السفلي ============ */
function makePtr(cls){ const el = document.createElement('div'); el.className = 'ptr ' + cls; el.innerHTML = `<div class="rg"><img src="${LOGO}" alt=""></div><small>اسحب للتحديث</small>`; document.body.appendChild(el);
  const tx = el.querySelector('small'); let busy = false, tmr = 0; const TH = 78, MAX = 128;
  const put = (y, p, t) => { el.style.setProperty('--y', y + 'px'); el.style.setProperty('--o', Math.min(1, y/36)); el.style.setProperty('--p', Math.min(1, p)); if (t) tx.textContent = t; };
  const hide = () => { el.classList.remove('drag','go'); put(0, 0); };
  const run = fn => { if (busy) return; busy = true; clearTimeout(tmr); el.classList.remove('drag'); el.classList.add('go'); put(72, 1, 'جارٍ التحديث…'); try { fn && fn(); } catch(_){}
    tmr = setTimeout(() => { el.classList.remove('go'); tx.textContent = 'تم التحديث ✓'; el.classList.add('ok'); setTimeout(() => { el.classList.remove('ok'); hide(); busy = false; }, 550); }, 1000); };
  const attach = (host, can, fn) => { let y0 = 0, pull = false, dy = 0;
    host.addEventListener('touchstart', e => { y0 = 0; pull = false; if (busy || e.touches.length !== 1 || !can()) return; y0 = e.touches[0].clientY; }, {passive:true});
    host.addEventListener('touchmove', e => { if (!y0 || busy) return; const d = e.touches[0].clientY - y0; if (d <= 0){ if (pull){ pull = false; hide(); } return; }
      if (!pull){ if (!can()){ y0 = 0; return; } if (d < 8) return; pull = true; el.classList.add('drag'); }
      dy = Math.min(MAX, d*.5); put(dy, dy/TH, dy >= TH ? 'اترك للتحديث' : 'اسحب للتحديث'); if (e.cancelable) e.preventDefault(); }, {passive:false});
    const end = () => { if (!pull){ y0 = 0; return; } pull = false; y0 = 0; if (dy >= TH) run(fn); else hide(); };
    host.addEventListener('touchend', end); host.addEventListener('touchcancel', end); };
  return {attach, run}; }
const PF = makePtr(''), PR = makePtr('rl');
function refreshCur(){ if (!S.tab || S.tab === 'posts') S.order = null; draw(); scrollTo({top:0, behavior:'smooth'}); }
function rlRefresh(){ if (!document.querySelector('.rlx')) return; closeReels(true); openReels(true); }
PF.attach(document, () => window.scrollY <= 0 && !document.querySelector('.rlx:not(.mini),.modal-ov,.lvx:not(.mini),.stvx,.gsx'), refreshCur);
function navPaint(){ try { const nb = document.getElementById('bnav'); if (!nb) return; const r = !!document.querySelector('.rlx:not(.mini)');
  nb.querySelectorAll('button').forEach(b => b.classList.toggle('on', r ? b.dataset.t === 'reels' : b.dataset.t === (S.tab || 'posts')));
  const d = nb.querySelector('.dot'); if (d) d.hidden = !(liveNow().length || extLives().length); } catch(_){} }
Object.assign(H, {bnav:t => { const k = t.dataset.t, r = !!document.querySelector('.rlx:not(.mini)');
  if (k === 'reels'){ if (r) PR.run(rlRefresh); else { openReels(); } navPaint(); return; }
  if (r) closeReels();
  if (S.tab === k || (!S.tab && k === 'posts')) PF.run(refreshCur); else { S.tab = k; S.q = ''; S.limit = 20; lzSync(); draw(); scrollTo({top:0}); }
  navPaint(); }});
navPaint();

paint();
{ const cq = new URLSearchParams(location.search).get('creator'); if (cq === '1') setTimeout(() => { try { creatorPage(uid); } catch(_){} }, 700); }

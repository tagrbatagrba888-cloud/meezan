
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
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&','<':'<','>':'>','"':'"',"'":'''}[c]));
const ar = n => Number(n||0).toLocaleString('ar-EG-u-nu-latn');
const compact = n => { n = Number(n||0); return n >= 1e6 ? (n/1e6).toFixed(1).replace('.0','')+'M' : n >= 1e3 ? (n/1e3).toFixed(1).replace('.0','')+'K' : String(n); };
const safe = u => /^https?:\/\//i.test(u||'') ? u : '';
const tsd = t => { if (!t) return null; if (t.toDate) return t.toDate(); if (t.seconds) return new Date(t.seconds*1000); const d = new Date(t); return isNaN(d) ? null : d; };
const agoMs = ms => { if (!ms) return 'الآن'; const s = (Date.now()-ms)/1000;
 if (s < 60) return 'الآن'; if (s < 3600) return \`منذ ${Math.floor(s/60)} دقيقة\`; if (s < 86400) return \`منذ ${Math.floor(s/3600)} ساعة\`;
 if (s < 604800) return \`منذ ${Math.floor(s/86400)} يوم\`; return new Date(ms).toLocaleDateString('ar-EG-u-nu-latn',{year:'numeric',month:'short',day:'numeric'}); };
const ago = t => { const d = tsd(t); return \` \`; };
function tickAgo(){ document.querySelectorAll('.ago').forEach(e => { const v = agoMs(+e.dataset.ts || 0); if (e.textContent !== v) e.textContent = v; }); }
setInterval(tickAgo, 30000);
const fmt = t => esc(t).replace(/(https?:\/\/[^\s<]+)/g, u => \` ${u} \`).replace(/(^|\s)#([\w\u0600-\u06FF]+)/g, '$1 #$2 ').replace(/(^|\s)@([\w\u0600-\u06FF.\-]+)/g, (m, p, h) => { const id = window.mnFind && window.mnFind(h); return id ? \`${p} @${h} \` : m; });
const ytId = u => { const m = String(u||'').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/); return m ? m[1] : ''; };
const ytFrame = id => \` \`;
/* ===== عرض المزيد: أي وصف أكثر من 3 كلمات يظهر أول 3 كلمات + «عرض المزيد» ===== */
const MZO = new Set();
const mzMore = (text, key) => { text = String(text == null ? '' : text); const m = text.match(/^\s*\S+(?:\s+\S+){2}/);
 if (!m || !text.slice(m[0].length).trim()) return fmt(text);
 const open = MZO.has(key);
 return fmt(m[0]) + \`<span class="mz-rest"${open ? '' : ' hidden'}>${fmt(text.slice(m[0].length))} <span class="mz-dots"${open ? ' hidden' : ''}>… ${open ? 'عرض أقل' : 'عرض المزيد'} \`; };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.mz-more'); if (!b) return; e.preventDefault(); e.stopPropagation();
 const par = b.parentElement, rest = par.querySelector(':scope > .mz-rest'), dots = par.querySelector(':scope > .mz-dots'); if (!rest) return; const open = rest.hidden;
 rest.hidden = !open; if (dots) dots.hidden = open; b.textContent = open ? 'عرض أقل' : 'عرض المزيد'; const k = b.dataset.mzK; if (k) { if (open) MZO.add(k); else MZO.delete(k); }
 const c = b.closest('.rl-tx,.lvtl'); if (c) c.classList.toggle(c.classList.contains('rl-tx') ? 'ex' : 'open', open); }, true);
const fk = s => String(s).replace(/[^\w-]/g, '_');
const postUrl = id => new URL(\`${SELF}?id=${encodeURIComponent(id)}\`, location.href).href;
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
 (String(text).match(/(^|\s)@([\w\u0600-\u06FF.\-]+)/g)||[]).forEach(t => { const id = window.mnFind(t.trim().slice(1)); if (id && id !== uid && id !== ADMIN && !seen.has(id)){ seen.add(id); notify(id, 'إشارة جديدة', \`${uName(uid)} أشار إليك ${ctx.where}\`, {postId:ctx.postId}); } }); }
const mnBox = document.createElement('div'); mnBox.id = 'mnPick'; mnBox.hidden = true; document.body.appendChild(mnBox);
let mnEl = null, mnList = [], mnSel = 0;
const MN_RE = /(^|\s)@([^\s@]{0,30})$/;
const mnOk = el => !!el && (el.id === 'cText' || el.id === 'lvCi' || el.id === 'shTx' || (el.id||'').startsWith('ce-') || el.classList?.contains('c-input'));
const mnClose = () => { mnBox.hidden = true; mnEl = null; mnList = []; };
function mnRender(){ mnBox.innerHTML = mnList.length ? mnList.map((id,i) => \` ${avatar(uAvatar(S.users[id]), uName(id), 'av34')} ${esc(uName(id))} @${esc(mnHandle(id))} \`).join('') : ' لا يوجد متابَعون مطابقون '; }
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
 return {id:o.authorId, name:u ? uName(o.authorId) : (o.authorName||'مستخدم'), avatar:u ? uAvatar(u) : (o.authorAvatar||''), verified:!!S.soc[o.authorId]?.verified, official:false};
}
const avatar = (url, name, cls='av40', logo=false) => \` ${esc((name||'م').trim().charAt(0))} ${url?\` \`:''} \`;
const badge = a => a.official ? \` المنصة \` : a.verified ? \` \` : '';
const profHref = id => id === uid ? OWN : \`${PROFILE}?id=${encodeURIComponent(id)}\`;
const nameLink = a => a.official ? esc(a.name) : \` ${esc(a.name)} \`;
const avatarLink = (a, cls) => { const h = avatar(a.avatar, a.name, cls, a.official); return a.official ? h : \` ${h} \`; };
const following = () => S.soc[uid]?.following || {};
const isF = id => S.folLoaded ? !!S.fol[id] : !!following()[id];
const followersOf = id => id === ADMIN ? [...S.uids].filter(x => x !== ADMIN).length : Math.max(0, Number(S.soc[id]?.followersCount || 0) + Number(S.soc[id]?.followersAdj || 0));
const followBtn = (target, pid) => \` ${isF(target)?' متابَع':' متابعة'} \`;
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
 const worker = async () => { while (next < groups.length){ const g = groups[next++], b = writeBatch(db); g.forEach(([i,p]) => b.set(doc(db,'post_media',\`${id}_${i}\`),{data:p,i,mid:id,createdAt:serverTimestamp()})); await b.commit(); done += g.length; onp && onp(done/parts.length); } };
 await Promise.all(Array.from({length:Math.min(4,groups.length)}, worker)); return \`fsm:${id}:${parts.length}\`; }
const delFiles = ms => (ms||[]).forEach(m => { const a = String(m.url||'').split(':'); if (a[0]==='fsm') for (let i=0;i<(+a[2]||1);i++) deleteDoc(doc(db,'post_media',\`${a[1]}_${i}\`)).catch(() => {}); });
const mem = new Map();
const mLoad = ptr => { if (mediaCache.has(ptr)) return mediaCache.get(ptr);
 const r = (async () => {
 const hit = await IDB.get('media', 'm:'+ptr);
 if (hit && (hit.b || hit.d)){ const u = hit.b ? URL.createObjectURL(hit.b) : hit.d; mem.set(ptr,u); return u; }
 const a = ptr.split(':'), m = ptr.startsWith('fsm:');
 const parts = await Promise.all(Array.from({length:+(m?a[2]:a[4])||1}, (_,i) => getDoc(m ? doc(db,'post_media',\`${a[1]}_${i}\`) : doc(db,a[1],\`avatar_${a[2]}_${a[3]}_${i}\`)).then(x => x.exists() ? x.data().data : null)));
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
 const id = 'notif_'+Date.now()+'_'+Math.random().toString(36).slice(2,7), now = new Date().toISOString(), link = url || (postId ? \`${SELF}?id=${postId}\` : '');
 try { await setDoc(doc(db,'notifications',id),{id,title,body,type:link?'page':'none',url:link,kind:'posts',mediaType:link?'page':'none',senderId:uid,senderName:uName(uid),createdAt:now,target:'custom',targetLabel:'المنشورات',recipients:[to]});
 await enqueueNotification(db, to, id);
 fetch('https://vercel-server-nine-tau.vercel.app/api/send',{method:'POST',headers:{'Content-Type':'application/json','x-admin-key':'Meezan2026Secret'},body:JSON.stringify({notifId:id,resend:false})}).catch(() => {}); } catch(e){ console.error('notify failed', e); } }

/* ============ 💰 المحفظة ============ */
async function debit(amt, label, source, extra={}){ const w = doc(db,'wallets',uid), tr = doc(db,'wallet_transactions','tx_'+Date.now()+'_'+Math.random().toString(36).slice(2,7));
 await runTransaction(db, async tx => { const s = await tx.get(w), bal = s.exists() ? Number(s.data().balance||0) : 0, nb = Math.round((bal-amt)*100)/100; if (nb < 0) throw new Error(\`رصيدك (${bal}) لا يكفي\`);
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
 let s = A.wAge*Math.exp(-age/A.halfLife) + A.wEng*Math.log1p(eng) + A.wInt*((ints[p.category||'general']||0)/tot) + A.wType*((types[mediaType(p)]||0)/ttot) // نفس معادلة الأدمن
 + (isOff(p)?A.wMine:0) + (p.pinned?A.wPin:0) + ((g && (p.groups||[]).includes(g))?A.wGroup:0) + (age < A.newHours?A.wNew:0);
 if (!isOff(p) && fol[a]) s += 25; s += 12 * Math.min(1, (Number(auth[fk(a||'')])||0) / amax); // لمسة شخصية: من أتابعهم ومن أتفاعل معهم
 if (a === uid && age < 1) s += 20;
 if (seenMap[p.id] && now - seenMap[p.id] < 3*864e5) s -= 45; // شاهدته من قبل
 s += Math.random() * 20; // تنويع عند كل تحديث
 return {p, s}; }).sort((x,y) => y.s - x.s).map(x => x.p);
 const out = []; while (sc.length){ const last = out[out.length-1], run = out.slice(-A.divMax), blk = A.divMax > 0 && run.length === A.divMax && run.every(x => (x.category||'general') === (run[0].category||'general'));
 const i = sc.findIndex(p => p.authorId !== last?.authorId && (!blk || (p.category||'general') !== (run[0].category||'general'))); out.push(sc.splice(i < 0 ? 0 : i, 1)[0]); }
 return out.map(p => p.id); }

/* ============ 🪟 النوافذ ============ */
let modals = [];
function openModal(html, {wide=false, bare=false, onClose}={}){
 const ov = document.createElement('div'); ov.className = 'modal-ov';
 ov.innerHTML = \` ${html} \`;
 ov.addEventListener('mousedown', e => { if (e.target === ov) ov._close(); });
 ov._close = () => { ov.classList.remove('show'); setTimeout(() => ov.remove(), 220); modals = modals.filter(m => m !== ov); if (!modals.length) document.body.style.overflow = ''; onClose && onClose(); };
 document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('show')); document.body.style.overflow = 'hidden'; modals.push(ov); return ov;
}
const mh = (t, ic='') => \` ${ic?\` \`:''}${t} \`;
function dialog({title, body='', confirm='تأكيد', cancel='إلغاء', danger=false, input=null, value=''}){
 return new Promise(res => { let done = false;
 const ov = openModal(\`${mh(title)} ${body} ${input!==null?\` ${esc(value)} \`:''} ${cancel} ${confirm} \`, {onClose:() => { if (!done){ done = true; res(null); } }});
 ov.querySelectorAll('[data-dl]').forEach(b => b.onclick = () => { if (done) return; done = true; res(b.dataset.dl==='1' ? (input!==null ? ov.querySelector('#dlIn').value.trim() : true) : null); ov._close(); }); }); }

/* ============ 🖼️ عرض المنشور (نفس شكل الأدمن) ============ */
function mediaHtml(p){
 const m = p.media||[], imgs = m.filter(x => x.type==='image'), vids = m.filter(x => x.type==='video'), auds = m.filter(x => x.type==='audio'); let h = '';
 if (imgs.length){ const n = Math.min(imgs.length,5);
 h += \` ${imgs.slice(0,5).map((x,i) => \` ${x.aud?\` \`:''}${i===4&&imgs.length>5?\` +${imgs.length-5} \`:''} \`).join('')} \`; }
 vids.forEach(v => h += \`<div class="vp" data-src="${esc(v.url)}"${v.aud?\` data-aud="${esc(v.aud)}"\`:''}${v.mute?' data-mute="1"':''}> \`);
 m.filter(x => x.type==='link').forEach(l => h += l.live ? \` بث مباشر ${esc((p.text||'بث مباشر').split('\n')[0].slice(0,80))} \` : ytId(l.url) ? ytFrame(ytId(l.url)) : \` \`);
 auds.forEach(a => h += \` \`);
 return h; }
function sharedHtml(p){ const s = p.sharedPost; if (!s) return '';
 return \` ${s.thumb?\` \`:''} ${esc(s.authorName||'')} ${s.text?\` ${mzMore(String(s.text).slice(0,280), 's:'+p.id)} \`:''} \`; }
const GN = {views:['مشاهدة','impressions'], clicks:['نقرة','clicks'], followers:['متابع','follows']};
function adInfo(p){ const a = p.ad||{}, g = GN[a.goal]||GN.views, done = Number(a[g[1]]||0), tgt = Number(a.target||0), pct = tgt>0 ? Math.min(100,Math.round(done/tgt*100)) : 0, n = Date.now();
 let st = 'نشط', cls = 'g';
 if (goalDone(a)){ st = 'اكتمل الهدف'; cls = 'o'; } else if (a.end && n > new Date(a.end+'T23:59:59')){ st = 'انتهت المدة'; cls = 'r'; } else if (!a.active){ st = 'بانتظار موافقة الإدارة'; cls = 'y'; } else if (a.start && n < new Date(a.start)){ st = 'مجدول'; cls = 'y'; }
 return {a, noun:g[0], done, tgt, pct, st, cls}; }
const adOwnHtml = p => { const i = adInfo(p); return \` إعلانك الممول ${i.st} ${ar(i.done)} من ${ar(i.tgt)} ${i.noun} (${i.pct}%) الميزانية: ${ar(i.a.paid||i.a.budget||0)} ج.م ${i.a.end?\` ينتهي: ${esc(i.a.end)} \`:''} \`; };
function myAdsModal(){
 const list = (S.one ? [] : S.posts).concat(S.myAdP).filter(p => p.isAd && p.authorId === uid), seenI = new Set(), mine = list.filter(p => !seenI.has(p.id) && seenI.add(p.id)).sort((a,b) => (tsd(b.createdAt)||0) - (tsd(a.createdAt)||0));
 openModal(\`${mh('إعلاناتي','fa-rectangle-ad')} ${mine.length ? mine.map(p => { const i = adInfo(p); return \` ${esc((p.text||'منشور بدون نص').slice(0,70))} ${i.st} ${ar(i.a.paid||i.a.budget||0)} ج.م ${ar(i.done)} من ${ar(i.tgt)} ${i.noun} عرض المنشور \`; }).join('') : emptyBox('fa-rectangle-ad','لا توجد إعلانات بعد','من قائمة ⋯ على أي منشور لك اختر «ترويج كإعلان ممول»')} \`, {wide:true}); }
function statusBar(p){ const st = p.status||'published';
 if (st==='pending') return \` بانتظار موافقة الإدارة \`;
 if (st==='hidden') return \` منشور مخفي من الإدارة \`;
 if (st==='rejected') return \` مرفوض${p.rejectReason?\` — ${esc(p.rejectReason)}\`:''} \`;
 return ''; }

function card(p){
 const id = p.id, a = authorOf(p), off = a.official, own = !off && p.authorId === uid, rs = rsum(p), st = p.status||'published', open = S.open.has(id);
 const hasMedia = (p.media||[]).length > 0, bg = (!hasMedia && p.bg && !p.sharedPost && (p.text||'').length < 140) ? p.bg : '', cat = CMAP[p.category], canF = !off && !own, fol = followersOf(a.id);
 const menu = [['copy','fa-link','نسخ رابط المنشور'], (p.media||[]).some(dlOk) ? ['download','fa-download','تحميل'] : null, own&&!p.isAd ? ['edit','fa-pen','تعديل المنشور'] : null, own&&!p.isAd&&st==='published' ? ['boost','fa-rectangle-ad','ترويج كإعلان ممول'] : null, (!off&&!own&&p.authorId) ? ['pgift','fa-gift','إرسال هدية'] : null, (!off&&!own) ? ['report','fa-flag','إبلاغ عن المنشور'] : null]
 .filter(Boolean).map(([k,ic,t]) => \` ${t} \`).join('') + (own ? \` حذف المنشور \` : '');
 const ad = p.ad||{}, adFollow = p.isAd && ad.goal==='followers' && canF;
 return \` 
 ${off?\` منشور رسمي من المنصة \`:''}
 ${p.pinned?\` منشور مثبّت \`:''}
 ${st!=='published'?statusBar(p):''}
 ${avatarLink(a,'av48')}
 ${nameLink(a)}${badge(a)}${canF?followBtn(a.id,id):''} 
 ${p.isAd?\` ممول · ${esc(ad.sponsor||a.name)} \`:\` ${ago(p.createdAt)} \`} · ${compact(fol)} متابع 
 ${cat&&cat.id!=='general'?\` · ${cat.name} \`:''} · ${p.edited?\` · تم التعديل${p.editedByAdmin?' بواسطة الإدارة':''} \`:''} 
 ${menu} 
 
 ${p.text?\`<div class="p-text ${bg?'bgd':''}" ${bg?\`style="background:${esc(bg)}"\`:''}>${bg ? fmt(p.text) : mzMore(p.text, 'p:'+id)} \`:''}
 ${sharedHtml(p)}${mediaHtml(p)}
 ${own&&p.isAd?adOwnHtml(p):''}
 ${p.isAd&&ad.ctaUrl&&ad.goal!=='followers'?\` ${esc(ad.sponsor||a.name)} ${esc(ad.ctaUrl.replace(/^https?:\/\//,'').slice(0,50))} ${esc(ad.ctaLabel||'اعرف المزيد')} \`:''}
 ${adFollow?\` ${esc(ad.sponsor||a.name)} تابع الحساب ليصلك كل جديد ${isF(a.id)?' متابَع':' متابعة'} \`:''}
 
 ${rs.total?\` ${rs.top.map(e => \` ${e} \`).join('')} ${ar(rs.total)}\`:' كن أول من يتفاعل '} 
 ${ar(p.commentsCount||0)} تعليق ${ar(p.sharesCount||0)} مشاركة 
 
 
 ${REACTIONS.map(r => \` ${r.emoji} \`).join('')} 
 ${rs.mine?\` ${RMAP[rs.mine]?.emoji||'👍'} ${RMAP[rs.mine]?.label||'أعجبني'}\`:' أعجبني'} 
 تعليق 
 مشاركة 
 
 ${open?commentsBlock(p):''}
 \`;
}
const pgRows = p => { const real = (S.cgifts[p.id]||[]).filter(x => !x.cid), tmp = (S.pgtmp[p.id]||[]);
 return real.concat(tmp).sort((x,y) => (tms(x.createdAt)||Date.now()) - (tms(y.createdAt)||Date.now())); };
const giftRow = x => { const a = authorOf({authorId:x.from}), to = authorOf({authorId:x.to});
 return \` ${avatarLink(a,'av34')} ${nameLink(a)}${badge(a)} ${giftIco({img:x.giftImg,icon:x.giftIcon})} ×${ar(x.qty||1)} أرسل ${esc(x.giftName||'هدية')} هدية إلى ${esc(to.name)} ${ago(x.createdAt)} \`; };
function commentsBlock(p){ const list = S.comments[p.id], gr = pgRows(p);
 const shown = (list||[]).filter(c => !c.hidden || c.authorId === uid);
 return \` ${list===undefined?' جارٍ تحميل التعليقات… ':(shown.length||gr.length)?\` \`+threadOrder(shown).map(({c,d}) => commentHtml(p,c,d)).join('')+gr.map(giftRow).join('')+' ':' لا توجد تعليقات بعد '}${commentBox(p)} \`; }
function threadOrder(list){ const byId = new Map(list.map(c => [c.id,c])), kids = new Map(), roots = [];
 list.forEach(c => { if (c.parentId && byId.has(c.parentId)){ if (!kids.has(c.parentId)) kids.set(c.parentId,[]); kids.get(c.parentId).push(c); } else roots.push(c); });
 const out = [], walk = (c,d) => { out.push({c,d}); (kids.get(c.id)||[]).forEach(k => walk(k,d+1)); }; roots.forEach(c => walk(c,0)); return out; }
function commentHtml(p, c, d=0){ const a = authorOf(c), own = c.authorId === uid && !a.official, ed = S.editC && S.editC.cid === c.id;
 return \` ${avatarLink(a,'av34')} 
 ${nameLink(a)}${badge(a)}${c.hidden?' مخفي من الإدارة ':''} 
 ${c.parentId&&c.replyToName?\` رداً على ${esc(c.replyToName)} \`:''}
 ${c.gift?\` ${giftIco({img:c.gift.img,icon:c.gift.icon})} ×${ar(c.gift.qty||1)} أرسل ${esc(c.gift.name||'هدية')} هدية إلى ${esc(c.gift.toName||'')} \`:''}
 ${ed?\` حفظ إلغاء \`:c.text?\` ${fmt(c.text)} \`:''}
 ${c.audioUrl?\` \`:''}${c.imageUrl?\` \`:''}${c.videoLink&&ytId(c.videoLink)?ytFrame(ytId(c.videoLink)):''} ${cgifts(p.id,c.id)}
 ${ago(c.createdAt)} ${c.edited?' · عُدّل ':''}
 رد 
 ${uid&&!own&&!c.gift&&!a.official&&c.authorId?\` هدية \`:''}
 ${own&&c.text&&!ed?\` تعديل \`:''}
 ${own?\` حذف \`:''} \`; }
function commentBox(p){
 if (S.cfg.allowComments === false) return ' التعليقات متوقفة حالياً ';
 const rec = S.rec && S.rec.pid === p.id, v = S.voice[p.id], media = S.cfg.allowCommentMedia !== false, mic = S.cfg.allowAudio !== false;
 const rpl = S.reply[p.id], rpBar = rpl ? \` الرد على ${esc(rpl.name)} \` : '';
 return \`${rpBar} ${avatar(uAvatar(S.users[uid]||me),uName(uid),'av34')} 
 ${rec?\` جارٍ التسجيل 0:00 \`
 : v?\` \`
 : \` \`}
 ${mic?\` \`:''}
 ${S.cimg[p.id]?\` \`:''}${media?\` \`:''}
 \`; }

/* ============ 🧭 الخلاصة (تحديث ذكي بدون إعادة رسم كل شيء) ============ */
const trigger0 = () => { const c = S.cfg, ban = banned();
 return \` ${avatar(uAvatar(S.users[uid]||me),uName(uid),'av44')} ${ban?'أنت ممنوع من النشر حالياً':'بم تفكر؟'} 
 ${c.allowImages!==false?' صورة ':''}${c.allowVideo!==false?' فيديو ':''}${c.allowAudio!==false?' صوت ':''} \`; };
const trigger = () => { const h = trigger0(), k = h.lastIndexOf(' '); return h.slice(0,k) + ' استطلاع ' + h.slice(k); };
const emptyBox = (ic, t, d='') => \` ${t} ${d?\` ${d} \`:''} \`;
function feedItems(){
 if (S.one){ const p = P(S.one);
 return [{key:'back',html:\` كل المنشورات \`}, p ? {key:p.id,html:card(p)} : {key:'gone',html:emptyBox('fa-ghost','المنشور غير متاح أو تم حذفه')}]; }
 if (!S.loaded.posts || !S.loaded.soc) { const sk = ' '; return [{key:'trig',html:trigger()}, ...(S.stories.length ? [{key:'stories',html:safeStories()}] : []), {key:'sk1',html:sk},{key:'sk2',html:sk}]; }
 if (S.tab==='live') return [...topBar(), ...liveItems()]; if (S.tab==='polls') return [...topBar(), ...pollItems()];
 const org = S.posts.filter(p => (!p.isAd || p.authorId === uid) && (p.authorId === uid || !(p.groups||[]).length || p.groups.includes(myGrade())));
 if (!S.order){ S.order = rankIds(org); S.orderAt = Date.now(); }
 const map = new Map(org.map(p => [p.id,p])), known = new Set(S.order), byDate = (a,b) => (tsd(b.createdAt)||Date.now()) - (tsd(a.createdAt)||Date.now());
 const fresh = org.filter(p => !known.has(p.id)); S.pendingNew = fresh.filter(p => p.authorId !== uid).length;
 let ps = [...fresh.filter(p => p.authorId === uid).sort(byDate), ...S.order.map(i => map.get(i)).filter(Boolean)];
 if (S.q.trim()) ps = ps.filter(searchOk);
 const A = algoCfg(), searching = !!S.q.trim();
 const ads = S.posts.filter(p => p.isAd && p.authorId !== uid && (p.status||'published')==='published' && adOn(p)), items = [{key:'trig',html:trigger()}, ...(searching?[]:[{key:'stories',html:safeStories()}]), ...topBar()];
 const offs = searching ? [] : ps.filter(isOff), rest = searching ? ps : ps.filter(p => !isOff(p)); // منشورات الأدمن غير مثبّتة: تظهر بأولوية وتتكرر بين المنشورات
 const rot = ads.length ? Math.floor(S.orderAt/60000) % ads.length : 0, ordAds = ads.slice(rot).concat(ads.slice(0,rot)), topAds = ordAds.slice(0,2), restAds = ordAds.slice(2);
 const rnd = (() => { let t = (S.orderAt||1) >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ t>>>15, 1|t); r ^= r + Math.imul(r ^ r>>>7, 61|r); return ((r ^ r>>>14)>>>0)/4294967296; }; })();
 const GAPS = [3,5,4,8,5,10,6,12,20,7,4,9], gap = () => rnd() < .12 ? 25 + Math.floor(rnd()*35) : GAPS[Math.floor(rnd()*GAPS.length)]; // كل كم منشور يظهر منشور الأدمن (5/10/20 وأحياناً 50-60)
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
 if (rest.length > show.length || feedMore) items.push({key:'more',html:' '});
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
 const R = $('root'), ae = document.activeElement, aid = ae && ae.id && R.contains(ae) ? ae.id : null, pos = aid ? ae.selectionStart : null;
 const cmS = cmSave(); patch(R, feedItems()); observe(); tickAgo(); observeVids(); fitCm(); cmRestore(cmS);
 { const sn = R.querySelector('.more-sentinel'); if (sn && mio){ mio.unobserve(sn); mio.observe(sn); } }
 if (imgIO){ document.querySelectorAll('#root .gi-snd:not([data-io])').forEach(b => { b.dataset.io = '1'; imgIO.observe(b); }); try { paintSnd(); } catch(_){} }
 { const np = $('newPill'); if (np){ const n = S.one ? 0 : (S.pendingNew||0); np.hidden = !n; if (n) np.innerHTML = \` ${ar(n)} ${n===1?'منشور جديد':'منشورات جديدة'}\`; } }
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
 const ban = banned(); if (ban) return toast('أنت ممنوع من النشر'+(ban.reason?\` — ${ban.reason}\`:''),'error');
 const c = S.cfg, LIM = lim(), C = {files:[], existing:[], bg:'', busy:false};
 const ov = openModal(\`${mh('إنشاء منشور','fa-pen-to-square')}
 ${avatar(uAvatar(S.users[uid]||me),uName(uid),'av44')} ${esc(uName(uid))}${badge({verified:!!S.soc[uid]?.verified})} ${CATS.map(x => \` ${x.name} \`).join('')} 
 
 
 ${EMOJIS.map(e => \` ${e} \`).join('')} 
 أضف إلى منشورك ${c.allowImages!==false?' ':''}${c.allowVideo!==false?' ':''}${c.allowVideoLink!==false?' ':''}${c.allowAudio!==false?' ':''} 
 
 
 إلغاء نشر \`, {wide:true});
 const $$ = s => ov.querySelector(s), tx = $$('#cText'), hasMedia = () => C.existing.length + C.files.length > 0;
 function paintC(){
 $$('#cBgs').style.display = !hasMedia() ? 'flex' : 'none';
 $$('#cBgs').innerHTML = [''].concat(BGS).map(b => \` ${b?'':' '} \`).join('');
 const pv = (m, k, i) => \` ${m.type==='image'?\` \`:m.type==='video'?\` \`:m.type==='link'?\` ${esc(m.url.slice(0,28))} \`:\` ${esc(m.name||'مقطع صوتي')} \`}${(m.type==='image'||m.type==='video')?\` \`:''}${k==='f'&&(m.type==='image'||m.type==='video')?\` \`:''}${k==='f'&&m.type==='video'?\` \`:''} \`;
 $$('#cPrev').innerHTML = C.existing.map((m,i) => pv(m,'e',i)).join('') + C.files.map((m,i) => pv(m,'f',i)).join('');
 const on = !hasMedia() && C.bg; tx.style.fontSize = on ? '24px' : ''; tx.style.background = on ? C.bg : ''; tx.style.color = on ? '#fff' : ''; tx.style.textAlign = on ? 'center' : ''; tx.style.padding = on ? '28px 14px' : '4px'; tx.style.borderRadius = '14px'; }
 paintC();
 async function addFiles(kind, list){ const mx = c.maxVideoSec||60;
 for (let f of list){ if (kind!=='video' && f.size > LIM[kind]*1048576){ toast(\`حجم الملف أكبر من ${LIM[kind]}MB (الحد الذي حددته الإدارة)\`,'error'); continue; }
 if (kind==='video'){ const u = URL.createObjectURL(f), dur = await vidDur(u);
 if (dur > mx+.5 || f.size > LIM.video*1048576){ toast(dur > mx+.5 ? \`الفيديو أطول من ${mx} ثانية — حدّد الجزء المطلوب\` : \`الفيديو أكبر من ${LIM.video}MB — قُصّه لتصغيره\`,'error');
 const b = await openVideoTrimmer(u,{maxLen:mx}); URL.revokeObjectURL(u); if (!b) continue;
 if (b.size > LIM.video*1048576){ toast(\`حجم ا

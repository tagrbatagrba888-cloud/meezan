// ============================================================
// user_public/<id> — مستند صغير غير سري لكل طالب.
//
// ليه: كل صفحة طالب كانت بتقرأ users/all (1.37 ميجا و111 طالب) عشان تعرف
// الفرقة. ده اللي مخلي أول فتحة 7 ثواني على 4G، وهو كمان اللي هيقفل التسجيل
// لما المستند يوصل حد Firestore (1 ميجا). المستند ده ~1-2 كيلو.
//
// القاعدة: الحقول المسموحة بس (whitelist). مفيش passwordEncrypted ولا
// nationalId ولا phone ولا addressDetails ولا أي حقل مالي.
//
// users/all يفضل المصدر (source of truth). المستند ده نسخة، والقراءة بترجع
// لـusers/all لو النسخة مش موجودة أو أقدم.
// ============================================================
import { doc, setDoc, getDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// الحقول الوحيدة اللي بتتنسخ. أي حقل جديد لازم يتضاف هنا بقرار واضح.
export const PUBLIC_FIELDS = ['id', 'fullName', 'username', 'code', 'grade', 'avatarUrl'];

export const USER_PUBLIC = 'user_public';
export const USER_PUBLIC_FLAG = ['settings', 'users_public_enabled'];

// يبني المستند الصغير من مستخدم كامل. أي حقل مش في القائمة بيتشال.
export function publicUserFrom(user) {
  const out = {};
  if (!user) return out;
  for (const k of PUBLIC_FIELDS) {
    const v = user[k];
    if (v === undefined || v === null) continue;
    out[k] = typeof v === 'string' ? v : String(v);
  }
  out.updatedAt = new Date().toISOString();
  return out;
}

// بيكتب نسخة الطالب الواحد. بيتنده في نفس اللحظة اللي بيتكتب فيها users/all.
// بيبلع الأخطاء عن قصد: فشل النسخة مايوقفش حفظ الطالب نفسه.
export async function mirrorUserPublic(db, items, userId) {
  try {
    const list = Array.isArray(items) ? items : [];
    const id = String(userId || '');
    if (!id) return false;
    const user = list.find((u) => String(u && u.id) === id);
    if (!user) return false;
    await setDoc(doc(db, USER_PUBLIC, id), publicUserFrom(user), { merge: true });
    return true;
  } catch (e) {
    console.log('user_public mirror error:', e && e.message);
    return false;
  }
}

// نفس الفكرة لكن بالـusername (المسارات اللي مش معاها الـid).
export async function mirrorUserPublicByName(db, items, username) {
  try {
    const key = String(username || '').trim().toLowerCase();
    if (!key) return false;
    const user = (Array.isArray(items) ? items : []).find(
      (u) => String((u && u.username) || '').trim().toLowerCase() === key
    );
    if (!user || !user.id) return false;
    await setDoc(doc(db, USER_PUBLIC, String(user.id)), publicUserFrom(user), { merge: true });
    return true;
  } catch (e) {
    console.log('user_public mirror error:', e && e.message);
    return false;
  }
}

// بيكتب نسخ كل الطلبة في مصفوفة محفوظة (للمسارات اللي بتحفظ المصفوفة كلها).
export async function mirrorAllUserPublic(db, items) {
  const list = Array.isArray(items) ? items : [];
  let n = 0;
  for (const u of list) {
    if (!u || !u.id) continue;
    try {
      await setDoc(doc(db, USER_PUBLIC, String(u.id)), publicUserFrom(u), { merge: true });
      n++;
    } catch (e) {
      console.log('user_public mirror error:', u.id, e && e.message);
    }
  }
  return n;
}

// قراءة النسخة الصغيرة. بترجع null لو مش موجودة أو القراءة فشلت،
// واللي بينده يقرر يرجع لـusers/all.
export async function fetchUserPublic(db, userId) {
  try {
    const snap = await getDoc(doc(db, USER_PUBLIC, String(userId || '')));
    return snap.exists() ? snap.data() : null;
  } catch (e) {
    console.log('user_public read error:', e && e.message);
    return null;
  }
}

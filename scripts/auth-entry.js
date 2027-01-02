/* Iron Wall accounts (optional): email and password through Firebase Authentication, and a copy of the
   workout log in Cloud Firestore at users/{uid} (rules: firestore.rules). Rebuild auth.js after changing this file:
   npm i firebase@13.5.1 esbuild && npx esbuild scripts/auth-entry.js --bundle --minify --format=iife --legal-comments=eof --outfile=auth.js
   (c) 2026 Mohamed Reda Morsy */
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, deleteUser, reauthenticateWithCredential, EmailAuthProvider, sendEmailVerification } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore/lite';

const app = initializeApp({
  apiKey: 'AIzaSyCDNTieMAWnVAJtluhWU75lnl_tp0LFXSk',
  authDomain: 'iron-wall-ff442.firebaseapp.com',
  projectId: 'iron-wall-ff442',
  storageBucket: 'iron-wall-ff442.firebasestorage.app',
  messagingSenderId: '62844347722',
  appId: '1:62844347722:web:101257bae5a461d2900db3',
});
// No popup or redirect sign-in: it would load scripts from Google, which the page does not allow.
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
const db = getFirestore(app);
const mine = () => { if (!auth.currentUser) throw { code: 'auth/no-user' }; return doc(db, 'users', auth.currentUser.uid); };

// Every call resolves to { ok, data } or { ok: false, code }; the page turns the code into a message.
async function run(fn) {
  try { return { ok: true, data: await fn() }; }
  catch (e) { return { ok: false, code: (e && e.code) || 'unknown' }; }
}
const clean = (email) => String(email || '').trim().toLowerCase();
const mail = (lang) => { auth.languageCode = lang === 'en' ? 'en' : 'ar'; return sendEmailVerification(auth.currentUser); };

window.IWAuth = {
  user: () => (auth.currentUser ? auth.currentUser.email : ''),
  uid: () => (auth.currentUser ? auth.currentUser.uid : ''),
  onChange: (fn) => onAuthStateChanged(auth, () => fn()),
  // Workouts are saved only after the email is confirmed; data.sent says whether the message went out.
  signUp: (email, pw, lang) => run(async () => {
    await createUserWithEmailAndPassword(auth, clean(email), pw);
    try { await mail(lang); return { sent: true }; } catch (e) { return { sent: false }; }
  }),
  verified: () => !!(auth.currentUser && auth.currentUser.emailVerified),
  sendVerify: (lang) => run(async () => { if (!auth.currentUser) throw { code: 'auth/no-user' }; await mail(lang); }),
  // Asks Firebase whether the link was opened, and renews the token so the database rules see it.
  refresh: () => run(async () => {
    const u = auth.currentUser;
    if (!u) return false;
    await u.reload();
    if (u.emailVerified && !(await u.getIdTokenResult()).claims.email_verified) await u.getIdToken(true);
    return u.emailVerified;
  }),
  signIn: (email, pw) => run(async () => { await signInWithEmailAndPassword(auth, clean(email), pw); }),
  signOut: () => run(() => signOut(auth)),
  load: () => run(async () => { const s = await getDoc(mine()); const d = s.exists() ? s.data().data : ''; return typeof d === 'string' ? d : ''; }),
  save: (text) => run(() => setDoc(mine(), { data: text, updated: Date.now() })),
  wipe: () => run(() => deleteDoc(mine())),
  // Deleting needs the password again; the saved copy goes first, then the account.
  remove: (pw) => run(async () => {
    const u = auth.currentUser;
    if (!u) throw { code: 'auth/no-user' };
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, pw));
    try { await deleteDoc(mine()); }
    catch (e) { if (!['not-found', 'permission-denied', 'failed-precondition'].includes(e && e.code)) throw e; } // no database: nothing was saved
    await deleteUser(u);
  }),
};

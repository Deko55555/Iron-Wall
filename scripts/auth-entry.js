/* Iron Wall accounts (optional): email and password through Firebase Authentication.
   Progress stays on the device. Rebuild auth.js after changing this file:
   npx esbuild auth-entry.js --bundle --minify --format=iife --legal-comments=eof --outfile=auth.js
   (c) 2026 Mohamed Reda Morsy */
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, deleteUser, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';

const app = initializeApp({
  apiKey: 'AIzaSyCDNTieMAWnVAJtluhWU75lnl_tp0LFXSk',
  authDomain: 'iron-wall-ff442.firebaseapp.com',
  projectId: 'iron-wall-ff442',
  storageBucket: 'iron-wall-ff442.firebasestorage.app',
  messagingSenderId: '62844347722',
  appId: '1:62844347722:web:101257bae5a461d2900db3',
});
const auth = getAuth(app);

// Every call resolves to { ok, email } or { ok: false, code }; the page turns the code into a message.
async function run(fn) {
  try { const r = await fn(); return { ok: true, email: (r && r.user ? r.user.email : auth.currentUser && auth.currentUser.email) || '' }; }
  catch (e) { return { ok: false, code: (e && e.code) || 'unknown' }; }
}
const clean = (email) => String(email || '').trim().toLowerCase();

window.IWAuth = {
  user: () => (auth.currentUser ? auth.currentUser.email : ''),
  signUp: (email, pw) => run(() => createUserWithEmailAndPassword(auth, clean(email), pw)),
  signIn: (email, pw) => run(() => signInWithEmailAndPassword(auth, clean(email), pw)),
  signOut: () => run(() => signOut(auth)),
  // Deleting needs the password again, so a stale sign-in cannot delete the account by accident.
  remove: (pw) => run(async () => {
    const u = auth.currentUser;
    if (!u) throw { code: 'auth/no-user' };
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, pw));
    await deleteUser(u);
  }),
};

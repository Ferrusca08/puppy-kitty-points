// Adaptador: expone la misma interfaz que usaba la versión de Claude (claude.use("db"), claude.use("user"))
// pero respaldada por Firebase (Firestore + Auth anónima).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getFirestore, doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc,
  onSnapshot, query, orderBy, limit
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';

const configured = firebaseConfig && firebaseConfig.apiKey && !String(firebaseConfig.apiKey).startsWith('PEGA');

let ready = null;
function start() {
  if (ready) return ready;
  ready = (async () => {
    if (!configured) return null;
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const uid = await new Promise((resolve) => {
      const stop = onAuthStateChanged(auth, (u) => { if (u) { stop(); resolve(u.uid); } });
      signInAnonymously(auth).catch((e) => { console.error(e); stop(); resolve(null); });
    });
    if (!uid) return null;
    return { fs: getFirestore(app), uid };
  })();
  return ready;
}

const mapCode = (c) => c === 'permission-denied' ? 'invalid_argument' : c === 'resource-exhausted' ? 'quota_exceeded' : 'unavailable';
const wrapErr = (e) => { const x = new Error(e?.message || 'error'); x.code = mapCode(e?.code); return x; };
const wrapDoc = (d) => ({ id: d.id, exists: d.exists(), data: () => d.data(), metadata: d.metadata });
const wrapQ = (s) => ({
  docs: s.docs.map(wrapDoc), size: s.size, empty: s.empty, metadata: s.metadata,
  docChanges: () => s.docChanges().map((c) => ({ type: c.type, doc: wrapDoc(c.doc), oldIndex: c.oldIndex, newIndex: c.newIndex }))
});

function makeDb(fs) {
  const Q = (q) => ({
    orderBy: (f, d) => Q(query(q, orderBy(f, d || 'asc'))),
    limit: (n) => Q(query(q, limit(n))),
    get: async () => wrapQ(await getDocs(q)),
    onSnapshot: (next, err) => onSnapshot(q, (s) => next(wrapQ(s)), (e) => err && err({ code: mapCode(e.code), message: e.message }))
  });
  const D = (ref) => ({
    id: ref.id, path: ref.path,
    get: async () => wrapDoc(await getDoc(ref)),
    set: (d) => setDoc(ref, d).catch((e) => { throw wrapErr(e); }),
    update: (d) => updateDoc(ref, d).catch((e) => { throw wrapErr(e); }),
    delete: () => deleteDoc(ref).catch((e) => { throw wrapErr(e); }),
    acquire: async () => ({ acquired: true }),
    onSnapshot: (next, err) => onSnapshot(ref, (s) => next(wrapDoc(s)), (e) => err && err({ code: mapCode(e.code), message: e.message })),
    collection: (p) => C(ref.path + '/' + p)
  });
  const C = (path) => {
    const ref = collection(fs, path);
    return Object.assign(Q(ref), {
      path,
      doc: (id) => D(id ? doc(ref, id) : doc(ref)),
      add: async (d) => { try { return D(await addDoc(ref, d)); } catch (e) { throw wrapErr(e); } }
    });
  };
  return { doc: (p) => D(doc(fs, p)), collection: C };
}

window.claude = {
  configured,
  use: async (name) => {
    const b = await start();
    if (!b) return null;
    if (name === 'db') return makeDb(b.fs);
    if (name === 'user') return { id: async () => b.uid, can: async () => true, profiles: async () => ({}), isOwner: async () => false };
    return null; // mcp y desktop solo existen dentro de Claude
  }
};

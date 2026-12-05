import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import * as fs from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import * as au from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { firebaseConfig, configurado } from "./firebase-config.js";

export const ok = configurado();
let db = null, auth = null;
if (ok) {
  const app = initializeApp(firebaseConfig);
  db = fs.getFirestore(app);
  auth = au.getAuth(app);
  au.setPersistence(auth, au.browserSessionPersistence).catch(() => {});
}
export { db, auth, fs, au };

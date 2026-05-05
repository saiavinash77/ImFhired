import { initializeApp, getApps, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

/** Placeholder config so the app can boot without VITE_* set; replace with your Firebase project (see .env.example). */
const fallbackConfig: FirebaseOptions = {
  apiKey: "replace-me",
  authDomain: "replace-me.firebaseapp.com",
  projectId: "replace-me",
  storageBucket: "replace-me.appspot.com",
  messagingSenderId: "0",
  appId: "1:0:web:replace",
};

function buildConfig(): FirebaseOptions {
  const c: FirebaseOptions = {
    apiKey: (import.meta.env.VITE_FIREBASE_API_KEY as string) || fallbackConfig.apiKey,
    authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string) || fallbackConfig.authDomain,
    projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID as string) || fallbackConfig.projectId,
    storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string) || fallbackConfig.storageBucket,
    messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string) || fallbackConfig.messagingSenderId,
    appId: (import.meta.env.VITE_FIREBASE_APP_ID as string) || fallbackConfig.appId,
  };
  if (c.apiKey === "replace-me" && import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.warn(
      "[firebase] Using placeholder config. Set VITE_FIREBASE_* in .env for a real project.",
    );
  }
  return c;
}

const app: FirebaseApp = getApps().length
  ? getApps()[0]!
  : initializeApp(buildConfig());

export const auth = getAuth(app);
export const db = getFirestore(app);

const googleProvider = new GoogleAuthProvider();

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function logout() {
  return signOut(auth);
}

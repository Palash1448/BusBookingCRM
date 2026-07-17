import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyDS9MOPApRjJctsJkj2dkwCSNPhXF-Gm5U",
  authDomain: "buscrm-c03c2.firebaseapp.com",
  projectId: "buscrm-c03c2",
  storageBucket: "buscrm-c03c2.firebasestorage.app",
  messagingSenderId: "922146167633",
  appId: "1:922146167633:web:a4e88427d2f43c82135170",
  measurementId: "G-9XQFE7KEJW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

// Initialize analytics conditionally (Analytics only runs in client/browser environment)
export const analytics = typeof window !== "undefined"
  ? isSupported().then(supported => supported ? getAnalytics(app) : null).catch(() => null)
  : null;

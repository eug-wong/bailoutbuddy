import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

// NOTE: For Firebase web apps this config is meant to be public — the apiKey is a
// project identifier, not a secret. Access is enforced by Firebase Security Rules.
export const firebaseConfig = {
  apiKey: "AIzaSyAQG9ED0_pK7Wm7xDnLPAuVelNJU-R7JpE",
  authDomain: "bailoutbuddy-196c2.firebaseapp.com",
  databaseURL: "https://bailoutbuddy-196c2-default-rtdb.firebaseio.com",
  projectId: "bailoutbuddy-196c2",
  storageBucket: "bailoutbuddy-196c2.appspot.com",
  messagingSenderId: "764140571700",
  appId: "1:764140571700:web:cc963fc6833cbcb15fce61",
  measurementId: "G-MBL9R0WCL3",
};

export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getDatabase(app);

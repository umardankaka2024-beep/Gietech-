// GieTech Kano Student Portal - Firebase configuration
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAvwTr7Dhdq7CedDEYF7rxFrY8X2gO8oiQ",
  authDomain: "my-portal-3d46a.firebaseapp.com",
  databaseURL: "https://my-portal-3d46a-default-rtdb.firebaseio.com",
  projectId: "my-portal-3d46a",
  storageBucket: "my-portal-3d46a.firebasestorage.app",
  messagingSenderId: "364920498804",
  appId: "1:364920498804:web:368dd424b6e242ee99bf21",
  measurementId: "G-6C2LKBJGY0"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);

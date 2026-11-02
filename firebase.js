
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDdZYkUntBhfFy6vD-InGYV9h8dgIQP1UY",
  authDomain: "red-black-chat.firebaseapp.com",
  projectId: "red-black-chat",
  storageBucket: "red-black-chat.firebasestorage.app",
  messagingSenderId: "788568843221",
  appId: "1:788568843221:web:c4aa827dbddcb2d4ef935c"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

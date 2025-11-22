import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyD59SUWAYp3mtjGHjT4mH8ykouZEUVWaJw",
  authDomain: "desenvolvimento-mobile-a4e8b.firebaseapp.com",
  databaseURL: "https://desenvolvimento-mobile-a4e8b-default-rtdb.firebaseio.com",
  projectId: "desenvolvimento-mobile-a4e8b",
  storageBucket: "desenvolvimento-mobile-a4e8b.firebasestorage.app", // ✅ seu bucket real
  messagingSenderId: "536433914813",
  appId: "1:536433914813:web:481172aba6362d8cca58d4"
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const storage = getStorage(app);

export { database, storage };

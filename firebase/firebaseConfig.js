import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp } from "firebase/app";
import {
    getAuth,
    getReactNativePersistence,
    initializeAuth,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { Platform } from "react-native";

const firebaseConfig = {
  apiKey: "AIzaSyDWdjz4V1ccmcFOdPexLCvjn9c8lb9KNeo",
  authDomain: "challenge-soluce-technologies.firebaseapp.com",
  projectId: "challenge-soluce-technologies",
  storageBucket: "challenge-soluce-technologies.firebasestorage.app",
  messagingSenderId: "471284902184",
  appId: "1:471284902184:web:b947d453da26c89261081d",
  measurementId: "G-J3THW8TF2C",
};

const app = initializeApp(firebaseConfig);

// L'astuce est ici : on assigne directement la bonne méthode à une constante.
// TypeScript sait maintenant que 'auth' ne sera jamais vide.
const auth =
  Platform.OS === "web"
    ? getAuth(app)
    : initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });

const db = getFirestore(app);

const SUPER_ADMIN_EMAIL = "admin@icam.fr";

export { auth, db, SUPER_ADMIN_EMAIL };

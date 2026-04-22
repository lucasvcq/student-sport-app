import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from "firebase/app";
import { getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDWdjz4V1ccmcFOdPexLCvjn9c8lb9KNeo",
  authDomain: "challenge-soluce-technologies.firebaseapp.com",
  projectId: "challenge-soluce-technologies",
  storageBucket: "challenge-soluce-technologies.firebasestorage.app",
  messagingSenderId: "471284902184",
  appId: "1:471284902184:web:b947d453da26c89261081d",
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

export const db = getFirestore(app);
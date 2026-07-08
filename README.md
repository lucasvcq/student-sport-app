> 🇬🇧 **English summary**: A mobile app (React Native) for ICAM students to discover and join student sports/associative activities, built with Firebase and Gemini AI. Developed by a team of 3. Full documentation below is in French.

---

# 🎓 ICAM - Plateforme de Vie Associative Étudiante

> **Application universelle (iOS, Android, Web) destinée à centraliser et digitaliser la vie associative et sportive étudiante de l'ICAM.**

Ce projet est un Proof of Concept (POC) robuste permettant la gestion des événements sportifs, des clubs, du suivi des présences et intégrant un assistant IA conversationnel.

---

---

## ✨ Fonctionnalités Principales

- 🔐 **Authentification & Rôles** : Système sécurisé avec gestion des droits (Super Admin, Admin Sport, Étudiant).
- 🏆 **Tableau de Bord des Clubs** : Gestion de l'effectif, suivi des statistiques et des scores par association.
- 📅 **Calendrier & Matchs** : Visualisation des événements (liste ou calendrier), système de RSVP (Présent/Absent), et gestion manuelle des convocations.
- 📄 **Génération de PDF** : Création et exportation automatique des feuilles de match officielles (via `pdf-lib`).
- 🤖 **Assistant IA (Gemini)** : Chatbot intelligent capable de répondre aux questions sur les plannings et les événements à venir grâce au Function Calling.
- 📰 **Mur d'Actualités** : Flux d'annonces globales publiées par les administrateurs.

## 🛠 Stack Technique

- **Frontend** : React Native propulsé par Expo (Expo Router pour la navigation).
- **Backend as a Service (BaaS)** : Firebase (Firestore pour la BDD temps réel, Firebase Auth pour l'authentification).
- **Intelligence Artificielle** : Google Generative AI (Gemini 2.5 Flash).
- **Utilitaires natifs** : `expo-file-system`, `expo-sharing`, `react-native-calendars`.

---

## 🚀 Installation & Démarrage Rapide

### 1. Prérequis Systèmes

- **Node.js** (v18.x ou supérieur) : Télécharger Node.js
- **Git** : Télécharger Git
- **Expo Go** : Application à installer sur votre smartphone (iOS/Android) pour tester en conditions réelles.

### 2. Cloner le projet et installer les dépendances

```bash
# Cloner le dépôt
git clone <URL_DU_DEPOT>
cd mon-app-mobile

# Installer les packages (équivalent du requirements.txt)
npm install
```

### 3. Variables d'environnement

Créez un fichier `.env` à la racine du projet et ajoutez vos clés d'API (ne jamais commiter ce fichier sur Git) :

```env
# Configuration de l'IA
EXPO_PUBLIC_GEMINI_API_KEY="votre_cle_api_gemini_ici"

# (Optionnel) Configuration Firebase si non initialisée dans firebaseConfig.ts
# EXPO_PUBLIC_FIREBASE_API_KEY="..."
```

### 4. Lancer l'application

```bash
# Démarrer le serveur de développement Expo
npx expo start
```

- **Sur Mobile :** Scannez le QR Code affiché dans le terminal avec l'application Expo Go.
- **Sur Web :** Appuyez sur la touche `w` dans le terminal pour ouvrir l'application dans le navigateur.

---

## 📂 Architecture du Projet

```text
mon-app-mobile/
├── app/                    # Écrans et navigation principale (Expo Router)
│   ├── home.tsx            # Tableau de bord principal de l'étudiant
│   ├── events.tsx          # Calendrier sportif
│   ├── manage-club.tsx     # Console d'administration par sport (Feuilles de match, Présences)
│   ├── ai-chat.tsx         # Assistant conversationnel IA (Gemini)
│   └── admin.tsx           # Console Super Admin globale
├── components/             # Composants UI réutilisables (NavBar, etc.)
├── constants/              # Variables globales (Couleurs, Thèmes)
├── firebase/               # Configuration et initialisation des services Firebase
├── assets/                 # Ressources statiques (Images, Logos, Modèles PDF)
├── types/                  # Définitions des types TypeScript
├── package.json            # Dépendances et scripts de build
└── README.md               # Documentation du projet
```

## 🛡 Sécurité & Bonnes Pratiques

- **Variables d'environnement :** Toutes les clés sensibles doivent être préfixées par `EXPO_PUBLIC_` pour être accessibles dans le code Expo, tout en restant hors du versionnage de code (`.gitignore`).
- **Règles de sécurité Firestore :** L'accès en écriture aux collections critiques (users, events, associations) est conditionné par la vérification du token utilisateur et de son champ de rôle (`super_admin`, `admin`, `user`).

## 👨‍💻 Développé par

Rémi MAHOT, Laura SÉBASTIEN et Lucas VACQUIÉ / Étudiants de l'ICAM

# 🎓 ACADEM - Plateforme de Vie Associative Étudiante

Bienvenue sur le dépôt officiel du projet **ACADEM**. Ce projet est un **Proof of Concept (POC)** d'une application universelle (fonctionnant sur **Mobile iOS/Android** et **Navigateur Web**) destinée à centraliser la vie associative étudiante.

## ✨ Fonctionnalités Principales
* 🔐 **Authentification** & Système de rôles (Super Admin, Admin, Étudiant).
* 🏆 **Gestion des Associations** (Rejoindre un club, validation par les admins).
* 📅 **Calendrier & Événements** avec système de RSVP (Présent/Absent dynamique).
* 💬 **Messagerie en Temps Réel** (Chat dédié par association).
* 📰 **Mur d'Actualités** (Annonces globales publiées par les admins).

---

## 🛠 1. Prérequis Systèmes (À installer absolument)

Avant de cloner le code, votre ordinateur **doit** disposer des outils suivants :

1. **Node.js** (L'environnement d'exécution) :
   * Téléchargez et installez la version **LTS (Long Term Support)** sur [nodejs.org](https://nodejs.org/).
   * *Vérification :* Ouvrez votre terminal et tapez `node -v` (doit renvoyer v18.x ou +) et `npm -v`.
2. **Git** (Pour récupérer le code) :
   * Téléchargez sur [git-scm.com](https://git-scm.com/).
3. **VS Code** (L'éditeur de code recommandé) :
   * Téléchargez sur [code.visualstudio.com](https://code.visualstudio.com/).
4. **Application Expo Go** (Sur votre smartphone personnel) :
   * Téléchargez **Expo Go** sur l'App Store (iOS) ou le Google Play Store (Android).

---

# 1. Base de données et Authentification
npm install firebase

# 2. Stockage local (nécessaire pour la connexion Mobile)
npx expo install @react-native-async-storage/async-storage

# 3. Composants Web (pour faire tourner l'app sur navigateur)
npx expo install react-native-web react-dom @expo/metro-runtime

# 4. Gestion des zones de sécurité d'écran
npx expo install react-native-safe-area-context
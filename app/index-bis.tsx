import { router } from 'expo-router';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../firebase/firebaseConfig';

const ADMIN_EMAIL = "admin@icam.fr";

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [promo, setPromo] = useState('');
  const [licence, setLicence] = useState('');

  const routeUser = (userEmail: string | null) => {
    if (userEmail === ADMIN_EMAIL) router.replace('/admin');
    else router.replace('/home');
  };

  const handleAuth = async () => {
    if (!email || !password) return Alert.alert("Erreur !", "Email et mot de passe requis.");
    if (!isLogin && (!prenom || !nom || !promo || !licence)) return Alert.alert("Erreur !", "Remplissez tous les champs.");

    setLoading(true);
    try {
      if (isLogin) {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        routeUser(cred.user.email);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, "users", cred.user.uid), {
          prenom, nom, promo, licence, email, role: 'user', createdAt: new Date().toISOString()
        });
        routeUser(cred.user.email);
      }
    } catch (e: any) {
      Alert.alert("Erreur d'authentification", "Vérifiez votre identifiant et votre mot de passe.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>ICAM Sport</Text>

        {!isLogin && (
          <>
            <TextInput style={styles.input} placeholder="Nom" placeholderTextColor="#64748B" value={nom} onChangeText={setNom} />
            <TextInput style={styles.input} placeholder="Prénom" placeholderTextColor="#64748B" value={prenom} onChangeText={setPrenom} />
            <TextInput style={styles.input} placeholder="Promo (ex: 2026)" placeholderTextColor="#64748B" value={promo} onChangeText={setPromo} keyboardType="numeric" />
            <TextInput style={styles.input} placeholder="Numéro de licence (ex: 123456)" placeholderTextColor="#64748B" value={licence} onChangeText={setLicence} keyboardType="numeric" />
          </>
        )}
        <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#64748B" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <TextInput style={styles.input} placeholder="Mot de passe" placeholderTextColor="#64748B" value={password} onChangeText={setPassword} secureTextEntry />

        <TouchableOpacity style={styles.mainButton} onPress={handleAuth} disabled={loading}>
          {loading ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>{isLogin ? "Connexion" : "Inscription"}</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setIsLogin(!isLogin)} style={{marginTop: 20}}>
          <Text style={styles.secondaryText}>{isLogin ? "Nouveau ? S'inscrire" : "Déjà un compte ? Connexion"}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 30 },
  title: { fontSize: 48, fontWeight: 'bold', color: '#00C9A7', textAlign: 'center', marginBottom: 40 },
  subtitle: { color: '#94A3B8', textAlign: 'center', marginBottom: 30, fontSize: 18 },
  input: { backgroundColor: '#1E293B', color: 'white', padding: 18, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#334155' },
  mainButton: { backgroundColor: '#00C9A7', padding: 20, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: 'bold', fontSize: 18 },
  secondaryText: { color: '#94A3B8', textAlign: 'center', padding: 10 }
});
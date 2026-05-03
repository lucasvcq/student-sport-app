import { router } from 'expo-router';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity
} from 'react-native';
import { auth, db } from '../firebase/firebaseConfig';

const ADMIN_EMAIL = 'admin@icam.fr';

type AuthMode = 'login' | 'register' | 'forgot';

export default function AuthScreen() {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [promo, setPromo] = useState('');
  const [licence, setLicence] = useState('');

  const isLogin = authMode === 'login';
  const isRegister = authMode === 'register';
  const isForgot = authMode === 'forgot';

  const routeUser = (userEmail: string | null) => {
    if (userEmail === ADMIN_EMAIL) {
      router.replace('/admin');
    } else {
      router.replace('/home');
    }
  };

  const resetFields = () => {
    setEmail('');
    setPassword('');
    setPrenom('');
    setNom('');
    setPromo('');
    setLicence('');
  };

  const goToLogin = () => {
    resetFields();
    setAuthMode('login');
  };

  const goToRegister = () => {
    resetFields();
    setAuthMode('register');
  };

  const goToForgotPassword = () => {
    setPassword('');
    setAuthMode('forgot');
  };

  const handleAuth = async () => {
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();
    const cleanNom = nom.trim();
    const cleanPrenom = prenom.trim();
    const cleanPromo = promo.trim();
    const cleanLicence = licence.trim();

    if (isLogin) {
      if (!cleanEmail || !cleanPassword) {
        Alert.alert(
          'Erreur de connexion',
          'Veuillez vérifier vos identifiants.'
        );
        return;
      }
    }

    if (isRegister) {
      if (!cleanNom || !cleanPrenom || !cleanPromo || !cleanEmail || !cleanPassword) {
        Alert.alert(
          'Informations incomplètes',
          'Veuillez remplir tous les champs obligatoires.'
        );
        return;
      }

      if (cleanPassword.length < 8) {
        Alert.alert(
          'Mot de passe non conforme',
          'Le mot de passe doit contenir au minimum 8 caractères.'
        );
        return;
      }
    }

    setLoading(true);

    try {
      if (isLogin) {
        const cred = await signInWithEmailAndPassword(
          auth,
          cleanEmail,
          cleanPassword
        );

        routeUser(cred.user.email);
      }

      if (isRegister) {
        const cred = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          cleanPassword
        );

        await setDoc(doc(db, 'users', cred.user.uid), {
          prenom: cleanPrenom,
          nom: cleanNom,
          promo: cleanPromo,
          licence: cleanLicence,
          email: cleanEmail,
          role: 'user',
          createdAt: new Date().toISOString(),
        });

        routeUser(cred.user.email);
      }
    } catch (e: any) {
      if (isLogin) {
        Alert.alert(
          'Erreur de connexion',
          'Veuillez vérifier vos identifiants.'
        );
      }

      if (isRegister) {
        Alert.alert(
          "Erreur d'inscription",
          "Impossible de créer le compte. Vérifiez les informations saisies."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      Alert.alert(
        'Adresse e-mail manquante',
        'Veuillez entrer votre adresse e-mail.'
      );
      return;
    }

    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, cleanEmail);

      Alert.alert(
        'E-mail envoyé',
        "Un lien de réinitialisation du mot de passe a été envoyé à votre adresse e-mail. N'oubliez pas de vérifier vos spams !"
      );

      setEmail('');
      setAuthMode('login');
    } catch (e: any) {
      Alert.alert(
        'Email incorrect',
        "Impossible d'envoyer l'e-mail de réinitialisation. Vérifiez votre adresse e-mail."
      );
    } finally {
      setLoading(false);
    }
  };

  const RequiredLabel = ({ label }: { label: string }) => (
    <Text style={styles.label}>
      {label}
      <Text style={styles.required}> *</Text>
    </Text>
  );

  const OptionalLabel = ({ label }: { label: string }) => (
    <Text style={styles.label}>{label}</Text>
  );

  const getSubtitle = () => {
    if (isLogin) return 'Connexion';
    if (isRegister) return 'Inscription';
    return 'Réinitialisation mot de passe';
  };

  const getButtonText = () => {
    if (isLogin) return 'Connexion';
    if (isRegister) return 'Inscription';
    return 'Envoyer le lien';
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>ICAM Sport</Text>

        <Text style={styles.subtitle}>
          {getSubtitle()}
        </Text>

        {isRegister && (
          <>
            <RequiredLabel label="NOM" />
            <TextInput
              style={styles.input}
              placeholder="NOM"
              placeholderTextColor="#64748B"
              value={nom}
              onChangeText={setNom}
            />

            <RequiredLabel label="Prénom" />
            <TextInput
              style={styles.input}
              placeholder="Prénom"
              placeholderTextColor="#64748B"
              value={prenom}
              onChangeText={setPrenom}
            />

            <RequiredLabel label="Promotion" />
            <TextInput
              style={styles.input}
              placeholder="Promo (ex: 2026)"
              placeholderTextColor="#64748B"
              value={promo}
              onChangeText={setPromo}
              keyboardType="numeric"
            />

            <OptionalLabel label="Numéro de licence (facultatif)" />
            <TextInput
              style={styles.input}
              placeholder="Numéro de licence (ex: 123456)"
              placeholderTextColor="#64748B"
              value={licence}
              onChangeText={setLicence}
              keyboardType="numeric"
            />
          </>
        )}

        {isRegister && <RequiredLabel label="Email" />}

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#64748B"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          returnKeyType={isForgot ? 'done' : 'next'}
          onSubmitEditing={isForgot ? handleForgotPassword : undefined}
        />

        {isRegister && (
          <>
            <RequiredLabel label="Mot de passe" />
            <Text style={styles.passwordHint}>
              Minimum 8 caractères
            </Text>
          </>
        )}

        {!isForgot && (
          <TextInput
            style={styles.input}
            placeholder="Mot de passe"
            placeholderTextColor="#64748B"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            returnKeyType="done"
            onSubmitEditing={handleAuth}
          />
        )}

        {isForgot && (
          <Text style={styles.forgotInfo}>
            Entrez votre adresse e-mail. Vous recevrez un lien sécurisé pour réinitialiser votre mot de passe. N'oubliez pas de vérifier dans vos spam.
          </Text>
        )}

        <TouchableOpacity
          style={styles.mainButton}
          onPress={isForgot ? handleForgotPassword : handleAuth}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>
              {getButtonText()}
            </Text>
          )}
        </TouchableOpacity>

        {isLogin && (
          <>
            <TouchableOpacity onPress={goToRegister} style={{ marginTop: 20 }}>
              <Text style={styles.secondaryText}>
                Nouveau ? S'inscrire
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={goToForgotPassword}>
              <Text style={styles.forgotPasswordText}>
                Mot de passe oublié ?
              </Text>
            </TouchableOpacity>
          </>
        )}

        {isRegister && (
          <TouchableOpacity onPress={goToLogin} style={{ marginTop: 20 }}>
            <Text style={styles.secondaryText}>
              Déjà un compte ? Connexion
            </Text>
          </TouchableOpacity>
        )}

        {isForgot && (
          <TouchableOpacity onPress={goToLogin} style={{ marginTop: 20 }}>
            <Text style={styles.secondaryText}>
              Retour à la connexion
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1120',
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 30,
  },

  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#00C9A7',
    textAlign: 'center',
    marginBottom: 10,
  },

  subtitle: {
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 30,
    fontSize: 18,
  },

  label: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
    marginLeft: 4,
  },

  required: {
    color: '#EF4444',
    fontWeight: 'bold',
  },

  passwordHint: {
    color: '#94A3B8',
    fontSize: 12,
    marginBottom: 8,
    marginLeft: 4,
  },

  forgotInfo: {
    color: '#94A3B8',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 10,
    marginBottom: 5,
  },

  input: {
    backgroundColor: '#1E293B',
    color: 'white',
    padding: 16,
    borderRadius: 20,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },

  mainButton: {
    backgroundColor: '#00C9A7',
    padding: 20,
    borderRadius: 20,
    alignItems: 'center',
    marginTop: 20,
  },

  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 18,
  },

  forgotPasswordText: {
    color: '#00C9A7',
    textAlign: 'center',
    padding: 10,
    fontWeight: '600',
  },

  secondaryText: {
    color: '#94A3B8',
    textAlign: 'center',
    padding: 10,
  },
});
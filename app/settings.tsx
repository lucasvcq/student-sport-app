import { router } from 'expo-router';
import { deleteUser, EmailAuthProvider, reauthenticateWithCredential, signOut, updatePassword } from 'firebase/auth';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import { auth } from '../firebase/firebaseConfig';

export default function SettingsScreen() {
  const [loading, setLoading] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showReauthModal, setShowReauthModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<'update' | 'delete' | null>(null);

  const user = auth.currentUser;

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace('/');
    } catch (error) {
      Alert.alert("Erreur", "Impossible de se déconnecter.");
    }
  };

  const verifyIdentity = async () => {
    if (!currentPassword) {
      Alert.alert("Erreur", "Merci de saisir votre mot de passe actuel.");
      return;
    }
    
    setLoading(true);
    try {
      const credential = EmailAuthProvider.credential(user!.email!, currentPassword);
      await reauthenticateWithCredential(user!, credential);
      
      if (pendingAction === 'update') await performPasswordUpdate();
      if (pendingAction === 'delete') await performAccountDeletion();
      
      setShowReauthModal(false);
      setCurrentPassword('');
    } catch (error) {
      Alert.alert("Erreur", "Mot de passe actuel incorrect.");
    } finally {
      setLoading(false);
    }
  };

  const performPasswordUpdate = async () => {
    try {
      await updatePassword(user!, newPassword);
      Alert.alert("Succès", "Mot de passe mis à jour.");
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      Alert.alert("Erreur", "Problème lors de la mise à jour.");
    }
  };

  const performAccountDeletion = async () => {
    try {
      await deleteUser(user!);
      router.replace('/');
      Alert.alert("Compte supprimé", "Vos données ont été effacées.");
    } catch (error) {
      Alert.alert("Erreur", "Impossible de supprimer le compte.");
    }
  };

  const requestPasswordUpdate = () => {
    if (newPassword.length < 6 || newPassword !== confirmPassword) {
      Alert.alert("Erreur", "Vérifiez la longueur et la correspondance des mots de passe.");
      return;
    }
    setPendingAction('update');
    setShowReauthModal(true);
  };

  const requestDeleteAccount = () => {
    Alert.alert(
      "Action irréversible",
      "Voulez-vous vraiment supprimer votre compte ACADEM ?",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Confirmer", style: "destructive", onPress: () => {
          setPendingAction('delete');
          setShowReauthModal(true);
        }}
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Paramètres</Text>

        <View style={styles.section}>
          <Text style={styles.infoLabel}>Email connecté</Text>
          <Text style={styles.infoValue}>{user?.email}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Changer le mot de passe</Text>
          <TextInput style={styles.input} placeholder="Nouveau mot de passe" placeholderTextColor="#64748B" secureTextEntry value={newPassword} onChangeText={setNewPassword} />
          <TextInput style={styles.input} placeholder="Confirmer le nouveau mot de passe" placeholderTextColor="#64748B" secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} />
          <TouchableOpacity style={styles.actionBtn} onPress={requestPasswordUpdate}>
            <Text style={styles.btnText}>Mettre à jour</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutText}>Se déconnecter</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.deleteBtn} onPress={requestDeleteAccount}>
            <Text style={styles.deleteText}>Supprimer le compte</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal visible={showReauthModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Vérification</Text>
            <Text style={styles.modalSub}>Saisissez votre mot de passe actuel pour confirmer :</Text>
            <TextInput style={styles.modalInput} placeholder="Mot de passe actuel" placeholderTextColor="#64748B" secureTextEntry value={currentPassword} onChangeText={setCurrentPassword} />
            <View style={styles.modalButtons}>
              <TouchableOpacity onPress={() => setShowReauthModal(false)}>
                <Text style={styles.modalCancel}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirm} onPress={verifyIdentity}>
                {loading ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>Valider</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <NavBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  scrollContent: { padding: 20, paddingBottom: 100 },
  title: { fontSize: 32, fontWeight: 'bold', color: 'white', marginBottom: 30 },
  section: { backgroundColor: '#1E293B', padding: 20, borderRadius: 15, marginBottom: 20 },
  sectionTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  infoLabel: { color: '#94A3B8', fontSize: 12, marginBottom: 5 },
  infoValue: { color: '#00C9A7', fontSize: 16, marginBottom: 10 },
  input: { backgroundColor: '#0B1120', color: 'white', padding: 15, borderRadius: 10, marginBottom: 15 },
  actionBtn: { backgroundColor: '#00C9A7', padding: 15, borderRadius: 10, alignItems: 'center' },
  btnText: { color: 'white', fontWeight: 'bold' },
  logoutBtn: { padding: 15, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#334155' },
  logoutText: { color: '#94A3B8', fontWeight: 'bold' },
  deleteBtn: { padding: 15, alignItems: 'center', marginTop: 10 },
  deleteText: { color: '#F87171', fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#1E293B', padding: 25, borderRadius: 20 },
  modalTitle: { color: 'white', fontSize: 20, fontWeight: 'bold', marginBottom: 10 },
  modalSub: { color: '#94A3B8', marginBottom: 20 },
  modalInput: { backgroundColor: '#0B1120', color: 'white', padding: 15, borderRadius: 10, marginBottom: 20 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalCancel: { color: '#94A3B8' },
  modalConfirm: { backgroundColor: '#00C9A7', padding: 12, borderRadius: 10, minWidth: 100, alignItems: 'center' }
});
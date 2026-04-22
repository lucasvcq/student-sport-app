import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import NavBar from '../components/NavBar';
import { auth, db } from '../firebase/firebaseConfig';

// Liste des clubs officiels de l'asso pour le POC
const CLUBS = ["Football", "Basket", "Rugby", "Volley", "Handball", "Tennis", "Aucun"];

export default function ProfileScreen() {
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState({ nom: '', prenom: '', promo: '', bio: '', club: 'Aucun' });

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsubscribe = onSnapshot(doc(db, "users", auth.currentUser.uid), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setProfile(data);
        setForm({
          nom: data.nom || '', prenom: data.prenom || '',
          promo: data.promo || '', bio: data.bio || '',
          club: data.club || 'Aucun',
        });
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleSave = async () => {
    if (!auth.currentUser) return;
    try {
      await setDoc(doc(db, "users", auth.currentUser.uid), form, { merge: true });
      setIsEditing(false);
      Alert.alert("Succès", "Profil mis à jour !");
    } catch (error) {
      Alert.alert("Erreur", "Impossible de sauvegarder.");
    }
  };

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#00C9A7" /></View>;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>{form.prenom?.charAt(0)}{form.nom?.charAt(0)}</Text>
          </View>
          <Text style={styles.userName}>{profile?.prenom} {profile?.nom}</Text>
          <Text style={styles.userPromo}>Promo {profile?.promo || 'Non renseignée'}</Text>
        </View>

        <View style={styles.infoSection}>
          {/* SÉLECTION DU CLUB */}
          <Text style={styles.label}>Mon Club / Sport</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.clubScroll}>
            {CLUBS.map((c) => (
              <TouchableOpacity 
                key={c} 
                style={[styles.clubChip, form.club === c && styles.clubChipActive]}
                onPress={() => isEditing && setForm({ ...form, club: c })}
                disabled={!isEditing}
              >
                <Text style={[styles.clubChipText, form.club === c && styles.clubChipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.label}>Prénom</Text>
          <TextInput style={[styles.input, !isEditing && styles.inputDisabled]} value={form.prenom} onChangeText={(t) => setForm({ ...form, prenom: t })} editable={isEditing} placeholderTextColor="#64748B" />

          <Text style={styles.label}>Nom</Text>
          <TextInput style={[styles.input, !isEditing && styles.inputDisabled]} value={form.nom} onChangeText={(t) => setForm({ ...form, nom: t })} editable={isEditing} placeholderTextColor="#64748B" />

          <Text style={styles.label}>Promotion</Text>
          <TextInput style={[styles.input, !isEditing && styles.inputDisabled]} value={form.promo} onChangeText={(t) => setForm({ ...form, promo: t })} editable={isEditing} keyboardType="numeric" placeholderTextColor="#64748B" />

          <TouchableOpacity style={[styles.button, isEditing ? styles.saveBtn : styles.editBtn]} onPress={isEditing ? handleSave : () => setIsEditing(true)}>
            <Text style={styles.buttonText}>{isEditing ? "Enregistrer" : "Modifier le profil"}</Text>
          </TouchableOpacity>
          
          {isEditing && (
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsEditing(false)}>
              <Text style={styles.cancelText}>Annuler</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
      <NavBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  centered: { flex: 1, backgroundColor: '#0B1120', justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingBottom: 120 },
  header: { alignItems: 'center', paddingVertical: 30, backgroundColor: '#1E293B' },
  avatarContainer: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#00C9A7', justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  avatarText: { fontSize: 36, fontWeight: 'bold', color: 'white' },
  userName: { fontSize: 24, fontWeight: 'bold', color: 'white' },
  userPromo: { fontSize: 16, color: '#00C9A7', marginTop: 5 },
  infoSection: { padding: 20 },
  label: { color: '#94A3B8', fontSize: 12, fontWeight: 'bold', marginBottom: 8, textTransform: 'uppercase' },
  input: { backgroundColor: '#1E293B', color: 'white', padding: 15, borderRadius: 12, marginBottom: 20, borderWidth: 1, borderColor: '#334155' },
  inputDisabled: { opacity: 0.7, borderColor: 'transparent' },
  button: { padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  editBtn: { backgroundColor: '#334155' },
  saveBtn: { backgroundColor: '#00C9A7' },
  buttonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  cancelBtn: { marginTop: 15, alignItems: 'center' },
  cancelText: { color: '#94A3B8' },
  // Styles pour les puces de Club
  clubScroll: { marginBottom: 20 },
  clubChip: { backgroundColor: '#1E293B', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, marginRight: 10, borderWidth: 1, borderColor: '#334155' },
  clubChipActive: { backgroundColor: '#00C9A7', borderColor: '#00C9A7' },
  clubChipText: { color: '#94A3B8', fontWeight: 'bold' },
  clubChipTextActive: { color: 'white' }
});
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { addDoc, collection, doc, getDocs, onSnapshot } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../firebase/firebaseConfig';

export default function CreateEventScreen() {
  const [allAssos, setAllAssos] = useState<any[]>([]);
  const [selectedAsso, setSelectedAsso] = useState<any>(null);
  const [form, setForm] = useState({ date: '', heure: '', lieu: '' });
  const [loading, setLoading] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;

    const unsubUser = onSnapshot(doc(db, "users", auth.currentUser.uid), async (snap) => {
      if (snap.exists()) {
        const roleData = snap.data();
        const isSuper = roleData.role === 'super_admin' || auth.currentUser?.email === 'admin@icam.fr';
        setIsSuperAdmin(isSuper);

        if (!isSuper && roleData.adminAssoId) {
          setSelectedAsso({ id: roleData.adminAssoId, nom: roleData.adminAssoNom });
        } else {
          const snapAssos = await getDocs(collection(db, "associations"));
          setAllAssos(snapAssos.docs.map(d => ({ id: d.id, ...d.data() })));
        }
      }
    });

    return unsubUser;
  }, []);

  const handleCreate = async () => {
    if (!selectedAsso || !form.date || !form.heure || !form.lieu) {
      return Alert.alert("Erreur", "Tous les champs sont obligatoires.");
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "events"), {
        assoId: selectedAsso.id,
        assoNom: selectedAsso.nom,
        date: form.date,
        heure: form.heure,
        lieu: form.lieu,
        joueursIds: [],
        presences: {},
        createdAt: new Date().toISOString()
      });
      Alert.alert("Succès", "Événement programmé !");
      router.back();
    } catch (e) {
      Alert.alert("Erreur", "Impossible de créer l'événement.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color="white" /></TouchableOpacity>
        <Text style={styles.title}>Nouveau Match</Text>
      </View>

      <ScrollView contentContainerStyle={styles.form}>
        
        {isSuperAdmin ? (
          <>
            <Text style={styles.label}>Équipe concernée</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.assoScroll}>
              {allAssos.map(asso => (
                <TouchableOpacity key={asso.id} style={[styles.chip, selectedAsso?.id === asso.id && styles.chipActive]} onPress={() => setSelectedAsso(asso)}>
                  <Text style={[styles.chipText, selectedAsso?.id === asso.id && styles.chipTextActive]}>{asso.nom}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        ) : (
          <View style={styles.lockedAssoBox}>
            <Text style={styles.lockedLabel}>Événement créé pour :</Text>
            <Text style={styles.lockedAssoName}>{selectedAsso?.nom}</Text>
          </View>
        )}

        <Text style={styles.label}>Date (ex: 12/04/2026)</Text>
        <TextInput style={styles.input} placeholder="JJ/MM/AAAA" placeholderTextColor="#64748B" value={form.date} onChangeText={t => setForm({...form, date: t})} />

        <Text style={styles.label}>Heure (ex: 18h30)</Text>
        <TextInput style={styles.input} placeholder="HH:MM" placeholderTextColor="#64748B" value={form.heure} onChangeText={t => setForm({...form, heure: t})} />

        <Text style={styles.label}>Lieu</Text>
        <TextInput style={styles.input} placeholder="Stade, Gymnase..." placeholderTextColor="#64748B" value={form.lieu} onChangeText={t => setForm({...form, lieu: t})} />

        <TouchableOpacity style={styles.publishBtn} onPress={handleCreate} disabled={loading}>
          {loading ? <ActivityIndicator color="white" /> : <Text style={styles.publishText}>CRÉER L'ÉVÉNEMENT</Text>}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  backBtn: { padding: 5, marginRight: 15 },
  title: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  form: { padding: 20 },
  label: { color: '#94A3B8', fontSize: 12, marginBottom: 8, textTransform: 'uppercase', marginTop: 10 },
  lockedAssoBox: { backgroundColor: '#00C9A715', padding: 15, borderRadius: 12, marginBottom: 20, borderWidth: 1, borderColor: '#00C9A750' },
  lockedLabel: { color: '#94A3B8', fontSize: 12, marginBottom: 5 },
  lockedAssoName: { color: '#00C9A7', fontSize: 18, fontWeight: 'bold' },
  assoScroll: { marginBottom: 20, flexGrow: 0 },
  chip: { backgroundColor: '#1E293B', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginRight: 10, borderWidth: 1, borderColor: '#334155' },
  chipActive: { backgroundColor: '#00C9A7', borderColor: '#00C9A7' },
  chipText: { color: '#94A3B8', fontWeight: 'bold' },
  chipTextActive: { color: 'white' },
  input: { backgroundColor: '#1E293B', color: 'white', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#334155', marginBottom: 20 },
  publishBtn: { backgroundColor: '#00C9A7', padding: 20, borderRadius: 15, alignItems: 'center', marginTop: 10 },
  publishText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
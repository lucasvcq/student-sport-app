import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { collection, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../firebase/firebaseConfig';

export default function EditEventScreen() {
  const params = useLocalSearchParams();
  const eventId = params.id as string;

  const [form, setForm] = useState({ date: '', heure: '', lieu: '' });
  const [assoPlayers, setAssoPlayers] = useState<any[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [eventName, setEventName] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Récupérer les infos actuelles de l'événement
        const eventRef = doc(db, "events", eventId);
        const eventSnap = await getDoc(eventRef);
        
        if (!eventSnap.exists()) {
           Alert.alert("Erreur", "Événement introuvable.");
           router.back();
           return;
        }

        const eventInfo = eventSnap.data();
        setEventName(eventInfo.assoNom || eventInfo.sport);
        setForm({ date: eventInfo.date, heure: eventInfo.heure, lieu: eventInfo.lieu });
        setSelectedPlayers(eventInfo.joueursIds || []);

        // 2. Récupérer TOUS les joueurs inscrits dans cette association
        if (eventInfo.assoId) {
          const q = query(collection(db, "users"), where("associations", "array-contains", eventInfo.assoId));
          const playersSnap = await getDocs(q);
          setAssoPlayers(playersSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [eventId]);

  const handleUpdate = async () => {
    if (!form.date || !form.lieu) return Alert.alert("Erreur", "Date et lieu obligatoires.");

    setSaving(true);
    try {
      // Re-générer les noms des joueurs pour l'affichage
      const selectedPlayerNames = assoPlayers
        .filter(p => selectedPlayers.includes(p.id))
        .map(p => `${p.prenom} ${p.nom}`);

      await updateDoc(doc(db, "events", eventId), {
        date: form.date,
        heure: form.heure,
        lieu: form.lieu,
        joueursIds: selectedPlayers,
        joueurs: selectedPlayerNames // Mise à jour de la liste des noms
      });
      
      Alert.alert("Succès", "Événement mis à jour !");
      router.back();
    } catch (e) {
      Alert.alert("Erreur", "Modification impossible.");
    } finally {
      setSaving(false);
    }
  };

  const togglePlayer = (id: string) => {
    if (selectedPlayers.includes(id)) {
       setSelectedPlayers(selectedPlayers.filter(pId => pId !== id));
    } else {
       setSelectedPlayers([...selectedPlayers, id]);
    }
  };

  if (loading) {
    return <View style={[styles.container, {justifyContent: 'center'}]}><ActivityIndicator size="large" color="#00C9A7" /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>Modifier: {eventName}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.formContainer}>
        <Text style={styles.label}>Date</Text>
        <TextInput style={styles.input} value={form.date} onChangeText={t => setForm({...form, date: t})} placeholderTextColor="#64748B" />

        <Text style={styles.label}>Heure</Text>
        <TextInput style={styles.input} value={form.heure} onChangeText={t => setForm({...form, heure: t})} placeholderTextColor="#64748B" />

        <Text style={styles.label}>Lieu</Text>
        <TextInput style={styles.input} value={form.lieu} onChangeText={t => setForm({...form, lieu: t})} placeholderTextColor="#64748B" />

        <Text style={styles.label}>Modifier les joueurs convoqués</Text>
        {assoPlayers.length === 0 ? (
          <Text style={{color: '#64748B'}}>Aucun joueur disponible dans ce club.</Text>
        ) : (
          assoPlayers.map(p => {
            const isSelected = selectedPlayers.includes(p.id);
            return (
              <TouchableOpacity key={p.id} style={[styles.player, isSelected && styles.playerActive]} onPress={() => togglePlayer(p.id)}>
                <Ionicons name={isSelected ? "checkmark-circle" : "ellipse-outline"} size={20} color={isSelected ? "#00C9A7" : "#64748B"} style={{marginRight: 10}} />
                <Text style={{color: isSelected ? 'white' : '#94A3B8'}}>{p.prenom} {p.nom}</Text>
              </TouchableOpacity>
            );
          })
        )}

        <TouchableOpacity style={styles.submitBtn} onPress={handleUpdate} disabled={saving}>
          <Text style={styles.submitText}>{saving ? "Mise à jour..." : "Enregistrer les modifications"}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  backBtn: { marginRight: 15, padding: 5 },
  title: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  formContainer: { padding: 20, paddingBottom: 50 },
  label: { color: '#00C9A7', fontWeight: 'bold', marginBottom: 8, marginTop: 15 },
  input: { backgroundColor: '#1E293B', color: 'white', padding: 18, borderRadius: 12, borderWidth: 1, borderColor: '#334155' },
  player: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: '#1E293B', borderRadius: 10, marginTop: 5, borderWidth: 1, borderColor: '#334155' },
  playerActive: { borderColor: '#00C9A7', backgroundColor: '#00C9A720' },
  submitBtn: { backgroundColor: '#3B82F6', padding: 20, borderRadius: 12, alignItems: 'center', marginTop: 40 },
  submitText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
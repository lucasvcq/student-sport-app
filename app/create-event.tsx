import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../firebase/firebaseConfig';

export default function CreateEvent() {
  const [allAssos, setAllAssos] = useState<any[]>([]);
  const [selectedAsso, setSelectedAsso] = useState<any>(null);
  const [players, setPlayers] = useState<any[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [form, setForm] = useState({ date: '', heure: '', lieu: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchInitial = async () => {
      const snap = await getDocs(collection(db, "associations"));
      setAllAssos(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchInitial();
  }, []);

  const handleSelectAsso = async (asso: any) => {
    setSelectedAsso(asso);
    setLoading(true);
    const q = query(collection(db, "users"), where("associations", "array-contains", asso.id));
    const snap = await getDocs(q);
    setPlayers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    setSelectedPlayers([]);
    setLoading(false);
  };

  const publishEvent = async () => {
    if (!selectedAsso || selectedPlayers.length === 0) return Alert.alert("Erreur", "Sélectionnez une asso et au moins un joueur.");
    
    // On fabrique le tableau des NOMS pour l'affichage facile dans events.tsx
    const selectedPlayerNames = players
      .filter(p => selectedPlayers.includes(p.id))
      .map(p => `${p.prenom} ${p.nom}`);

    try {
      await addDoc(collection(db, "events"), {
        assoId: selectedAsso.id,
        assoNom: selectedAsso.nom || 'Asso sans nom',
        sport: selectedAsso.sport || 'Non défini', // <-- LA CORRECTION DU CRASH EST LÀ
        ...form,
        joueursIds: selectedPlayers,     // Pour la base de données
        joueurs: selectedPlayerNames,    // Pour l'affichage
        createdAt: new Date().toISOString()
      });
      router.back();
    } catch (error) {
      console.log(error);
      Alert.alert("Erreur", "Impossible de créer l'événement.");
    }
  };

  return (
    <SafeAreaView style={{flex:1, backgroundColor:'#0B1120'}}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{padding: 5}}><Ionicons name="arrow-back" size={24} color="white" /></TouchableOpacity>
        <Text style={styles.title}>Nouvel Événement</Text>
      </View>

      <ScrollView style={{padding:20}}>
        <Text style={styles.label}>1. Choisir l'Association</Text>
        <ScrollView horizontal style={{marginBottom: 20}}>
          {allAssos.map(asso => (
            <TouchableOpacity key={asso.id} style={[styles.chip, selectedAsso?.id === asso.id && styles.chipActive]} onPress={() => handleSelectAsso(asso)}>
              <Text style={{color:'white'}}>{asso.nom}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {selectedAsso && (
          <>
            <Text style={styles.label}>2. Infos Match</Text>
            <TextInput style={styles.input} placeholder="Date (ex: 12/05/2026)" placeholderTextColor="#64748B" onChangeText={t => setForm({...form, date: t})} />
            <TextInput style={styles.input} placeholder="Heure (ex: 14:00)" placeholderTextColor="#64748B" onChangeText={t => setForm({...form, heure: t})} />
            <TextInput style={styles.input} placeholder="Lieu" placeholderTextColor="#64748B" onChangeText={t => setForm({...form, lieu: t})} />

            <Text style={styles.label}>3. Convoquer les joueurs ({players.length})</Text>
            {loading ? <ActivityIndicator color="#00C9A7" /> : players.map(p => {
              const isSelected = selectedPlayers.includes(p.id);
              return (
                <TouchableOpacity key={p.id} style={[styles.player, isSelected && styles.playerActive]} onPress={() => setSelectedPlayers(isSelected ? selectedPlayers.filter(id => id !== p.id) : [...selectedPlayers, p.id])}>
                  <Ionicons name={isSelected ? "checkmark-circle" : "ellipse-outline"} size={20} color={isSelected ? "#00C9A7" : "#64748B"} style={{marginRight: 10}} />
                  <Text style={{color: isSelected ? 'white' : '#94A3B8'}}>{p.prenom} {p.nom}</Text>
                </TouchableOpacity>
              );
            })}
            
            <TouchableOpacity style={styles.publish} onPress={publishEvent}><Text style={{color:'white', fontWeight:'bold'}}>PUBLIER L'ÉVÉNEMENT</Text></TouchableOpacity>
            <View style={{height: 50}} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  title: { color: 'white', fontSize: 20, fontWeight: 'bold', marginLeft: 15 },
  label: { color: '#00C9A7', fontWeight: 'bold', marginBottom: 10, marginTop: 10 },
  chip: { padding: 12, backgroundColor: '#1E293B', borderRadius: 10, marginRight: 10, borderWidth: 1, borderColor: '#334155' },
  chipActive: { backgroundColor: '#00C9A7', borderColor: '#00C9A7' },
  input: { backgroundColor: '#1E293B', color: 'white', padding: 15, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#334155' },
  player: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: '#1E293B', borderRadius: 10, marginBottom: 5, borderWidth: 1, borderColor: '#334155' },
  playerActive: { borderColor: '#00C9A7', backgroundColor: '#00C9A720' },
  publish: { backgroundColor: '#00C9A7', padding: 20, borderRadius: 15, marginTop: 30, alignItems: 'center' }
});
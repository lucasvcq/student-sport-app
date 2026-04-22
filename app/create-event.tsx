import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { db } from '../firebase/firebaseConfig';

const CLUBS = ["Football", "Basket", "Rugby", "Volley", "Handball", "Tennis"];

export default function CreateEventScreen() {
  const [form, setForm] = useState({ date: '', heure: '', lieu: '' });
  const [selectedClub, setSelectedClub] = useState('');
  
  // États pour les joueurs
  const [clubPlayers, setClubPlayers] = useState<any[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<any[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [loadingSubmit, setLoadingSubmit] = useState(false);

  // À chaque fois que l'admin change de club, on va chercher les joueurs correspondants
  useEffect(() => {
    if (!selectedClub) {
      setClubPlayers([]);
      return;
    }

    const fetchPlayers = async () => {
      setLoadingPlayers(true);
      try {
        const q = query(collection(db, "users"), where("club", "==", selectedClub));
        const querySnapshot = await getDocs(q);
        const playersData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          nom: doc.data().nom,
          prenom: doc.data().prenom,
        }));
        setClubPlayers(playersData);
        setSelectedPlayers([]); // On réinitialise la sélection
      } catch (error) {
        Alert.alert("Erreur", "Impossible de charger les joueurs.");
      } finally {
        setLoadingPlayers(false);
      }
    };

    fetchPlayers();
  }, [selectedClub]);

  // Fonction pour sélectionner / désélectionner un joueur
  const togglePlayer = (player: any) => {
    if (selectedPlayers.find(p => p.id === player.id)) {
      setSelectedPlayers(selectedPlayers.filter(p => p.id !== player.id));
    } else {
      setSelectedPlayers([...selectedPlayers, player]);
    }
  };

  const handleSubmit = async () => {
    if (!selectedClub || !form.date || !form.lieu) {
      return Alert.alert("Erreur", "Veuillez remplir le club, la date et le lieu.");
    }
    
    setLoadingSubmit(true);
    try {
      // On sauvegarde l'événement avec les VRAIES données des joueurs
      await addDoc(collection(db, "events"), {
        sport: selectedClub,
        date: form.date,
        heure: form.heure,
        lieu: form.lieu,
        // On stocke l'ID pour la base de données, et le nom pour l'affichage facile
        joueursIds: selectedPlayers.map(p => p.id),
        joueurs: selectedPlayers.map(p => `${p.prenom} ${p.nom}`), 
        createdAt: new Date().toISOString()
      });
      Alert.alert("Succès", "Événement créé avec succès !");
      router.back();
    } catch (e) {
      Alert.alert("Erreur", "Sauvegarde impossible.");
    } finally {
      setLoadingSubmit(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>Nouvel Événement</Text>
      </View>

      <ScrollView contentContainerStyle={styles.formContainer}>
        
        <Text style={styles.label}>1. Choisir le Club</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.clubScroll}>
          {CLUBS.map((c) => (
            <TouchableOpacity 
              key={c} 
              style={[styles.clubChip, selectedClub === c && styles.clubChipActive]}
              onPress={() => setSelectedClub(c)}
            >
              <Text style={[styles.clubChipText, selectedClub === c && styles.clubChipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        
        <View style={styles.row}>
          <View style={{flex: 1, marginRight: 10}}>
            <Text style={styles.label}>Date</Text>
            <TextInput style={styles.input} value={form.date} onChangeText={t => setForm({...form, date: t})} placeholder="JJ/MM/AAAA" placeholderTextColor="#64748B" />
          </View>
          <View style={{flex: 1, marginLeft: 10}}>
            <Text style={styles.label}>Heure</Text>
            <TextInput style={styles.input} value={form.heure} onChangeText={t => setForm({...form, heure: t})} placeholder="18:00" placeholderTextColor="#64748B" />
          </View>
        </View>

        <Text style={styles.label}>Lieu</Text>
        <TextInput style={styles.input} value={form.lieu} onChangeText={t => setForm({...form, lieu: t})} placeholder="Gymnase Universitaire" placeholderTextColor="#64748B" />

        <Text style={styles.label}>2. Convoquer les joueurs</Text>
        {selectedClub === '' ? (
          <Text style={styles.helpText}>Sélectionnez un club pour voir les joueurs.</Text>
        ) : loadingPlayers ? (
          <ActivityIndicator color="#00C9A7" style={{marginTop: 10}} />
        ) : clubPlayers.length === 0 ? (
          <Text style={styles.helpText}>Aucun joueur n'est inscrit dans ce club pour le moment.</Text>
        ) : (
          <View style={styles.playersGrid}>
            {clubPlayers.map(player => {
              const isSelected = selectedPlayers.find(p => p.id === player.id);
              return (
                <TouchableOpacity 
                  key={player.id} 
                  style={[styles.playerCard, isSelected && styles.playerCardSelected]}
                  onPress={() => togglePlayer(player)}
                >
                  <Ionicons name={isSelected ? "checkmark-circle" : "ellipse-outline"} size={20} color={isSelected ? "white" : "#64748B"} />
                  <Text style={[styles.playerName, isSelected && styles.playerNameSelected]}>
                    {player.prenom} {player.nom}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loadingSubmit}>
          <Text style={styles.submitText}>{loadingSubmit ? "Création..." : "Publier l'événement"}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, paddingTop: 40, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  backBtn: { marginRight: 15, padding: 5 },
  title: { fontSize: 22, fontWeight: 'bold', color: 'white' },
  formContainer: { padding: 20, paddingBottom: 50 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { color: '#00C9A7', fontWeight: 'bold', marginBottom: 10, marginTop: 20, fontSize: 16 },
  input: { backgroundColor: '#1E293B', color: 'white', padding: 18, borderRadius: 12, borderWidth: 1, borderColor: '#334155' },
  
  // Styles Clubs
  clubScroll: { marginBottom: 10, flexGrow: 0 },
  clubChip: { backgroundColor: '#1E293B', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginRight: 10, borderWidth: 1, borderColor: '#334155' },
  clubChipActive: { backgroundColor: '#00C9A7', borderColor: '#00C9A7' },
  clubChipText: { color: '#94A3B8', fontWeight: 'bold' },
  clubChipTextActive: { color: 'white' },

  // Styles Joueurs
  helpText: { color: '#64748B', fontStyle: 'italic', marginTop: 10 },
  playersGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  playerCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#334155', width: '48%' },
  playerCardSelected: { backgroundColor: '#00C9A7', borderColor: '#00C9A7' },
  playerName: { color: '#94A3B8', marginLeft: 8, fontSize: 13, fontWeight: '500', flexShrink: 1 },
  playerNameSelected: { color: 'white' },

  submitBtn: { backgroundColor: '#00C9A7', padding: 20, borderRadius: 12, alignItems: 'center', marginTop: 40 },
  submitText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
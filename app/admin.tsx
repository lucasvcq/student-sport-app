import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';

export default function AdminScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Console d'Administration</Text>
      
      <View style={styles.grid}>
        <TouchableOpacity style={styles.card} onPress={() => router.push('/create-event')}>
          <Ionicons name="add-circle" size={40} color="#00C9A7" />
          <Text style={styles.cardTitle}>Créer un Événement</Text>
          <Text style={styles.cardSub}>Ajouter un match ou un entraînement</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => alert('POC: Fonctionnalité à venir')}>
          <Ionicons name="people" size={40} color="#3B82F6" />
          <Text style={styles.cardTitle}>Gérer les Utilisateurs</Text>
          <Text style={styles.cardSub}>Lier les sports aux étudiants</Text>
        </TouchableOpacity>
      </View>

      {/* On rajoute la NavBar pour qu'il puisse retourner à l'Accueil */}
      <NavBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120', padding: 20 },
  title: { fontSize: 32, fontWeight: 'bold', color: 'white', marginTop: 40, marginBottom: 40 },
  grid: { gap: 20 },
  card: { backgroundColor: '#1E293B', padding: 25, borderRadius: 15, borderWidth: 1, borderColor: '#334155' },
  cardTitle: { color: 'white', fontSize: 20, fontWeight: 'bold', marginTop: 15 },
  cardSub: { color: '#94A3B8', marginTop: 5 }
});
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { addDoc, collection, getDocs } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../firebase/firebaseConfig';

export default function CreateNewsScreen() {
  const [allAssos, setAllAssos] = useState<any[]>([]);
  const [selectedAsso, setSelectedAsso] = useState<any>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchAssos = async () => {
      const snap = await getDocs(collection(db, "associations"));
      setAllAssos(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchAssos();
  }, []);

  const handlePublish = async () => {
    if (!selectedAsso || !message.trim()) {
      return Alert.alert("Erreur", "Sélectionne une association et écris un message.");
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "news"), {
        assoId: selectedAsso.id,
        assoNom: selectedAsso.nom,
        message: message.trim(),
        createdAt: new Date().toISOString()
      });
      Alert.alert("Succès", "Actualité publiée sur l'accueil !");
      router.back();
    } catch (e) {
      Alert.alert("Erreur", "Impossible de publier l'actualité.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>Publier une Actualité</Text>
      </View>

      <ScrollView contentContainerStyle={styles.form}>
        <Text style={styles.label}>1. Au nom de quelle association ?</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.assoScroll}>
          {allAssos.map(asso => (
            <TouchableOpacity 
              key={asso.id} 
              style={[styles.chip, selectedAsso?.id === asso.id && styles.chipActive]} 
              onPress={() => setSelectedAsso(asso)}
            >
              <Text style={[styles.chipText, selectedAsso?.id === asso.id && styles.chipTextActive]}>
                {asso.nom}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>2. Message de l'annonce</Text>
        <TextInput 
          style={styles.textArea} 
          multiline 
          placeholder="Ex: Entraînement annulé ce soir à cause de la pluie !" 
          placeholderTextColor="#64748B"
          value={message}
          onChangeText={setMessage}
        />

        <TouchableOpacity style={styles.publishBtn} onPress={handlePublish} disabled={loading}>
          {loading ? <ActivityIndicator color="white" /> : <Text style={styles.publishText}>PUBLIER SUR L'ACCUEIL</Text>}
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
  label: { color: '#00C9A7', fontWeight: 'bold', marginBottom: 15, marginTop: 10 },
  assoScroll: { marginBottom: 20, flexGrow: 0 },
  chip: { backgroundColor: '#1E293B', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginRight: 10, borderWidth: 1, borderColor: '#334155' },
  chipActive: { backgroundColor: '#F59E0B', borderColor: '#F59E0B' },
  chipText: { color: '#94A3B8', fontWeight: 'bold' },
  chipTextActive: { color: 'white' },
  textArea: { backgroundColor: '#1E293B', color: 'white', padding: 15, borderRadius: 12, minHeight: 120, textAlignVertical: 'top', borderWidth: 1, borderColor: '#334155', marginBottom: 30 },
  publishBtn: { backgroundColor: '#F59E0B', padding: 20, borderRadius: 15, alignItems: 'center' },
  publishText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
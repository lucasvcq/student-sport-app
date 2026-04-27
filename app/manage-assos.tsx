import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../firebase/firebaseConfig';

export default function ManageAssos() {
  const [name, setName] = useState('');
  const [sport, setSport] = useState('');
  const [assos, setAssos] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, "associations"));
    return onSnapshot(q, (snapshot) => {
      setAssos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
  }, []);

  const handleSubmit = async () => {
    if (!name || !sport) return Alert.alert("Erreur", "Nom et sport requis.");
    try {
      if (editingId) {
        await updateDoc(doc(db, "associations", editingId), { nom: name, sport: sport });
        setEditingId(null);
      } else {
        await addDoc(collection(db, "associations"), { nom: name, sport: sport });
      }
      setName(''); setSport('');
    } catch (e) {
      Alert.alert("Erreur", "Action impossible.");
    }
  };

  const handleEdit = (asso: any) => {
    setName(asso.nom);
    setSport(asso.sport);
    setEditingId(asso.id);
  };

  const handleDelete = (id: string) => {
    Alert.alert("Attention", "Voulez-vous vraiment supprimer cette association ?", [
      { text: "Annuler", style: "cancel" },
      { text: "Supprimer", style: "destructive", onPress: () => deleteDoc(doc(db, "associations", id)) }
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{padding: 5}}><Ionicons name="arrow-back" size={24} color="white" /></TouchableOpacity>
        <Text style={styles.title}>Associations</Text>
      </View>
      
      <View style={styles.form}>
        <TextInput style={styles.input} placeholder="Nom de l'Asso" placeholderTextColor="#64748B" value={name} onChangeText={setName} />
        <TextInput style={styles.input} placeholder="Sport" placeholderTextColor="#64748B" value={sport} onChangeText={setSport} />
        <TouchableOpacity style={styles.btn} onPress={handleSubmit}>
          <Text style={styles.btnText}>{editingId ? "Mettre à jour" : "Ajouter l'Association"}</Text>
        </TouchableOpacity>
        {editingId && (
          <TouchableOpacity onPress={() => { setEditingId(null); setName(''); setSport(''); }} style={{marginTop: 15, alignItems: 'center'}}>
            <Text style={{color: '#F87171'}}>Annuler la modification</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={assos}
        keyExtractor={item => item.id}
        contentContainerStyle={{padding: 15}}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <View style={{flex: 1}}>
              <Text style={styles.itemName}>{item.nom}</Text>
              <Text style={styles.itemSport}>{item.sport}</Text>
            </View>
            <TouchableOpacity onPress={() => handleEdit(item)} style={styles.iconBtn}><Ionicons name="pencil" size={20} color="#3B82F6" /></TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.iconBtn}><Ionicons name="trash" size={20} color="#F87171" /></TouchableOpacity>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  title: { fontSize: 20, fontWeight: 'bold', color: 'white', marginLeft: 15 },
  form: { padding: 20, backgroundColor: '#1E293B', borderRadius: 15, margin: 15 },
  input: { backgroundColor: '#0B1120', color: 'white', padding: 15, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#334155' },
  btn: { backgroundColor: '#00C9A7', padding: 15, borderRadius: 10, alignItems: 'center' },
  btnText: { color: 'white', fontWeight: 'bold' },
  item: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: '#1E293B', borderRadius: 10, marginBottom: 10 },
  itemName: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  itemSport: { color: '#94A3B8', fontSize: 13 },
  iconBtn: { padding: 10, marginLeft: 5, backgroundColor: '#0B1120', borderRadius: 8 }
});
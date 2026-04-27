import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { collection, doc, onSnapshot, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../firebase/firebaseConfig';

export default function ManageStats() {
  const [users, setUsers] = useState<any[]>([]);
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [matchs, setMatchs] = useState('');
  const [points, setPoints] = useState('');

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "users"), (snapshot) => {
      setUsers(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, []);

  const handleEditClick = (user: any) => {
    setEditingUser(user.id);
    setMatchs(user.matchs ? user.matchs.toString() : '0');
    setPoints(user.points ? user.points.toString() : '0');
  };

  const saveStats = async (userId: string) => {
    try {
      await updateDoc(doc(db, "users", userId), {
        matchs: parseInt(matchs) || 0,
        points: parseInt(points) || 0
      });
      setEditingUser(null);
      if (Platform.OS !== 'web') Alert.alert("Succès", "Statistiques mises à jour !");
    } catch (e) {
      if (Platform.OS === 'web') window.alert("Erreur de sauvegarde.");
      else Alert.alert("Erreur", "Impossible de sauvegarder.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{padding: 5}}><Ionicons name="arrow-back" size={24} color="white" /></TouchableOpacity>
        <Text style={styles.title}>Gestion des Statistiques</Text>
      </View>

      <FlatList
        data={users}
        keyExtractor={item => item.id}
        contentContainerStyle={{padding: 15}}
        renderItem={({ item }) => (
          <View style={styles.userCard}>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{item.prenom} {item.nom}</Text>
              <Text style={styles.userPromo}>{item.email}</Text>
            </View>

            {editingUser === item.id ? (
              <View style={styles.editRow}>
                <View style={{alignItems: 'center'}}>
                  <Text style={styles.label}>Matchs</Text>
                  <TextInput style={styles.input} keyboardType="numeric" value={matchs} onChangeText={setMatchs} />
                </View>
                <View style={{alignItems: 'center', marginLeft: 10}}>
                  <Text style={styles.label}>Points</Text>
                  <TextInput style={styles.input} keyboardType="numeric" value={points} onChangeText={setPoints} />
                </View>
                <TouchableOpacity style={styles.saveBtn} onPress={() => saveStats(item.id)}>
                  <Ionicons name="checkmark" size={20} color="white" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.statsDisplay}>
                <View style={{alignItems: 'center', marginRight: 15}}>
                  <Text style={[styles.statNum, {color: '#3B82F6'}]}>{item.matchs || 0}</Text>
                  <Text style={styles.statLabel}>Matchs</Text>
                </View>
                <View style={{alignItems: 'center', marginRight: 15}}>
                  <Text style={[styles.statNum, {color: '#F59E0B'}]}>{item.points || 0}</Text>
                  <Text style={styles.statLabel}>Points</Text>
                </View>
                <TouchableOpacity onPress={() => handleEditClick(item)} style={styles.editIconBtn}>
                  <Ionicons name="pencil" size={18} color="white" />
                </TouchableOpacity>
              </View>
            )}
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
  userCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1E293B', padding: 15, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#334155' },
  userInfo: { flex: 1 },
  userName: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  userPromo: { color: '#94A3B8', fontSize: 12, marginTop: 4 },
  statsDisplay: { flexDirection: 'row', alignItems: 'center' },
  statNum: { fontSize: 18, fontWeight: 'bold' },
  statLabel: { color: '#64748B', fontSize: 10 },
  editIconBtn: { backgroundColor: '#334155', padding: 8, borderRadius: 8 },
  editRow: { flexDirection: 'row', alignItems: 'flex-end' },
  label: { color: '#94A3B8', fontSize: 10, marginBottom: 4 },
  input: { backgroundColor: '#0B1120', color: 'white', borderWidth: 1, borderColor: '#334155', borderRadius: 8, width: 45, textAlign: 'center', padding: 5 },
  saveBtn: { backgroundColor: '#00C9A7', padding: 8, borderRadius: 8, marginLeft: 10, height: 35, justifyContent: 'center' }
});
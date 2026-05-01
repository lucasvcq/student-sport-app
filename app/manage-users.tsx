import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { collection, doc, onSnapshot, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../firebase/firebaseConfig';

const SUPER_ADMIN_EMAIL = 'admin@icam.fr';

export default function ManageUsers() {
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "users"), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return unsub;
  }, []);

  const toggleAdminRole = async (user: any) => {
    // Sécurité : On protège le compte si son email est admin@icam.fr OU si son rôle en base est super_admin
    if (user.email === SUPER_ADMIN_EMAIL || user.role === 'super_admin') {
      return Alert.alert("Interdit", "Ce compte est un Super Administrateur intouchable.");
    }

    const newRole = user.role === 'admin' ? 'user' : 'admin';
    const actionText = newRole === 'admin' ? "Nommer Administrateur" : "Retirer les droits Admin";

    Alert.alert("Confirmation", `Voulez-vous ${actionText} pour ${user.prenom} ${user.nom} ?`, [
      { text: "Annuler", style: "cancel" },
      { text: "Confirmer", onPress: async () => {
          await updateDoc(doc(db, "users", user.id), { role: newRole });
      }}
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{padding: 5}}><Ionicons name="arrow-back" size={24} color="white" /></TouchableOpacity>
        <Text style={styles.title}>Droits d'Accès</Text>
      </View>

      <FlatList
        data={users}
        keyExtractor={item => item.id}
        contentContainerStyle={{padding: 15}}
        renderItem={({ item }) => {
          const isSuperAdmin = item.email === SUPER_ADMIN_EMAIL || item.role === 'super_admin';
          const isAdmin = item.role === 'admin' || isSuperAdmin;

          return (
            <View style={styles.userCard}>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.prenom} {item.nom}</Text>
                <Text style={styles.userEmail}>{item.email}</Text>
                <Text style={styles.userPromo}>Promo {item.promo || 'N/A'}</Text>
              </View>

              {isSuperAdmin ? (
                <View style={[styles.roleBadge, {backgroundColor: '#F59E0B'}]}>
                  <Text style={styles.roleText}>Super Admin</Text>
                </View>
              ) : (
                <TouchableOpacity 
                  style={[styles.roleBadge, isAdmin ? styles.adminBadge : styles.userBadge]} 
                  onPress={() => toggleAdminRole(item)}
                >
                  <Text style={[styles.roleText, !isAdmin && {color: '#94A3B8'}]}>
                    {isAdmin ? "Admin" : "Étudiant"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          );
        }}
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
  userEmail: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  userPromo: { color: '#64748B', fontSize: 12, marginTop: 5 },
  roleBadge: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, justifyContent: 'center', alignItems: 'center', minWidth: 90 },
  adminBadge: { backgroundColor: '#00C9A7' },
  userBadge: { backgroundColor: '#0B1120', borderWidth: 1, borderColor: '#334155' },
  roleText: { color: 'white', fontWeight: 'bold', fontSize: 13 }
});
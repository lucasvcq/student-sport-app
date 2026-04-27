import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { arrayRemove, arrayUnion, collection, doc, getDocs, onSnapshot, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../firebase/firebaseConfig';

export default function ManageRequests() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Récupérer le nom de toutes les assos pour l'affichage
    let assosMap: any = {};
    const fetchAssos = async () => {
      const snap = await getDocs(collection(db, "associations"));
      snap.forEach(d => { assosMap[d.id] = d.data().nom; });
    };

    // 2. Écouter tous les utilisateurs pour trouver ceux qui ont des requêtes en attente
    const unsub = onSnapshot(collection(db, "users"), async (snapshot) => {
      await fetchAssos(); // S'assure qu'on a bien les noms d'asso
      
      let pendingList: any[] = [];
      snapshot.docs.forEach(userDoc => {
        const userData = userDoc.data();
        if (userData.pendingAssociations && userData.pendingAssociations.length > 0) {
          userData.pendingAssociations.forEach((assoId: string) => {
            pendingList.push({
              userId: userDoc.id,
              userName: `${userData.prenom} ${userData.nom}`,
              userPromo: userData.promo || 'N/A',
              assoId: assoId,
              assoName: assosMap[assoId] || 'Association inconnue'
            });
          });
        }
      });
      setRequests(pendingList);
      setLoading(false);
    });

    return unsub;
  }, []);

  const handleAccept = async (req: any) => {
    try {
      const userRef = doc(db, "users", req.userId);
      await updateDoc(userRef, {
        pendingAssociations: arrayRemove(req.assoId),
        associations: arrayUnion(req.assoId) // On l'ajoute officiellement !
      });
    } catch (e) {
      Alert.alert("Erreur", "Impossible d'accepter la demande.");
    }
  };

  const handleReject = async (req: any) => {
    Alert.alert("Refuser", `Refuser ${req.userName} pour ${req.assoName} ?`, [
      { text: "Annuler", style: "cancel" },
      { text: "Refuser", style: "destructive", onPress: async () => {
          const userRef = doc(db, "users", req.userId);
          await updateDoc(userRef, { pendingAssociations: arrayRemove(req.assoId) });
      }}
    ]);
  };

  if (loading) return <View style={styles.centered}><ActivityIndicator color="#EC4899" size="large" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{padding: 5}}><Ionicons name="arrow-back" size={24} color="white" /></TouchableOpacity>
        <Text style={styles.title}>Demandes d'Adhésion</Text>
      </View>

      {requests.length === 0 ? (
        <Text style={styles.emptyText}>Aucune demande en attente.</Text>
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(item) => `${item.userId}-${item.assoId}`}
          contentContainerStyle={{padding: 15}}
          renderItem={({ item }) => (
            <View style={styles.requestCard}>
              <View style={styles.reqInfo}>
                <Text style={styles.reqName}>{item.userName}</Text>
                <Text style={styles.reqSub}>Promo {item.userPromo} • Veut rejoindre :</Text>
                <Text style={styles.reqAsso}>{item.assoName}</Text>
              </View>

              <View style={styles.actionButtons}>
                <TouchableOpacity style={[styles.btn, styles.rejectBtn]} onPress={() => handleReject(item)}>
                  <Ionicons name="close" size={24} color="white" />
                </TouchableOpacity>
                <TouchableOpacity style={[styles.btn, styles.acceptBtn]} onPress={() => handleAccept(item)}>
                  <Ionicons name="checkmark" size={24} color="white" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  centered: { flex: 1, backgroundColor: '#0B1120', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  title: { fontSize: 20, fontWeight: 'bold', color: 'white', marginLeft: 15 },
  emptyText: { color: '#64748B', textAlign: 'center', marginTop: 50, fontSize: 16 },
  requestCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1E293B', padding: 15, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#334155' },
  reqInfo: { flex: 1 },
  reqName: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  reqSub: { color: '#94A3B8', fontSize: 12, marginTop: 4 },
  reqAsso: { color: '#EC4899', fontWeight: 'bold', fontSize: 14, marginTop: 2 },
  actionButtons: { flexDirection: 'row', gap: 10, marginLeft: 10 },
  btn: { padding: 10, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  acceptBtn: { backgroundColor: '#00C9A7' },
  rejectBtn: { backgroundColor: '#F87171' }
});
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { collection, deleteDoc, doc, onSnapshot, orderBy, query } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import { auth, db } from '../firebase/firebaseConfig';

export default function EventsScreen() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;

    if (auth.currentUser.email === 'admin@icam.fr') {
      setIsAdmin(true);
    }

    const unsubUser = onSnapshot(doc(db, "users", auth.currentUser.uid), (docSnap) => {
      if (docSnap.exists()) {
        const role = docSnap.data().role;
        setIsAdmin(role === 'admin' || role === 'super_admin' || auth.currentUser?.email === 'admin@icam.fr');
      }
    });
    return unsubUser;
  }, [auth.currentUser]);

  useEffect(() => {
    const q = query(collection(db, "events"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setEvents(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleDelete = (id: string) => {
    Alert.alert("Suppression", "Es-tu sûr de vouloir supprimer cet événement ?", [
      { text: "Annuler", style: "cancel" },
      { text: "Supprimer", style: "destructive", onPress: async () => { await deleteDoc(doc(db, "events", id)); }}
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Calendrier Sportif</Text>
        {isAdmin && (
          <TouchableOpacity style={styles.createBtn} onPress={() => router.push('/create-event')}>
            <Ionicons name="add" size={20} color="white" />
            <Text style={styles.createBtnText}>Nouveau</Text>
          </TouchableOpacity>
        )}
      </View>
      
      {loading ? (
        <ActivityIndicator size="large" color="#00C9A7" style={{marginTop: 50}} />
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {events.length === 0 ? (
            <Text style={styles.emptyText}>Aucun événement programmé.</Text>
          ) : (
            events.map((event) => (
              <View key={event.id} style={styles.eventCard}>
                {isAdmin && (
                  <View style={styles.adminActions}>
                    <TouchableOpacity style={styles.actionIcon} onPress={() => router.push({ pathname: '/edit-event', params: { id: event.id, date: event.date, heure: event.heure, lieu: event.lieu, assoNom: event.assoNom } })}>
                      <Ionicons name="pencil" size={18} color="#3B82F6" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionIcon} onPress={() => handleDelete(event.id)}>
                      <Ionicons name="trash" size={18} color="#F87171" />
                    </TouchableOpacity>
                  </View>
                )}

                <View style={styles.cardHeader}>
                  <Text style={styles.sportTitle}>{event.assoNom || event.sport}</Text>
                  <Text style={styles.dateBadge}>{event.date}</Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Ionicons name="time-outline" size={18} color="#94A3B8" />
                  <Text style={styles.detailText}>{event.heure}</Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={18} color="#94A3B8" />
                  <Text style={styles.detailText}>{event.lieu}</Text>
                </View>

                {/* GESTION DES PRÉSENCES */}
                <View style={styles.playersContainer}>
                  <Text style={styles.playersTitle}>Présences des joueurs :</Text>
                  <View style={styles.playersGrid}>
                    {event.joueursIds?.map((id: string, index: number) => {
                      const status = event.presences ? event.presences[id] : null;
                      const name = event.joueurs ? event.joueurs[index] : 'Inconnu';
                      
                      let bgColor = '#1E293B'; 
                      let textColor = '#94A3B8';
                      let borderColor = '#334155';

                      if (status === 'present') {
                        bgColor = '#00C9A720'; textColor = '#00C9A7'; borderColor = '#00C9A7';
                      } else if (status === 'absent') {
                        bgColor = '#F8717120'; textColor = '#F87171'; borderColor = '#F87171';
                      }

                      return (
                        <View key={id} style={[styles.playerBadge, { backgroundColor: bgColor, borderColor: borderColor }]}>
                          <Text style={{ color: textColor, fontSize: 12, fontWeight: 'bold' }}>{name}</Text>
                        </View>
                      );
                    })}
                    {(!event.joueursIds || event.joueursIds.length === 0) && (
                      <Text style={{color: '#64748B'}}>Aucun joueur convoqué.</Text>
                    )}
                  </View>
                </View>

              </View>
            ))
          )}
        </ScrollView>
      )}
      <NavBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
  pageTitle: { fontSize: 28, fontWeight: 'bold', color: 'white', marginTop: 20 },
  createBtn: { flexDirection: 'row', backgroundColor: '#00C9A7', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 20, alignItems: 'center', marginTop: 20 },
  createBtnText: { color: 'white', fontWeight: 'bold', marginLeft: 2 },
  scrollContent: { padding: 20, paddingBottom: 100 },
  emptyText: { color: '#64748B', textAlign: 'center', marginTop: 50, fontSize: 16 },
  eventCard: { backgroundColor: '#1E293B', borderRadius: 15, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#334155' },
  adminActions: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 10, gap: 10 },
  actionIcon: { padding: 8, backgroundColor: '#0B1120', borderRadius: 10 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sportTitle: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  dateBadge: { backgroundColor: '#00C9A720', color: '#00C9A7', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, fontWeight: 'bold' },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  detailText: { color: '#cbd5e1', marginLeft: 10, fontSize: 16 },
  playersContainer: { marginTop: 15, paddingTop: 15, borderTopWidth: 1, borderTopColor: '#334155' },
  playersTitle: { color: '#94A3B8', fontSize: 12, textTransform: 'uppercase', marginBottom: 5 },
  playersGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  playerBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 }
});
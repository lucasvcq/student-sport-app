import { Ionicons } from '@expo/vector-icons';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import { db } from '../firebase/firebaseConfig';

export default function EventsScreen() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "events"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const eventsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setEvents(eventsData);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.pageTitle}>Calendrier Sportif</Text>
      
      {loading ? (
        <ActivityIndicator size="large" color="#00C9A7" style={{marginTop: 50}} />
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {events.length === 0 ? (
            <Text style={styles.emptyText}>Aucun événement programmé.</Text>
          ) : (
            events.map((event) => (
              <View key={event.id} style={styles.eventCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.sportTitle}>{event.sport}</Text>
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

                <View style={styles.playersContainer}>
                  <Text style={styles.playersTitle}>Joueurs convoqués :</Text>
                  <Text style={styles.playersList}>
                    {event.joueurs?.join(' • ') || 'Aucun joueur'}
                  </Text>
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
  pageTitle: { fontSize: 28, fontWeight: 'bold', color: 'white', padding: 20 },
  scrollContent: { padding: 20, paddingBottom: 100 },
  emptyText: { color: '#64748B', textAlign: 'center', marginTop: 50, fontSize: 16 },
  eventCard: { backgroundColor: '#1E293B', borderRadius: 15, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#334155' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sportTitle: { fontSize: 22, fontWeight: 'bold', color: 'white', textTransform: 'capitalize' },
  dateBadge: { backgroundColor: '#00C9A720', color: '#00C9A7', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, fontWeight: 'bold' },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  detailText: { color: '#cbd5e1', marginLeft: 10, fontSize: 16 },
  playersContainer: { marginTop: 15, paddingTop: 15, borderTopWidth: 1, borderTopColor: '#334155' },
  playersTitle: { color: '#94A3B8', fontSize: 12, textTransform: 'uppercase', marginBottom: 5 },
  playersList: { color: '#00C9A7', fontSize: 14, fontWeight: '500' }
});
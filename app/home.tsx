import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { collection, doc, getDocs, limit, onSnapshot, orderBy, query, updateDoc, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import { auth, db } from '../firebase/firebaseConfig';

export default function HomeScreen() {
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState<any>(null);
  const [myAssos, setMyAssos] = useState<any[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);

  const [selectedAssoMembers, setSelectedAssoMembers] = useState<any[]>([]);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [currentAssoName, setCurrentAssoName] = useState('');

  useEffect(() => {
    if (!auth.currentUser) return;

    const newsQ = query(collection(db, "news"), orderBy("createdAt", "desc"), limit(3));
    const unsubNews = onSnapshot(newsQ, (snap) => {
      setNews(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    const unsubUser = onSnapshot(doc(db, "users", auth.currentUser.uid), async (userSnap) => {
      if (userSnap.exists()) {
        const data = userSnap.data();
        setUserData(data);
        const assoIds = data.associations || [];
        
        if (assoIds.length > 0) {
          const assosQuery = query(collection(db, "associations"), where("__name__", "in", assoIds));
          const assoSnaps = await getDocs(assosQuery);
          setMyAssos(assoSnaps.docs.map(d => ({ id: d.id, ...d.data() })));

          const eventsQuery = query(collection(db, "events"), where("assoId", "in", assoIds), orderBy("createdAt", "desc"));
          onSnapshot(eventsQuery, (eventSnaps) => {
            setUpcomingEvents(eventSnaps.docs.map(d => ({ id: d.id, ...d.data() })));
          });
        } else {
          setMyAssos([]); setUpcomingEvents([]);
        }
      } else {
        // Fallback sécurité pour les nouveaux comptes ou admin non-enregistré
        setUserData({ prenom: 'Étudiant' });
        setMyAssos([]); setUpcomingEvents([]);
      }
      
      // Fin du chargement garantie
      setLoading(false);
    });

    return () => { unsubUser(); unsubNews(); };
  }, [auth.currentUser]);

  const handleRSVP = async (eventId: string, status: 'present' | 'absent') => {
    try {
      await updateDoc(doc(db, "events", eventId), {
        [`presences.${auth.currentUser!.uid}`]: status
      });
    } catch (e) {
      console.log("Erreur RSVP", e);
    }
  };

  const viewMembers = async (assoId: string, assoName: string) => {
    setCurrentAssoName(assoName);
    const q = query(collection(db, "users"), where("associations", "array-contains", assoId));
    const snap = await getDocs(q);
    setSelectedAssoMembers(snap.docs.map(d => d.data()));
    setShowMembersModal(true);
  };

  if (loading) return <View style={styles.centered}><ActivityIndicator color="#00C9A7" size="large" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.welcome}>Salut, {userData?.prenom} ! 👋</Text>
        </View>

        {news.length > 0 && (
          <View style={styles.newsContainer}>
            <Text style={styles.sectionTitle}>À la une</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {news.map(n => (
                <View key={n.id} style={styles.newsCard}>
                  <Text style={styles.newsAsso}>{n.assoNom}</Text>
                  <Text style={styles.newsText}>{n.message}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mes Clubs</Text>
          {myAssos.length === 0 ? (
            <Text style={{color: '#64748B'}}>Tu n'es dans aucun club pour le moment.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.assoList}>
              {myAssos.map((asso) => (
                <View key={asso.id} style={styles.assoCard}>
                  <View style={styles.assoIcon}><Ionicons name="trophy" size={24} color="white" /></View>
                  <Text style={styles.assoName}>{asso.nom}</Text>
                  <View style={styles.assoActions}>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => viewMembers(asso.id, asso.nom)}>
                      <Ionicons name="people" size={16} color="white" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionBtn, {backgroundColor: '#3B82F6'}]} onPress={() => router.push({ pathname: '/chat', params: { assoId: asso.id, assoNom: asso.nom } })}>
                      <Ionicons name="chatbubbles" size={16} color="white" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Prochains rendez-vous</Text>
          {upcomingEvents.length === 0 ? (
            <Text style={{color: '#64748B'}}>Rien de prévu pour le moment.</Text>
          ) : (
            upcomingEvents.map((event) => {
              const myStatus = event.presences ? event.presences[auth.currentUser!.uid] : null;
              return (
                <View key={event.id} style={styles.eventCard}>
                  <View style={styles.eventInfo}>
                    <Text style={styles.eventAsso}>{event.assoNom}</Text>
                    <Text style={styles.eventDate}>{event.date} - {event.heure}</Text>
                    <Text style={styles.eventLocText}>📍 {event.lieu}</Text>
                  </View>
                  <View style={styles.rsvpContainer}>
                    <TouchableOpacity style={[styles.rsvpBtn, myStatus === 'present' && styles.rsvpPresent]} onPress={() => handleRSVP(event.id, 'present')}>
                      <Ionicons name="checkmark" size={20} color={myStatus === 'present' ? "white" : "#94A3B8"} />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.rsvpBtn, myStatus === 'absent' && styles.rsvpAbsent]} onPress={() => handleRSVP(event.id, 'absent')}>
                      <Ionicons name="close" size={20} color={myStatus === 'absent' ? "white" : "#94A3B8"} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      <Modal visible={showMembersModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Équipe - {currentAssoName}</Text>
              <TouchableOpacity onPress={() => setShowMembersModal(false)}>
                <Ionicons name="close-circle" size={30} color="#F87171" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={selectedAssoMembers}
              keyExtractor={(item, index) => index.toString()}
              renderItem={({ item }) => (
                <View style={styles.memberItem}>
                  <View style={styles.memberAvatar}>
                    <Text style={{color:'white', fontWeight:'bold'}}>{item.prenom?.[0]}{item.nom?.[0]}</Text>
                  </View>
                  <View>
                    <Text style={styles.memberName}>{item.prenom} {item.nom}</Text>
                    <Text style={styles.memberPromo}>Promo {item.promo || 'N/A'}</Text>
                  </View>
                </View>
              )}
            />
          </View>
        </View>
      </Modal>

      <NavBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  centered: { flex: 1, backgroundColor: '#0B1120', justifyContent: 'center' },
  scrollContent: { padding: 20, paddingBottom: 100 },
  header: { marginBottom: 20, marginTop: 10 },
  welcome: { fontSize: 28, fontWeight: 'bold', color: 'white' },
  section: { marginBottom: 30 },
  sectionTitle: { color: 'white', fontSize: 20, fontWeight: 'bold', marginBottom: 15 },
  newsContainer: { marginBottom: 25 },
  newsCard: { backgroundColor: '#F59E0B20', padding: 15, borderRadius: 15, marginRight: 15, width: 250, borderWidth: 1, borderColor: '#F59E0B50' },
  newsAsso: { color: '#F59E0B', fontWeight: 'bold', fontSize: 12, marginBottom: 5, textTransform: 'uppercase' },
  newsText: { color: 'white', fontSize: 14, lineHeight: 20 },
  assoList: { flexDirection: 'row' },
  assoCard: { backgroundColor: '#1E293B', padding: 20, borderRadius: 20, marginRight: 15, width: 150, alignItems: 'center', borderWidth: 1, borderColor: '#334155' },
  assoIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#00C9A7', justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  assoName: { color: 'white', fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  assoActions: { flexDirection: 'row', gap: 10 },
  actionBtn: { backgroundColor: '#334155', padding: 10, borderRadius: 10 },
  eventCard: { flexDirection: 'row', backgroundColor: '#1E293B', padding: 15, borderRadius: 15, marginBottom: 10, alignItems: 'center', borderWidth: 1, borderColor: '#334155' },
  eventInfo: { flex: 1 },
  eventAsso: { color: '#00C9A7', fontWeight: 'bold', fontSize: 16 },
  eventDate: { color: 'white', marginTop: 4 },
  eventLocText: { color: '#94A3B8', fontSize: 12, marginTop: 4 },
  rsvpContainer: { flexDirection: 'row', gap: 8 },
  rsvpBtn: { padding: 10, borderRadius: 10, backgroundColor: '#0B1120', borderWidth: 1, borderColor: '#334155' },
  rsvpPresent: { backgroundColor: '#00C9A7', borderColor: '#00C9A7' },
  rsvpAbsent: { backgroundColor: '#F87171', borderColor: '#F87171' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1E293B', borderTopLeftRadius: 30, borderTopRightRadius: 30, height: '70%', padding: 25 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  memberItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, backgroundColor: '#0B1120', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#334155' },
  memberAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#3B82F6', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  memberName: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  memberPromo: { color: '#94A3B8', fontSize: 12, marginTop: 2 }
});
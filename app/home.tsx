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
  
  // NOUVEAU : On ajoute l'état pour les 5 derniers résultats sur l'accueil
  const [pastEvents, setPastEvents] = useState<any[]>([]); 
  
  const [news, setNews] = useState<any[]>([]);

  // Modal Équipe & Stats (Ton code conservé intact !)
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [currentAsso, setCurrentAsso] = useState<any>(null);
  const [modalTab, setModalTab] = useState<'membres' | 'stats'>('membres');
  const [selectedAssoMembers, setSelectedAssoMembers] = useState<any[]>([]);
  const [assoHistory, setAssoHistory] = useState<any[]>([]);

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
            const allEvts = eventSnaps.docs.map(d => ({ id: d.id, ...d.data() }));
            
            // On sépare les événements joués et non joués
            setUpcomingEvents(allEvts.filter((e: any) => e.status !== 'joue'));
            setPastEvents(allEvts.filter((e: any) => e.status === 'joue').slice(0, 5));
          });
        } else {
          setMyAssos([]); setUpcomingEvents([]); setPastEvents([]);
        }
      } else {
        setUserData({ prenom: 'Étudiant' }); setMyAssos([]); setUpcomingEvents([]); setPastEvents([]);
      }
      setLoading(false);
    });

    return () => { unsubUser(); unsubNews(); };
  }, [auth.currentUser]);

  const handleRSVP = async (eventId: string, status: 'present' | 'absent') => {
    try { await updateDoc(doc(db, "events", eventId), { [`presences.${auth.currentUser!.uid}`]: status }); } 
    catch (e) { console.log("Erreur RSVP", e); }
  };

  const openClubSheet = async (asso: any) => {
    setCurrentAsso(asso);
    setModalTab('membres');
    
    // 1. Récupérer les membres
    const qUsers = query(collection(db, "users"), where("associations", "array-contains", asso.id));
    const snapUsers = await getDocs(qUsers);
    const membersData = snapUsers.docs.map(d => ({ id: d.id, ...d.data() }));
    setSelectedAssoMembers(membersData);

    // 2. Récupérer l'historique des matchs joués pour ce club
    const qEvents = query(collection(db, "events"), where("assoId", "==", asso.id), where("status", "==", "joue"));
    const snapEvents = await getDocs(qEvents);
    setAssoHistory(snapEvents.docs.map(d => ({ id: d.id, ...d.data() })));

    setShowMembersModal(true);
  };

  // --- Calcul automatique des stats du club (Dans ta modal) ---
  const totalMatchs = assoHistory.length;
  // (J'ai légèrement adapté les victoires pour utiliser les points gagnés saisis par l'admin)
  const totalPoints = assoHistory.reduce((sum, match) => sum + (match.pointsGagnes || 0), 0);
  const nbVictoires = assoHistory.filter(e => (e.pointsGagnes || 0) >= 3).length; // Considère 3 pts = Victoire
  const nbDefaites = totalMatchs - nbVictoires; 

  if (loading) return <View style={styles.centered}><ActivityIndicator color="#00C9A7" size="large" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.welcome}>Bienvenue {userData?.prenom}</Text>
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
                    <TouchableOpacity style={styles.actionBtn} onPress={() => openClubSheet(asso)}>
                      <Ionicons name="stats-chart" size={16} color="white" />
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

        {/* NOUVEAU : RÉSULTATS GLOBAUX SUR L'ACCUEIL */}
        {pastEvents.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Derniers résultats</Text>
            {pastEvents.map((event) => (
              <View key={event.id} style={styles.resultCard}>
                <View style={styles.resultInfo}>
                  <Text style={styles.eventAsso}>{event.assoNom}</Text>
                  <Text style={styles.eventDate}>{event.date}</Text>
                  <Text style={styles.eventLocText}>{event.lieu}</Text>
                </View>
                <View style={styles.scoreBox}>
                  <Text style={styles.scoreText}>{event.score}</Text>
                  <Text style={styles.pointsText}>+{event.pointsGagnes || 0} pts</Text>
                </View>
              </View>
            ))}
          </View>
        )}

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

      {/* TA MODAL FICHE CLUB (Membres + Stats) */}
      <Modal visible={showMembersModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{currentAsso?.nom}</Text>
              <TouchableOpacity onPress={() => setShowMembersModal(false)}>
                <Ionicons name="close-circle" size={30} color="#F87171" />
              </TouchableOpacity>
            </View>

            <View style={styles.tabContainer}>
              <TouchableOpacity style={[styles.tabBtn, modalTab === 'membres' && styles.tabBtnActive]} onPress={() => setModalTab('membres')}>
                <Text style={[styles.tabText, modalTab === 'membres' && styles.tabTextActive]}>L'Équipe</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.tabBtn, modalTab === 'stats' && styles.tabBtnActive]} onPress={() => setModalTab('stats')}>
                <Text style={[styles.tabText, modalTab === 'stats' && styles.tabTextActive]}>Stats & Historique</Text>
              </TouchableOpacity>
            </View>

            {modalTab === 'membres' ? (
              <FlatList
                data={selectedAssoMembers}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <View style={styles.memberItem}>
                    <View style={styles.memberAvatar}><Text style={{color:'white', fontWeight:'bold'}}>{item.prenom?.[0]}{item.nom?.[0]}</Text></View>
                    <View>
                      <Text style={styles.memberName}>{item.prenom} {item.nom}</Text>
                      <Text style={styles.memberPromo}>Promo {item.promo || 'N/A'}</Text>
                    </View>
                  </View>
                )}
              />
            ) : (
              <ScrollView>
                <View style={styles.statsBlock}>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNum, {color: '#3B82F6'}]}>{totalMatchs}</Text>
                    <Text style={styles.statLabel}>Matchs</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNum, {color: '#00C9A7'}]}>{totalPoints}</Text>
                    <Text style={styles.statLabel}>Pts Gagnés</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNum, {color: '#F87171'}]}>{nbDefaites}</Text>
                    <Text style={styles.statLabel}>Perdus</Text>
                  </View>
                </View>

                <Text style={styles.historyTitle}>Historique des rencontres</Text>
                {assoHistory.length === 0 ? (
                  <Text style={{color: '#64748B', fontStyle: 'italic'}}>Aucun match joué pour le moment.</Text>
                ) : (
                  assoHistory.map(match => {
                    const presentsIds = match.presences ? Object.keys(match.presences).filter(id => match.presences[id] === 'present') : [];
                    const presentsNames = selectedAssoMembers.filter(m => presentsIds.includes(m.id)).map(m => m.prenom);

                    return (
                      <View key={match.id} style={styles.historyCard}>
                        <View style={{flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10}}>
                          <Text style={{color: 'white', fontWeight: 'bold'}}>{match.date}</Text>
                          <Text style={[styles.historyScore, 
                            (match.pointsGagnes || 0) >= 3 ? {color: '#00C9A7'} : 
                            (match.pointsGagnes === 0) ? {color: '#F87171'} : {color: '#F59E0B'}
                          ]}>{match.score || "Joué"}</Text>
                        </View>
                        
                        <View style={styles.historyPresentsBlock}>
                          <Text style={{color: '#94A3B8', fontSize: 12, marginBottom: 5}}>Présents ({presentsNames.length}) :</Text>
                          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 5}}>
                            {presentsNames.map((name, i) => (
                              <View key={i} style={styles.presentBadge}><Text style={{color: '#00C9A7', fontSize: 10}}>{name}</Text></View>
                            ))}
                            {presentsNames.length === 0 && <Text style={{color: '#64748B', fontSize: 10}}>Aucun joueur listé.</Text>}
                          </View>
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            )}
            
          </View>
        </View>
      </Modal>

      <NavBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120', width: '100%' },
  centered: { flex: 1, backgroundColor: '#0B1120', justifyContent: 'center' },
  scrollContent: { padding: 20, paddingBottom: 100 },
  header: { marginBottom: 30, marginTop: 20 },
  welcome: { fontSize: 30, fontWeight: 'bold', color: 'white' },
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
  
  // Style ajouté pour la nouvelle section Derniers résultats
  resultCard: { flexDirection: 'row', backgroundColor: '#1E293B', padding: 15, borderRadius: 15, marginBottom: 10, alignItems: 'center', borderLeftWidth: 4, borderLeftColor: '#F59E0B' },
  resultInfo: { flex: 1 },
  scoreBox: { backgroundColor: '#F59E0B20', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#F59E0B50' },
  scoreText: { color: '#F59E0B', fontSize: 18, fontWeight: 'bold' },
  pointsText: { color: '#94A3B8', fontSize: 10, marginTop: 4 },

  rsvpContainer: { flexDirection: 'row', gap: 8 },
  rsvpBtn: { padding: 10, borderRadius: 10, backgroundColor: '#0B1120', borderWidth: 1, borderColor: '#334155' },
  rsvpPresent: { backgroundColor: '#00C9A7', borderColor: '#00C9A7' },
  rsvpAbsent: { backgroundColor: '#F87171', borderColor: '#F87171' },
  
  // MODAL STYLES (Conservés tels quels)
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1E293B', borderTopLeftRadius: 30, borderTopRightRadius: 30, height: '85%', padding: 25 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  modalTitle: { color: 'white', fontSize: 24, fontWeight: 'bold' },
  tabContainer: { flexDirection: 'row', backgroundColor: '#0B1120', borderRadius: 12, padding: 5, marginBottom: 20 },
  tabBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  tabBtnActive: { backgroundColor: '#334155' },
  tabText: { color: '#64748B', fontWeight: 'bold' },
  tabTextActive: { color: 'white' },
  memberItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, backgroundColor: '#0B1120', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#334155' },
  memberAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#3B82F6', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  memberName: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  memberPromo: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  statsBlock: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25, backgroundColor: '#0B1120', padding: 20, borderRadius: 15, borderWidth: 1, borderColor: '#334155' },
  statBox: { alignItems: 'center' },
  statNum: { fontSize: 28, fontWeight: 'bold' },
  statLabel: { color: '#94A3B8', fontSize: 12, marginTop: 5, textTransform: 'uppercase' },
  historyTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  historyCard: { backgroundColor: '#0B1120', padding: 15, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#334155' },
  historyScore: { fontSize: 18, fontWeight: 'bold' },
  historyPresentsBlock: { borderTopWidth: 1, borderTopColor: '#1E293B', paddingTop: 10 },
  presentBadge: { backgroundColor: '#00C9A720', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: '#00C9A7' }
});
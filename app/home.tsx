import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import NavBar from "../components/NavBar";
import { auth, db } from "../firebase/firebaseConfig";

const ASSO_LOGO_VOLLEY = require("../assets/images/Logo_Volley.png");
const ASSO_LOGO_FOOT = require("../assets/images/Logo_Foot.png");
const ASSO_LOGO_BASKET = require("../assets/images/Logo_Basket.png");
const ASSO_LOGO_RUN = require("../assets/images/Logo_Run.png");

export default function HomeScreen() {
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState<any>(null);
  const [myAssos, setMyAssos] = useState<any[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [pastEvents, setPastEvents] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);

  // Affichage conditionnel des listes
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [visiblePastCount, setVisiblePastCount] = useState(3); // NOUVEAU : On gère les résultats 3 par 3

  const [showMembersModal, setShowMembersModal] = useState(false);
  const [currentAsso, setCurrentAsso] = useState<any>(null);
  const [modalTab, setModalTab] = useState<"membres" | "stats">("membres");
  const [selectedAssoMembers, setSelectedAssoMembers] = useState<any[]>([]);
  const [assoHistory, setAssoHistory] = useState<any[]>([]);

  const normalizeText = (text: string = "") => {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\s_-]/g, "");
  };

  const getAssoLogo = (assoName?: string, assoId?: string) => {
    const value = normalizeText(`${assoName || ""} ${assoId || ""}`);

    if (value.includes("run")) return ASSO_LOGO_RUN;
    if (
      value.includes("foot") ||
      value.includes("fc") ||
      value.includes("football")
    ) {
      return ASSO_LOGO_FOOT;
    }
    if (value.includes("basket")) return ASSO_LOGO_BASKET;
    if (value.includes("volley") || value.includes("volleyball")) {
      return ASSO_LOGO_VOLLEY;
    }

    return ASSO_LOGO_VOLLEY;
  };

  const getEventTypeText = (event: any) => {
    if (event.titre) return event.titre;
    if (event.type) {
      return (
        String(event.type).charAt(0).toUpperCase() + String(event.type).slice(1)
      );
    }
    return "Événement";
  };

  const formatHour = (hour: string) => {
    if (!hour) return "";
    return String(hour).replace(":", "h");
  };

  const isVictory = (event: any) => {
    return (event.pointsGagnes || 0) >= 3;
  };

  const getResultColor = (event: any) => {
    return isVictory(event) ? "#00C9A7" : "#F87171";
  };

  const getResultBackgroundColor = (event: any) => {
    return isVictory(event) ? "#00C9A720" : "#F8717120";
  };

  const getResultBorderColor = (event: any) => {
    return isVictory(event) ? "#00C9A750" : "#F8717150";
  };

  // Outil pour transformer une date texte (ex: 24/05/2026) en vraie Date manipulable pour le tri
  const parseEventDate = (dateStr: string, heureStr: string) => {
    if (!dateStr) return new Date(9999, 11, 31).getTime();
    const parts = dateStr.split("/");
    if (parts.length !== 3) return new Date(9999, 11, 31).getTime();

    let h = 0,
      m = 0;
    if (heureStr) {
      const hParts = heureStr.includes(":")
        ? heureStr.split(":")
        : heureStr.split("h");
      h = parseInt(hParts[0], 10) || 0;
      m = parseInt(hParts[1], 10) || 0;
    }
    return new Date(
      parseInt(parts[2], 10),
      parseInt(parts[1], 10) - 1,
      parseInt(parts[0], 10),
      h,
      m,
    ).getTime();
  };

  useEffect(() => {
    if (!auth.currentUser) return;

    const newsQ = query(
      collection(db, "news"),
      orderBy("createdAt", "desc"),
      limit(3),
    );
    const unsubNews = onSnapshot(newsQ, (snap) => {
      setNews(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const unsubUser = onSnapshot(
      doc(db, "users", auth.currentUser.uid),
      async (userSnap) => {
        if (userSnap.exists()) {
          const data = userSnap.data();
          setUserData(data);
          const assoIds = data.associations || [];

          if (assoIds.length > 0) {
            const assosQuery = query(
              collection(db, "associations"),
              where("__name__", "in", assoIds),
            );
            const assoSnaps = await getDocs(assosQuery);
            setMyAssos(assoSnaps.docs.map((d) => ({ id: d.id, ...d.data() })));

            const eventsQuery = query(
              collection(db, "events"),
              where("assoId", "in", assoIds),
            );
            onSnapshot(eventsQuery, (eventSnaps) => {
              const allEvts = eventSnaps.docs.map((d) => ({
                id: d.id,
                ...d.data(),
              }));

              // TRI CHRONOLOGIQUE : Prochains événements
              const upcoming = allEvts.filter((e: any) => e.status !== "joue");
              upcoming.sort(
                (a: any, b: any) =>
                  parseEventDate(a.date, a.heure) -
                  parseEventDate(b.date, b.heure),
              );
              setUpcomingEvents(upcoming);

              // TRI ANTI-CHRONOLOGIQUE : Derniers résultats (On récupère TOUS les matchs)
              const past = allEvts.filter((e: any) => e.status === "joue");
              past.sort(
                (a: any, b: any) =>
                  parseEventDate(b.date, b.heure) -
                  parseEventDate(a.date, a.heure),
              );
              setPastEvents(past);
            });
          } else {
            setMyAssos([]);
            setUpcomingEvents([]);
            setPastEvents([]);
          }
        } else {
          setUserData({ prenom: "Étudiant" });
          setMyAssos([]);
          setUpcomingEvents([]);
          setPastEvents([]);
        }
        setLoading(false);
      },
    );

    return () => {
      unsubUser();
      unsubNews();
    };
  }, [auth.currentUser]);

  const handleRSVP = async (eventId: string, status: "present" | "absent") => {
    try {
      await updateDoc(doc(db, "events", eventId), {
        [`presences.${auth.currentUser!.uid}`]: status,
      });
    } catch (e) {
      console.log("Erreur RSVP", e);
    }
  };

  const openClubSheet = async (asso: any) => {
    setCurrentAsso(asso);
    setModalTab("membres");

    const qUsers = query(
      collection(db, "users"),
      where("associations", "array-contains", asso.id),
    );
    const snapUsers = await getDocs(qUsers);
    const membersData = snapUsers.docs.map((d) => ({ id: d.id, ...d.data() }));
    setSelectedAssoMembers(membersData);

    const qEvents = query(
      collection(db, "events"),
      where("assoId", "==", asso.id),
      where("status", "==", "joue"),
    );
    const snapEvents = await getDocs(qEvents);

    const historyData = snapEvents.docs.map((d) => ({ id: d.id, ...d.data() }));
    historyData.sort(
      (a: any, b: any) =>
        parseEventDate(b.date, b.heure) - parseEventDate(a.date, a.heure),
    );
    setAssoHistory(historyData);

    setShowMembersModal(true);
  };

  const totalMatchs = assoHistory.length;
  const totalPoints = assoHistory.reduce(
    (sum, match) => sum + (match.pointsGagnes || 0),
    0,
  );
  const nbVictoires = assoHistory.filter(
    (e) => (e.pointsGagnes || 0) >= 3,
  ).length;
  const nbDefaites = totalMatchs - nbVictoires;

  const displayedUpcoming = showAllUpcoming
    ? upcomingEvents
    : upcomingEvents.slice(0, 3);
  const displayedPast = pastEvents.slice(0, visiblePastCount); // NOUVEAU : Application de la limite 3 par 3

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#00C9A7" size="large" />
      </View>
    );
  }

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
              {news.map((n) => (
                <View key={n.id} style={styles.newsCard}>
                  <Image
                    source={getAssoLogo(n.assoNom, n.assoId)}
                    style={styles.newsLogoLarge}
                    resizeMode="contain"
                  />
                  <View style={styles.newsContent}>
                    <Text style={styles.newsAsso}>{n.assoNom}</Text>
                    <Text style={styles.newsText}>{n.message}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mes Clubs</Text>
          {myAssos.length === 0 ? (
            <Text style={{ color: "#64748B" }}>
              Tu n'es dans aucun club pour le moment.
            </Text>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.assoList}
            >
              {myAssos.map((asso) => (
                <View key={asso.id} style={styles.assoCard}>
                  <Image
                    source={getAssoLogo(asso.nom, asso.id)}
                    style={styles.assoLogo}
                    resizeMode="contain"
                  />
                  <Text style={styles.assoName}>{asso.nom}</Text>
                  <View style={styles.assoActions}>
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: "#8B5CF6" }]}
                      onPress={() => openClubSheet(asso)}
                    >
                      <Ionicons name="stats-chart" size={16} color="white" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: "#3B82F6" }]}
                      onPress={() =>
                        router.push({
                          pathname: "/chat",
                          params: { assoId: asso.id, assoNom: asso.nom },
                        })
                      }
                    >
                      <Ionicons name="chatbubbles" size={16} color="white" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        {/* RÉSULTATS : NOUVELLE LOGIQUE 3 PAR 3 */}
        {pastEvents.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Derniers résultats</Text>

            {displayedPast.map((event) => {
              const resultColor = getResultColor(event);
              return (
                <View
                  key={event.id}
                  style={[styles.resultCard, { borderLeftColor: resultColor }]}
                >
                  <Image
                    source={getAssoLogo(event.assoNom, event.assoId)}
                    style={styles.rowLogo}
                    resizeMode="contain"
                  />
                  <View style={styles.resultInfo}>
                    <Text style={styles.eventAsso}>{event.assoNom}</Text>
                    <Text style={styles.eventTypeText}>
                      {getEventTypeText(event)}
                    </Text>
                    <Text style={styles.eventDate}>{event.date}</Text>
                    <Text style={styles.eventLocText}>{event.lieu}</Text>
                  </View>
                  <View
                    style={[
                      styles.scoreBox,
                      {
                        backgroundColor: getResultBackgroundColor(event),
                        borderColor: getResultBorderColor(event),
                      },
                    ]}
                  >
                    <Text style={[styles.scoreText, { color: resultColor }]}>
                      {event.score}
                    </Text>
                    <Text style={styles.pointsText}>
                      +{event.pointsGagnes || 0} pts
                    </Text>
                  </View>
                </View>
              );
            })}

            {/* Boutons d'extension/réduction pour les résultats */}
            {pastEvents.length > 3 && (
              <View style={{ flexDirection: "column", gap: 10, marginTop: 5 }}>
                {visiblePastCount < pastEvents.length && (
                  <TouchableOpacity
                    style={styles.seeMoreBtn}
                    onPress={() => setVisiblePastCount((prev) => prev + 3)}
                  >
                    <Text style={styles.seeMoreText}>
                      Voir plus de résultats (+3)
                    </Text>
                  </TouchableOpacity>
                )}
                {visiblePastCount > 3 && (
                  <TouchableOpacity
                    style={[
                      styles.seeMoreBtn,
                      {
                        borderColor: "#F8717130",
                        backgroundColor: "#F8717110",
                      },
                    ]}
                    onPress={() => setVisiblePastCount(3)}
                  >
                    <Text style={[styles.seeMoreText, { color: "#F87171" }]}>
                      Voir moins
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Prochains rendez-vous</Text>
          {upcomingEvents.length === 0 ? (
            <Text style={{ color: "#64748B" }}>
              Rien de prévu pour le moment.
            </Text>
          ) : (
            <>
              {displayedUpcoming.map((event) => {
                const userId = auth.currentUser!.uid;
                const myStatus = event.presences
                  ? event.presences[userId]
                  : null;
                const isConvoque =
                  event.joueursIds?.includes(userId) ||
                  event.convoques?.includes(userId);

                return (
                  <View key={event.id} style={styles.eventCard}>
                    <Image
                      source={getAssoLogo(event.assoNom, event.assoId)}
                      style={styles.rowLogo}
                      resizeMode="contain"
                    />
                    <View style={styles.eventInfo}>
                      <Text style={styles.eventAsso}>{event.assoNom}</Text>
                      <Text style={styles.eventTypeText}>
                        {getEventTypeText(event)}
                      </Text>
                      <Text style={styles.eventDate}>
                        {event.date} - {formatHour(event.heure)}
                      </Text>
                      <Text style={styles.eventLocText}>📍 {event.lieu}</Text>
                    </View>
                    {isConvoque ? (
                      <View style={styles.rsvpContainer}>
                        <TouchableOpacity
                          style={[
                            styles.rsvpBtn,
                            myStatus === "present" && styles.rsvpPresent,
                          ]}
                          onPress={() => handleRSVP(event.id, "present")}
                        >
                          <Ionicons
                            name="checkmark"
                            size={20}
                            color={myStatus === "present" ? "white" : "#94A3B8"}
                          />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.rsvpBtn,
                            myStatus === "absent" && styles.rsvpAbsent,
                          ]}
                          onPress={() => handleRSVP(event.id, "absent")}
                        >
                          <Ionicons
                            name="close"
                            size={20}
                            color={myStatus === "absent" ? "white" : "#94A3B8"}
                          />
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <View style={{ justifyContent: "center" }}>
                        <Text
                          style={{
                            color: "#64748B",
                            fontSize: 12,
                            fontStyle: "italic",
                          }}
                        >
                          Non convoqué(e)
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}

              {upcomingEvents.length > 3 && (
                <TouchableOpacity
                  style={styles.seeMoreBtn}
                  onPress={() => setShowAllUpcoming(!showAllUpcoming)}
                >
                  <Text style={styles.seeMoreText}>
                    {showAllUpcoming
                      ? "Voir moins d'événements"
                      : `Voir plus d'événements (${upcomingEvents.length - 3})`}
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={showMembersModal}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Image
                  source={getAssoLogo(currentAsso?.nom, currentAsso?.id)}
                  style={styles.modalLogo}
                  resizeMode="contain"
                />
                <Text style={styles.modalTitle}>{currentAsso?.nom}</Text>
              </View>
              <TouchableOpacity onPress={() => setShowMembersModal(false)}>
                <Ionicons name="close-circle" size={30} color="#F87171" />
              </TouchableOpacity>
            </View>

            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  modalTab === "membres" && styles.tabBtnActive,
                ]}
                onPress={() => setModalTab("membres")}
              >
                <Text
                  style={[
                    styles.tabText,
                    modalTab === "membres" && styles.tabTextActive,
                  ]}
                >
                  L'Équipe
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  modalTab === "stats" && styles.tabBtnActive,
                ]}
                onPress={() => setModalTab("stats")}
              >
                <Text
                  style={[
                    styles.tabText,
                    modalTab === "stats" && styles.tabTextActive,
                  ]}
                >
                  Stats & Historique
                </Text>
              </TouchableOpacity>
            </View>

            {modalTab === "membres" ? (
              <FlatList
                data={selectedAssoMembers}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <View style={styles.memberItem}>
                    <View style={styles.memberAvatar}>
                      <Text style={{ color: "white", fontWeight: "bold" }}>
                        {item.prenom?.[0]}
                        {item.nom?.[0]}
                      </Text>
                    </View>
                    <View>
                      <Text style={styles.memberName}>
                        {item.prenom} {item.nom}
                      </Text>
                      <Text style={styles.memberPromo}>
                        Promo {item.promo || "N/A"}
                      </Text>
                    </View>
                  </View>
                )}
              />
            ) : (
              <ScrollView>
                <View style={styles.statsBlock}>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNum, { color: "#3B82F6" }]}>
                      {totalMatchs}
                    </Text>
                    <Text style={styles.statLabel}>Matchs</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNum, { color: "#00C9A7" }]}>
                      {totalPoints}
                    </Text>
                    <Text style={styles.statLabel}>Pts Gagnés</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNum, { color: "#F87171" }]}>
                      {nbDefaites}
                    </Text>
                    <Text style={styles.statLabel}>Perdus</Text>
                  </View>
                </View>

                <Text style={styles.historyTitle}>
                  Historique des rencontres
                </Text>
                {assoHistory.length === 0 ? (
                  <Text style={{ color: "#64748B", fontStyle: "italic" }}>
                    Aucun match joué pour le moment.
                  </Text>
                ) : (
                  assoHistory.map((match) => {
                    const presentsIds = match.presences
                      ? Object.keys(match.presences).filter(
                          (id) => match.presences[id] === "present",
                        )
                      : [];
                    const presentsNames = selectedAssoMembers
                      .filter((m) => presentsIds.includes(m.id))
                      .map((m) => m.prenom);

                    return (
                      <View key={match.id} style={styles.historyCard}>
                        <View
                          style={{
                            flexDirection: "row",
                            justifyContent: "space-between",
                            marginBottom: 10,
                          }}
                        >
                          <Text style={{ color: "white", fontWeight: "bold" }}>
                            {match.date}
                          </Text>
                          <Text
                            style={[
                              styles.historyScore,
                              (match.pointsGagnes || 0) >= 3
                                ? { color: "#00C9A7" }
                                : match.pointsGagnes === 0
                                  ? { color: "#F87171" }
                                  : { color: "#F59E0B" },
                            ]}
                          >
                            {match.score || "Joué"}
                          </Text>
                        </View>
                        <View style={styles.historyPresentsBlock}>
                          <Text
                            style={{
                              color: "#94A3B8",
                              fontSize: 12,
                              marginBottom: 5,
                            }}
                          >
                            Présents ({presentsNames.length}) :
                          </Text>
                          <View
                            style={{
                              flexDirection: "row",
                              flexWrap: "wrap",
                              gap: 5,
                            }}
                          >
                            {presentsNames.map((name, i) => (
                              <View key={i} style={styles.presentBadge}>
                                <Text
                                  style={{ color: "#00C9A7", fontSize: 10 }}
                                >
                                  {name}
                                </Text>
                              </View>
                            ))}
                            {presentsNames.length === 0 && (
                              <Text style={{ color: "#64748B", fontSize: 10 }}>
                                Aucun joueur listé.
                              </Text>
                            )}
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
  container: { flex: 1, backgroundColor: "#0B1120", width: "100%" },
  centered: { flex: 1, backgroundColor: "#0B1120", justifyContent: "center" },
  scrollContent: { padding: 20, paddingBottom: 100 },
  header: { marginBottom: 30, marginTop: 20 },
  welcome: { fontSize: 30, fontWeight: "bold", color: "white" },
  section: { marginBottom: 30 },
  sectionTitle: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 15,
  },
  newsContainer: { marginBottom: 25 },
  newsCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F59E0B20",
    padding: 15,
    borderRadius: 15,
    marginRight: 15,
    width: 300,
    minHeight: 95,
    borderWidth: 1,
    borderColor: "#F59E0B50",
  },
  newsLogoLarge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginRight: 12,
    backgroundColor: "#0B1120",
    borderWidth: 1,
    borderColor: "#F59E0B50",
  },
  newsContent: { flex: 1 },
  newsAsso: {
    color: "#F59E0B",
    fontWeight: "bold",
    fontSize: 12,
    marginBottom: 5,
    textTransform: "uppercase",
  },
  newsText: { color: "white", fontSize: 14, lineHeight: 20 },
  assoList: { flexDirection: "row" },
  assoCard: {
    backgroundColor: "#1E293B",
    padding: 20,
    borderRadius: 20,
    marginRight: 15,
    width: 170,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  assoLogo: { width: 64, height: 64, borderRadius: 32, marginBottom: 12 },
  assoName: {
    color: "#F59E0B",
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 10,
  },
  assoActions: { flexDirection: "row", gap: 10 },
  actionBtn: { backgroundColor: "#334155", padding: 10, borderRadius: 10 },
  eventCard: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
    padding: 15,
    borderRadius: 15,
    marginBottom: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  eventInfo: { flex: 1 },
  eventAsso: { color: "#F59E0B", fontWeight: "bold", fontSize: 16 },
  eventTypeText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 3,
  },
  eventDate: { color: "white", marginTop: 4 },
  eventLocText: { color: "#94A3B8", fontSize: 12, marginTop: 4 },
  rowLogo: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginRight: 12,
    backgroundColor: "#0B1120",
    borderWidth: 1,
    borderColor: "#334155",
  },
  resultCard: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
    padding: 15,
    borderRadius: 15,
    marginBottom: 10,
    alignItems: "center",
    borderLeftWidth: 4,
  },
  resultInfo: { flex: 1 },
  scoreBox: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
  },
  scoreText: { fontSize: 18, fontWeight: "bold" },
  pointsText: { color: "#94A3B8", fontSize: 10, marginTop: 4 },
  rsvpContainer: { flexDirection: "row", gap: 8 },
  rsvpBtn: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: "#0B1120",
    borderWidth: 1,
    borderColor: "#334155",
  },
  rsvpPresent: { backgroundColor: "#00C9A7", borderColor: "#00C9A7" },
  rsvpAbsent: { backgroundColor: "#F87171", borderColor: "#F87171" },

  seeMoreBtn: {
    alignItems: "center",
    paddingVertical: 12,
    backgroundColor: "#1E293B",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  seeMoreText: { color: "#3B82F6", fontWeight: "bold", fontSize: 14 },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#1E293B",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    height: "85%",
    padding: 25,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  modalTitleRow: { flexDirection: "row", alignItems: "center", flex: 1 },
  modalLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
    backgroundColor: "#0B1120",
    borderWidth: 1,
    borderColor: "#00C9A7",
  },
  modalTitle: {
    color: "white",
    fontSize: 24,
    fontWeight: "bold",
    flexShrink: 1,
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#0B1120",
    borderRadius: 12,
    padding: 5,
    marginBottom: 20,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
  },
  tabBtnActive: { backgroundColor: "#334155" },
  tabText: { color: "#64748B", fontWeight: "bold" },
  tabTextActive: { color: "white" },
  memberItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    backgroundColor: "#0B1120",
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#3B82F6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  memberName: { color: "white", fontWeight: "bold", fontSize: 16 },
  memberPromo: { color: "#94A3B8", fontSize: 12, marginTop: 2 },
  statsBlock: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 25,
    backgroundColor: "#0B1120",
    padding: 20,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#334155",
  },
  statBox: { alignItems: "center" },
  statNum: { fontSize: 28, fontWeight: "bold" },
  statLabel: {
    color: "#94A3B8",
    fontSize: 12,
    marginTop: 5,
    textTransform: "uppercase",
  },
  historyTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },
  historyCard: {
    backgroundColor: "#0B1120",
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#334155",
  },
  historyScore: { fontSize: 18, fontWeight: "bold" },
  historyPresentsBlock: {
    borderTopWidth: 1,
    borderTopColor: "#1E293B",
    paddingTop: 10,
  },
  presentBadge: {
    backgroundColor: "#00C9A720",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#00C9A7",
  },
});

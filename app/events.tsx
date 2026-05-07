import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar, LocaleConfig } from "react-native-calendars";
import { SafeAreaView } from "react-native-safe-area-context";
import NavBar from "../components/NavBar";
import { auth, db } from "../firebase/firebaseConfig";

// Configuration du calendrier en français
LocaleConfig.locales["fr"] = {
  monthNames: [
    "Janvier",
    "Février",
    "Mars",
    "Avril",
    "Mai",
    "Juin",
    "Juillet",
    "Août",
    "Septembre",
    "Octobre",
    "Novembre",
    "Décembre",
  ],
  monthNamesShort: [
    "Janv.",
    "Févr.",
    "Mars",
    "Avril",
    "Mai",
    "Juin",
    "Juil.",
    "Août",
    "Sept.",
    "Oct.",
    "Nov.",
    "Déc.",
  ],
  dayNames: [
    "Dimanche",
    "Lundi",
    "Mardi",
    "Mercredi",
    "Jeudi",
    "Vendredi",
    "Samedi",
  ],
  dayNamesShort: ["Dim.", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam."],
  today: "Aujourd'hui",
};
LocaleConfig.defaultLocale = "fr";

const ASSO_LOGO_VOLLEY = require("../assets/images/Logo_Volley.png");
const ASSO_LOGO_FOOT = require("../assets/images/Logo_Foot.png");
const ASSO_LOGO_BASKET = require("../assets/images/Logo_Basket.png");
const ASSO_LOGO_RUN = require("../assets/images/Logo_Run.png");

export default function EventsScreen() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [adminAssoId, setAdminAssoId] = useState<string | null>(null);

  // États pour la nouvelle vue calendrier
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [selectedDate, setSelectedDate] = useState<string>("");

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

  const getDurationText = (event: any) => {
    return (
      event.duree || event.durée || event.duration || "Durée non renseignée"
    );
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
    if (!hour) return "Heure non renseignée";

    return String(hour).replace(":", "h");
  };

  // --- Fonctions pour le calendrier ---
  const formatToCalendarDate = (dateStr: string) => {
    if (!dateStr) return null;
    // Si le format est déjà YYYY-MM-DD
    if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) return dateStr;
    // Si le format est DD/MM/YYYY
    if (dateStr.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
      const [d, m, y] = dateStr.split("/");
      return `${y}-${m}-${d}`;
    }
    return null;
  };

  const getMarkedDates = () => {
    const marked: any = {};
    events.forEach((e) => {
      const calDate = formatToCalendarDate(e.date);
      if (calDate) {
        if (!marked[calDate]) marked[calDate] = { events: [] };
        marked[calDate].events.push(e);
      }
    });
    if (selectedDate) {
      if (!marked[selectedDate]) marked[selectedDate] = { events: [] };
      marked[selectedDate].selected = true;
    }
    return marked;
  };
  // --- Fin des fonctions calendrier ---

  useEffect(() => {
    if (!auth.currentUser) return;

    if (auth.currentUser.email === "admin@icam.fr") {
      setIsAdmin(true);
      setIsSuperAdmin(true);
    }

    const unsubUser = onSnapshot(
      doc(db, "users", auth.currentUser.uid),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          const role = data.role;

          const superAdminStatus =
            role === "super_admin" ||
            auth.currentUser?.email === "admin@icam.fr";

          setIsSuperAdmin(superAdminStatus);

          setIsAdmin(role === "admin" || superAdminStatus);
          setAdminAssoId(data.adminAssoId || null);
        }
      },
    );

    return unsubUser;
  }, [auth.currentUser]);

  useEffect(() => {
    const q = query(collection(db, "events"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setEvents(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const handleDelete = (id: string) => {
    Alert.alert(
      "Suppression",
      "Es-tu sûr de vouloir supprimer cet événement ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            await deleteDoc(doc(db, "events", id));
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Calendrier Sportif</Text>

        <View style={styles.headerActions}>
          <View style={styles.viewToggleContainer}>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                viewMode === "list" && styles.toggleBtnActive,
              ]}
              onPress={() => {
                setViewMode("list");
                setSelectedDate("");
              }}
            >
              <Ionicons
                name="list"
                size={16}
                color={viewMode === "list" ? "white" : "#64748B"}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                viewMode === "calendar" && styles.toggleBtnActive,
              ]}
              onPress={() => setViewMode("calendar")}
            >
              <Ionicons
                name="calendar"
                size={16}
                color={viewMode === "calendar" ? "white" : "#64748B"}
              />
            </TouchableOpacity>
          </View>

          {isAdmin && (
            <TouchableOpacity
              style={styles.createBtn}
              onPress={() => router.push("/create-event")}
            >
              <Ionicons name="add" size={20} color="white" />
              <Text style={styles.createBtnText}>Nouveau</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#00C9A7"
          style={{ marginTop: 50 }}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {viewMode === "calendar" && (
            <View style={styles.calendarWrapper}>
              <View style={styles.calendarContainer}>
                <Calendar
                  theme={{
                    backgroundColor: "#0B1120",
                    calendarBackground: "#0B1120",
                    textSectionTitleColor: "#94A3B8",
                    arrowColor: "#00C9A7",
                    monthTextColor: "#ffffff",
                    textMonthFontWeight: "bold",
                    textDayHeaderFontWeight: "500",
                  }}
                  markedDates={getMarkedDates()}
                  dayComponent={({ date, state, marking }: any) => {
                    const isSelected = marking?.selected;
                    const dayEvents = marking?.events || [];

                    return (
                      <TouchableOpacity
                        onPress={() => {
                          setSelectedDate(
                            date.dateString === selectedDate
                              ? ""
                              : date.dateString,
                          );
                        }}
                        style={styles.dayCell}
                      >
                        <View
                          style={[
                            styles.dayTextContainer,
                            isSelected && styles.dayTextContainerSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayText,
                              state === "disabled" && styles.dayTextDisabled,
                              state === "today" &&
                                !isSelected &&
                                styles.dayTextToday,
                              isSelected && styles.dayTextSelected,
                            ]}
                          >
                            {date.day}
                          </Text>
                        </View>

                        <View style={styles.pillsContainer}>
                          {dayEvents.slice(0, 2).map((ev: any, idx: number) => {
                            const isMatch =
                              ev.type?.toLowerCase().includes("match") ||
                              ev.titre?.toLowerCase().includes("match");

                            return (
                              <View
                                key={idx}
                                style={[
                                  styles.eventPill,
                                  isMatch
                                    ? styles.matchPill
                                    : styles.trainingPill,
                                ]}
                              >
                                <Text
                                  style={styles.eventPillText}
                                  numberOfLines={1}
                                >
                                  {ev.assoNom || ev.sport || "Asso"}
                                </Text>
                              </View>
                            );
                          })}
                          {dayEvents.length > 2 && (
                            <Text style={styles.morePillsText}>
                              +{dayEvents.length - 2}
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  }}
                />
              </View>
              <View style={styles.legendContainer}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendColor, styles.trainingPill]} />
                  <Text style={styles.legendText}>Entraînements</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendColor, styles.matchPill]} />
                  <Text style={styles.legendText}>Matchs</Text>
                </View>
              </View>
            </View>
          )}

          {(() => {
            const displayedEvents =
              viewMode === "list"
                ? events
                : selectedDate
                  ? events.filter(
                      (e) => formatToCalendarDate(e.date) === selectedDate,
                    )
                  : [];

            if (displayedEvents.length === 0) {
              return (
                <Text style={styles.emptyText}>
                  {viewMode === "calendar"
                    ? "Aucun événement pour ce jour."
                    : "Aucun événement programmé."}
                </Text>
              );
            }

            return displayedEvents.map((event) => (
              <View key={event.id} style={styles.eventCard}>
                <View style={styles.cardHeader}>
                  <Image
                    source={getAssoLogo(
                      event.assoNom || event.sport,
                      event.assoId,
                    )}
                    style={styles.assoLogo}
                    resizeMode="contain"
                  />

                  <View style={styles.headerTextContainer}>
                    <View style={styles.titleRow}>
                      <View style={styles.titleTextBlock}>
                        <Text style={styles.sportTitle}>
                          {event.assoNom || event.sport}
                        </Text>

                        <Text style={styles.eventTypeText}>
                          {getEventTypeText(event)}
                        </Text>
                      </View>

                      {(isSuperAdmin ||
                        (isAdmin && event.assoId === adminAssoId)) && (
                        <View style={styles.adminActions}>
                          <TouchableOpacity
                            style={styles.actionIcon}
                            onPress={() =>
                              router.push({
                                pathname: "/edit-event",
                                params: {
                                  id: event.id,
                                  date: event.date,
                                  heure: event.heure,
                                  duree: event.duree,
                                  lieu: event.lieu,
                                  assoNom: event.assoNom,
                                  titre: event.titre,
                                  type: event.type,
                                },
                              })
                            }
                          >
                            <Ionicons name="pencil" size={18} color="#3B82F6" />
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.actionIcon}
                            onPress={() => handleDelete(event.id)}
                          >
                            <Ionicons name="trash" size={18} color="#F87171" />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>

                    <View style={styles.detailsContainer}>
                      <View style={styles.detailRow}>
                        <Ionicons
                          name="calendar-outline"
                          size={18}
                          color="#94A3B8"
                        />
                        <Text style={styles.detailText}>{event.date}</Text>
                      </View>

                      <View style={styles.detailRow}>
                        <Ionicons
                          name="time-outline"
                          size={18}
                          color="#94A3B8"
                        />
                        <Text style={styles.detailText}>
                          {formatHour(event.heure)}
                        </Text>
                      </View>

                      <View style={styles.detailRow}>
                        <Ionicons
                          name="hourglass-outline"
                          size={18}
                          color="#94A3B8"
                        />
                        <Text style={styles.detailText}>
                          {getDurationText(event)}
                        </Text>
                      </View>

                      <View style={styles.detailRow}>
                        <Ionicons
                          name="location-outline"
                          size={18}
                          color="#94A3B8"
                        />
                        <Text style={styles.detailText}>{event.lieu}</Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.playersContainer}>
                  <Text style={styles.playersTitle}>
                    Présences des joueurs :
                  </Text>

                  <View style={styles.playersGrid}>
                    {event.joueursIds?.map((id: string, index: number) => {
                      const status = event.presences
                        ? event.presences[id]
                        : null;
                      const name = event.joueurs
                        ? event.joueurs[index]
                        : "Inconnu";

                      let bgColor = "#1E293B";
                      let textColor = "#94A3B8";
                      let borderColor = "#334155";

                      if (status === "present") {
                        bgColor = "#00C9A720";
                        textColor = "#00C9A7";
                        borderColor = "#00C9A7";
                      } else if (status === "absent") {
                        bgColor = "#F8717120";
                        textColor = "#F87171";
                        borderColor = "#F87171";
                      }

                      return (
                        <View
                          key={id}
                          style={[
                            styles.playerBadge,
                            {
                              backgroundColor: bgColor,
                              borderColor,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              color: textColor,
                              fontSize: 12,
                              fontWeight: "bold",
                            }}
                          >
                            {name}
                          </Text>
                        </View>
                      );
                    })}

                    {(!event.joueursIds || event.joueursIds.length === 0) && (
                      <Text style={{ color: "#64748B" }}>
                        Aucun joueur convoqué.
                      </Text>
                    )}
                  </View>
                </View>
              </View>
            ));
          })()}
        </ScrollView>
      )}

      <NavBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B1120",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: 20,
    flexWrap: "wrap",
  },

  pageTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "white",
    marginBottom: 15,
    width: "100%",
  },

  headerActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },

  viewToggleContainer: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
    borderRadius: 8,
    padding: 2,
    borderWidth: 1,
    borderColor: "#334155",
  },
  toggleBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  toggleBtnActive: { backgroundColor: "#3B82F6" },
  calendarWrapper: {
    marginBottom: 20,
  },
  calendarContainer: {
    borderRadius: 15,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#334155",
  },
  legendContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    marginTop: 10,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  legendText: {
    color: "#94A3B8",
    fontSize: 12,
  },
  dayCell: {
    alignItems: "center",
    minHeight: 54,
    width: "100%",
  },
  dayTextContainer: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  dayTextContainerSelected: {
    backgroundColor: "#3B82F6",
  },
  dayText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "500",
  },
  dayTextDisabled: {
    color: "#334155",
  },
  dayTextToday: {
    color: "#00C9A7",
    fontWeight: "bold",
  },
  dayTextSelected: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  pillsContainer: {
    width: "100%",
    marginTop: 2,
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 1,
  },
  eventPill: {
    borderRadius: 4,
    paddingHorizontal: 2,
    paddingVertical: 2,
    width: "100%",
    alignItems: "center",
  },
  matchPill: {
    backgroundColor: "#F87171",
  },
  trainingPill: {
    backgroundColor: "#00C9A7",
  },
  eventPillText: {
    color: "white",
    fontSize: 8,
    fontWeight: "bold",
  },
  morePillsText: {
    color: "#94A3B8",
    fontSize: 10,
    fontWeight: "bold",
  },

  createBtn: {
    flexDirection: "row",
    backgroundColor: "#3B82F6",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 20,
    alignItems: "center",
  },

  createBtnText: {
    color: "white",
    fontWeight: "bold",
    marginLeft: 4,
  },

  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },

  emptyText: {
    color: "#64748B",
    textAlign: "center",
    marginTop: 50,
    fontSize: 16,
  },

  eventCard: {
    backgroundColor: "#1E293B",
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#334155",
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  assoLogo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 14,
    marginTop: 1,
    backgroundColor: "#0B1120",
    borderWidth: 1,
    borderColor: "#334155",
  },

  headerTextContainer: {
    flex: 1,
  },

  titleRow: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  titleTextBlock: {
    flex: 1,
    marginRight: 10,
  },

  sportTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#F59E0B",
  },

  eventTypeText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 4,
  },

  adminActions: {
    flexDirection: "row",
    gap: 10,
  },

  actionIcon: {
    padding: 8,
    backgroundColor: "#0B1120",
    borderRadius: 10,
  },

  detailsContainer: {
    marginTop: 2,
  },

  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 7,
  },

  detailText: {
    color: "#cbd5e1",
    marginLeft: 10,
    fontSize: 16,
  },

  playersContainer: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: "#334155",
  },

  playersTitle: {
    color: "#94A3B8",
    fontSize: 12,
    textTransform: "uppercase",
    marginBottom: 5,
  },

  playersGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },

  playerBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
});

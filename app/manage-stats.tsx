import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
    collection,
    doc,
    onSnapshot,
    orderBy,
    query,
    updateDoc,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../constants/Colors";
import { auth, db, SUPER_ADMIN_EMAIL } from "../firebase/firebaseConfig";
import { Event, UserRole } from "../types";

export default function ManageStats() {
  const [events, setEvents] = useState<Event[]>([]);
  const [userRole, setUserRole] = useState<UserRole | null>(null);

  const [editingEvent, setEditingEvent] = useState<string | null>(null);
  const [scoreForm, setScoreForm] = useState("");
  const [resultForm, setResultForm] = useState<
    "victoire" | "nul" | "defaite" | null
  >(null);

  useEffect(() => {
    if (!auth.currentUser) return;

    // 1. Droits Admin
    const unsubUser = onSnapshot(
      doc(db, "users", auth.currentUser.uid),
      (snap) => {
        if (snap.exists()) setUserRole(snap.data() as UserRole);
      },
    );

    // 2. Récupérer tous les événements du plus récent au plus ancien
    const q = query(collection(db, "events"), orderBy("createdAt", "desc"));
    const unsubEvents = onSnapshot(q, (snapshot) => {
      setEvents(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Event));
    });

    return () => {
      unsubUser();
      unsubEvents();
    };
  }, []);

  const isSuperAdmin =
    userRole?.role === "super_admin" ||
    auth.currentUser?.email === SUPER_ADMIN_EMAIL;

  // Filtrer les événements : le Super Admin voit tout, l'Admin Sport ne voit que les matchs de son club
  const visibleEvents = isSuperAdmin
    ? events
    : events.filter((e) => e.assoId === userRole?.adminAssoId);

  const handleEditClick = (event: Event) => {
    setEditingEvent(event.id);
    setScoreForm(event.score || "");
    setResultForm(event.resultat || "victoire");
  };

  const saveMatchResult = async (eventId: string) => {
    try {
      await updateDoc(doc(db, "events", eventId), {
        score: scoreForm,
        resultat: resultForm,
        status: "joue", // On marque le match comme terminé
      });
      setEditingEvent(null);
    } catch (e) {
      Alert.alert("Erreur", "Impossible de sauvegarder le score.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 5 }}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Résultats des Matchs</Text>
      </View>

      <FlatList
        data={visibleEvents}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 15 }}
        ListEmptyComponent={
          <Text style={{ color: Colors.textMuted, textAlign: "center" }}>
            Aucun match trouvé.
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.eventCard}>
            <View style={styles.eventInfo}>
              <Text style={styles.eventAsso}>{item.assoNom}</Text>
              <Text style={styles.eventDate}>
                {item.date} - {item.lieu}
              </Text>
            </View>

            {editingEvent === item.id ? (
              <View style={styles.editSection}>
                <Text style={styles.label}>Score final (ex: 3-1)</Text>
                <TextInput
                  style={styles.input}
                  value={scoreForm}
                  onChangeText={setScoreForm}
                  placeholder="Score..."
                  placeholderTextColor={Colors.textMuted}
                />

                <Text style={styles.label}>Résultat du club</Text>
                <View style={styles.resultOptions}>
                  <TouchableOpacity
                    style={[
                      styles.resBtn,
                      resultForm === "victoire" && {
                        backgroundColor: Colors.primary,
                      },
                    ]}
                    onPress={() => setResultForm("victoire")}
                  >
                    <Text style={styles.resBtnText}>Victoire</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.resBtn,
                      resultForm === "nul" && {
                        backgroundColor: Colors.textMuted,
                      },
                    ]}
                    onPress={() => setResultForm("nul")}
                  >
                    <Text style={styles.resBtnText}>Nul</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.resBtn,
                      resultForm === "defaite" && {
                        backgroundColor: Colors.danger,
                      },
                    ]}
                    onPress={() => setResultForm("defaite")}
                  >
                    <Text style={styles.resBtnText}>Défaite</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.saveBtn}
                  onPress={() => saveMatchResult(item.id)}
                >
                  <Text style={styles.saveBtnText}>Valider le résultat</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.resultDisplay}>
                {item.status === "joue" ? (
                  <View style={{ alignItems: "flex-end", marginRight: 15 }}>
                    <Text
                      style={[
                        styles.scoreText,
                        item.resultat === "victoire"
                          ? { color: Colors.primary }
                          : item.resultat === "defaite"
                            ? { color: Colors.danger }
                            : { color: Colors.textMuted },
                      ]}
                    >
                      {item.score}
                    </Text>
                    <Text
                      style={{
                        color: Colors.textMuted,
                        fontSize: 10,
                        textTransform: "uppercase",
                      }}
                    >
                      {item.resultat}
                    </Text>
                  </View>
                ) : (
                  <Text
                    style={{
                      color: Colors.warning,
                      marginRight: 15,
                      fontSize: 12,
                    }}
                  >
                    À venir
                  </Text>
                )}
                <TouchableOpacity
                  onPress={() => handleEditClick(item)}
                  style={styles.editIconBtn}
                >
                  <Ionicons name="pencil" size={18} color={Colors.text} />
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
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.card,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: Colors.text,
    marginLeft: 15,
  },
  eventCard: {
    backgroundColor: Colors.card,
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  eventInfo: {
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  eventAsso: { color: Colors.text, fontWeight: "bold", fontSize: 16 },
  eventDate: { color: Colors.textMuted, fontSize: 12, marginTop: 4 },
  resultDisplay: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  scoreText: { fontSize: 20, fontWeight: "bold" },
  editIconBtn: { backgroundColor: Colors.border, padding: 8, borderRadius: 8 },
  editSection: { marginTop: 10 },
  label: { color: Colors.textMuted, fontSize: 12, marginBottom: 5 },
  input: {
    backgroundColor: Colors.background,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
  },
  resultOptions: { flexDirection: "row", gap: 10, marginBottom: 15 },
  resBtn: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    backgroundColor: Colors.border,
    alignItems: "center",
  },
  resBtnText: { color: Colors.text, fontSize: 10 },
  saveBtn: { backgroundColor: Colors.blue, padding: 12, borderRadius: 8 },
  saveBtnText: {
    color: Colors.text,
    fontWeight: "bold",
    textAlign: "center",
  },
});

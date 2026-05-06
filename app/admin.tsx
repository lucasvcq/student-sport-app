import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { doc, onSnapshot } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import NavBar from "../components/NavBar";
import { auth, db, SUPER_ADMIN_EMAIL } from "../firebase/firebaseConfig";

export default function AdminScreen() {
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;

    if (auth.currentUser.email === SUPER_ADMIN_EMAIL) setIsSuperAdmin(true);

    const unsub = onSnapshot(
      doc(db, "users", auth.currentUser.uid),
      (docSnap) => {
        if (docSnap.exists()) {
          const role = docSnap.data().role;
          setIsSuperAdmin(
            role === "super_admin" ||
              auth.currentUser?.email === SUPER_ADMIN_EMAIL,
          );
        }
      },
    );

    return unsub;
  }, [auth.currentUser]);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Console Admin</Text>

      <ScrollView contentContainerStyle={styles.grid}>
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/manage-requests")}
        >
          <Ionicons name="mail-unread" size={32} color="#EC4899" />
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Demandes d'adhésion</Text>
            <Text style={styles.cardSub}>
              Accepter ou refuser les étudiants
            </Text>
          </View>
        </TouchableOpacity>

        {/* NOUVEAU BOUTON : GESTION DU CLUB */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/manage-club")}
        >
          <Ionicons name="people" size={32} color="#8B5CF6" />
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Gérer mon Asso</Text>
            <Text style={styles.cardSub}>Membres, Licences et Matchs</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/create-event")}
        >
          <Ionicons name="calendar" size={32} color="#00C9A7" />
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Créer un Événement</Text>
            <Text style={styles.cardSub}>Ajouter un match ou entraînement</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/create-news")}
        >
          <Ionicons name="megaphone" size={32} color="#F59E0B" />
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Publier une Actualité</Text>
            <Text style={styles.cardSub}>Annonces sur la page d'accueil</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/manage-assos")}
        >
          <Ionicons name="flag" size={32} color="#10B981" />
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Gérer les Assos</Text>
            <Text style={styles.cardSub}>Créer ou Modifier les clubs</Text>
          </View>
        </TouchableOpacity>

        {isSuperAdmin && (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push("/manage-users")}
          >
            <Ionicons name="shield-half" size={32} color="#3B82F6" />
            <View style={styles.cardTextContainer}>
              <Text style={styles.cardTitle}>Droits d'Accès</Text>
              <Text style={styles.cardSub}>Nommer des administrateurs</Text>
            </View>
          </TouchableOpacity>
        )}
      </ScrollView>

      <NavBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B1120" },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "white",
    marginTop: 50,
    marginBottom: 30,
    textAlign: "center",
  },
  grid: { gap: 15, paddingBottom: 100, padding: 20 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E293B",
    padding: 20,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#334155",
  },
  cardTextContainer: { marginLeft: 20 },
  cardTitle: { color: "white", fontSize: 18, fontWeight: "bold" },
  cardSub: { color: "#94A3B8", marginTop: 5, fontSize: 13 },
});

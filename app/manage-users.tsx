import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  collection,
  deleteField,
  doc,
  getDocs,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db, SUPER_ADMIN_EMAIL } from "../firebase/firebaseConfig";

export default function ManageUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [assos, setAssos] = useState<any[]>([]);

  // États pour la fenêtre de sélection du sport
  const [showAssoModal, setShowAssoModal] = useState(false);
  const [selectedUserForAdmin, setSelectedUserForAdmin] = useState<any>(null);

  useEffect(() => {
    // 1. Récupérer les utilisateurs
    const unsubUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      setUsers(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });

    // 2. Récupérer la liste des associations pour le menu de sélection
    const fetchAssos = async () => {
      const snap = await getDocs(collection(db, "associations"));
      setAssos(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    };
    fetchAssos();

    return unsubUsers;
  }, []);

  const handleRoleClick = (user: any) => {
    if (user.email === SUPER_ADMIN_EMAIL || user.role === "super_admin") {
      return Alert.alert(
        "Interdit",
        "Ce compte est un Super Administrateur intouchable.",
      );
    }

    if (user.role === "admin") {
      // S'il est déjà admin, on propose de le rétrograder
      Alert.alert(
        "Rétrograder",
        `Retirer les droits d'administration de ${user.prenom} ?`,
        [
          { text: "Annuler", style: "cancel" },
          {
            text: "Confirmer",
            style: "destructive",
            onPress: async () => {
              await updateDoc(doc(db, "users", user.id), {
                role: "user",
                adminAssoId: deleteField(), // On supprime son lien avec le sport
              });
            },
          },
        ],
      );
    } else {
      // S'il est étudiant, on ouvre la modal pour choisir son sport
      setSelectedUserForAdmin(user);
      setShowAssoModal(true);
    }
  };

  const assignAdminToAsso = async (asso: any) => {
    if (!selectedUserForAdmin) return;

    Alert.alert(
      "Confirmation",
      `Nommer ${selectedUserForAdmin.prenom} responsable de ${asso.nom} ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Confirmer",
          onPress: async () => {
            await updateDoc(doc(db, "users", selectedUserForAdmin.id), {
              role: "admin",
              adminAssoId: asso.id,
              adminAssoNom: asso.nom, // Pratique pour l'affichage plus tard
            });
            setShowAssoModal(false);
            setSelectedUserForAdmin(null);
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 5 }}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>Droits d'Accès</Text>
      </View>

      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 15 }}
        renderItem={({ item }) => {
          const isSuperAdmin =
            item.email === SUPER_ADMIN_EMAIL || item.role === "super_admin";
          const isSportAdmin = item.role === "admin";

          return (
            <View style={styles.userCard}>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>
                  {item.prenom} {item.nom}
                </Text>
                <Text style={styles.userEmail}>{item.email}</Text>
                {isSportAdmin && item.adminAssoNom && (
                  <Text style={styles.assoRespText}>
                    Resp. {item.adminAssoNom}
                  </Text>
                )}
              </View>

              {isSuperAdmin ? (
                <View
                  style={[styles.roleBadge, { backgroundColor: "#F59E0B" }]}
                >
                  <Text style={styles.roleText}>Super Admin</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.roleBadge,
                    isSportAdmin ? styles.adminBadge : styles.userBadge,
                  ]}
                  onPress={() => handleRoleClick(item)}
                >
                  <Text
                    style={[
                      styles.roleText,
                      !isSportAdmin && { color: "#94A3B8" },
                    ]}
                  >
                    {isSportAdmin ? "Admin Sport" : "Étudiant"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          );
        }}
      />

      {/* Modal de sélection de l'association */}
      <Modal visible={showAssoModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Quel sport pour {selectedUserForAdmin?.prenom} ?
              </Text>
              <TouchableOpacity onPress={() => setShowAssoModal(false)}>
                <Ionicons name="close-circle" size={30} color="#F87171" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {assos.map((asso) => (
                <TouchableOpacity
                  key={asso.id}
                  style={styles.assoOption}
                  onPress={() => assignAdminToAsso(asso)}
                >
                  <Ionicons name="trophy-outline" size={20} color="#00C9A7" />
                  <Text style={styles.assoOptionText}>{asso.nom}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B1120" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  title: { fontSize: 20, fontWeight: "bold", color: "white", marginLeft: 15 },
  userCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1E293B",
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#334155",
  },
  userInfo: { flex: 1 },
  userName: { color: "white", fontWeight: "bold", fontSize: 16 },
  userEmail: { color: "#94A3B8", fontSize: 12, marginTop: 2 },
  assoRespText: {
    color: "#00C9A7",
    fontSize: 12,
    marginTop: 5,
    fontWeight: "bold",
  },
  roleBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    minWidth: 100,
  },
  adminBadge: { backgroundColor: "#00C9A7" },
  userBadge: {
    backgroundColor: "#0B1120",
    borderWidth: 1,
    borderColor: "#334155",
  },
  roleText: { color: "white", fontWeight: "bold", fontSize: 13 },

  // Styles de la Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#1E293B",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    maxHeight: "60%",
    padding: 25,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: { color: "white", fontSize: 18, fontWeight: "bold" },
  assoOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    backgroundColor: "#0B1120",
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#334155",
  },
  assoOptionText: {
    color: "white",
    marginLeft: 15,
    fontSize: 16,
    fontWeight: "bold",
  },
});

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../firebase/firebaseConfig";
import { Association, User } from "../types/models";

export default function ManageAssosScreen() {
  const [assos, setAssos] = useState<Association[]>([]);
  const [userRole, setUserRole] = useState<User | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editingAsso, setEditingAsso] = useState<Association | null>(null);
  const [form, setForm] = useState({ nom: "", sport: "", description: "" });

  useEffect(() => {
    if (!auth.currentUser) return;

    // 1. On récupère les droits de l'utilisateur
    const unsubUser = onSnapshot(
      doc(db, "users", auth.currentUser.uid),
      (snap) => {
        if (snap.exists()) setUserRole(snap.data() as User);
      },
    );

    // 2. On récupère les associations en temps réel
    const unsubAssos = onSnapshot(
      collection(db, "associations"),
      (snapshot) => {
        const allAssos = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setAssos(allAssos);
      },
    );

    return () => {
      unsubUser();
      unsubAssos();
    };
  }, []);

  const isSuperAdmin = userRole?.role === "super_admin";

  // On filtre la liste : le super admin voit tout, le responsable ne voit que son club
  const visibleAssos = isSuperAdmin
    ? assos
    : assos.filter((a) => a.id === userRole?.adminAssoId);

  const handleSave = async () => {
    if (!form.nom || !form.sport)
      return Alert.alert("Erreur", "Le nom et le sport sont obligatoires.");

    try {
      if (editingAsso) {
        await updateDoc(doc(db, "associations", editingAsso.id), form);
      } else {
        await addDoc(collection(db, "associations"), form);
      }
      setShowModal(false);
    } catch (e) {
      Alert.alert("Erreur", "Impossible d'enregistrer.");
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert("DANGER", "Supprimer définitivement ce club ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer",
        style: "destructive",
        onPress: async () => await deleteDoc(doc(db, "associations", id)),
      },
    ]);
  };

  const openModal = (asso: Association | null = null) => {
    setEditingAsso(asso);
    setForm(
      asso
        ? {
            nom: asso.nom,
            sport: asso.sport,
            description: asso.description || "",
          }
        : { nom: "", sport: "", description: "" },
    );
    setShowModal(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 5 }}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>Gestion des Clubs</Text>
        {isSuperAdmin && (
          <TouchableOpacity onPress={() => openModal()}>
            <Ionicons name="add-circle" size={28} color="#00C9A7" />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={visibleAssos}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 15 }}
        renderItem={({ item }) => (
          <View style={styles.assoCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.assoName}>{item.nom}</Text>
              <Text style={styles.assoSport}>{item.sport}</Text>
            </View>
            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.editBtn}
                onPress={() => openModal(item)}
              >
                <Ionicons name="pencil" size={18} color="white" />
              </TouchableOpacity>
              {isSuperAdmin && (
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDelete(item.id)}
                >
                  <Ionicons name="trash" size={18} color="white" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      />

      {/* Modal Edition */}
      <Modal visible={showModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingAsso ? "Modifier le club" : "Nouveau club"}
            </Text>

            <Text style={styles.label}>Nom du club</Text>
            <TextInput
              style={styles.input}
              value={form.nom}
              onChangeText={(t) => setForm({ ...form, nom: t })}
              placeholder="Ex: ICAM Football"
              placeholderTextColor="#64748B"
            />

            <Text style={styles.label}>Sport</Text>
            <TextInput
              style={styles.input}
              value={form.sport}
              onChangeText={(t) => setForm({ ...form, sport: t })}
              placeholder="Ex: Football"
              placeholderTextColor="#64748B"
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: "top" }]}
              multiline
              value={form.description}
              onChangeText={(t) => setForm({ ...form, description: t })}
              placeholder="Description du club..."
              placeholderTextColor="#64748B"
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowModal(false)}
              >
                <Text style={{ color: "#F87171", fontWeight: "bold" }}>
                  Annuler
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={{ color: "white", fontWeight: "bold" }}>
                  Enregistrer
                </Text>
              </TouchableOpacity>
            </View>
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
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  title: { fontSize: 20, fontWeight: "bold", color: "white" },
  assoCard: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#334155",
    alignItems: "center",
  },
  assoName: { color: "white", fontWeight: "bold", fontSize: 16 },
  assoSport: { color: "#00C9A7", fontSize: 12, marginTop: 4 },
  actions: { flexDirection: "row", gap: 10 },
  editBtn: { backgroundColor: "#3B82F6", padding: 10, borderRadius: 8 },
  deleteBtn: { backgroundColor: "#F87171", padding: 10, borderRadius: 8 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: { backgroundColor: "#1E293B", padding: 25, borderRadius: 20 },
  modalTitle: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
  },
  label: {
    color: "#94A3B8",
    fontSize: 12,
    marginBottom: 5,
    textTransform: "uppercase",
  },
  input: {
    backgroundColor: "#0B1120",
    color: "white",
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155",
    marginBottom: 15,
  },
  modalBtns: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 10,
    gap: 15,
  },
  cancelBtn: { padding: 15 },
  saveBtn: { backgroundColor: "#00C9A7", padding: 15, borderRadius: 10 },
});

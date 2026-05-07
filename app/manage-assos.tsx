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
import { Colors } from "../constants/Colors";
import { auth, db, SUPER_ADMIN_EMAIL } from "../firebase/firebaseConfig";
import { Association, UserRole } from "../types";

export default function ManageAssosScreen() {
  const [assos, setAssos] = useState<Association[]>([]);
  const [userRole, setUserRole] = useState<UserRole | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editingAsso, setEditingAsso] = useState<Association | null>(null);
  const [form, setForm] = useState({ nom: "", sport: "", description: "" });

  useEffect(() => {
    if (!auth.currentUser) return;

    // 1. On récupère les droits de l'utilisateur
    const unsubUser = onSnapshot(
      doc(db, "users", auth.currentUser.uid),
      (snap) => {
        if (snap.exists()) setUserRole(snap.data() as UserRole);
      },
    );

    // 2. On récupère les associations en temps réel
    const unsubAssos = onSnapshot(
      collection(db, "associations"),
      (snapshot) => {
        const allAssos = snapshot.docs.map(
          (d) => ({ id: d.id, ...d.data() }) as Association,
        );
        setAssos(allAssos);
      },
    );

    return () => {
      unsubUser();
      unsubAssos();
    };
  }, []);

  const isSuperAdmin =
    userRole?.role === "super_admin" ||
    auth.currentUser?.email === SUPER_ADMIN_EMAIL;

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
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Gestion des Clubs</Text>
        {isSuperAdmin && (
          <TouchableOpacity onPress={() => openModal()}>
            <Ionicons name="add-circle" size={28} color={Colors.primary} />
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
                <Ionicons name="pencil" size={18} color={Colors.text} />
              </TouchableOpacity>
              {isSuperAdmin && (
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDelete(item.id)}
                >
                  <Ionicons name="trash" size={18} color={Colors.text} />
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
              placeholderTextColor={Colors.textMuted}
            />

            <Text style={styles.label}>Sport</Text>
            <TextInput
              style={styles.input}
              value={form.sport}
              onChangeText={(t) => setForm({ ...form, sport: t })}
              placeholder="Ex: Football"
              placeholderTextColor={Colors.textMuted}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: "top" }]}
              multiline
              value={form.description}
              onChangeText={(t) => setForm({ ...form, description: t })}
              placeholder="Description du club..."
              placeholderTextColor={Colors.textMuted}
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowModal(false)}
              >
                <Text style={{ color: Colors.danger, fontWeight: "bold" }}>
                  Annuler
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={{ color: Colors.text, fontWeight: "bold" }}>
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
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.card,
  },
  title: { fontSize: 20, fontWeight: "bold", color: Colors.text },
  assoCard: {
    flexDirection: "row",
    backgroundColor: Colors.card,
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
  },
  assoName: { color: Colors.text, fontWeight: "bold", fontSize: 16 },
  assoSport: { color: Colors.primary, fontSize: 12, marginTop: 4 },
  actions: { flexDirection: "row", gap: 10 },
  editBtn: { backgroundColor: Colors.blue, padding: 10, borderRadius: 8 },
  deleteBtn: { backgroundColor: Colors.danger, padding: 10, borderRadius: 8 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: { backgroundColor: Colors.card, padding: 25, borderRadius: 20 },
  modalTitle: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
  },
  label: {
    color: Colors.textMuted,
    fontSize: 12,
    marginBottom: 5,
    textTransform: "uppercase",
  },
  input: {
    backgroundColor: Colors.background,
    color: Colors.text,
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 15,
  },
  modalBtns: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 10,
    gap: 15,
  },
  cancelBtn: { padding: 15 },
  saveBtn: { backgroundColor: Colors.primary, padding: 15, borderRadius: 10 },
});

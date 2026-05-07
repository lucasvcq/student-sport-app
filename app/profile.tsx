import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { deleteUser, signOut } from "firebase/auth";
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import NavBar from "../components/NavBar";
import { Colors } from "../constants/Colors";
import { auth, db, SUPER_ADMIN_EMAIL } from "../firebase/firebaseConfig";
import { Association, UserProfile } from "../types";

export default function ProfileScreen() {
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [allAssos, setAllAssos] = useState<Association[]>([]);

  // NOUVEAU : Ajout de la licence dans le formulaire
  const [form, setForm] = useState({
    nom: "",
    prenom: "",
    promo: "",
    bio: "",
    licence: "",
  });
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;

    if (auth.currentUser.email === SUPER_ADMIN_EMAIL) setIsSuperAdmin(true);

    const unsubUser = onSnapshot(
      doc(db, "users", auth.currentUser.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          setForm({
            nom: data.nom || "",
            prenom: data.prenom || "",
            promo: data.promo || "",
            bio: data.bio || "",
            licence: data.licence || "", // NOUVEAU
          });
          setIsSuperAdmin(
            data.role === "super_admin" ||
              auth.currentUser?.email === SUPER_ADMIN_EMAIL,
          );
        }
        setLoading(false);
      },
    );

    const fetchAssos = async () => {
      const snap = await getDocs(collection(db, "associations"));
      setAllAssos(
        snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Association),
      );
    };

    fetchAssos();
    return unsubUser;
  }, [auth.currentUser]);

  const handleSaveInfo = async () => {
    try {
      await setDoc(doc(db, "users", auth.currentUser!.uid), form, {
        merge: true,
      });
      setIsEditing(false);
      if (Platform.OS === "web") window.alert("Informations mises à jour !");
      else Alert.alert("Succès", "Informations mises à jour !");
    } catch (e) {
      if (Platform.OS === "web") window.alert("Sauvegarde impossible.");
      else Alert.alert("Erreur", "Sauvegarde impossible.");
    }
  };

  const handleAssoClick = async (
    assoId: string,
    isMember: boolean,
    isPending: boolean,
  ) => {
    const userRef = doc(db, "users", auth.currentUser!.uid);
    try {
      if (Platform.OS === "web") {
        if (isMember) {
          if (window.confirm("Quitter cette association ?"))
            await setDoc(
              userRef,
              { associations: arrayRemove(assoId) },
              { merge: true },
            );
        } else if (isPending) {
          if (window.confirm("Retirer votre demande ?"))
            await setDoc(
              userRef,
              { pendingAssociations: arrayRemove(assoId) },
              { merge: true },
            );
        } else {
          if (window.confirm("Envoyer une demande d'adhésion ?"))
            await setDoc(
              userRef,
              { pendingAssociations: arrayUnion(assoId) },
              { merge: true },
            );
        }
      } else {
        if (isMember)
          Alert.alert("Quitter", "Quitter l'association ?", [
            { text: "Annuler", style: "cancel" },
            {
              text: "Quitter",
              style: "destructive",
              onPress: () =>
                setDoc(
                  userRef,
                  { associations: arrayRemove(assoId) },
                  { merge: true },
                ),
            },
          ]);
        else if (isPending)
          Alert.alert("Annuler", "Retirer votre demande ?", [
            { text: "Non", style: "cancel" },
            {
              text: "Oui",
              style: "destructive",
              onPress: () =>
                setDoc(
                  userRef,
                  { pendingAssociations: arrayRemove(assoId) },
                  { merge: true },
                ),
            },
          ]);
        else
          Alert.alert("Rejoindre", "Envoyer une demande ?", [
            { text: "Annuler", style: "cancel" },
            {
              text: "Envoyer",
              onPress: () =>
                setDoc(
                  userRef,
                  { pendingAssociations: arrayUnion(assoId) },
                  { merge: true },
                ),
            },
          ]);
      }
    } catch (e) {
      if (Platform.OS === "web") window.alert("Action impossible.");
      else Alert.alert("Erreur", "Action impossible.");
    }
  };

  const handleLogout = () => {
    const performLogout = async () => {
      await signOut(auth);
      router.replace("/");
    };
    if (Platform.OS === "web") {
      if (window.confirm("Se déconnecter ?")) performLogout();
    } else {
      Alert.alert("Déconnexion", "Se déconnecter ?", [
        { text: "Annuler", style: "cancel" },
        { text: "Oui", style: "destructive", onPress: performLogout },
      ]);
    }
  };

  // NOUVEAU : LA FONCTION DE SUPPRESSION DE COMPTE
  const handleDeleteAccount = () => {
    if (isSuperAdmin) {
      if (Platform.OS === "web")
        window.alert("Le Super Admin ne peut pas être supprimé.");
      else Alert.alert("Sécurité", "Le Super Admin ne peut pas être supprimé.");
      return;
    }
    const performDelete = async () => {
      try {
        // Suppression du document Firestore pour ne pas laisser de données orphelines
        await deleteDoc(doc(db, "users", auth.currentUser!.uid));
        await deleteUser(auth.currentUser!);
        router.replace("/");
      } catch (error) {
        if (Platform.OS === "web")
          window.alert(
            "Erreur : Déconnecte-toi, reconnecte-toi, puis réessaie.",
          );
        else
          Alert.alert(
            "Erreur de sécurité",
            "Déconnecte-toi puis reconnecte-toi pour supprimer ton compte.",
          );
      }
    };
    if (Platform.OS === "web") {
      if (window.confirm("Action irréversible ! Supprimer ton compte ?"))
        performDelete();
    } else {
      Alert.alert("DANGER", "Action irréversible ! Supprimer ton compte ?", [
        { text: "Annuler", style: "cancel" },
        { text: "Supprimer", style: "destructive", onPress: performDelete },
      ]);
    }
  };

  if (loading)
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {form.prenom?.charAt(0) || "E"}
              {form.nom?.charAt(0) || "T"}
            </Text>
          </View>
          <Text style={styles.userName}>
            {form.prenom || "Nouvel"} {form.nom || "Étudiant"}
          </Text>
          <Text style={styles.userEmail}>{auth.currentUser?.email}</Text>
          {isSuperAdmin && (
            <Text style={styles.superAdminBadge}>Super Admin</Text>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Mes Informations</Text>
            <TouchableOpacity
              onPress={() =>
                isEditing ? handleSaveInfo() : setIsEditing(true)
              }
            >
              <Text style={styles.editLink}>
                {isEditing ? "Enregistrer" : "Modifier"}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Promotion</Text>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={form.promo}
                onChangeText={(t) => setForm({ ...form, promo: t })}
                keyboardType="numeric"
              />
            ) : (
              <Text style={styles.readOnlyText}>
                {form.promo || "Non renseignée"}
              </Text>
            )}
          </View>

          {/* NOUVEAU CHAMP LICENCE */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>N° de Licence Sportive</Text>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={form.licence}
                onChangeText={(t) => setForm({ ...form, licence: t })}
                placeholder="Ex: 123456789"
                placeholderTextColor={Colors.textMuted}
              />
            ) : (
              <Text style={styles.readOnlyText}>
                {form.licence || "Non renseignée"}
              </Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Bio</Text>
            {isEditing ? (
              <TextInput
                style={[styles.input, styles.textArea]}
                value={form.bio}
                multiline
                onChangeText={(t) => setForm({ ...form, bio: t })}
              />
            ) : (
              <Text style={styles.readOnlyText}>
                {form.bio || "Aucune bio"}
              </Text>
            )}
          </View>

          {isEditing && (
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setIsEditing(false)}
            >
              <Text style={styles.cancelText}>Annuler</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Associations</Text>
          <View style={styles.assoGrid}>
            {allAssos.map((asso) => {
              const isMember = profile?.associations?.includes(asso.id);
              const isPending = profile?.pendingAssociations?.includes(asso.id);
              let iconName = "add-circle-outline";
              let iconColor = Colors.textMuted;
              if (isMember) {
                iconName = "checkmark-circle";
                iconColor = Colors.primary;
              } else if (isPending) {
                iconName = "time";
                iconColor = Colors.warning;
              }

              return (
                <TouchableOpacity
                  key={asso.id}
                  onPress={() => handleAssoClick(asso.id, isMember, isPending)}
                  style={[
                    styles.assoCard,
                    isMember && styles.assoCardActive,
                    isPending && styles.assoCardPending,
                  ]}
                >
                  <Ionicons
                    name={iconName as any}
                    size={24}
                    color={iconColor}
                  />
                  <View style={styles.assoInfo}>
                    <Text
                      style={[
                        styles.assoName,
                        isMember && { color: "#00C9A7" },
                        isPending && { color: Colors.warning },
                      ]}
                    >
                      {asso.nom}
                    </Text>
                    <Text style={styles.assoSport}>
                      {isPending ? "En attente d'acceptation" : asso.sport}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Paramètres du compte</Text>
          <TouchableOpacity style={styles.settingBtn} onPress={handleLogout}>
            <Ionicons
              name="log-out-outline"
              size={20}
              color={Colors.textMuted}
            />
            <Text style={styles.settingBtnText}>Se déconnecter</Text>
          </TouchableOpacity>

          {/* NOUVEAU : BOUTON DE SUPPRESSION */}
          {!isSuperAdmin && (
            <TouchableOpacity
              style={[styles.settingBtn, styles.dangerBtn]}
              onPress={handleDeleteAccount}
            >
              <Ionicons name="trash-outline" size={20} color={Colors.danger} />
              <Text style={[styles.settingBtnText, { color: "#F87171" }]}>
                Supprimer mon compte
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
      <NavBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: "center",
  },
  scrollContent: { paddingBottom: 100 },
  header: {
    alignItems: "center",
    padding: 30,
    backgroundColor: Colors.card,
    borderRadius: 30,
    marginTop: 20,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  avatarText: { color: Colors.text, fontSize: 32, fontWeight: "bold" },
  userName: { color: Colors.text, fontSize: 24, fontWeight: "bold" },
  userEmail: { color: Colors.textMuted, fontSize: 14, marginTop: 5 },
  superAdminBadge: {
    backgroundColor: `${Colors.warning}20`,
    color: Colors.warning,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 10,
    fontSize: 12,
    fontWeight: "bold",
    overflow: "hidden",
  },
  section: { padding: 20, marginTop: 10 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 20,
  },
  editLink: { color: Colors.primary, fontWeight: "bold", fontSize: 16 },
  label: {
    color: Colors.textMuted,
    fontSize: 12,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  subLabel: { color: Colors.textMuted, fontSize: 13, marginBottom: 15 },
  input: {
    backgroundColor: Colors.card,
    color: Colors.text,
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  readOnlyText: { color: Colors.text, fontSize: 16, paddingVertical: 10 },
  inputGroup: { marginBottom: 20 },
  textArea: { minHeight: 80, textAlignVertical: "top" },
  cancelBtn: { alignItems: "center", marginTop: -10 },
  cancelText: { color: Colors.danger },
  assoGrid: { gap: 12 },
  assoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    padding: 20,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  assoCardActive: {
    borderColor: Colors.primary,
    backgroundColor: `${Colors.primary}05`,
  },
  assoCardPending: {
    borderColor: Colors.warning,
    backgroundColor: `${Colors.warning}05`,
  },
  assoInfo: { marginLeft: 15 },
  assoName: { color: Colors.text, fontWeight: "bold", fontSize: 16 },
  assoSport: { color: Colors.textMuted, fontSize: 12 },
  settingBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    padding: 20,
    borderRadius: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  settingBtnText: {
    color: Colors.textMuted,
    fontWeight: "bold",
    fontSize: 16,
    marginLeft: 10,
  },
  dangerBtn: {
    borderColor: `${Colors.danger}50`,
    backgroundColor: `${Colors.danger}10`,
  },
});

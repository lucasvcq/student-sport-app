import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
    arrayRemove,
    arrayUnion,
    collection,
    doc,
    onSnapshot,
    updateDoc,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../constants/Colors";
import { auth, db, SUPER_ADMIN_EMAIL } from "../firebase/firebaseConfig";
import { UserProfile, UserRole } from "../types";

interface DisplayedRequest {
  user: UserProfile;
  assoId: string;
}

export default function ManageRequestsScreen() {
  const [usersWithRequests, setUsersWithRequests] = useState<UserProfile[]>([]);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [assosDic, setAssosDic] = useState<{ [id: string]: string }>({});

  useEffect(() => {
    if (!auth.currentUser) return;

    // 1. Droits Admin
    const unsubUser = onSnapshot(
      doc(db, "users", auth.currentUser.uid),
      (snap) => {
        if (snap.exists()) setUserRole(snap.data() as UserRole);
      },
    );

    // 2. Dictionnaire des assos (pour afficher le nom du club au lieu de l'ID)
    const unsubAssos = onSnapshot(collection(db, "associations"), (snap) => {
      const dic: { [id: string]: string } = {};
      snap.docs.forEach((d) => {
        dic[d.id] = d.data().nom;
      });
      setAssosDic(dic);
    });

    // 3. Utilisateurs avec des demandes en attente
    const unsubReq = onSnapshot(collection(db, "users"), (snap) => {
      const pendingUsers = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as UserProfile)
        .filter(
          (u) => u.pendingAssociations && u.pendingAssociations.length > 0,
        );
      setUsersWithRequests(pendingUsers);
    });

    return () => {
      unsubUser();
      unsubAssos();
      unsubReq();
    };
  }, []);

  const isSuperAdmin =
    userRole?.role === "super_admin" ||
    auth.currentUser?.email === SUPER_ADMIN_EMAIL;

  const handleRequest = async (
    userId: string,
    assoId: string,
    accept: boolean,
  ) => {
    const userRef = doc(db, "users", userId);
    try {
      if (accept) {
        await updateDoc(userRef, {
          pendingAssociations: arrayRemove(assoId),
          associations: arrayUnion(assoId),
        });
      } else {
        await updateDoc(userRef, { pendingAssociations: arrayRemove(assoId) });
      }
    } catch (e) {
      Alert.alert("Erreur", "Action impossible");
    }
  };

  // Filtrage intelligent pour l'affichage
  const displayedRequests: DisplayedRequest[] = [];
  usersWithRequests.forEach((user) => {
    user.pendingAssociations.forEach((assoId: string) => {
      // Le super admin voit tout. Le responsable ne voit que les demandes pour SON asso.
      if (isSuperAdmin || userRole?.adminAssoId === assoId) {
        displayedRequests.push({ user, assoId });
      }
    });
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 5 }}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Demandes d'Adhésion</Text>
      </View>

      {displayedRequests.length === 0 ? (
        <Text style={styles.emptyText}>Aucune demande en attente.</Text>
      ) : (
        <FlatList
          data={displayedRequests}
          keyExtractor={(item) => `${item.user.id}-${item.assoId}`}
          contentContainerStyle={{ padding: 15 }}
          renderItem={({ item }) => (
            <View style={styles.reqCard}>
              <View style={styles.reqInfo}>
                <Text style={styles.userName}>
                  {item.user.prenom} {item.user.nom}
                </Text>
                <Text style={styles.reqAsso}>
                  Souhaite rejoindre :{" "}
                  <Text style={{ color: Colors.primary }}>
                    {assosDic[item.assoId]}
                  </Text>
                </Text>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity
                  style={[styles.btn, styles.btnReject]}
                  onPress={() =>
                    handleRequest(item.user.id, item.assoId, false)
                  }
                >
                  <Ionicons name="close" size={20} color={Colors.text} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.btnAccept]}
                  onPress={() => handleRequest(item.user.id, item.assoId, true)}
                >
                  <Ionicons name="checkmark" size={20} color={Colors.text} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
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
  emptyText: {
    color: Colors.textMuted,
    textAlign: "center",
    marginTop: 50,
    fontSize: 16,
  },
  reqCard: {
    flexDirection: "row",
    backgroundColor: Colors.card,
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
  },
  reqInfo: { flex: 1 },
  userName: { color: Colors.text, fontWeight: "bold", fontSize: 16 },
  reqAsso: { color: Colors.textMuted, fontSize: 12, marginTop: 4 },
  actions: { flexDirection: "row", gap: 10 },
  btn: { padding: 10, borderRadius: 8 },
  btnAccept: { backgroundColor: Colors.primary },
  btnReject: { backgroundColor: Colors.danger },
});

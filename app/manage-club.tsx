import { Ionicons } from "@expo/vector-icons";
import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";
import { router } from "expo-router";
import * as Sharing from "expo-sharing";
import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../firebase/firebaseConfig";

export default function ManageClubScreen() {
  const [allAssos, setAllAssos] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [selectedAsso, setSelectedAsso] = useState<any>(null);

  const [members, setMembers] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);

  const [activeTab, setActiveTab] = useState<"gestion" | "stats">("gestion");

  // Droits de l'utilisateur
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [adminAssoId, setAdminAssoId] = useState<string | null>(null);

  // Pour l'édition des scores
  const [scoreInputs, setScoreInputs] = useState<any>({});
  const [pointsInputs, setPointsInputs] = useState<any>({});
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);

  // Pour la gestion manuelle des présences
  const [showPresenceModal, setShowPresenceModal] = useState(false);
  const [currentEventForPresence, setCurrentEventForPresence] =
    useState<any>(null);

  // 1. Récupérer les droits de l'admin actuel
  useEffect(() => {
    if (!auth.currentUser) return;
    const unsubUser = onSnapshot(
      doc(db, "users", auth.currentUser.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setIsSuperAdmin(
            data.role === "super_admin" ||
              auth.currentUser?.email === "admin@icam.fr",
          );
          setAdminAssoId(data.adminAssoId || null);
        }
      },
    );
    return unsubUser;
  }, []);

  // 2. Charger toutes les associations et utilisateurs
  useEffect(() => {
    const fetchData = async () => {
      const snapAssos = await getDocs(collection(db, "associations"));
      setAllAssos(snapAssos.docs.map((d) => ({ id: d.id, ...d.data() })));

      const snapUsers = await getDocs(collection(db, "users"));
      setAllUsers(snapUsers.docs.map((d) => ({ id: d.id, ...d.data() })));
    };
    fetchData();
  }, []);

  // 3. AUTO-SÉLECTION : Si c'est un admin de sport, on pré-charge son club
  useEffect(() => {
    if (!isSuperAdmin && adminAssoId && allAssos.length > 0) {
      const myAsso = allAssos.find((a) => a.id === adminAssoId);
      if (myAsso && selectedAsso?.id !== myAsso.id) {
        setSelectedAsso(myAsso);
      }
    }
  }, [isSuperAdmin, adminAssoId, allAssos]);

  // 4. Charger les données du club sélectionné
  useEffect(() => {
    if (!selectedAsso) return;

    const loadClubData = async () => {
      const qUsers = query(
        collection(db, "users"),
        where("associations", "array-contains", selectedAsso.id),
      );
      const snapUsers = await getDocs(qUsers);
      setMembers(snapUsers.docs.map((d) => ({ id: d.id, ...d.data() })));

      const qEvents = query(
        collection(db, "events"),
        where("assoId", "==", selectedAsso.id),
        orderBy("createdAt", "desc"),
      );
      const snapEvents = await getDocs(qEvents);
      setEvents(snapEvents.docs.map((d) => ({ id: d.id, ...d.data() })));
    };

    loadClubData();
  }, [selectedAsso]);

  // --- ACTIONS EFFECTIF ---
  const handleRemoveMember = (userId: string, prenom: string) => {
    Alert.alert("Exclure", `Retirer ${prenom} de l'équipe ?`, [
      { text: "Annuler", style: "cancel" },
      {
        text: "Retirer",
        style: "destructive",
        onPress: async () => {
          await updateDoc(doc(db, "users", userId), {
            associations: arrayRemove(selectedAsso.id),
          });
          setMembers(members.filter((m) => m.id !== userId));
        },
      },
    ]);
  };

  const handleAddMember = (user: any) => {
    Alert.alert("Ajouter", `Forcer l'ajout de ${user.prenom} à l'équipe ?`, [
      { text: "Annuler", style: "cancel" },
      {
        text: "Ajouter",
        onPress: async () => {
          await updateDoc(doc(db, "users", user.id), {
            associations: arrayUnion(selectedAsso.id),
          });
          setMembers([...members, user]);
        },
      },
    ]);
  };

  const nonMembers = allUsers.filter(
    (u) =>
      !u.associations?.includes(selectedAsso?.id) && u.role !== "super_admin",
  );

  // --- STATISTIQUES GLOBALES AUTOMATIQUES ---
  const playedEvents = events.filter((e) => e.status === "joue");
  const nbMatchs = playedEvents.length;
  const totalPoints = playedEvents.reduce(
    (acc, e) => acc + (e.pointsGagnes || 0),
    0,
  );
  const nbVictoires = playedEvents.filter(
    (e) => (e.pointsGagnes || 0) >= 3,
  ).length;
  const nbNuls = playedEvents.filter(
    (e) => (e.pointsGagnes || 0) === 1 || (e.pointsGagnes || 0) === 2,
  ).length;
  const nbDefaites = nbMatchs - nbVictoires - nbNuls;

  // --- VALIDER, MODIFIER OU ANNULER UN MATCH ---
  const handleValidateMatch = (event: any, isEditing: boolean = false) => {
    const score =
      scoreInputs[event.id] !== undefined
        ? scoreInputs[event.id]
        : event.score || "";
    const pts =
      pointsInputs[event.id] !== undefined
        ? parseInt(pointsInputs[event.id])
        : event.pointsGagnes || 0;

    if (!score)
      return Alert.alert("Erreur", "Veuillez entrer un score (ex: 2-1).");

    Alert.alert(
      isEditing ? "Modifier le résultat" : "Valider le match",
      `Confirmer le score de ${score} et l'ajout de ${pts} points ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Confirmer",
          onPress: async () => {
            try {
              await updateDoc(doc(db, "events", event.id), {
                status: "joue",
                score: score,
                pointsGagnes: pts,
              });
              setEvents(
                events.map((e) =>
                  e.id === event.id
                    ? { ...e, status: "joue", score, pointsGagnes: pts }
                    : e,
                ),
              );
              setEditingMatchId(null);
              Alert.alert(
                "Succès",
                isEditing ? "Match corrigé !" : "Match validé !",
              );
            } catch (error) {
              Alert.alert("Erreur", "Impossible de valider le match.");
            }
          },
        },
      ],
    );
  };

  const handleResetMatch = (event: any) => {
    Alert.alert(
      "Annuler le résultat",
      "Voulez-vous effacer ce score et le remettre dans les matchs à venir ?",
      [
        { text: "Non", style: "cancel" },
        {
          text: "Oui, effacer",
          style: "destructive",
          onPress: async () => {
            try {
              await updateDoc(doc(db, "events", event.id), {
                status: "a_venir",
                score: "",
                pointsGagnes: 0,
              });
              setEvents(
                events.map((e) =>
                  e.id === event.id
                    ? { ...e, status: "a_venir", score: "", pointsGagnes: 0 }
                    : e,
                ),
              );
            } catch (e) {
              Alert.alert("Erreur", "Impossible d'annuler le match.");
            }
          },
        },
      ],
    );
  };

  const startEditingMatch = (event: any) => {
    setEditingMatchId(event.id);
    setScoreInputs({ ...scoreInputs, [event.id]: event.score });
    setPointsInputs({
      ...pointsInputs,
      [event.id]: event.pointsGagnes?.toString(),
    });
  };

  // --- GESTION MANUELLE DES PRÉSENCES ---
  const handleForceRSVP = async (
    eventId: string,
    userId: string,
    status: "present" | "absent",
  ) => {
    try {
      await updateDoc(doc(db, "events", eventId), {
        [`presences.${userId}`]: status,
      });
      setEvents(
        events.map((e) => {
          if (e.id === eventId)
            return {
              ...e,
              presences: { ...(e.presences || {}), [userId]: status },
            };
          return e;
        }),
      );
      setCurrentEventForPresence((prev: any) => ({
        ...prev,
        presences: { ...(prev.presences || {}), [userId]: status },
      }));
    } catch (e) {
      Alert.alert("Erreur", "Impossible de modifier la présence.");
    }
  };

  // --- GÉNÉRATION DU PDF ---
  const generatePDF = async (event: any, presentMembers: any[]) => {
    if (presentMembers.length === 0)
      return Alert.alert("Erreur", "Aucun joueur n'a confirmé sa présence.");

    try {
      const pdfAsset = Asset.fromModule(require("../assets/FDM-Volley.pdf")); // 👈 assets/
      await pdfAsset.downloadAsync();

      let pdfDoc: any;

      if (Platform.OS === "web") {
        // Charger pdf-lib depuis CDN
        const scriptId = "pdf-lib-script";
        if (!document.getElementById(scriptId)) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.id = scriptId;
            script.src = "https://unpkg.com/pdf-lib/dist/pdf-lib.min.js";
            script.onload = () => resolve();
            script.onerror = () =>
              reject(new Error("Échec chargement pdf-lib"));
            document.body.appendChild(script);
          });
        }
        const { PDFDocument: PDFDocumentWeb } = (window as any).PDFLib; // 👈 PDFLib (majuscule)

        const response = await fetch(pdfAsset.uri);
        const arrayBuffer = await response.arrayBuffer();
        pdfDoc = await PDFDocumentWeb.load(arrayBuffer);
      } else {
        const { PDFDocument: PDFDocumentMobile } = require("pdf-lib");
        const localUri = pdfAsset.localUri;
        if (!localUri) throw new Error("Chemin local du PDF introuvable.");

        const pdfBase64 = await FileSystem.readAsStringAsync(localUri, {
          encoding: "base64" as any,
        });
        // 👈 Convertir base64 → Uint8Array pour pdf-lib
        const pdfBytes = Uint8Array.from(atob(pdfBase64), (c) =>
          c.charCodeAt(0),
        );
        pdfDoc = await PDFDocumentMobile.load(pdfBytes);
      }

      // Remplissage du formulaire
      const form = pdfDoc.getForm();

      // 👈 Entourer les champs potentiellement absents d'un try/catch
      try {
        form.getTextField("Date Field 1").setText(event.date || "");
      } catch {}
      try {
        form.getTextField("Time Field 1").setText(event.heure || "");
      } catch {}
      try {
        form.getTextField("Lieu").setText(event.lieu || "");
      } catch {}

      presentMembers.slice(0, 12).forEach((member, index) => {
        const num = index + 1;
        try {
          form
            .getTextField(`Nom Prenom ${num}`)
            .setText(
              `${member.nom?.toUpperCase() || ""} ${member.prenom || ""}`.trim(),
            );
        } catch {}
        try {
          form
            .getTextField(`Numero Licence ${num}`)
            .setText(member.licence || "");
        } catch {}
      });

      form.flatten();

      // Export
      if (Platform.OS === "web") {
        const bytes = await pdfDoc.save();
        const blob = new Blob([bytes], { type: "application/pdf" });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `Feuille_de_match_${event.date.replace(/\//g, "-")}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url); // 👈 Libérer la mémoire
      } else {
        const pdfBytesBase64 = await pdfDoc.saveAsBase64();
        const fileUri = `${FileSystem.cacheDirectory}Feuille_de_match_${event.date.replace(/\//g, "-")}.pdf`;
        await FileSystem.writeAsStringAsync(fileUri, pdfBytesBase64, {
          encoding: "base64" as any,
        });
        await Sharing.shareAsync(fileUri, {
          UTI: ".pdf",
          mimeType: "application/pdf",
        });
      }
    } catch (error) {
      console.error("generatePDF error:", error);
      Alert.alert(
        "Erreur",
        "Impossible de générer le PDF. Détail : " + (error as Error).message,
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>Tableau de Bord Asso</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
        {/* MENU CONDITIONNEL SELON LE ROLE */}
        {isSuperAdmin ? (
          <>
            <Text style={styles.label}>1. Sélectionne l'équipe à gérer :</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.assoScroll}
            >
              {allAssos.map((asso) => (
                <TouchableOpacity
                  key={asso.id}
                  style={[
                    styles.chip,
                    selectedAsso?.id === asso.id && styles.chipActive,
                  ]}
                  onPress={() => setSelectedAsso(asso)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedAsso?.id === asso.id && styles.chipTextActive,
                    ]}
                  >
                    {asso.nom}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        ) : (
          selectedAsso && (
            <View style={styles.lockedAssoBox}>
              <Text style={styles.lockedLabel}>Gestion de l'équipe :</Text>
              <Text style={styles.lockedAssoName}>{selectedAsso.nom}</Text>
            </View>
          )
        )}

        {selectedAsso && (
          <>
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeTab === "gestion" && styles.tabBtnActive,
                ]}
                onPress={() => setActiveTab("gestion")}
              >
                <Ionicons
                  name="people"
                  size={18}
                  color={activeTab === "gestion" ? "white" : "#64748B"}
                />
                <Text
                  style={[
                    styles.tabText,
                    activeTab === "gestion" && styles.tabTextActive,
                  ]}
                >
                  Effectif & PDF
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeTab === "stats" && styles.tabBtnActive,
                ]}
                onPress={() => setActiveTab("stats")}
              >
                <Ionicons
                  name="trophy"
                  size={18}
                  color={activeTab === "stats" ? "white" : "#64748B"}
                />
                <Text
                  style={[
                    styles.tabText,
                    activeTab === "stats" && styles.tabTextActive,
                  ]}
                >
                  Saisie des Résultats
                </Text>
              </TouchableOpacity>
            </View>

            {/* ================= ONGLET : GESTION (PDF, PRÉSENCES & EFFECTIF) ================= */}
            {activeTab === "gestion" && (
              <View>
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    Préparer les Feuilles de Match
                  </Text>
                  {events.filter((e) => e.status !== "joue").length === 0 ? (
                    <Text style={styles.emptyText}>Aucun match à venir.</Text>
                  ) : (
                    events
                      .filter((e) => e.status !== "joue")
                      .map((e) => {
                        const presentMembers = members.filter(
                          (m) => e.presences && e.presences[m.id] === "present",
                        );

                        // Vérification stricte du type dans la base de données
                        const rawType = String(e.type || "")
                          .trim()
                          .toLowerCase();
                        const isMatch =
                          rawType === "match" ||
                          rawType.includes("match") ||
                          String(e.titre || "")
                            .toLowerCase()
                            .includes("match");
                        const eventTypeDisplay = e.type
                          ? String(e.type).charAt(0).toUpperCase() +
                            String(e.type).slice(1)
                          : e.titre || "Événement";

                        return (
                          <View key={e.id} style={styles.eventCard}>
                            <View style={styles.eventHeaderRow}>
                              <View style={styles.eventInfo}>
                                <Text style={styles.eventDate}>
                                  {e.date} à {e.heure}
                                </Text>
                                <Text style={styles.eventTypeText}>
                                  {eventTypeDisplay}
                                </Text>
                                <Text style={styles.eventLoc}>{e.lieu}</Text>
                              </View>

                              <View style={{ flexDirection: "row" }}>
                                <TouchableOpacity
                                  style={[
                                    styles.actionBtnGroup,
                                    { backgroundColor: "#3B82F6" },
                                  ]}
                                  onPress={() => {
                                    setCurrentEventForPresence(e);
                                    setShowPresenceModal(true);
                                  }}
                                >
                                  <Ionicons
                                    name="hand-right"
                                    size={20}
                                    color="white"
                                  />
                                </TouchableOpacity>
                                {isMatch && (
                                  <TouchableOpacity
                                    style={[
                                      styles.actionBtnGroup,
                                      {
                                        backgroundColor: "#EC4899",
                                        marginLeft: 10,
                                      },
                                    ]}
                                    onPress={() =>
                                      generatePDF(e, presentMembers)
                                    }
                                  >
                                    <Ionicons
                                      name="document-text"
                                      size={20}
                                      color="white"
                                    />
                                  </TouchableOpacity>
                                )}
                              </View>
                            </View>

                            <View style={styles.presentsContainer}>
                              <Text style={styles.presentsTitle}>
                                Joueurs confirmés présents (
                                {presentMembers.length}) :
                              </Text>
                              <View style={styles.presentsList}>
                                {presentMembers.length > 0 ? (
                                  presentMembers.map((pm) => (
                                    <View
                                      key={pm.id}
                                      style={styles.presentBadge}
                                    >
                                      <Text style={styles.presentBadgeText}>
                                        {pm.prenom} {pm.nom?.charAt(0)}.
                                      </Text>
                                    </View>
                                  ))
                                ) : (
                                  <Text style={styles.emptyText}>
                                    Personne n'a encore confirmé sa présence.
                                  </Text>
                                )}
                              </View>
                            </View>
                          </View>
                        );
                      })
                  )}
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Gérer l'effectif</Text>

                  <Text style={styles.subLabel}>
                    Ajouter un joueur (Forcer l'adhésion)
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginBottom: 20 }}
                  >
                    {nonMembers.map((u) => (
                      <TouchableOpacity
                        key={u.id}
                        style={styles.addPlayerCard}
                        onPress={() => handleAddMember(u)}
                      >
                        <View style={styles.addPlayerAvatar}>
                          <Text style={{ color: "white", fontWeight: "bold" }}>
                            {u.prenom?.[0]}
                          </Text>
                        </View>
                        <Text style={styles.addPlayerName}>{u.prenom}</Text>
                        <View style={styles.addIcon}>
                          <Ionicons name="add" size={16} color="white" />
                        </View>
                      </TouchableOpacity>
                    ))}
                    {nonMembers.length === 0 && (
                      <Text style={styles.emptyText}>
                        Tous les étudiants sont déjà dans l'équipe.
                      </Text>
                    )}
                  </ScrollView>

                  <Text style={styles.subLabel}>
                    Membres actuels ({members.length})
                  </Text>
                  {members.map((m) => (
                    <View key={m.id} style={styles.memberCard}>
                      <View style={styles.memberInfo}>
                        <Text style={styles.memberName}>
                          {m.prenom} {m.nom}
                        </Text>
                        <Text style={styles.memberLicence}>
                          Licence : {m.licence || "Non renseignée"}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.removeBtn}
                        onPress={() => handleRemoveMember(m.id, m.prenom)}
                      >
                        <Ionicons name="trash" size={18} color="#F87171" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* ================= ONGLET : SAISIE DES RÉSULTATS ================= */}
            {activeTab === "stats" && (
              <View>
                <Text style={styles.sectionTitle}>Bilan de la Saison</Text>
                <View style={styles.statsGrid}>
                  <View style={styles.statBox}>
                    <Text style={[styles.statBigNum, { color: "#3B82F6" }]}>
                      {nbMatchs}
                    </Text>
                    <Text style={styles.statTinyLabel}>Matchs</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statBigNum, { color: "#F59E0B" }]}>
                      {totalPoints}
                    </Text>
                    <Text style={styles.statTinyLabel}>Points</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statBigNum, { color: "#00C9A7" }]}>
                      {nbVictoires}
                    </Text>
                    <Text style={styles.statTinyLabel}>Victoires</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statBigNum, { color: "#94A3B8" }]}>
                      {nbNuls}
                    </Text>
                    <Text style={styles.statTinyLabel}>Nuls</Text>
                  </View>
                </View>

                <Text style={[styles.sectionTitle, { marginTop: 20 }]}>
                  Résultats des événements
                </Text>
                {events.length === 0 ? (
                  <Text style={styles.emptyText}>
                    Aucun événement au calendrier.
                  </Text>
                ) : (
                  events.map((e) => {
                    const isEditing = editingMatchId === e.id;
                    const isPlayed = e.status === "joue";

                    const eventTypeDisplay = e.type
                      ? String(e.type).charAt(0).toUpperCase() +
                        String(e.type).slice(1)
                      : e.titre || "Événement";

                    return (
                      <View key={e.id} style={styles.matchScoreCard}>
                        <View style={styles.matchScoreHeader}>
                          <Text style={styles.matchScoreDate}>{e.date}</Text>
                          <Text style={styles.eventTypeText}>
                            {eventTypeDisplay}
                          </Text>
                          <Text style={styles.matchScoreLoc}>{e.lieu}</Text>
                        </View>

                        {isPlayed && !isEditing ? (
                          <View style={styles.playedMatchBox}>
                            <View>
                              <Text style={styles.playedScoreText}>
                                Score : {e.score}
                              </Text>
                              <Text style={styles.playedPointsText}>
                                +{e.pointsGagnes || 0} points remportés
                              </Text>
                            </View>
                            <View style={{ flexDirection: "row", gap: 10 }}>
                              <TouchableOpacity
                                style={styles.editScoreBtn}
                                onPress={() => startEditingMatch(e)}
                              >
                                <Ionicons
                                  name="pencil"
                                  size={20}
                                  color="white"
                                />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[
                                  styles.editScoreBtn,
                                  {
                                    backgroundColor: "#F8717120",
                                    borderColor: "#F87171",
                                    borderWidth: 1,
                                  },
                                ]}
                                onPress={() => handleResetMatch(e)}
                              >
                                <Ionicons
                                  name="refresh"
                                  size={20}
                                  color="#F87171"
                                />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ) : (
                          <View style={styles.scoreForm}>
                            <View style={styles.scoreInputGroup}>
                              <Text style={styles.tinyLabel}>
                                Score (ex: 2-1)
                              </Text>
                              <TextInput
                                style={styles.scoreInput}
                                placeholder="0-0"
                                placeholderTextColor="#64748B"
                                value={
                                  scoreInputs[e.id] !== undefined
                                    ? scoreInputs[e.id]
                                    : e.score || ""
                                }
                                onChangeText={(val) =>
                                  setScoreInputs({
                                    ...scoreInputs,
                                    [e.id]: val,
                                  })
                                }
                              />
                            </View>
                            <View style={styles.scoreInputGroup}>
                              <Text style={styles.tinyLabel}>
                                Points Gagnés
                              </Text>
                              <TextInput
                                style={styles.scoreInput}
                                placeholder="3"
                                placeholderTextColor="#64748B"
                                keyboardType="numeric"
                                value={
                                  pointsInputs[e.id] !== undefined
                                    ? pointsInputs[e.id]
                                    : e.pointsGagnes?.toString() || ""
                                }
                                onChangeText={(val) =>
                                  setPointsInputs({
                                    ...pointsInputs,
                                    [e.id]: val,
                                  })
                                }
                              />
                            </View>

                            <View style={{ flexDirection: "row", gap: 10 }}>
                              {isEditing && (
                                <TouchableOpacity
                                  style={styles.cancelScoreBtn}
                                  onPress={() => setEditingMatchId(null)}
                                >
                                  <Ionicons
                                    name="close"
                                    size={20}
                                    color="#F87171"
                                  />
                                </TouchableOpacity>
                              )}
                              <TouchableOpacity
                                style={styles.validateMatchBtn}
                                onPress={() =>
                                  handleValidateMatch(e, isEditing)
                                }
                              >
                                <Text style={styles.validateMatchBtnText}>
                                  {isEditing ? "Corriger" : "Valider"}
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        )}
                      </View>
                    );
                  })
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* MODAL DE GESTION MANUELLE DES PRÉSENCES */}
      <Modal
        visible={showPresenceModal}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Forcer les présences</Text>
                <Text style={{ color: "#94A3B8", marginTop: 5 }}>
                  {currentEventForPresence?.date} -{" "}
                  {currentEventForPresence?.lieu}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowPresenceModal(false)}>
                <Ionicons name="close-circle" size={30} color="#F87171" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ marginTop: 10 }}>
              {members.map((m) => {
                const status = currentEventForPresence?.presences?.[m.id];
                return (
                  <View key={m.id} style={styles.memberItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.memberName}>
                        {m.prenom} {m.nom}
                      </Text>
                    </View>
                    <View style={styles.rsvpContainer}>
                      <TouchableOpacity
                        style={[
                          styles.rsvpBtn,
                          status === "present" && styles.rsvpPresent,
                        ]}
                        onPress={() =>
                          handleForceRSVP(
                            currentEventForPresence.id,
                            m.id,
                            "present",
                          )
                        }
                      >
                        <Ionicons
                          name="checkmark"
                          size={18}
                          color={status === "present" ? "white" : "#94A3B8"}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.rsvpBtn,
                          status === "absent" && styles.rsvpAbsent,
                        ]}
                        onPress={() =>
                          handleForceRSVP(
                            currentEventForPresence.id,
                            m.id,
                            "absent",
                          )
                        }
                      >
                        <Ionicons
                          name="close"
                          size={18}
                          color={status === "absent" ? "white" : "#94A3B8"}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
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
  backBtn: { padding: 5, marginRight: 15 },
  title: { fontSize: 20, fontWeight: "bold", color: "white" },

  label: { color: "#00C9A7", fontWeight: "bold", marginBottom: 15 },
  subLabel: {
    color: "#94A3B8",
    fontSize: 12,
    marginBottom: 10,
    textTransform: "uppercase",
  },

  // Style de la box quand l'admin n'a qu'un club
  lockedAssoBox: {
    backgroundColor: "#00C9A715",
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#00C9A750",
  },
  lockedLabel: { color: "#94A3B8", fontSize: 12, marginBottom: 5 },
  lockedAssoName: { color: "#00C9A7", fontSize: 18, fontWeight: "bold" },

  assoScroll: { marginBottom: 20, flexGrow: 0 },
  chip: {
    backgroundColor: "#1E293B",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#334155",
  },
  chipActive: { backgroundColor: "#8B5CF6", borderColor: "#8B5CF6" },
  chipText: { color: "#94A3B8", fontWeight: "bold" },
  chipTextActive: { color: "white" },

  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
    borderRadius: 12,
    padding: 5,
    marginBottom: 25,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  tabBtnActive: { backgroundColor: "#3B82F6" },
  tabText: { color: "#64748B", fontWeight: "bold" },
  tabTextActive: { color: "white", fontWeight: "bold" },

  section: { marginBottom: 30 },
  sectionTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
    paddingBottom: 10,
  },
  emptyText: { color: "#64748B", fontStyle: "italic", fontSize: 13 },

  addPlayerCard: {
    backgroundColor: "#1E293B",
    padding: 15,
    borderRadius: 15,
    alignItems: "center",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#334155",
    minWidth: 90,
  },
  addPlayerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#8B5CF6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  addPlayerName: { color: "white", fontSize: 12, fontWeight: "bold" },
  addIcon: {
    position: "absolute",
    top: -5,
    right: -5,
    backgroundColor: "#00C9A7",
    borderRadius: 10,
    padding: 2,
  },

  memberCard: {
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
  memberInfo: { flex: 1 },
  memberName: { color: "white", fontWeight: "bold", fontSize: 16 },
  memberLicence: { color: "#94A3B8", fontSize: 12, marginTop: 4 },
  removeBtn: { padding: 10, backgroundColor: "#0B1120", borderRadius: 10 },

  eventCard: {
    backgroundColor: "#1E293B",
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: "#00C9A7",
  },
  eventHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  eventInfo: { flex: 1 },
  eventDate: { color: "white", fontWeight: "bold", fontSize: 16 },
  eventTypeText: {
    color: "#00C9A7",
    fontSize: 14,
    fontWeight: "bold",
    marginTop: 4,
  },
  eventLoc: { color: "#94A3B8", fontSize: 13, marginTop: 4 },

  actionBtnGroup: {
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  presentsContainer: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: "#334155",
  },
  presentsTitle: {
    color: "#94A3B8",
    fontSize: 12,
    textTransform: "uppercase",
    marginBottom: 10,
  },
  presentsList: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  presentBadge: {
    backgroundColor: "#00C9A720",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#00C9A7",
  },
  presentBadgeText: { color: "#00C9A7", fontSize: 12, fontWeight: "bold" },

  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#1E293B",
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#334155",
  },
  statBox: { alignItems: "center", flex: 1 },
  statBigNum: { fontSize: 26, fontWeight: "bold", marginBottom: 5 },
  statTinyLabel: { color: "#94A3B8", fontSize: 10, textTransform: "uppercase" },

  matchScoreCard: {
    backgroundColor: "#1E293B",
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#334155",
  },
  matchScoreHeader: {
    borderBottomWidth: 1,
    borderBottomColor: "#334155",
    paddingBottom: 10,
    marginBottom: 15,
  },
  matchScoreDate: { color: "white", fontWeight: "bold", fontSize: 16 },
  matchScoreLoc: { color: "#94A3B8", fontSize: 12, marginTop: 4 },

  scoreForm: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  scoreInputGroup: { flex: 1, marginRight: 10 },
  tinyLabel: {
    color: "#94A3B8",
    fontSize: 10,
    marginBottom: 5,
    textTransform: "uppercase",
  },
  scoreInput: {
    backgroundColor: "#0B1120",
    color: "white",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    padding: 10,
    textAlign: "center",
  },
  validateMatchBtn: {
    backgroundColor: "#3B82F6",
    padding: 12,
    borderRadius: 8,
    justifyContent: "center",
  },
  validateMatchBtnText: { color: "white", fontWeight: "bold", fontSize: 12 },
  cancelScoreBtn: {
    backgroundColor: "#F8717120",
    padding: 10,
    borderRadius: 8,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#F87171",
  },

  playedMatchBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#00C9A710",
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#00C9A750",
  },
  playedScoreText: { color: "white", fontWeight: "bold", fontSize: 18 },
  playedPointsText: { color: "#00C9A7", fontSize: 12, marginTop: 4 },
  editScoreBtn: { backgroundColor: "#334155", padding: 10, borderRadius: 8 },

  // Styles Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#1E293B",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    height: "70%",
    padding: 25,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#334155",
    paddingBottom: 15,
  },
  modalTitle: { color: "white", fontSize: 20, fontWeight: "bold" },
  memberItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
    backgroundColor: "#0B1120",
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  rsvpContainer: { flexDirection: "row", gap: 8 },
  rsvpBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#334155",
  },
  rsvpPresent: { backgroundColor: "#00C9A7", borderColor: "#00C9A7" },
  rsvpAbsent: { backgroundColor: "#F87171", borderColor: "#F87171" },
});

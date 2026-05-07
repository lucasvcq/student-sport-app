import { Ionicons } from "@expo/vector-icons";
import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { collection, getDocs } from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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
import { db } from "../firebase/firebaseConfig";

// Récupération de la clé depuis le fichier .env (sécurisé contre les fuites GitHub)
// ⚠️ Note : En vraie production, la méthode ultime reste une Firebase Cloud Function
const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// 1. DÉFINITION DU MODÈLE ET DES OUTILS (FUNCTION CALLING)
const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
  tools: [
    {
      functionDeclarations: [
        {
          name: "getUpcomingEvents",
          description:
            "Récupère la liste des prochains événements sportifs (matchs ou entraînements) prévus. Appelle cette fonction dès que l'utilisateur demande ce qu'il y a de prévu, les matchs à venir, ou le planning.",
          parameters: {
            type: SchemaType.OBJECT,
            properties: {
              sport: {
                type: SchemaType.STRING,
                description:
                  "Le sport recherché (ex: 'foot', 'basket', 'volley', 'run'). Optionnel.",
              },
            },
          },
        },
      ],
    },
  ],
  systemInstruction:
    "Tu es l'assistant IA de l'application sportive de l'ICAM. Tu aides les étudiants à trouver des matchs ou entraînements. Sois concis, amical et utilise des emojis. Utilise TOUJOURS la fonction getUpcomingEvents si on te parle de planning, de match ou d'entraînement.",
});

type Message = {
  id: string;
  text: string;
  sender: "user" | "ai";
  isTyping?: boolean;
};

export default function AiChatScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);

  const chatSessionRef = useRef<any>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    // Initialisation de la session de chat
    chatSessionRef.current = model.startChat({ history: [] });

    setMessages([
      {
        id: "1",
        text: "Salut ! 👋 Je suis l'assistant de l'ICAM. Tu cherches un match à aller voir ou tu veux connaître le planning des entraînements ?",
        sender: "ai",
      },
    ]);
  }, []);

  // 2. FONCTION LOCALE QUI SERA APPELÉE PAR L'IA
  const fetchEventsFromFirestore = async (args: any) => {
    try {
      const snapshot = await getDocs(collection(db, "events"));
      let events = snapshot.docs
        .map((d) => d.data())
        .filter((e) => e.status !== "joue"); // Que les événements à venir

      // Si l'IA a détecté un sport dans la phrase de l'utilisateur, on filtre
      if (args.sport) {
        events = events.filter(
          (e) =>
            e.sport?.toLowerCase().includes(args.sport.toLowerCase()) ||
            e.assoNom?.toLowerCase().includes(args.sport.toLowerCase()),
        );
      }

      // On ne renvoie que l'essentiel à l'IA pour économiser des tokens
      return {
        events: events.map((e) => ({
          titre: e.titre || e.type,
          equipe: e.assoNom || e.sport,
          date: e.date,
          heure: e.heure,
          lieu: e.lieu,
        })),
      };
    } catch (error) {
      console.error(error);
      return { error: "Impossible de lire la base de données" };
    }
  };

  // 3. LOGIQUE D'ENVOI ET DE RÉCEPTION (BOUCLE FUNCTION CALLING)
  const handleSend = async () => {
    if (!inputText.trim()) return;

    const userMsg = inputText;
    setInputText("");
    setMessages((prev) => [
      ...prev,
      { id: Date.now().toString(), text: userMsg, sender: "user" },
    ]);
    setIsAiTyping(true);

    try {
      // On envoie le message à Gemini
      const result = await chatSessionRef.current.sendMessage(userMsg);
      const response = result.response;

      // Vérifie si l'IA veut appeler une fonction (getUpcomingEvents)
      const functionCall = response.functionCalls()?.[0];

      if (functionCall && functionCall.name === "getUpcomingEvents") {
        // 3a. L'IA a demandé les données. On exécute notre fonction locale !
        const apiResponse = await fetchEventsFromFirestore(functionCall.args);

        // 3b. On renvoie le résultat de la base de données à l'IA
        const finalResult = await chatSessionRef.current.sendMessage([
          {
            functionResponse: {
              name: "getUpcomingEvents",
              response: apiResponse,
            },
          },
        ]);

        // 3c. L'IA rédige sa réponse humaine finale avec nos données
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            text: finalResult.response.text(),
            sender: "ai",
          },
        ]);
      } else {
        // L'IA répond normalement sans utiliser de fonction
        setMessages((prev) => [
          ...prev,
          { id: Date.now().toString(), text: response.text(), sender: "ai" },
        ]);
      }
    } catch (error: any) {
      console.error("Erreur Gemini :", error);

      let errorMsg = "Oups, j'ai eu un petit problème de connexion. 😅";
      if (
        error.message?.includes("503") ||
        error.message?.includes("high demand")
      ) {
        errorMsg =
          "Je suis très sollicité en ce moment par d'autres utilisateurs ! 🥵 Peux-tu patienter quelques secondes et réessayer ?";
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          text: errorMsg,
          sender: "ai",
        },
      ]);
    } finally {
      setIsAiTyping(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Assistant IA 🪐</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={90}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          onContentSizeChange={() =>
            scrollViewRef.current?.scrollToEnd({ animated: true })
          }
        >
          {messages.map((msg) => (
            <View
              key={msg.id}
              style={[
                styles.bubble,
                msg.sender === "user" ? styles.userBubble : styles.aiBubble,
              ]}
            >
              <Text style={styles.messageText}>{msg.text}</Text>
            </View>
          ))}
          {isAiTyping && (
            <View style={[styles.bubble, styles.aiBubble, { width: 60 }]}>
              <ActivityIndicator color={Colors.primary} size="small" />
            </View>
          )}
        </ScrollView>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Demande-moi un match..."
            placeholderTextColor={Colors.textMuted}
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity
            style={styles.sendBtn}
            onPress={handleSend}
            disabled={isAiTyping}
          >
            <Ionicons name="send" size={20} color={Colors.text} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
      <NavBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { padding: 20, borderBottomWidth: 1, borderBottomColor: Colors.card },
  title: { fontSize: 24, fontWeight: "bold", color: Colors.text },
  scrollContent: { padding: 20, paddingBottom: 100 },
  bubble: {
    maxWidth: "80%",
    padding: 15,
    borderRadius: 20,
    marginBottom: 10,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: Colors.blue,
    borderBottomRightRadius: 5,
  },
  aiBubble: {
    alignSelf: "flex-start",
    backgroundColor: Colors.card,
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  messageText: { color: Colors.text, fontSize: 16, lineHeight: 22 },
  inputContainer: {
    flexDirection: "row",
    padding: 15,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.card,
    marginBottom: 75,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.card,
    color: Colors.text,
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginRight: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sendBtn: {
    backgroundColor: Colors.primary,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
});

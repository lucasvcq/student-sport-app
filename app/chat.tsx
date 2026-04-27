import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { addDoc, collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../firebase/firebaseConfig';

export default function ChatScreen() {
  const { assoId, assoNom } = useLocalSearchParams();
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [userName, setUserName] = useState('Étudiant');

  useEffect(() => {
    // Écoute des messages en temps réel
    const q = query(collection(db, "messages"), where("assoId", "==", assoId), orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return unsub;
  }, [assoId]);

  const sendMessage = async () => {
    if (inputText.trim() === '') return;
    try {
      await addDoc(collection(db, "messages"), {
        assoId: assoId,
        text: inputText,
        userId: auth.currentUser?.uid,
        userEmail: auth.currentUser?.email, // Dans un vrai projet, on chercherait le Prénom
        createdAt: new Date().toISOString()
      });
      setInputText('');
    } catch (e) {
      console.log(e);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{padding: 5}}><Ionicons name="arrow-back" size={24} color="white" /></TouchableOpacity>
        <Text style={styles.title}>Chat : {assoNom}</Text>
      </View>

      <FlatList
        data={messages}
        keyExtractor={item => item.id}
        contentContainerStyle={{padding: 15}}
        renderItem={({ item }) => {
          const isMe = item.userId === auth.currentUser?.uid;
          return (
            <View style={[styles.msgBubble, isMe ? styles.msgMe : styles.msgOther]}>
              {!isMe && <Text style={styles.senderName}>{item.userEmail}</Text>}
              <Text style={{color: 'white'}}>{item.text}</Text>
            </View>
          );
        }}
      />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.inputArea}>
          <TextInput style={styles.input} value={inputText} onChangeText={setInputText} placeholder="Écris un message..." placeholderTextColor="#64748B" />
          <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
            <Ionicons name="send" size={20} color="white" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  title: { color: 'white', fontSize: 18, fontWeight: 'bold', marginLeft: 15 },
  msgBubble: { maxWidth: '80%', padding: 15, borderRadius: 15, marginBottom: 10 },
  msgMe: { alignSelf: 'flex-end', backgroundColor: '#00C9A7' },
  msgOther: { alignSelf: 'flex-start', backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#334155' },
  senderName: { color: '#94A3B8', fontSize: 10, marginBottom: 5 },
  inputArea: { flexDirection: 'row', padding: 15, backgroundColor: '#1E293B', borderTopWidth: 1, borderTopColor: '#334155' },
  input: { flex: 1, backgroundColor: '#0B1120', color: 'white', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10 },
  sendBtn: { backgroundColor: '#3B82F6', width: 45, height: 45, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginLeft: 10 }
});
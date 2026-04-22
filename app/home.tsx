import { doc, getDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import { auth, db } from '../firebase/firebaseConfig';

export default function HomeScreen() {
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      if (auth.currentUser) {
        const docSnap = await getDoc(doc(db, "users", auth.currentUser.uid));
        if (docSnap.exists()) setUserName(docSnap.data().prenom);
      }
      setLoading(false);
    };
    fetchUser();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {loading ? <ActivityIndicator size="large" color="#00C9A7" /> : (
          <>
            <Text style={styles.greeting}>Bonjour, {userName} 👋</Text>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Statut ACADEM</Text>
              <Text style={styles.cardText}>Tu es prêt pour tes prochains matchs. Consulte l'onglet Événements pour voir tes convocations.</Text>
            </View>
          </>
        )}
      </View>
      <NavBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  content: { flex: 1, padding: 20, paddingTop: 40 },
  greeting: { fontSize: 32, fontWeight: 'bold', color: 'white', marginBottom: 30 },
  card: { backgroundColor: '#1E293B', padding: 25, borderRadius: 15, borderWidth: 1, borderColor: '#334155' },
  cardTitle: { color: '#00C9A7', fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  cardText: { color: '#94A3B8', fontSize: 16, lineHeight: 24 }
});
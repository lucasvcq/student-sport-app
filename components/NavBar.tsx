import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { doc, onSnapshot } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../firebase/firebaseConfig';

// On a retiré 'settings'
type RouteName = 'home' | 'events' | 'profile' | 'admin';

export default function NavBar() {
  const pathname = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    if (auth.currentUser.email === 'admin@academ.fr') {
      setIsAdmin(true);
      return;
    }

    const unsub = onSnapshot(doc(db, "users", auth.currentUser.uid), (docSnap) => {
      if (docSnap.exists()) setIsAdmin(docSnap.data().role === 'admin');
    });

    return unsub;
  }, []);

  if (pathname === '/' || pathname.includes('create-event') || pathname.includes('edit-event')) return null; 

  const tabs: { name: RouteName; icon: any; label: string }[] = [
    { name: 'home', icon: 'home', label: 'Accueil' },
    { name: 'events', icon: 'calendar', label: 'Événements' },
    { name: 'profile', icon: 'person', label: 'Profil' },
  ];

  if (isAdmin) {
    tabs.push({ name: 'admin', icon: 'shield-checkmark', label: 'Admin' });
  }

  return (
    <View style={styles.container}>
      {tabs.map((tab) => {
        const isActive = pathname === `/${tab.name}`;
        return (
          <TouchableOpacity key={tab.name} style={styles.tab} onPress={() => router.replace(`/${tab.name}`)}>
            <Ionicons name={isActive ? tab.icon : `${tab.icon}-outline`} size={24} color={isActive ? '#00C9A7' : '#94A3B8'} />
            <Text style={[styles.label, { color: isActive ? '#00C9A7' : '#94A3B8' }]}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', backgroundColor: '#1E293B', paddingTop: 12, paddingBottom: Platform.OS === 'ios' ? 30 : 20, borderTopWidth: 1, borderTopColor: '#334155', position: 'absolute', bottom: 0, width: '100%', justifyContent: 'space-around' },
  tab: { alignItems: 'center', flex: 1 },
  label: { fontSize: 10, marginTop: 4, fontWeight: '600' }
});
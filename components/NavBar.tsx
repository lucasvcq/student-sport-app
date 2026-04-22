import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebase/firebaseConfig'; // On importe auth pour lire l'email

type RouteName = 'home' | 'events' | 'profile' | 'settings' | 'admin';

export default function NavBar() {
  const pathname = usePathname();

  // On cache la NavBar sur la page de connexion ou lors de la création d'un événement
  if (pathname === '/' || pathname.includes('create-event')) {
    return null; 
  }

  // Vérification de l'administrateur
  const isAdmin = auth.currentUser?.email === 'admin@academ.fr';

  // Base des onglets pour tout le monde
  const tabs: { name: RouteName; icon: any; label: string }[] = [
    { name: 'home', icon: 'home', label: 'Accueil' },
    { name: 'events', icon: 'calendar', label: 'Événements' },
    { name: 'profile', icon: 'person', label: 'Profil' },
    { name: 'settings', icon: 'settings', label: 'Paramètres' },
  ];

  // Si c'est l'admin, on rajoute l'onglet à la fin
  if (isAdmin) {
    tabs.push({ name: 'admin', icon: 'shield-checkmark', label: 'Admin' });
  }

  return (
    <View style={styles.container}>
      {tabs.map((tab) => {
        const isActive = pathname === `/${tab.name}`;
        return (
          <TouchableOpacity 
            key={tab.name} 
            style={styles.tab} 
            onPress={() => router.replace(`/${tab.name}`)}
          >
            <Ionicons 
              name={isActive ? tab.icon : `${tab.icon}-outline`} 
              size={24} 
              color={isActive ? '#00C9A7' : '#94A3B8'} 
            />
            <Text style={[styles.label, { color: isActive ? '#00C9A7' : '#94A3B8' }]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row', backgroundColor: '#1E293B', paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 30 : 20, borderTopWidth: 1,
    borderTopColor: '#334155', position: 'absolute', bottom: 0, width: '100%',
    justifyContent: 'space-around', elevation: 10, shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 }, shadowOpacity: 0.3, shadowRadius: 5,
  },
  tab: { alignItems: 'center', flex: 1 },
  label: { fontSize: 10, marginTop: 4, fontWeight: '600' }
});
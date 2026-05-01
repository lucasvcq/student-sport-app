import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="home" />
        <Stack.Screen name="events" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="create-event" />
        <Stack.Screen name="edit-event" />
        <Stack.Screen name="manage-assos" />
        <Stack.Screen name="manage-users" />
        <Stack.Screen name="manage-requests" />
        <Stack.Screen name="chat" />
        <Stack.Screen name="create-news" />
        {/* NOUVEAU NOM DE LA PAGE */}
        <Stack.Screen name="manage-club" /> 
      </Stack>
    </SafeAreaProvider>
  );
}
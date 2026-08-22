import { router } from 'expo-router';
import { Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { useChildSession } from '@/hooks/use-child-session';

export default function ChildHomeScreen() {
  const { session, signOut } = useChildSession();

  async function handleSignOut() {
    Alert.alert('Sair', 'Deseja realmente sair?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/welcome');
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.greeting}>E aí, {session.user.name}! 🎉</Text>

        <TouchableOpacity style={styles.logoutButton} onPress={handleSignOut}>
          <Text style={styles.logoutText}>Sair</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, padding: 28, justifyContent: 'center', alignItems: 'center' },
  greeting: { fontSize: 24, fontWeight: '800', color: Colors.textDark, marginBottom: 6 },
  logoutButton: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 28,
    paddingVertical: 14, paddingHorizontal: 40,
  },
  logoutText: { color: Colors.textDark, fontWeight: '700', fontSize: 15 },
});


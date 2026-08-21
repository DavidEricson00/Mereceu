import { Redirect, router } from 'expo-router';
import { Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { AUTH_ROLES } from '@/constants/auth';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';

export default function ResponsibleHomeScreen() {
  const { session, signOut } = useAuth();

  // Se por algum motivo uma sessão de criança cair aqui, redireciona pra home certa.
  if (session?.role !== AUTH_ROLES.RESPONSIBLE) {
    return <Redirect href="/(protected)/child-home" />;
  }

  async function handleSignOut() {
    Alert.alert('Sair', 'Deseja realmente sair da sua conta?', [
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
        <Text style={styles.greeting}>Olá, {session.user.name} 👋</Text>
        <Text style={styles.subtitle}>Painel do responsável</Text>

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
  subtitle: { fontSize: 14, color: Colors.textGray, marginBottom: 40 },
  logoutButton: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: 28,
    paddingVertical: 14, paddingHorizontal: 40,
  },
  logoutText: { color: Colors.textDark, fontWeight: '700', fontSize: 15 },
});

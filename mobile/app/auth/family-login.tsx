import React, { useState } from 'react';
import { Colors } from '@/constants/colors';
import AuthHeader from '@/components/AuthHeader';
import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
const handleFamilyLogin = async (): Promise<void> => {
  Alert.alert('Em breve', 'O login de filho ainda não está integrado com o backend.');
};
export default function FamilyLoginScreen() {
  const [username, setUsername] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const handleFamilyLogin = async (): Promise<void> => {
    if (!username.trim()) {
      Alert.alert('Atenção', 'Informe seu nome de usuário.');
      return;
    }
    if (!code.trim()) {
      Alert.alert('Atenção', 'Informe o código de login fornecido pelo seu responsável.');
      return;
    }
    try {
      setLoading(true);
      const response = await loginWithFamilyCode({
        username: username.trim(),
        code: code.trim().toUpperCase(),
      });
      console.log('Login familiar bem-sucedido:', response);
      // TODO: salvar token e navegar para home do filho
      // router.replace('/(tabs)');
    } catch (error) {
      Alert.alert('Erro', 'Usuário ou código inválidos. Verifique com seu responsável.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>

      {/* Header fixo */}
      <AuthHeader title="Entrar na conta" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

          {/* Card branco */}
          <View style={styles.card}>

            {/* Logo */}
            <Image
              source={require('@/assets/images/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />

            {/* Ícone */}
            <View style={styles.iconContainer}>
              <Text style={styles.waveIcon}>👋</Text>
            </View>

            <Text style={styles.title}>Olá!</Text>
            <Text style={styles.subtitle}>Peça o token para seus pais para entrar</Text>

            {/* Nome de usuário */}
            <Text style={styles.label}>Nome de usuário</Text>
            <View style={styles.inputWrapper}>
              <Text style={styles.inputIcon}>👤</Text>
              <TextInput
                style={styles.input}
                placeholder="Seu nome de usuário"
                placeholderTextColor="#aaa"
                autoCapitalize="none"
                autoCorrect={false}
                value={username}
                onChangeText={setUsername}
                editable={!loading}
              />
            </View>

            {/* Código de login */}
            <Text style={styles.label}>Código de Login</Text>
            <View style={styles.inputWrapper}>
              <Text style={styles.inputIcon}>🔑</Text>
              <TextInput
                style={[styles.input, styles.codeInput]}
                placeholder="EX: A1B2C3"
                placeholderTextColor="#aaa"
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={6}
                value={code}
                onChangeText={(text) => setCode(text.toUpperCase())}
                editable={!loading}
              />
            </View>

            {/* Botão */}
            <TouchableOpacity
              style={[styles.primaryButton, loading && styles.disabledButton]}
              onPress={handleFamilyLogin}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.primaryButtonText}>Entrar na Família</Text>
              }
            </TouchableOpacity>

          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  container: { padding: 24, alignItems: 'center' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  logo: { width: 160, height: 50, marginBottom: 20 },
  iconContainer: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: '#EEF2FF', alignItems: 'center',
    justifyContent: 'center', marginBottom: 12,
  },
  waveIcon: { fontSize: 34 },
  title: { fontSize: 22, fontWeight: '800', color: Colors.textDark, marginBottom: 6 },
  subtitle: { fontSize: 13, color: Colors.textGray, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  label: { alignSelf: 'flex-start', fontSize: 13, color: Colors.textDark, fontWeight: '600', marginBottom: 6 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border, borderRadius: 28,
    paddingHorizontal: 12, marginBottom: 16,
    backgroundColor: '#FAFAFA', width: '100%',
  },
  inputIcon: { fontSize: 14, marginRight: 8, color: Colors.textGray, width: 20, textAlign: 'center' },
  input: { flex: 1, height: 48, fontSize: 15, color: Colors.textDark },
  codeInput: { fontWeight: '700', letterSpacing: 3, fontSize: 16 },
  primaryButton: {
    backgroundColor: Colors.primary, borderRadius: 28,
    paddingVertical: 15, alignItems: 'center',
    width: '100%', marginTop: 8,
  },
  disabledButton: { opacity: 0.6 },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

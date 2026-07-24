import React, { useState } from 'react';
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
import { router } from 'expo-router';
import { loginWithFamilyCode } from '@/services/authService';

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
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Image
            source={require('@/assets/images/seta-voltar.png')}
            style={styles.backIcon}
            resizeMode="contain"
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Entrar na conta</Text>
        <View style={{ width: 20 }} />
      </View>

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

const PRIMARY = '#004AC6';
const BORDER = '#C3C6D7';
const TEXT_DARK = '#141B2B';
const TEXT_GRAY = '#737686';

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F2F4F8' },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 20,
    backgroundColor: '#F2F4F8',
    shadowColor: TEXT_DARK,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  backButton: { padding: 4 },
  backIcon: { width: 18, height: 18 },
  headerTitle: { fontSize: 16, fontWeight: '700', color: PRIMARY },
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
  title: { fontSize: 22, fontWeight: '800', color: TEXT_DARK, marginBottom: 6 },
  subtitle: { fontSize: 13, color: TEXT_GRAY, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  label: { alignSelf: 'flex-start', fontSize: 13, color: TEXT_DARK, fontWeight: '600', marginBottom: 6 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: BORDER, borderRadius: 28,
    paddingHorizontal: 12, marginBottom: 16,
    backgroundColor: '#FAFAFA', width: '100%',
  },
  inputIcon: { fontSize: 14, marginRight: 8, color: TEXT_GRAY, width: 20, textAlign: 'center' },
  input: { flex: 1, height: 48, fontSize: 15, color: TEXT_DARK },
  codeInput: { fontWeight: '700', letterSpacing: 3, fontSize: 16 },
  primaryButton: {
    backgroundColor: PRIMARY, borderRadius: 28,
    paddingVertical: 15, alignItems: 'center',
    width: '100%', marginTop: 8,
  },
  disabledButton: { opacity: 0.6 },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
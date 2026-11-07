import React, { useState } from 'react';
import { Colors } from '@/constants/colors';
import AuthHeader from '@/components/AuthHeader';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/errors/ApiError';
import ProfilePhotoPicker from '@/components/ProfilePhotoPicker';
import type { UploadImage } from '@/types/upload';

export default function ResponsibleRegisterScreen() {
  const { registerResponsibleAccount } = useAuth();
  const [photo, setPhoto] = useState<UploadImage | null>(null);
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  const handleRegister = async (): Promise<void> => {
    if (!name.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Atenção', 'As senhas não coincidem.');
      return;
    }
    try {
      setLoading(true);
      await registerResponsibleAccount(
        {
          name: name.trim(),
          email: email.trim(),
          password,
        },
        photo ?? undefined,
      );
      Alert.alert('Conta criada!', 'Agora faça login para continuar.', [
        { text: 'OK', onPress: () => router.replace('/auth/responsible-login') },
      ]);
    } catch (error) {
      const apiError = ApiError.from(error);
      const fieldMessage = apiError.fieldError('email') ?? apiError.fieldError('name') ?? apiError.fieldError('password');
      Alert.alert('Erro ao criar conta', fieldMessage ?? apiError.displayMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <AuthHeader />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.subtitle}>Crie sua conta para começar</Text>
          <ProfilePhotoPicker
            currentPhotoUrl={null}
            selectedPhoto={photo}
            onPhotoSelected={setPhoto}
            disabled={loading}
          />

          <Text style={styles.label}>Nome completo</Text>
          <View style={styles.inputWrapper}>
            <Text style={styles.inputIcon}>👤</Text>
            <TextInput
              style={styles.input}
              placeholder="Seu nome completo"
              placeholderTextColor="#aaa"
              autoCapitalize="words"
              autoCorrect={false}
              value={name}
              onChangeText={setName}
              editable={!loading}
            />
          </View>

          <Text style={styles.label}>E-mail</Text>
          <View style={styles.inputWrapper}>
            <Text style={styles.inputIcon}>✉</Text>
            <TextInput
              style={styles.input}
              placeholder="nome@exemplo.com"
              placeholderTextColor="#aaa"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              editable={!loading}
            />
          </View>

          <Text style={styles.label}>Senha</Text>
          <View style={styles.inputWrapper}>
            <Text style={styles.inputIcon}>🔒</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor="#aaa"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              editable={!loading}
            />
            <TouchableOpacity onPress={() => setShowPassword(prev => !prev)}>
              <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Confirmar senha</Text>
          <View style={styles.inputWrapper}>
            <Text style={styles.inputIcon}>🔒</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor="#aaa"
              secureTextEntry={!showConfirmPassword}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              editable={!loading}
            />
            <TouchableOpacity onPress={() => setShowConfirmPassword(prev => !prev)}>
              <Text style={styles.eyeIcon}>{showConfirmPassword ? '🙈' : '👁'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.primaryButton, loading && styles.disabledButton]}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>Criar conta</Text>}
          </TouchableOpacity>

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Já tem uma conta? </Text>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={styles.loginLink}>Entrar</Text>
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
  container: { paddingHorizontal: 28, paddingTop: 24, paddingBottom: 32, gap: 16 },
  subtitle: { fontSize: 14, color: Colors.textGray, textAlign: 'center', marginBottom: 28 },
  label: { fontSize: 13, color: Colors.textDark, fontWeight: '600', marginBottom: 6 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border, borderRadius: 28,
    paddingHorizontal: 12, marginBottom: 16, backgroundColor: '#FAFAFA',
  },
  inputIcon: { fontSize: 16, marginRight: 8, color: Colors.textGray },
  input: { flex: 1, height: 48, fontSize: 15, color: Colors.textDark },
  eyeIcon: { fontSize: 18, paddingLeft: 8 },
  primaryButton: { backgroundColor: Colors.primary, borderRadius: 28, paddingVertical: 15, alignItems: 'center', marginTop: 4, marginBottom: 24 },
  disabledButton: { opacity: 0.6 },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  loginRow: { flexDirection: 'row', justifyContent: 'center' },
  loginText: { fontSize: 14, color: Colors.textGray },
  loginLink: { fontSize: 14, color: Colors.primary, fontWeight: '600' },
});


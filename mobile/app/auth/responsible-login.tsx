import React, { useState } from 'react';
import { Colors } from '@/constants/colors';
import AuthHeader from '@/components/AuthHeader';
import {
  View, Text, Image, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/errors/ApiError';

export default function ResponsibleLoginScreen() {
  const { signInResponsible } = useAuth();
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  const handleEmailLogin = async (): Promise<void> => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Atenção', 'Preencha e-mail e senha.');
      return;
    }
    try {
      setLoading(true);
      await signInResponsible({ email: email.trim(), password });
      router.replace('/(protected)/(responsible)/(main)/home');
    } catch (error) {
      const apiError = ApiError.from(error);
      const fieldMessage = apiError.fieldError('email') ?? apiError.fieldError('password');
      Alert.alert('Erro ao entrar', fieldMessage ?? apiError.displayMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = (): void => {
    Alert.alert('Em breve', 'Login com Google ainda não está disponível.');
  };

  const handleAppleLogin = (): void => {
    Alert.alert('Em breve', 'Login com Apple ainda não está disponível.');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <AuthHeader />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.subtitle}>Acesse sua conta para continuar</Text>

          <TouchableOpacity style={styles.socialButton} onPress={handleGoogleLogin} disabled={loading}>
            <Image source={require('@/assets/images/logo-google.png')} style={styles.socialLogo} resizeMode="contain" />
            <Text style={styles.socialText}>Continuar com Google</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.socialButton} onPress={handleAppleLogin} disabled={loading}>
            <Image source={require('@/assets/images/logo-ios.png')} style={styles.socialLogo} resizeMode="contain" />
            <Text style={styles.socialText}>Continuar com Apple</Text>
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OU USE E-MAIL</Text>
            <View style={styles.dividerLine} />
          </View>

          <Text style={styles.label}>E-mail</Text>
          <View style={styles.inputWrapper}>
            <Text style={styles.emailIcon}>✉</Text>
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

          <View style={styles.labelRow}>
            <Text style={styles.label}>Senha</Text>
            <TouchableOpacity onPress={() => Alert.alert('Recuperar senha', 'A implementar.')}>
              <Text style={styles.forgotText}>Esqueceu a senha?</Text>
            </TouchableOpacity>
          </View>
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

          <TouchableOpacity
            style={[styles.primaryButton, loading && styles.disabledButton]}
            onPress={handleEmailLogin}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>Entrar</Text>}
          </TouchableOpacity>

          <View style={styles.registerRow}>
            <Text style={styles.registerText}>Ainda não tem conta? </Text>
            <TouchableOpacity onPress={() => router.push('/auth/responsible-register')}>
              <Text style={styles.registerLink}>Cadastre-se</Text>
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
  container: { paddingHorizontal: 28, paddingTop: 24, paddingBottom: 32 },
  subtitle: { fontSize: 14, color: Colors.textGray, textAlign: 'center', marginBottom: 24 },
  socialButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: Colors.border, borderRadius: 30,
    paddingVertical: 13, marginBottom: 12, backgroundColor: '#fff',
  },
  socialLogo: { width: 20, height: 20, position: 'absolute', left: 20 },
  socialText: { fontSize: 15, color: Colors.textDark, fontWeight: '500' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { marginHorizontal: 10, fontSize: 11, color: Colors.textGray, fontWeight: '600' },
  label: { fontSize: 13, color: Colors.textDark, fontWeight: '600', marginBottom: 6 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  forgotText: { fontSize: 13, color: Colors.primary },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border, borderRadius: 28,
    paddingHorizontal: 12, marginBottom: 16, backgroundColor: '#FAFAFA',
  },
  inputIcon: { fontSize: 14, marginRight: 8, color: Colors.textGray, width: 20, textAlign: 'center' },
  emailIcon: { fontSize: 24, marginRight: 8, marginBottom: 6, color: Colors.textGray, width: 20, textAlign: 'center' },
  input: { flex: 1, height: 48, fontSize: 15, color: Colors.textDark },
  eyeIcon: { fontSize: 18, paddingLeft: 8 },
  primaryButton: { backgroundColor: Colors.primary, borderRadius: 30, paddingVertical: 15, alignItems: 'center', marginTop: 4 },
  disabledButton: { opacity: 0.6 },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  registerRow: { flexDirection: 'row', justifyContent: 'center' },
  registerText: { fontSize: 14, color: Colors.textGray, marginTop: 8 },
  registerLink: { fontSize: 14, color: Colors.textDark, fontWeight: '600', marginTop: 8 },
});

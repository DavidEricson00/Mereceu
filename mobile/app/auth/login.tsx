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
import { router } from 'expo-router';
import { loginWithEmail, loginWithGoogle, loginWithApple } from '@/services/authService';

export default function LoginScreen() {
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
      const response = await loginWithEmail({ email: email.trim(), password });
      console.log('Login bem-sucedido:', response);
      // TODO: salvar token e navegar para home do pai
      // router.replace('/(tabs)');
    } catch (error) {
      Alert.alert('Erro', 'E-mail ou senha inválidos.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (): Promise<void> => {
    try {
      setLoading(true);
      const response = await loginWithGoogle();
      console.log('Google login:', response);
      // TODO: router.replace('/(tabs)');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível entrar com o Google.');
    } finally {
      setLoading(false);
    }
  };

  const handleAppleLogin = async (): Promise<void> => {
    try {
      setLoading(true);
      const response = await loginWithApple();
      console.log('Apple login:', response);
      // TODO: router.replace('/(tabs)');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível entrar com a Apple.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header Fixo */}
            <AuthHeader />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

            <Text style={styles.subtitle}>Acesse sua conta para continuar</Text>

            {/* Botão Google */}
            <TouchableOpacity style={styles.socialButton} onPress={handleGoogleLogin} disabled={loading}>
              <Image
                source={require('@/assets/images/logo-google.png')}
                style={styles.socialLogo}
                resizeMode="contain"
              />
              <Text style={styles.socialText}>Continuar com Google</Text>
            </TouchableOpacity>

            {/* Botão Apple */}
            <TouchableOpacity style={styles.socialButton} onPress={handleAppleLogin} disabled={loading}>
              <Image
                source={require('@/assets/images/logo-ios.png')}
                style={styles.socialLogo}
                resizeMode="contain"
              />
              <Text style={styles.socialText}>Continuar com Apple</Text>
            </TouchableOpacity>

            {/* Divisor */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OU USE E-MAIL</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* E-mail */}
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

            {/* Senha */}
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

            {/* Botão Entrar */}
            <TouchableOpacity
              style={[styles.primaryButton, loading && styles.disabledButton]}
              onPress={handleEmailLogin}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.primaryButtonText}>Entrar</Text>
              }
            </TouchableOpacity>

          {/* Cadastro — fora do card */}
          <View style={styles.registerRow}>
            <Text style={styles.registerText}>Ainda não tem conta? </Text>
            <TouchableOpacity onPress={() => router.push('/auth/register')}>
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
  container: {
    paddingHorizontal: 28, paddingTop: 24, paddingBottom: 32
  },

  subtitle: { fontSize: 14, color: Colors.textGray, textAlign: 'center', marginBottom: 24 },

  // Botões sociais
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 30,
    paddingVertical: 13,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  socialLogo: { width: 20, height: 20, position: 'absolute', left: 20 },
  socialText: { fontSize: 15, color: Colors.textDark, fontWeight: '500' },

  // Divisor
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { marginHorizontal: 10, fontSize: 11, color: Colors.textGray, fontWeight: '600' },

  // Campos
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

  // Botão entrar
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 30,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  disabledButton: { opacity: 0.6 },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  // Cadastro fora do card
  registerRow: { flexDirection: 'row', justifyContent: 'center' },
  registerText: { fontSize: 14, color: Colors.textGray, marginTop: 8},
  registerLink: { fontSize: 14, color: Colors.textDark, fontWeight: '600', marginTop: 8 },
});

import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';

export default function WelcomeScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        <Image
          source={require('@/assets/images/logo-principal.png')}
          style={styles.logoPrincipal}
          resizeMode="contain"
        />
        <Image
          source={require('@/assets/images/logo.png')}
          style={styles.logoTexto}
          resizeMode="contain"
        />

        <Text style={styles.subtitle}>
          <b>Transformando tarefas em conquistas</b>
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => router.push('/auth/select-login')}
        >
          <Text style={styles.buttonText}>Começar</Text>
        </TouchableOpacity>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  logoPrincipal: {
    width: 160,
    height: 160,
  },
  logoTexto: {
    width: 140,
    height: 60,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textGray,
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 24,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 30,
    paddingVertical: 16,
    paddingHorizontal: 48,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
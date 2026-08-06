import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';

export default function SelectLoginScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.container}>

        <Text style={styles.title}>Quem é você?</Text>
        <Text style={styles.subtitle}>
          Escolha seu perfil para criarmos o seu ambiente perfeito.
        </Text>

        {/* Responsável */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push('/auth/login')}
          activeOpacity={0.9}
        >
          <View style={styles.avatarCircle}>
            <Image
              source={require('@/assets/images/pai.png')}
              style={styles.avatarImage}
              resizeMode="cover"
            />
          </View>

          <Text style={styles.cardTitle}>Sou responsável</Text>
          <Text style={styles.cardText}>
            Organizo tarefas, aprovo recompensas e acompanho o desenvolvimento.
          </Text>

          <View style={styles.arrowCircle}>
            <Text style={styles.arrow}>→</Text>
          </View>
        </TouchableOpacity>

        {/* Filho */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push('/auth/family-login')}
          activeOpacity={0.9}
        >
          <View style={[styles.avatarCircle, styles.childCircle]}>
            <Image
              source={require('@/assets/images/filho.png')}
              style={styles.avatarImage}
              resizeMode="cover"
              />
          </View>

          <Text style={styles.cardTitle}>Sou filho</Text>
          <Text style={styles.cardText}>
            Completo minhas missões, conquisto pontos e resgato prêmios incríveis.
          </Text>

          <View style={styles.arrowCircle}>
            <Text style={styles.arrow}>→</Text>
          </View>
        </TouchableOpacity>

      </ScrollView>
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
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
  },

  title: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.textDark,
    textAlign: 'center',
    marginBottom: 10,
    marginTop: 16,
  },

  subtitle: {
    fontSize: 16,
    color: Colors.textGray,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 28,
    paddingHorizontal: 8,
    fontWeight: '400',
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    padding: 28,
    alignItems: 'center',
    marginBottom: 22,

    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 5,
  },

  avatarCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#E8EDFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },

  childCircle: {
    backgroundColor: '#FFE9D2',
  },

  avatarImage: {
    width: 92,
    height: 92,
    borderRadius: 46,
  },

  cardTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textDark,
    marginBottom: 12,
  },

  cardText: {
    fontSize: 15,
    color: Colors.textGray,
    textAlign: 'center',
    lineHeight: 23,
    marginBottom: 26,
    paddingHorizontal: 6,
  },

  arrowCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  arrow: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 0,
  },
});

import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';

interface Props {
  title?: string; // opcional — se tiver título (ex: "Entrar na conta")
}

export default function AuthHeader({ title }: Props) {
  return (
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Image
              source={require('@/assets/images/seta-voltar.png')}
              style={styles.backIcon}
              resizeMode="contain"
            />
          </TouchableOpacity>

      {title ? (
        <Text style={styles.title}>{title}</Text>
      ) : (
        <Image
          source={require('@/assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 90,
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingBottom: 12,
  },

  backButton: {
    position: 'absolute',
    left: 24,
    bottom: 12,
    padding: 8,
  },

  backIcon: {
    width: 20,
    height: 20,
  },

  logo: {
    width: 160,
    height: 50,
    marginBottom: -4,
  },

  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: 8,
  },
});
import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';

export default function StoreScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Loja</Text>
      <Text style={styles.description}>
        Nenhuma recompensa disponível no momento.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 24,
  },
  title: {
    color: Colors.textDark,
    fontSize: 24,
    fontWeight: '700',
  },
  description: {
    color: Colors.textGray,
    fontSize: 15,
    marginTop: 12,
  },
});
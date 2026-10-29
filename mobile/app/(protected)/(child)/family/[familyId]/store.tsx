import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';

export default function ChildStoreScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Loja</Text>

      <Text style={styles.emptyText}>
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
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 24,
  },
  emptyText: {
    color: Colors.textGray,
    fontSize: 15,
  },
});
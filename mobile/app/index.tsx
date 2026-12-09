import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { AUTH_ROLES } from '@/constants/auth';
import { useAuth } from '@/context/AuthContext';

export default function Index() {
  const { status, session } = useAuth();

  if (status === 'loading') {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (status === 'authenticated' && session) {
    return session.role === AUTH_ROLES.RESPONSIBLE
      ? <Redirect href="/(protected)/(responsible)/(main)/home" />
      : <Redirect href="/(protected)/(child)/(main)/home" />;
  }

  return <Redirect href="/welcome" />;
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
});


import {
  router,
  useGlobalSearchParams,
} from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import ChildPointsCard from '@/components/ChildPointsCard';
import ScreenScrollView from '@/components/Screen';
import { Colors } from '@/constants/colors';
import { useChildPoints } from '@/hooks/use-child-points';
import { useChildSession } from '@/hooks/use-child-session';
import { leaveFamily } from '@/services/familyService';

export default function ChildFamilyScreen() {
  const { familyId } = useGlobalSearchParams<{
    familyId: string;
  }>();

  const { session } = useChildSession();

  const [isLeaving, setIsLeaving] = useState(false);

  const {
    family,
    familyName,
    points,
    isLoading,
    isRefreshing,
    errorMessage,
    refresh,
    retry,
  } = useChildPoints(familyId);

  const otherChildren =
    family?.children.filter(
      (item) => item.childId !== session.user.id,
    ) ?? [];

  function handleLeaveFamily() {
    Alert.alert(
      'Sair da família',
      'Deseja realmente sair desta família? Sua conta não será excluída.',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: confirmLeaveFamily,
        },
      ],
    );
  }

  async function confirmLeaveFamily() {
    if (!familyId) {
      return;
    }

    try {
      setIsLeaving(true);

      await leaveFamily(familyId);

      router.replace(
        '/(protected)/(child)/(main)/home',
      );
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível sair da família.',
      );

      setIsLeaving(false);
    }
  }

  return (
    <ScreenScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refresh}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
    >
      <ChildPointsCard
        points={points}
        familyName={familyName}
        isLoading={isLoading}
        errorMessage={errorMessage}
        onRetry={retry}
      />

      {family && !errorMessage && (
        <>
          <Text style={styles.sectionTitle}>
            Responsáveis
          </Text>

          {family.responsibles.length === 0 ? (
            <Text style={styles.emptyText}>
              Nenhum responsável encontrado.
            </Text>
          ) : (
            family.responsibles.map((item) => (
              <View
                key={item.id}
                style={styles.memberCard}
              >
                <Text style={styles.memberName}>
                  {item.responsible.name}
                </Text>

                <Text style={styles.memberInfo}>
                  {item.role === 'ADMINISTRADOR'
                    ? 'Administrador'
                    : 'Responsável'}
                </Text>
              </View>
            ))
          )}

          <Text style={styles.sectionTitle}>
            Outras crianças
          </Text>

          {otherChildren.length === 0 ? (
            <Text style={styles.emptyText}>
              Não há outras crianças nesta família.
            </Text>
          ) : (
            otherChildren.map((item) => (
              <View
                key={item.id}
                style={styles.memberCard}
              >
                <Text style={styles.memberName}>
                  {item.child.name}
                </Text>

                <Text style={styles.memberInfo}>
                  @{item.child.username}
                </Text>
              </View>
            ))
          )}

          <View style={styles.leaveSection}>
            <TouchableOpacity
              style={[
                styles.leaveButton,
                isLeaving &&
                  styles.leaveButtonDisabled,
              ]}
              onPress={handleLeaveFamily}
              disabled={isLeaving}
            >
              {isLeaving ? (
                <ActivityIndicator color="#C62828" />
              ) : (
                <Text style={styles.leaveButtonText}>
                  Sair da família
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
    padding: 24,
    paddingBottom: 40,
  },
  sectionTitle: {
    color: Colors.textDark,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 12,
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
  },
  memberName: {
    color: Colors.textDark,
    fontSize: 16,
    fontWeight: '600',
  },
  memberInfo: {
    color: Colors.textGray,
    fontSize: 14,
    marginTop: 4,
  },
  emptyText: {
    color: Colors.textGray,
    fontSize: 14,
  },
  leaveSection: {
    marginTop: 32,
  },
  leaveButton: {
    borderWidth: 1,
    borderColor: '#C62828',
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
  },
  leaveButtonDisabled: {
    borderColor: Colors.border,
    opacity: 0.6,
  },
  leaveButtonText: {
    color: '#C62828',
    fontSize: 16,
    fontWeight: '700',
  },
});

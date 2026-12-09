import { router, useGlobalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import ChildPointsCard from '@/components/ChildPointsCard';
import ScreenScrollView from '@/components/Screen';
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ListItem,
  LoadingState,
  PointsBadge,
  SectionTitle,
  useToast,
} from '@/components/ui';
import { APP_ICONS, Colors, Spacing } from '@/constants/theme';
import { useChildPoints } from '@/hooks/use-child-points';
import { useChildSession } from '@/hooks/use-child-session';
import { leaveFamily } from '@/services/familyService';

export default function ChildFamilyScreen() {
  const { familyId } = useGlobalSearchParams<{ familyId: string }>();
  const { session } = useChildSession();
  const toast = useToast();

  const [isLeaving, setIsLeaving] = useState(false);
  const [confirmLeaveVisible, setConfirmLeaveVisible] = useState(false);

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

  const sortedChildren = [...(family?.children ?? [])].sort((a, b) => {
    if (a.childId === session.user.id) return -1;
    if (b.childId === session.user.id) return 1;
    return b.points - a.points;
  });

  async function confirmLeaveFamily() {
    if (!familyId) {
      return;
    }

    try {
      setIsLeaving(true);
      await leaveFamily(familyId);
      setConfirmLeaveVisible(false);
      toast.info('Você saiu da família.');
      router.replace('/(protected)/(child)/(main)/home');
    } catch (error) {
      toast.error(
        getFriendlyApiErrorMessage(error, 'Não foi possível sair da família.'),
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
          onRefresh={() => void refresh()}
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
        onRetry={() => void retry()}
      />

      {isLoading ? (
        <LoadingState count={2} cardHeight={72} />
      ) : family && !errorMessage ? (
        <>
          <SectionTitle title="Responsáveis" />

          {family.responsibles.length === 0 ? (
            <EmptyState
              icon={APP_ICONS.family}
              title="Nenhum responsável encontrado"
            />
          ) : (
            <View style={styles.list}>
              {family.responsibles.map((item) => (
                <ListItem
                  key={item.id}
                  title={item.responsible.name}
                  left={
                    <Avatar
                      name={item.responsible.name}
                      uri={item.responsible.photoUrl}
                      size={44}
                    />
                  }
                  right={
                    <Badge
                      label={
                        item.role === 'ADMINISTRADOR'
                          ? 'Administrador'
                          : 'Responsável'
                      }
                      tone={
                        item.role === 'ADMINISTRADOR' ? 'primary' : 'neutral'
                      }
                    />
                  }
                />
              ))}
            </View>
          )}

          <SectionTitle title="Crianças da família" />

          {sortedChildren.length === 0 ? (
            <EmptyState
              icon={APP_ICONS.profile}
              title="Nenhuma criança encontrada"
              description="As crianças vinculadas a esta família aparecerão aqui."
            />
          ) : (
            <View style={styles.list}>
              {sortedChildren.map((item) => {
                const isMe = item.childId === session.user.id;

                return (
                  <ListItem
                    key={item.id}
                    title={isMe ? `${item.child.name} (você)` : item.child.name}
                    subtitle={`@${item.child.username}`}
                    style={isMe ? styles.selfCard : undefined}
                    left={
                      <Avatar
                        name={item.child.name}
                        uri={item.child.photoUrl}
                        size={44}
                      />
                    }
                    right={<PointsBadge points={item.points} size="md" />}
                  />
                );
              })}
            </View>
          )}

          <View style={styles.leaveSection}>
            <Button
              title="Sair da família"
              icon={APP_ICONS.logout}
              variant="danger"
              fullWidth
              loading={isLeaving}
              onPress={() => setConfirmLeaveVisible(true)}
            />
          </View>
        </>
      ) : null}

      <ConfirmDialog
        visible={confirmLeaveVisible}
        title="Sair da família?"
        message="Você deixará de ver as tarefas e recompensas desta família. Sua conta não será excluída."
        confirmLabel="Sair"
        tone="danger"
        loading={isLeaving}
        onConfirm={() => void confirmLeaveFamily()}
        onCancel={() => setConfirmLeaveVisible(false)}
      />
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    gap: Spacing.lg,
  },
  list: {
    gap: Spacing.sm,
  },
  selfCard: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySurface,
  },
  leaveSection: {
    marginTop: Spacing.md,
  },
});

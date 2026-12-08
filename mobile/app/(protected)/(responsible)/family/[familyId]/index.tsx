import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import ChildMemberPointsCard from '@/components/ChildMemberPointsCard';
import ScreenScrollView from '@/components/Screen';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionTitle,
} from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
} from '@/constants/theme';
import type { FamilyDetailsResponse } from '@/schemas/family/family-management.schema';
import { getFamilyById } from '@/services/familyService';

export default function ResponsibleFamilyHomeScreen() {
  const { familyId } = useLocalSearchParams<{ familyId: string }>();

  const [family, setFamily] = useState<FamilyDetailsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadFamily = useCallback(
    async (refreshing = false) => {
      if (!familyId) {
        setErrorMessage('Família inválida.');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(!refreshing);
        setIsRefreshing(refreshing);
        setErrorMessage(null);

        const result = await getFamilyById(familyId);
        setFamily(result);
      } catch (error) {
        setErrorMessage(getFriendlyApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [familyId],
  );

  useFocusEffect(
    useCallback(() => {
      void loadFamily();
    }, [loadFamily]),
  );

  if (isLoading) {
    return (
      <View style={styles.standaloneState}>
        <LoadingState count={3} />
      </View>
    );
  }

  if (errorMessage || !family) {
    return (
      <View style={styles.standaloneState}>
        <ErrorState
          message={errorMessage ?? 'Não foi possível carregar a família.'}
          onRetry={() => void loadFamily()}
        />
      </View>
    );
  }

  const pendingReviews = family.tasks.filter(
    (task) => task.status === 'EM_ANALISE',
  ).length;
  const openTasks = family.tasks.filter(
    (task) => task.status === 'ABERTA',
  ).length;

  return (
    <ScreenScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void loadFamily(true)}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
    >
      <View style={styles.headerBlock}>
        <AppText variant="title">{family.name}</AppText>
        <AppText variant="body" color="textSecondary">
          Acompanhe as atividades, revisões e pontos das crianças.
        </AppText>
      </View>

      {pendingReviews > 0 ? (
        <Card variant="gold" style={styles.pendingBanner}>
          <View style={styles.pendingHeader}>
            <View style={styles.pendingIconCircle}>
              <Ionicons
                name={APP_ICONS.review}
                size={IconSize.md}
                color={Colors.goldDark}
              />
            </View>
            <View style={styles.pendingText}>
              <AppText variant="subtitle" color="goldDark">
                {pendingReviews === 1
                  ? '1 atividade aguardando revisão'
                  : `${pendingReviews} atividades aguardando revisão`}
              </AppText>
              <AppText variant="caption" color="goldDark">
                Revise para liberar os pontos das crianças.
              </AppText>
            </View>
          </View>

          <Button
            title="Ir para revisão"
            variant="primary"
            icon={APP_ICONS.success}
            haptic
            onPress={() =>
              router.push({
                pathname: '/(protected)/(responsible)/family/[familyId]/review',
                params: { familyId },
              })
            }
          />
        </Card>
      ) : null}

      <View style={styles.statsGrid}>
        <Card variant="elevated" style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: Colors.primarySoft }]}>
            <Ionicons
              name={APP_ICONS.tasks}
              size={IconSize.md}
              color={Colors.primary}
            />
          </View>
          <AppText variant="pointsMedium" color="textDark">
            {openTasks}
          </AppText>
          <AppText variant="caption" color="textGray">
            Tarefas abertas
          </AppText>
        </Card>

        <Card variant="elevated" style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: Colors.goldSoft }]}>
            <Ionicons
              name={APP_ICONS.review}
              size={IconSize.md}
              color={Colors.goldDark}
            />
          </View>
          <AppText variant="pointsMedium" color="textDark">
            {pendingReviews}
          </AppText>
          <AppText variant="caption" color="textGray">
            Em revisão
          </AppText>
        </Card>

        <Card variant="elevated" style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: Colors.successSoft }]}>
            <Ionicons
              name={APP_ICONS.child}
              size={IconSize.md}
              color={Colors.success}
            />
          </View>
          <AppText variant="pointsMedium" color="textDark">
            {family.children.length}
          </AppText>
          <AppText variant="caption" color="textGray">
            Crianças
          </AppText>
        </Card>

        <Card variant="elevated" style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: Colors.primarySoft }]}>
            <Ionicons
              name={APP_ICONS.family}
              size={IconSize.md}
              color={Colors.primary}
            />
          </View>
          <AppText variant="pointsMedium" color="textDark">
            {family.responsibles.length}
          </AppText>
          <AppText variant="caption" color="textGray">
            Responsáveis
          </AppText>
        </Card>
      </View>

      <View style={styles.quickActions}>
        <Button
          title="Tarefas"
          variant="primary"
          icon={APP_ICONS.tasks}
          onPress={() =>
            router.push({
              pathname: '/(protected)/(responsible)/family/[familyId]/tasks',
              params: { familyId },
            })
          }
          style={styles.quickActionButton}
        />
        <Button
          title="Loja"
          variant="secondary"
          icon={APP_ICONS.store}
          onPress={() =>
            router.push({
              pathname: '/(protected)/(responsible)/family/[familyId]/store',
              params: { familyId },
            })
          }
          style={styles.quickActionButton}
        />
      </View>

      <View style={styles.section}>
        <SectionTitle title="Pontos das crianças" />

        {family.children.length === 0 ? (
          <EmptyState
            icon={APP_ICONS.child}
            title="Nenhuma criança na família"
            description="Adicione crianças na aba Família para começar a pontuação."
          />
        ) : (
          <View style={styles.childrenList}>
            {family.children.map((item) => (
              <ChildMemberPointsCard
                key={item.id}
                name={item.child.name}
                username={item.child.username}
                photoUrl={item.child.photoUrl}
                points={item.points}
              />
            ))}
          </View>
        )}
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  standaloneState: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
    justifyContent: 'center',
  },
  headerBlock: {
    gap: Spacing.xxs,
  },
  pendingBanner: {
    gap: Spacing.md,
  },
  pendingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  pendingIconCircle: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingText: {
    flex: 1,
    gap: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  statCard: {
    width: '48%',
    flexGrow: 1,
    gap: Spacing.xs,
  },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  quickActionButton: {
    flex: 1,
  },
  section: {
    gap: Spacing.sm,
  },
  childrenList: {
    gap: Spacing.sm,
  },
});

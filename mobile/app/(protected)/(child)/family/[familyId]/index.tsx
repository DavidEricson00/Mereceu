import { Ionicons } from '@expo/vector-icons';
import { router, useGlobalSearchParams } from 'expo-router';
import { RefreshControl, StyleSheet, View } from 'react-native';

import ChildPointsCard from '@/components/ChildPointsCard';
import ScreenScrollView from '@/components/Screen';
import {
  AppText,
  Button,
  EmptyState,
  ListItem,
  LoadingState,
  PointsBadge,
  SectionTitle,
} from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
  TASK_CATEGORY_ICONS,
} from '@/constants/theme';
import { useChildPoints } from '@/hooks/use-child-points';
import { useChildSession } from '@/hooks/use-child-session';

export default function ChildFamilyHomeScreen() {
  const { session } = useChildSession();
  const { familyId } = useGlobalSearchParams<{ familyId: string }>();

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

  const openTasks =
    family?.tasks.filter((task) => task.status === 'ABERTA') ?? [];
  const nextTasks = openTasks.slice(0, 3);
  const activeRewardsCount = family?.rewards.length ?? 0;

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
      <View style={styles.greetingRow}>
        <AppText variant="title">Oi, {session.user.name}!</AppText>
        <AppText variant="body" color="textSecondary">
          Complete tarefas para ganhar pontos nesta família.
        </AppText>
      </View>

      <ChildPointsCard
        points={points}
        familyName={familyName}
        isLoading={isLoading}
        errorMessage={errorMessage}
        onRetry={() => void retry()}
      />

      {isLoading ? (
        <LoadingState count={2} cardHeight={80} />
      ) : family && !errorMessage ? (
        <>
          <View style={styles.quickActions}>
            <Button
              title={
                openTasks.length > 0
                  ? `Ver ${openTasks.length} ${openTasks.length === 1 ? 'tarefa aberta' : 'tarefas abertas'}`
                  : 'Ver minhas tarefas'
              }
              icon={APP_ICONS.tasks}
              size="lg"
              fullWidth
              haptic
              onPress={() =>
                router.push({
                  pathname: '/(protected)/(child)/family/[familyId]/tasks',
                  params: { familyId: family.id },
                })
              }
            />

            <Button
              title={
                activeRewardsCount > 0
                  ? `Explorar loja (${activeRewardsCount})`
                  : 'Ir para a loja'
              }
              icon={APP_ICONS.store}
              variant="gold"
              size="lg"
              fullWidth
              haptic
              onPress={() =>
                router.push({
                  pathname: '/(protected)/(child)/family/[familyId]/store',
                  params: { familyId: family.id },
                })
              }
            />
          </View>

          <SectionTitle
            title="Próximas tarefas"
            subtitle="Toque para ver detalhes e enviar"
          />

          {nextTasks.length === 0 ? (
            <EmptyState
              icon={APP_ICONS.tasks}
              title="Nenhuma tarefa aberta agora"
              description="Quando seu responsável criar novas tarefas, elas vão aparecer aqui."
            />
          ) : (
            <View style={styles.list}>
              {nextTasks.map((task) => (
                <ListItem
                  key={task.id}
                  title={task.title}
                  subtitle={
                    task.requiredProof
                      ? 'Precisa de foto de comprovação'
                      : 'Sem foto obrigatória'
                  }
                  left={
                    <View style={styles.taskIconBox}>
                      <Ionicons
                        name={TASK_CATEGORY_ICONS[task.category]}
                        size={IconSize.sm}
                        color={Colors.primary}
                      />
                    </View>
                  }
                  right={<PointsBadge points={task.points} prefix="+" />}
                  showChevron
                  onPress={() =>
                    router.push({
                      pathname: '/(protected)/(child)/family/[familyId]/tasks',
                      params: { familyId: family.id },
                    })
                  }
                />
              ))}
            </View>
          )}
        </>
      ) : null}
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
  greetingRow: {
    gap: 2,
  },
  quickActions: {
    gap: Spacing.sm,
  },
  list: {
    gap: Spacing.sm,
  },
  taskIconBox: {
    width: 42,
    height: 42,
    borderRadius: Radius.full,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

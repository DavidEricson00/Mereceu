import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import ScreenScrollView from '@/components/Screen';
import {
  AppText,
  Avatar,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  FilterChips,
  LoadingState,
  PointsBadge,
  SectionTitle,
  type FilterChipOption,
} from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
} from '@/constants/theme';
import type { FamilyDetailsResponse } from '@/schemas/family/family-management.schema';
import type { RewardRedemptionResponse } from '@/schemas/reward-redemption/reward-redemption-response.schema';
import type { TaskCompletionResponse } from '@/schemas/task-completion/task-completion-response.schema';
import { getFamilyById } from '@/services/familyService';
import { getRewardRedemptions } from '@/services/rewardRedemptionService';
import { getTaskCompletions } from '@/services/taskCompletionService';

type HistoryKindFilter = 'ALL' | 'TASK' | 'REDEMPTION';
type HistoryStatusFilter = 'ALL' | 'APPROVED' | 'REJECTED';

interface HistoryItem {
  id: string;
  kind: 'TASK' | 'REDEMPTION';
  title: string;
  deletedSourceLabel: string | null;
  points: number;
  approved: boolean;
  decidedAt: Date;
  rejectionReason: string | null;
  child: {
    id: string;
    name: string;
    photoUrl: string | null;
  };
}

interface HistoryScreenProps {
  familyId: string | undefined;
  role: 'child' | 'responsible';
  childId?: string;
}

const KIND_OPTIONS: readonly FilterChipOption<HistoryKindFilter>[] = [
  { value: 'ALL', label: 'Tudo' },
  { value: 'TASK', label: 'Tarefas', icon: APP_ICONS.tasks },
  { value: 'REDEMPTION', label: 'Resgates', icon: APP_ICONS.rewards },
];

const STATUS_OPTIONS: readonly FilterChipOption<HistoryStatusFilter>[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'APPROVED', label: 'Aprovados', icon: APP_ICONS.success },
  { value: 'REJECTED', label: 'Recusados', icon: APP_ICONS.error },
];

function formatDate(date: Date): string {
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function mapTaskCompletions(
  completions: TaskCompletionResponse[],
): HistoryItem[] {
  return completions
    .filter((c) => c.status === 'APROVADA' || c.status === 'RECUSADA')
    .map((c) => ({
      id: `task:${c.id}`,
      kind: 'TASK',
      title: c.taskTitle,
      deletedSourceLabel: c.taskId === null ? 'Tarefa excluída' : null,
      points: c.taskPoints,
      approved: c.status === 'APROVADA',
      decidedAt: c.reviewedAt ?? c.completedAt,
      rejectionReason: c.rejectionReason,
      child: {
        id: c.child.id,
        name: c.child.name,
        photoUrl: c.child.photoUrl,
      },
    }));
}

function mapRedemptions(
  redemptions: RewardRedemptionResponse[],
): HistoryItem[] {
  return redemptions
    .filter((r) => r.status === 'APROVADO' || r.status === 'RECUSADO')
    .map((r) => ({
      id: `redemption:${r.id}`,
      kind: 'REDEMPTION',
      title: r.rewardName,
      deletedSourceLabel: r.rewardId === null ? 'Recompensa excluída' : null,
      points: r.costPoints,
      approved: r.status === 'APROVADO',
      decidedAt: r.approvedAt ?? r.createdAt,
      rejectionReason: null,
      child: {
        id: r.child.id,
        name: r.child.name,
        photoUrl: r.child.photoUrl,
      },
    }));
}

export function HistoryScreen({ familyId, role, childId }: HistoryScreenProps) {
  const isResponsible = role === 'responsible';

  const [kindFilter, setKindFilter] = useState<HistoryKindFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<HistoryStatusFilter>('ALL');
  const [selectedChildId, setSelectedChildId] = useState<string>('ALL');

  const [items, setItems] = useState<HistoryItem[]>([]);
  const [familyChildren, setFamilyChildren] = useState<
    FamilyDetailsResponse['children']
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadHistory = useCallback(
    async (refreshing = false) => {
      if (!familyId) {
        setErrorMessage('Família não identificada.');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(!refreshing);
        setIsRefreshing(refreshing);
        setErrorMessage(null);

        const filterChild = isResponsible ? undefined : childId;

        const [completions, redemptions, family] = await Promise.all([
          getTaskCompletions(
            familyId,
            filterChild ? { childId: filterChild } : {},
          ),
          getRewardRedemptions(
            familyId,
            filterChild ? { childId: filterChild } : {},
          ),
          isResponsible
            ? getFamilyById(familyId).catch(() => null)
            : Promise.resolve(null),
        ]);

        const merged = [
          ...mapTaskCompletions(completions),
          ...mapRedemptions(redemptions),
        ].sort((a, b) => b.decidedAt.getTime() - a.decidedAt.getTime());

        setItems(merged);
        if (family) {
          setFamilyChildren(family.children);
        }
      } catch (error) {
        setErrorMessage(
          getFriendlyApiErrorMessage(
            error,
            'Não foi possível carregar o histórico.',
          ),
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [familyId, isResponsible, childId],
  );

  useFocusEffect(
    useCallback(() => {
      void loadHistory();
    }, [loadHistory]),
  );

  const childOptions = useMemo<FilterChipOption<string>[]>(() => {
    const map = new Map<string, string>();
    for (const fc of familyChildren) {
      map.set(fc.childId, fc.child.name);
    }
    for (const item of items) {
      if (!map.has(item.child.id)) {
        map.set(item.child.id, item.child.name);
      }
    }

    return [
      { value: 'ALL', label: 'Todas as crianças' },
      ...Array.from(map.entries()).map(([id, name]) => ({
        value: id,
        label: name,
      })),
    ];
  }, [familyChildren, items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (kindFilter !== 'ALL' && item.kind !== kindFilter) return false;
      if (statusFilter === 'APPROVED' && !item.approved) return false;
      if (statusFilter === 'REJECTED' && item.approved) return false;
      if (
        isResponsible &&
        selectedChildId !== 'ALL' &&
        item.child.id !== selectedChildId
      ) {
        return false;
      }
      return true;
    });
  }, [items, kindFilter, statusFilter, isResponsible, selectedChildId]);

  const hasActiveFilter =
    kindFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    (isResponsible && selectedChildId !== 'ALL');

  return (
    <ScreenScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void loadHistory(true)}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
    >
      <View style={styles.headerBlock}>
        <AppText variant="title">Histórico</AppText>
        <AppText variant="body" color="textSecondary">
          {isResponsible
            ? 'Acompanhe todas as tarefas e resgates já aprovados ou recusados.'
            : 'Veja todas as suas tarefas e resgates já decididos.'}
        </AppText>
      </View>

      <View style={styles.filtersBlock}>
        <FilterChips
          options={KIND_OPTIONS}
          selected={kindFilter}
          onSelect={setKindFilter}
        />
        <FilterChips
          options={STATUS_OPTIONS}
          selected={statusFilter}
          onSelect={setStatusFilter}
        />
        {isResponsible && childOptions.length > 2 ? (
          <FilterChips
            options={childOptions}
            selected={selectedChildId}
            onSelect={setSelectedChildId}
          />
        ) : null}
      </View>

      {isLoading ? (
        <LoadingState count={3} />
      ) : errorMessage ? (
        <ErrorState
          message={errorMessage}
          onRetry={() => void loadHistory()}
        />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={APP_ICONS.history}
          title={
            items.length === 0
              ? 'Nenhum registro ainda'
              : 'Nenhum item com estes filtros'
          }
          description={
            items.length === 0
              ? 'As tarefas e resgates aprovados ou recusados aparecerão aqui.'
              : 'Tente limpar os filtros para ver todo o histórico.'
          }
          actionLabel={hasActiveFilter ? 'Limpar filtros' : undefined}
          onAction={
            hasActiveFilter
              ? () => {
                  setKindFilter('ALL');
                  setStatusFilter('ALL');
                  setSelectedChildId('ALL');
                }
              : undefined
          }
        />
      ) : (
        <View style={styles.list}>
          <SectionTitle
            title={
              filteredItems.length === 1
                ? '1 registro'
                : `${filteredItems.length} registros`
            }
          />

          {filteredItems.map((item) => {
            const isTask = item.kind === 'TASK';
            const statusLabel = item.approved
              ? isTask
                ? 'Aprovada'
                : 'Aprovado'
              : isTask
                ? 'Recusada'
                : 'Recusado';

            return (
              <Card key={item.id} variant="elevated" style={styles.card}>
                {isResponsible ? (
                  <View style={styles.childRow}>
                    <Avatar
                      name={item.child.name}
                      uri={item.child.photoUrl}
                      size={36}
                    />
                    <AppText
                      variant="bodySemiBold"
                      numberOfLines={1}
                      style={styles.childName}
                    >
                      {item.child.name}
                    </AppText>
                  </View>
                ) : null}

                <View style={styles.topRow}>
                  <View style={styles.badgesGroup}>
                    <Badge
                      label={isTask ? 'Tarefa' : 'Resgate'}
                      tone="primary"
                      icon={isTask ? APP_ICONS.tasks : APP_ICONS.rewards}
                    />
                    <Badge
                      label={statusLabel}
                      tone={item.approved ? 'success' : 'danger'}
                      icon={item.approved ? APP_ICONS.success : APP_ICONS.error}
                    />
                  </View>

                  <PointsBadge
                    points={item.points}
                    prefix={
                      item.approved ? (isTask ? '+' : '-') : undefined
                    }
                    size="sm"
                  />
                </View>

                <View style={styles.titleBlock}>
                  <AppText variant="subtitle">{item.title}</AppText>
                  {item.deletedSourceLabel ? (
                    <AppText variant="caption" color="textGray">
                      {item.deletedSourceLabel}
                    </AppText>
                  ) : null}
                </View>

                <View style={styles.dateRow}>
                  <Ionicons
                    name={APP_ICONS.calendar}
                    size={IconSize.xs}
                    color={Colors.textGray}
                  />
                  <AppText variant="caption" color="textGray">
                    Decidido em {formatDate(item.decidedAt)}
                  </AppText>
                </View>

                {item.rejectionReason ? (
                  <View style={styles.reasonBox}>
                    <AppText variant="caption" color="danger">
                      Motivo: {item.rejectionReason}
                    </AppText>
                  </View>
                ) : null}

                {!isTask && !item.approved ? (
                  <AppText variant="caption" color="textGray">
                    Pontos devolvidos ao saldo.
                  </AppText>
                ) : null}
              </Card>
            );
          })}
        </View>
      )}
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
    gap: Spacing.md,
  },
  headerBlock: {
    gap: Spacing.xxs,
  },
  filtersBlock: {
    gap: Spacing.xs,
  },
  list: {
    gap: Spacing.md,
  },
  card: {
    gap: Spacing.sm,
  },
  childRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  childName: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  badgesGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  titleBlock: {
    gap: 2,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  reasonBox: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    padding: Spacing.sm,
  },
});

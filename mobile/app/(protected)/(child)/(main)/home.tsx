import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import { FamilyCard } from '@/components/FamilyCard';
import { JoinFamilyModal } from '@/components/JoinFamilyModal';
import ScreenScrollView from '@/components/Screen';
import {
  AppText,
  Avatar,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionTitle,
} from '@/components/ui';
import { APP_ICONS, Colors, Spacing } from '@/constants/theme';
import { useChildSession } from '@/hooks/use-child-session';
import type {
  FamilySummary,
  FamilySummaryAdmin,
} from '@/schemas/family/family-response.schema';
import { getFamilies } from '@/services/familyService';

export default function ChildHomeScreen() {
  const { session } = useChildSession();

  const [families, setFamilies] = useState<
    (FamilySummary | FamilySummaryAdmin)[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isJoinModalVisible, setIsJoinModalVisible] = useState(false);

  const loadFamilies = useCallback(async (refresh = false) => {
    try {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      const result = await getFamilies();
      setFamilies(result);
    } catch (error) {
      setErrorMessage(
        getFriendlyApiErrorMessage(
          error,
          'Não foi possível carregar suas famílias.',
        ),
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFamilies();
    }, [loadFamilies]),
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenScrollView
        style={styles.screen}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadFamilies(true)}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        <View style={styles.heroRow}>
          <Avatar
            name={session.user.name}
            uri={session.user.photoUrl}
            size={54}
          />
          <View style={styles.heroText}>
            <AppText variant="title" numberOfLines={1}>
              Oi, {session.user.name}!
            </AppText>
            <AppText variant="body" color="textSecondary">
              Escolha uma família para ver suas tarefas e pontos.
            </AppText>
          </View>
        </View>

        <SectionTitle
          title="Suas famílias"
          subtitle="Cada família tem seu próprio saldo de pontos."
        />

        <View style={styles.familyList}>
          {isLoading ? (
            <LoadingState count={2} cardHeight={80} />
          ) : errorMessage ? (
            <ErrorState
              message={errorMessage}
              onRetry={() => void loadFamilies()}
            />
          ) : families.length === 0 ? (
            <EmptyState
              icon={APP_ICONS.family}
              tone="gold"
              title="Nenhuma família ainda"
              description="Peça o código de convite ao seu responsável para começar."
              actionLabel="Entrar em uma família"
              onAction={() => setIsJoinModalVisible(true)}
            />
          ) : (
            families.map((family) => (
              <FamilyCard
                key={family.id}
                family={family}
                onPress={() =>
                  router.push({
                    pathname: '/(protected)/(child)/family/[familyId]',
                    params: { familyId: family.id },
                  })
                }
              />
            ))
          )}
        </View>

        {!isLoading && !errorMessage && families.length > 0 ? (
          <Button
            title="Entrar em outra família"
            icon={APP_ICONS.key}
            variant="secondary"
            size="lg"
            fullWidth
            onPress={() => setIsJoinModalVisible(true)}
          />
        ) : null}

        <JoinFamilyModal
          visible={isJoinModalVisible}
          onClose={() => setIsJoinModalVisible(false)}
          onJoined={() => void loadFamilies()}
        />
      </ScreenScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  screen: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    gap: Spacing.lg,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  heroText: {
    flex: 1,
    gap: 2,
  },
  familyList: {
    gap: Spacing.sm,
  },
});

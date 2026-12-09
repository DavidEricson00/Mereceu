import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card } from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
} from '@/constants/theme';
import type {
  FamilySummary,
  FamilySummaryAdmin,
} from '@/schemas/family/family-response.schema';

interface FamilyCardProps {
  family: FamilySummary | FamilySummaryAdmin;
  onPress?: () => void;
}

export function FamilyCard({ family, onPress }: FamilyCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Acessar família ${family.name}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [pressed && onPress ? styles.pressed : null]}
    >
      <Card style={styles.card}>
        <View style={styles.row}>
          <View style={styles.iconCircle}>
            <Ionicons
              name={APP_ICONS.family}
              size={IconSize.md}
              color={Colors.primary}
            />
          </View>

          <View style={styles.info}>
            <AppText variant="headline" numberOfLines={1}>
              {family.name}
            </AppText>
            <AppText variant="caption" color="textGray">
              Toque para abrir a família
            </AppText>
          </View>

          <Ionicons
            name={APP_ICONS.chevronRight}
            size={IconSize.md}
            color={Colors.primary}
          />
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: Spacing.md,
  },
  pressed: {
    opacity: 0.78,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: Radius.full,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 2,
  },
});

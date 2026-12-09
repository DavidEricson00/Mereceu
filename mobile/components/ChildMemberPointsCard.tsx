import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Card,
  PointsBadge,
  SkeletonBox,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';

interface ChildMemberPointsCardProps {
  name: string;
  username: string;
  photoUrl?: string | null;
  points: number | null;
  isLoading?: boolean;
  errorMessage?: string | null;
  onRefreshPhotoUrl?: () => Promise<string | null>;
}

export default function ChildMemberPointsCard({
  name,
  username,
  photoUrl,
  points,
  isLoading = false,
  errorMessage,
  onRefreshPhotoUrl,
}: ChildMemberPointsCardProps) {
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Avatar
          name={name}
          uri={photoUrl}
          size={46}
          onRefreshUrl={onRefreshPhotoUrl}
        />

        <View style={styles.info}>
          <AppText variant="bodyBold" numberOfLines={1}>
            {name}
          </AppText>
          <AppText variant="caption" color="textGray" numberOfLines={1}>
            @{username}
          </AppText>
        </View>

        <View style={styles.pointsBox}>
          {isLoading ? (
            <SkeletonBox width={72} height={28} />
          ) : errorMessage ? (
            <AppText variant="caption" color="danger">
              Indisponível
            </AppText>
          ) : (
            <PointsBadge points={points ?? 0} size="sm" />
          )}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  pointsBox: {
    flexShrink: 0,
  },
});

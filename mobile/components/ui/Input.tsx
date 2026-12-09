import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { AppText } from '@/components/ui/AppText';
import {
  APP_ICONS,
  Colors,
  FontFamily,
  IconSize,
  Radius,
  Spacing,
  TouchTarget,
  type AppIconName,
} from '@/constants/theme';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  helperText?: string;
  icon?: AppIconName;
  isPassword?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

export function Input({
  label,
  error,
  helperText,
  icon,
  isPassword = false,
  containerStyle,
  style,
  editable = true,
  ...props
}: InputProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  const borderColor = error
    ? Colors.danger
    : focused
      ? Colors.primary
      : Colors.border;

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <AppText variant="label" style={styles.label}>
          {label}
        </AppText>
      ) : null}

      <View
        style={[
          styles.field,
          { borderColor },
          !editable && styles.fieldDisabled,
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={IconSize.sm}
            color={focused ? Colors.primary : Colors.textGray}
          />
        ) : null}

        <TextInput
          placeholderTextColor={Colors.textMuted}
          editable={editable}
          secureTextEntry={isPassword ? hidden : props.secureTextEntry}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[styles.input, style]}
          {...props}
        />

        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar senha' : 'Ocultar senha'}
            style={styles.eyeButton}
            onPress={() => setHidden((prev) => !prev)}
          >
            <Ionicons
              name={hidden ? APP_ICONS.eye : APP_ICONS.eyeOff}
              size={IconSize.sm}
              color={Colors.textGray}
            />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <AppText variant="caption" color="danger" style={styles.feedback}>
          {error}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" color="textGray" style={styles.feedback}>
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xxs,
  },
  label: {
    color: Colors.textDark,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderWidth: 1.5,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
  },
  fieldDisabled: {
    backgroundColor: Colors.surfaceMuted,
    opacity: 0.75,
  },
  input: {
    flex: 1,
    minHeight: 48,
    fontFamily: FontFamily.bodyMedium,
    fontSize: 16,
    color: Colors.textDark,
  },
  eyeButton: {
    minWidth: TouchTarget.min,
    minHeight: TouchTarget.min,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -Spacing.sm,
  },
  feedback: {
    marginTop: 2,
  },
});

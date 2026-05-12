import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
} from 'react-native';
import { Colors, Typography, BorderRadius, Spacing, Shadows } from '../theme';

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon = null,
  style,
  textStyle,
}) {
  const buttonStyles = [
    styles.base,
    styles[`variant_${variant}`],
    styles[`size_${size}`],
    disabled && styles.disabled,
    Shadows.md,
    style,
  ];

  const labelStyles = [
    styles.label,
    styles[`label_${variant}`],
    styles[`labelSize_${size}`],
    textStyle,
  ];

  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'outline' ? Colors.primary : Colors.white}
          size="small"
        />
      ) : (
        <View style={styles.content}>
          {icon && <View style={styles.iconWrap}>{icon}</View>}
          <Text style={labelStyles}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.xl,
    flexDirection: 'row',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    marginRight: Spacing.sm,
  },

  // Variants
  variant_primary: {
    backgroundColor: Colors.primary,
  },
  variant_accent: {
    backgroundColor: Colors.accent,
  },
  variant_outline: {
    backgroundColor: Colors.transparent,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  variant_ghost: {
    backgroundColor: '#FFF9E6',
  },
  variant_danger: {
    backgroundColor: Colors.danger,
  },
  variant_dark: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.divider,
  },

  // Sizes
  size_sm: { height: 40, paddingHorizontal: Spacing.base },
  size_md: { height: 52, paddingHorizontal: Spacing.xl },
  size_lg: { height: 60, paddingHorizontal: Spacing['2xl'] },

  // Labels
  label: {
    fontFamily: Typography.fontFamilies.bold,
    letterSpacing: 0.5,
  },
  label_primary: { color: Colors.textDark },
  label_accent: { color: Colors.white },
  label_outline: { color: Colors.textDark },
  label_ghost: { color: Colors.textDark },
  label_danger: { color: Colors.white },
  label_dark: { color: Colors.textPrimary },


  labelSize_sm: { fontSize: Typography.fontSizes.sm },
  labelSize_md: { fontSize: Typography.fontSizes.base },
  labelSize_lg: { fontSize: Typography.fontSizes.lg },

  disabled: { opacity: 0.4 },
});

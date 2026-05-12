import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius } from '../theme';

export default function StarRating({ rating, size = 20, showLabel = true }) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <View style={styles.container}>
      <View style={styles.stars}>
        {stars.map((s) => (
          <MaterialIcons
            key={s}
            name={s <= Math.floor(rating) ? 'star' : s - 0.5 <= rating ? 'star-half' : 'star-border'}
            size={size}
            color={Colors.star}
            style={{ marginHorizontal: 1 }}
          />
        ))}
      </View>
      {showLabel && (
        <Text style={styles.label}>{rating.toFixed(1)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textSecondary,
    marginLeft: Spacing.xs,
    fontFamily: Typography.fontFamilies.semibold,
  },
});

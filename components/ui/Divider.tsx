import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks';

interface DividerProps {
  vertical?: boolean;
  inset?: number;
}

export const Divider: React.FC<DividerProps> = ({ vertical = false, inset = 0 }) => {
  const { colors } = useTheme();

  if (vertical) {
    return <View style={[styles.vertical, { backgroundColor: colors.border }]} />;
  }

  return (
    <View
      style={[
        styles.horizontal,
        { backgroundColor: colors.border, marginHorizontal: inset },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  horizontal: {
    height: StyleSheet.hairlineWidth,
  },
  vertical: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
  },
});

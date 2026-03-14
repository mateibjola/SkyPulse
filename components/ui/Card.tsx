import React from 'react';
import { View, ViewProps, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks';
import { Radius, Spacing } from '@/constants';

interface CardProps extends ViewProps {
  padding?: number;
  elevated?: boolean;
}

export const Card: React.FC<CardProps> = ({
  padding = Spacing.card,
  elevated = true,
  style,
  children,
  ...props
}) => {
  const { colors, isDark } = useTheme();

  const shadowStyle = elevated
    ? isDark
      ? styles.shadowDark
      : styles.shadowLight
    : {};

  return (
    <View
      style={[
        styles.card,
        shadowStyle,
        {
          backgroundColor: colors.card,
          padding,
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.card,
    overflow: 'hidden',
  },
  shadowLight: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  shadowDark: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
});

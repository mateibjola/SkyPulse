import React from 'react';
import { View, ViewProps } from 'react-native';
import { useTheme } from '@/hooks';

interface ThemedViewProps extends ViewProps {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'card';
}

export const ThemedView: React.FC<ThemedViewProps> = ({
  variant = 'primary',
  style,
  children,
  ...props
}) => {
  const { colors } = useTheme();

  const bgColor = {
    primary: colors.bgPrimary,
    secondary: colors.bgSecondary,
    tertiary: colors.bgTertiary,
    card: colors.card,
  }[variant];

  return (
    <View style={[{ backgroundColor: bgColor }, style]} {...props}>
      {children}
    </View>
  );
};

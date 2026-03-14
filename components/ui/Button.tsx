import React from 'react';
import {
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacityProps,
  View,
} from 'react-native';
import { ThemedText } from './ThemedText';
import { useTheme } from '@/hooks';
import { Radius, Spacing } from '@/constants';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  style,
  disabled,
  ...props
}) => {
  const { colors } = useTheme();

  const bgColor = {
    primary: colors.accentBlue,
    secondary: colors.bgTertiary,
    ghost: 'transparent',
    destructive: colors.accentRed,
  }[variant];

  const textColor = {
    primary: '#FFFFFF',
    secondary: colors.textPrimary,
    ghost: colors.accentBlue,
    destructive: '#FFFFFF',
  }[variant];

  const paddingVertical = { sm: 8, md: 12, lg: 16 }[size];
  const fontSize = { sm: 'footnote', md: 'subheadline', lg: 'headline' }[size] as any;

  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          backgroundColor: bgColor,
          paddingVertical,
          opacity: disabled || loading ? 0.6 : 1,
        },
        variant === 'ghost' && styles.ghostBorder,
        style,
      ]}
      disabled={disabled || loading}
      activeOpacity={0.7}
      {...props}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={textColor} size="small" />
        ) : (
          <>
            {leftIcon}
            <ThemedText
              variant={fontSize}
              colour={textColor}
              style={styles.text}
            >
              {title}
            </ThemedText>
            {rightIcon}
          </>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: Radius.button,
    paddingHorizontal: Spacing.base,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  ghostBorder: {
    borderWidth: 1,
    borderColor: 'rgba(0, 102, 255, 0.3)',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  text: {
    fontWeight: '600',
  },
});

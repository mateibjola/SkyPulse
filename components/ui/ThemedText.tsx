import React from 'react';
import { Text, TextProps } from 'react-native';
import { useTheme } from '@/hooks';
import { Typography } from '@/constants';

type TypographyVariant = keyof typeof Typography;

interface ThemedTextProps extends TextProps {
  variant?: TypographyVariant;
  secondary?: boolean;
  colour?: string;
}

export const ThemedText: React.FC<ThemedTextProps> = ({
  variant = 'body',
  secondary = false,
  colour,
  style,
  children,
  ...props
}) => {
  const { colors } = useTheme();
  const typographyStyle = Typography[variant];

  const textColor = colour ?? (secondary ? colors.textSecondary : colors.textPrimary);

  return (
    <Text
      style={[typographyStyle, { color: textColor }, style]}
      {...props}
    >
      {children}
    </Text>
  );
};

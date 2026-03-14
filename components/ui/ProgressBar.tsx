import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks';

interface ProgressBarProps {
  progress: number; // 0-100
  height?: number;
  animated?: boolean;
  colour?: string;
  showAircraft?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  height = 4,
  animated = true,
  colour,
  showAircraft = false,
}) => {
  const { colors } = useTheme();
  const progressValue = useSharedValue(0);

  useEffect(() => {
    if (animated) {
      progressValue.value = withTiming(progress / 100, {
        duration: 1000,
        easing: Easing.inOut(Easing.ease),
      });
    } else {
      progressValue.value = progress / 100;
    }
  }, [progress, animated]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${progressValue.value * 100}%` as any,
  }));

  const trackColor = colour ?? colors.accentBlue;

  return (
    <View style={[styles.track, { height, backgroundColor: `${trackColor}22` }]}>
      <Animated.View
        style={[
          styles.fill,
          animatedStyle,
          { height, backgroundColor: trackColor },
        ]}
      />
      {showAircraft && (
        <Animated.View
          style={[
            styles.aircraft,
            animatedStyle,
            { right: -8 },
          ]}
        >
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    borderRadius: 99,
    overflow: 'visible',
    position: 'relative',
  },
  fill: {
    borderRadius: 99,
    position: 'absolute',
    left: 0,
    top: 0,
  },
  aircraft: {
    position: 'absolute',
    top: -6,
  },
});

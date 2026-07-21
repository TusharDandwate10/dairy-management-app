import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, TYPOGRAPHY, SPACING, SHADOWS } from '../../theme/colors';

export default function SplashScreen() {
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    // Parallel intro animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim, slideAnim]);

  return (
    <LinearGradient
      colors={COLORS.gradients.splash}
      style={styles.gradientContainer}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.contentContainer}>
          {/* Animated Center Logo */}
          <Animated.View
            style={[
              styles.logoWrapper,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <View style={styles.circleOuter}>
              <View style={styles.circleInner}>
                <MaterialCommunityIcons name="cow" size={60} color={COLORS.primary} />
              </View>
            </View>
          </Animated.View>

          {/* Animated Title & Subtitle */}
          <Animated.View
            style={[
              styles.textWrapper,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Text style={styles.appName}>Dairy Management</Text>
            <Text style={styles.appNameHighlight}>System</Text>
            <Text style={styles.subtitle}>Smart Milk Collection & Inventory</Text>
          </Animated.View>
        </View>

        {/* Brand Footer */}
        <View style={styles.footerContainer}>
          <Text style={styles.versionText}>Version 1.0</Text>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  logoWrapper: {
    marginBottom: SPACING.lg,
    ...SHADOWS.medium,
  },
  circleOuter: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(74, 144, 226, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleInner: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  textWrapper: {
    alignItems: 'center',
  },
  appName: {
    ...TYPOGRAPHY.heading,
    fontSize: 28,
    fontWeight: '300',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  appNameHighlight: {
    ...TYPOGRAPHY.heading,
    fontSize: 32,
    color: COLORS.primaryDark,
    textAlign: 'center',
    marginTop: -2,
    letterSpacing: 1,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    textAlign: 'center',
    marginTop: SPACING.sm,
    letterSpacing: 0.5,
  },
  footerContainer: {
    paddingBottom: SPACING.lg,
  },
  versionText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    letterSpacing: 1,
  },
});

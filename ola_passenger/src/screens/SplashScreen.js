import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing } from '../theme';
import { useAuth } from '../context/AuthContext';

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ navigation }) {
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const ringScale = useRef(new Animated.Value(0.5)).current;
  const ringOpacity = useRef(new Animated.Value(0.8)).current;
  const { user, isLoading } = useAuth();

  useEffect(() => {
    // Logo entrance
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 60,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Text fade in after logo
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();

      // Pulse ring animation
      Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(ringScale, { toValue: 1.8, duration: 1000, useNativeDriver: true }),
            Animated.timing(ringOpacity, { toValue: 0, duration: 1000, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(ringScale, { toValue: 0.5, duration: 0, useNativeDriver: true }),
            Animated.timing(ringOpacity, { toValue: 0.8, duration: 0, useNativeDriver: true }),
          ]),
        ])
      ).start();
    });

    // Navigate after 3 seconds, but wait for AuthContext to be ready
    const timer = setTimeout(() => {
      if (isLoading) {
        // If still loading after 3s, you might want to wait or just check every few ms
        // For simplicity, we assume it's ready or wait for the next render
        return;
      }

      if (user && user.phone) {
        if (user.isProfileCompleted) {
          navigation.replace('Home');
        } else {
          navigation.replace('Profile');
        }
      } else {
        navigation.replace('Login');
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [isLoading, user]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Background decorative elements */}
      <View style={[styles.decorCircle, { top: -80, right: -80 }]} />
      <View style={[styles.decorCircle2, { bottom: -100, left: -60 }]} />

      <View style={styles.center}>
        {/* Pulse ring */}
        <Animated.View
          style={[
            styles.ring,
            { transform: [{ scale: ringScale }], opacity: ringOpacity },
          ]}
        />

        {/* Logo circle */}
        <Animated.View
          style={[
            styles.logoCircle,
            { transform: [{ scale: logoScale }], opacity: logoOpacity },
          ]}
        >
          <Text style={styles.logoEmoji}>🚗</Text>
        </Animated.View>

        {/* App name */}
        <Animated.View style={{ opacity: textOpacity, alignItems: 'center' }}>
          <Text style={styles.appName}>OLA</Text>
          <Text style={styles.tagline}>Your Ride, Your Way</Text>
        </Animated.View>

        {/* Loading indicator */}
        <Animated.View style={[styles.loadingRow, { opacity: textOpacity }]}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={styles.dot} />
          ))}
        </Animated.View>
      </View>

      <Animated.Text style={[styles.version, { opacity: textOpacity }]}>
        v1.0.0
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  decorCircle: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: '#FFFCEC',
  },
  decorCircle2: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: '#FFF9E6',
  },
  ring: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  logoCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  logoEmoji: {
    fontSize: 54,
  },
  appName: {
    fontSize: 48,
    fontFamily: Typography.fontFamilies.bold,
    color: '#000000',
    letterSpacing: 12,
  },
  tagline: {
    fontSize: Typography.fontSizes.base,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
    letterSpacing: 1.5,
  },
  loadingRow: {
    flexDirection: 'row',
    marginTop: Spacing['3xl'],
    gap: 12,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
    marginHorizontal: 4,
    opacity: 0.8,
  },
  version: {
    position: 'absolute',
    bottom: 36,
    color: Colors.textMuted,
    fontSize: Typography.fontSizes.sm,
    letterSpacing: 1,
  },
});

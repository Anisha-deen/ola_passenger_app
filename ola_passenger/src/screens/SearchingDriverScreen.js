import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Animated,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius } from '../theme';
import { useRide } from '../context/RideContext';
import ApiService from '../services/apiService';
import RideCancelledModal from '../components/RideCancelledModal';
const VEHICLE_EMOJIS = { mini: '🚗', prime: '🚙', auto: '🛺', bike: '🏍️' };

export default function SearchingDriverScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { rideId } = route.params || { rideId: null };
  const { rideStatus, cancelRide, setAssignedDriverFromData, selectedRide, isCancelledByServer, setIsCancelledByServer } = useRide();
  const scale1 = useRef(new Animated.Value(1)).current;
  const scale2 = useRef(new Animated.Value(1)).current;
  const scale3 = useRef(new Animated.Value(1)).current;
  const [dots, setDots] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);

  // Ripple animation
  useEffect(() => {
    const animate = (val, delay) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 2.5, duration: 1400, useNativeDriver: true }),
          Animated.timing(val, { toValue: 1, duration: 0, useNativeDriver: true }),
        ])
      );
    animate(scale1, 0).start();
    animate(scale2, 460).start();
    animate(scale3, 920).start();
  }, []);

  // Animated dots
  useEffect(() => {
    const id = setInterval(() => {
      setDots((d) => (d.length >= 3 ? '' : d + '.'));
    }, 500);
    return () => clearInterval(id);
  }, []);

  // Listen for status changes from context
  useEffect(() => {
    if (rideStatus === 'assigned' || rideStatus === 'accepted') {
      navigation.replace('DriverAssigned');
    }
  }, [rideStatus]);

  // Global socket cancellation listener
  useEffect(() => {
    if (isCancelledByServer) {
      setShowCancelModal(true);
      setIsCancelledByServer(false); // Reset global state
    }
  }, [isCancelledByServer]);

  const handleCancel = async () => {
    const success = await cancelRide();
    if (success) {
      setShowCancelModal(true);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header Row */}
      <View style={[styles.headerRow, { top: Math.max(insets.top, 20) + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={handleCancel}>
          <MaterialIcons name="close" size={24} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Searching Driver</Text>
      </View>

      <View style={styles.center}>
        {/* Ripple circles */}
        {[scale1, scale2, scale3].map((s, i) => (
          <Animated.View
            key={i}
            style={[styles.ripple, { transform: [{ scale: s }], opacity: s.interpolate({ inputRange: [1, 2.5], outputRange: [0.6, 0] }) }]}
          />
        ))}

        {/* Center icon */}
        <View style={styles.centerCircle}>
          <Text style={styles.vehicleEmoji}>
            {VEHICLE_EMOJIS[selectedRide?.id || 'mini']}
          </Text>
        </View>

        {/* Status text */}
        <Text style={styles.title}>Searching for Drivers{dots}</Text>
        <Text style={styles.subtitle}>
          Looking for nearby {selectedRide?.name || 'Mini'} drivers
        </Text>

        {/* Info cards */}
        <View style={styles.infoRow}>
          <View style={styles.infoCard}>
            <MaterialIcons name="location-pin" size={20} color={Colors.success} />
            <Text style={styles.infoLabel}>Pickup</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoCard}>
            <MaterialIcons name="flag" size={20} color={Colors.danger} />
            <Text style={styles.infoLabel}>Drop</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
          <Text style={styles.cancelText}>Cancel Ride</Text>
        </TouchableOpacity>
      </View>
      
      <RideCancelledModal 
        visible={showCancelModal} 
        onOk={() => {
          setShowCancelModal(false);
          navigation.replace('Home');
        }} 
      />
    </View>
    
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' },
  headerRow: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
    gap: 15,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: Typography.fontFamilies.bold,
    color: '#000',
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { alignItems: 'center', justifyContent: 'center' },

  ripple: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    borderColor: Colors.primary,
  },

  centerCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  vehicleEmoji: { fontSize: 52 },

  title: {
    color: '#000000',
    fontSize: 22,
    fontFamily: Typography.fontFamilies.bold,
    marginTop: Spacing['3xl'],
    textAlign: 'center',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.fontSizes.base,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },

  infoRow: {
    flexDirection: 'row',
    backgroundColor: '#F7F7F7',
    borderRadius: BorderRadius.xl,
    marginTop: Spacing['3xl'],
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EEEEEE',
    width: 250,
  },
  infoCard: { alignItems: 'center', padding: Spacing.lg, flex: 1 },
  infoDivider: { width: 1, backgroundColor: '#EEEEEE' },
  infoLabel: { color: Colors.textSecondary, fontSize: Typography.fontSizes.sm, marginTop: 4, fontFamily: Typography.fontFamilies.medium },

  cancelBtn: {
    marginTop: Spacing['3xl'],
    paddingHorizontal: Spacing['2xl'],
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    borderColor: '#EEEEEE',
  },
  cancelText: {
    color: Colors.textMuted,
    fontSize: Typography.fontSizes.base,
    fontFamily: Typography.fontFamilies.semibold,
  },
});

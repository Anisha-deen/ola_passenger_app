import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Shadows } from '../theme';
import { useRide } from '../context/RideContext';
import { MaterialIcons } from '@expo/vector-icons';
import Button from '../components/Button';
import socketService from '../services/socketService';
import ApiService from '../services/apiService';
import LeafletMap from '../components/LeafletMap';
import RideCancelledModal from '../components/RideCancelledModal';
import { Typography } from '../theme';

export default function DriverAssignedScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { assignedDriver, rideStatus, rideData, isLoadingData, rideId, cancelRide, pickup, currentLocation, isCancelledByServer, setIsCancelledByServer } = useRide();
  const [showCancelModal, setShowCancelModal] = useState(false);

  useEffect(() => {
    // Navigation driven by global rideStatus from polling
    if (rideStatus === "ongoing") {
      navigation.replace("OnTripDetails", { rideId });
    } else if (rideStatus === "completed") {
      navigation.replace("PaymentScreen", { rideId });
    }
  }, [rideStatus, navigation, rideId]);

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

  // Loading Fallback
  if (isLoadingData || !rideData || rideData.status === 'idle') {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading Ride Details...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Header Row */}
      <View style={[styles.headerRow, { top: Math.max(insets.top, 20) + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={handleCancel}>
          <MaterialIcons name="arrow-back" size={24} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Driver Assigned</Text>
      </View>

      {/* OpenStreetMap Integration */}
      <View style={styles.mapContainer}>
        <LeafletMap
          userLocation={currentLocation}
          pickup={pickup}
          drivers={assignedDriver ? [assignedDriver] : []}
        />
      </View>

      <View style={[styles.bottomSheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
        <View style={styles.handle} />

        <View style={styles.driverInfo}>
          <View style={styles.avatar}>
            <MaterialIcons name="person" size={40} color={Colors.textSecondary} />
          </View>
          <View style={styles.meta}>
            <Text style={styles.name}>{assignedDriver?.name || 'Assigned Driver'}</Text>
            <View style={styles.statsRow}>
              <Text style={styles.rating}>⭐ {assignedDriver?.rating ? Number(assignedDriver.rating).toFixed(1) : 'New'}</Text>
              
            </View>
          </View>
          <View style={styles.vehicle}>
            <Text style={styles.model}>{assignedDriver?.vehicleType || 'Vehicle'}</Text>
            <Text style={styles.plate}>{assignedDriver?.vehicleNumber || '----'}</Text>
            <Text style={styles.distance}>{rideData.distance} km</Text>
          </View>
        </View>

        <View style={styles.fareRow}>
          <Text style={styles.fareLabel}>Estimated Fare</Text>
          <Text style={styles.fareValue}>₹{rideData.fare}</Text>
        </View>

        <View style={styles.otpContainer}>
          <Text style={styles.otpLabel}>RIDE OTP</Text>
          <View style={styles.otpBox}>
            <Text style={styles.otpText}>
              {assignedDriver?.otp ? assignedDriver.otp.split('').join(' ') : '----'}
            </Text>
          </View>
          <Text style={styles.otpSubtext}>Share this with driver to start the ride</Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity onPress={handleCancel}>
            <Text style={styles.cancelLink}>CANCEL RIDE</Text>
          </TouchableOpacity>
        </View>
      </View>

      <RideCancelledModal
        visible={showCancelModal}
        onOk={() => {
          setShowCancelModal(false);
          navigation.navigate('Home');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EEF1F5' },
  mapContainer: {
    flex: 1,
    backgroundColor: '#EEF1F5',
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    zIndex: 10,
    elevation: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: -5 }, shadowOpacity: 0.1, shadowRadius: 10,
    maxWidth: 600, alignSelf: 'center',
    minHeight: 380,
  },
  handle: { width: 40, height: 4, backgroundColor: '#DDD', borderRadius: 2, alignSelf: 'center', marginBottom: 24 },
  driverInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#F5F5F5', alignItems: 'center', justifyContent: 'center' },
  meta: { flex: 1, marginLeft: 16 },
  name: { fontSize: 18, fontFamily: Typography.fontFamilies.bold },
  rating: { color: Colors.textSecondary, marginTop: 4 },
  vehicle: { alignItems: 'flex-end' },
  model: { fontFamily: Typography.fontFamilies.semibold },
  plate: { fontSize: 13, fontFamily: Typography.fontFamilies.bold, color: Colors.textSecondary, backgroundColor: '#F5F5F5', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginTop: 4 },
  actions: { gap: 16 },
  mainBtn: { height: 56, borderRadius: 16 },
  cancelLink: { textAlign: 'center', color: Colors.danger, fontFamily: Typography.fontFamilies.bold, paddingVertical: 10 },
  headerRow: {
    position: 'absolute', left: 20, right: 20,
    flexDirection: 'row', alignItems: 'center', zIndex: 10, gap: 15,
  },
  headerTitle: { fontSize: 20, fontFamily: Typography.fontFamilies.bold, color: '#000' },
  backBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF',
    alignItems: 'center', justifyContent: 'center', ...Shadows.sm,
  },

  otpContainer: {
    backgroundColor: '#F9F9F9',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  otpLabel: {
    fontSize: 12,
    fontFamily: Typography.fontFamilies.bold,
    color: Colors.textSecondary,
    letterSpacing: 2,
    marginBottom: 12,
  },
  otpBox: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.primary,
    ...Shadows.sm,
  },
  otpText: {
    fontSize: 32,
    fontFamily: '900',
    color: '#000',
    letterSpacing: 8,
  },
  otpSubtext: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 12,
    fontFamily: Typography.fontFamilies.semibold,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: Colors.textSecondary,
    fontFamily: Typography.fontFamilies.medium,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  dot: {
    marginHorizontal: 6,
    color: Colors.textMuted,
  },
  distance: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontFamily: Typography.fontFamilies.semibold,
  },
  fareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F0F8FF',
    padding: 16,
    borderRadius: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E1F5FE',
  },
  fareLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontFamily: Typography.fontFamilies.medium,
  },
  fareValue: {
    fontSize: 18,
    fontFamily: '800',
    color: '#000',
  },
});

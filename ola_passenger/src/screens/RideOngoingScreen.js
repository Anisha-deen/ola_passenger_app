import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  Alert,
  Linking,
  Dimensions,
  ActivityIndicator,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '../theme';
import { useRide } from '../context/RideContext';
import LeafletMap from '../components/LeafletMap';

const { width } = Dimensions.get('window');

export default function RideOngoingScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { assignedDriver, rideStatus, rideData, rideId, isLoadingData, pickup, destination, currentLocation, routeCoordinates } = useRide();
  const hasNavigated = useRef(false);

  useEffect(() => {
    if (rideStatus === 'completed' && !hasNavigated.current) {
      hasNavigated.current = true;
      navigation.replace('PaymentScreen', { rideId });
    }
  }, [rideStatus, navigation, rideId]);

  if (isLoadingData || !rideData || rideData.status === 'idle') {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Updating Trip Details...</Text>
      </View>
    );
  }

  const handleCall = () => {
    if (assignedDriver?.phone) {
      Linking.openURL(`tel:${assignedDriver.phone}`);
    } else {
      Alert.alert('Contact Driver', 'Driver phone number is not available.');
    }
  };

  const handleShare = async () => {
    try {
      const locationUrl = currentLocation ? `\nLocation: https://maps.google.com/?q=${currentLocation.latitude},${currentLocation.longitude}` : '';
      
      const message = `Ride Details:
Driver: ${assignedDriver?.name || 'Driver'}
Vehicle: ${assignedDriver?.vehicleNumber || 'N/A'}
ETA: ${rideData?.eta_minutes || 0} mins
Distance: ${rideData?.distance || 0} km${locationUrl}`;

      await Share.share({
        message: message,
      });
    } catch (error) {
      console.log('Share Error:', error);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* OpenStreetMap Integration */}
      <View style={styles.mapContainer}>
        <LeafletMap 
          userLocation={currentLocation}
          pickup={pickup}
          destination={destination}
          routeCoordinates={routeCoordinates}
          drivers={assignedDriver ? [assignedDriver] : []}
        />

        {/* Floating Header */}
        <View style={[styles.header, { top: insets.top + 10 }]}>
          {/* <TouchableOpacity style={styles.backBtn} onPress={() => Alert.alert('Trip Ongoing', 'You are currently on a trip.')}>
            <MaterialIcons name="apps" size={24} color="#000000" />
          </TouchableOpacity> */}
          {/* <View style={styles.statusBadge}>
            <View style={[styles.statusDot, { backgroundColor: rideData?.status === 'ongoing' ? Colors.success : Colors.primary }]} />
            <Text style={styles.statusText}>
              {rideData?.status === 'ongoing' ? 'On Trip' : 'Driver Arriving'}
            </Text>
          </View> */}
        </View>
      </View>

      {/* Main Content Card */}
      <View style={[styles.contentCard, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.pullBar} />

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statVal}>{rideData?.eta_minutes || 0}</Text>
            <Text style={styles.statLabel}>mins away</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statItem}>
            <Text style={styles.statVal}>{rideData?.distance ? parseFloat(rideData.distance).toFixed(1) : '0.0'}</Text>
            <Text style={styles.statLabel}>km left</Text>
          </View>
        </View>

        {/* Ride Details Summary */}
        <View style={styles.rideDetailsCard}>
          <View style={styles.driverInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{assignedDriver?.name?.[0] || 'D'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.driverName}>{assignedDriver?.name || 'Assigned Driver'}</Text>
              <View style={styles.ratingRow}>
                <MaterialIcons name="star" size={14} color="#FFB300" />
                <Text style={styles.ratingText}>{assignedDriver?.rating ? Number(assignedDriver.rating).toFixed(1) : 'New'} • {assignedDriver?.vehicleNumber || 'N/A'}</Text>
              </View>
            </View>
            <View style={styles.priceCol}>
              <Text style={styles.priceVal}>₹{rideData?.fare || 0}</Text>
              <Text style={styles.priceLabel}>Fixed Price</Text>
            </View>
          </View>
        </View>

        {/* Actions Row */}
        <View style={styles.actionsRow}>
          {/* <TouchableOpacity style={styles.actionBtn} onPress={handleCall}>
            <View style={[styles.actionIcon, { backgroundColor: '#E8F5E9' }]}>
              <MaterialIcons name="call" size={24} color={Colors.success} />
            </View>
            <Text style={styles.actionText}>Call</Text>
          </TouchableOpacity> */}
          <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
            <View style={[styles.actionIcon, { backgroundColor: '#E3F2FD' }]}>
              <MaterialIcons name="share" size={24} color={Colors.primary} />
            </View>
            <Text style={styles.actionText}>Share</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  mapContainer: { flex: 1, backgroundColor: '#F5F5F5' },
  placeholderMap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  placeholderText: { marginTop: 10, color: '#90CAF9', fontFamily: Typography.fontFamilies.bold, letterSpacing: 2 },
  
  header: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.md,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    ...Shadows.md,
    gap: 8,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontFamily: Typography.fontFamilies.bold, color: '#333' },

  contentCard: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    zIndex: 10,
    elevation: 20,
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: -5 }, 
    shadowOpacity: 0.1, 
    shadowRadius: 10,
    paddingHorizontal: 20,
    minHeight: 350,
  },
  pullBar: {
    width: 40,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: 24,
  },
  statItem: { alignItems: 'center' },
  statVal: { fontSize: 24, fontFamily: Typography.fontFamilies.bold, color: '#000' },
  statLabel: { fontSize: 12, color: '#757575', marginTop: 4 },
  divider: { width: 1, height: 30, backgroundColor: '#EEEEEE' },

  rideDetailsCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    marginBottom: 24,
  },
  driverInfo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 20, fontFamily: Typography.fontFamilies.bold, color: '#000' },
  driverName: { fontSize: 16, fontFamily: Typography.fontFamilies.bold, color: '#000' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 4 },
  ratingText: { fontSize: 12, color: '#757575' },
  priceCol: { alignItems: 'trailing' },
  priceVal: { fontSize: 18, fontFamily: Typography.fontFamilies.bold, color: '#000' },
  priceLabel: { fontSize: 10, color: '#757575', textAlign: 'right' },

  actionsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 10 },
  actionBtn: { alignItems: 'center', gap: 8 },
  actionIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: 13, fontFamily: Typography.fontFamilies.medium, color: '#333' },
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
});

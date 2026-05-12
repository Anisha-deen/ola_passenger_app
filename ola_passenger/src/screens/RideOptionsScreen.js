import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, StatusBar, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Shadows } from '../theme';
import { useRide, RIDE_OPTIONS } from '../context/RideContext';
import { MaterialIcons } from '@expo/vector-icons';
import Button from '../components/Button';
import ApiService from '../services/apiService';
import LeafletMap from '../components/LeafletMap';
import { Typography } from '../theme';

export default function RideOptionsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { 
    user, setSelectedRide, selectedRide, startSearch, pickup, destination, 
    rideEstimates, isLoadingData, routeCoordinates, currentLocation 
  } = useRide();
  const [loading, setLoading] = React.useState(false);

  // Loading Fallback
  // If we're on this screen, we need estimates. If they aren't here, show loading.
  if (isLoadingData || Object.keys(rideEstimates).length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Calculating Best Fares...</Text>
      </View>
    );
  }

  const handleBookRide = async () => {
    if (!selectedRide) return;
    if (!user || !user.phone) {
      Alert.alert('Login Required', 'Please log in to book a ride.');
      return;
    }

    try {
      setLoading(true);
      const success = await startSearch();
      if (success) {
        navigation.navigate('SearchingDriver');
      }
    } catch (err) {
      console.error('Ride booking error:', err);
      Alert.alert('Booking Error', 'Could not initiate ride request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View style={[styles.headerRow, { top: insets.top + 10 }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <MaterialIcons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Choose a Ride</Text>
      </View>

      {/* OpenStreetMap Integration */}
      <View style={styles.mapContainer}>
        <LeafletMap 
          userLocation={currentLocation}
          pickup={pickup}
          destination={destination}
          routeCoordinates={routeCoordinates}
        />
      </View>

      <View style={[styles.bottomSheet, Shadows.lg]}>
        <View style={styles.handle} />
        <Text style={styles.title}>Recommended Rides</Text>

        <ScrollView style={styles.optionsList}>
          {RIDE_OPTIONS.map((item) => {
            const estimate = rideEstimates[item.id];
            const displayFare = estimate?.fare || item.basePrice;
            
            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.optionItem,
                  selectedRide?.id === item.id && styles.selectedItem
                ]}
                onPress={() => setSelectedRide({ ...item, fare: displayFare })}
              >
                <View style={styles.iconCont}>
                  <MaterialIcons name={item.icon} size={32} color={Colors.textPrimary} />
                </View>
                <View style={styles.infoCont}>
                  <Text style={styles.optionName}>{item.name}</Text>
                  <Text style={styles.optionEta}>
                    {estimate ? `${estimate.distance} km away` : `${item.eta} away`}
                  </Text>
                </View>
                <Text style={styles.price}>₹{displayFare}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
          <Button
            title={`Book ${selectedRide?.name || 'Ride'}`}
            onPress={handleBookRide}
            disabled={!selectedRide}
            loading={loading}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },

  // Fake Map Placeholder
  mapContainer: {
    flex: 0.45,
    backgroundColor: '#EEF1F5',
  },

  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    zIndex: 10,
    elevation: 20,
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: -4 }, 
    shadowOpacity: 0.15, 
    shadowRadius: 10,
    maxWidth: 600, 
    alignSelf: 'center',
    minHeight: '45%', // Responsive minimum height
  },
  handle: {
    width: 40, height: 4, backgroundColor: '#DDD',
    borderRadius: 2, alignSelf: 'center', marginBottom: 16,
  },
  title: {
    fontSize: 20, fontFamily: Typography.fontFamilies.bold, color: Colors.textPrimary, marginBottom: 16,
  },
  optionsList: {
    flex: 1,
    marginBottom: 10,
  },
  optionItem: {
    flexDirection: 'row', alignItems: 'center', padding: 16,
    borderRadius: 16, marginBottom: 12, borderWidth: 2, borderColor: '#F5F5F5',
    backgroundColor: '#FFF',
    ...Shadows.sm,
  },
  selectedItem: {
    borderColor: Colors.primary,
    backgroundColor: '#FAFAFA',
  },
  iconCont: {
    width: 50, height: 50, backgroundColor: 'transparent',
    borderRadius: 25, alignItems: 'center', justifyContent: 'center',
  },
  infoCont: {
    flex: 1, marginLeft: 16,
  },
  optionName: {
    fontSize: 16, fontFamily: Typography.fontFamilies.semibold, color: Colors.textPrimary,
  },
  optionEta: {
    fontSize: 12, color: Colors.textSecondary, marginTop: 2,
  },
  price: {
    fontSize: 18, fontFamily: Typography.fontFamilies.bold, color: Colors.textDark,
  },
  footer: {
    gap: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
  },
  headerRow: {
    position: 'absolute', left: 20, right: 20,
    flexDirection: 'row', alignItems: 'center', zIndex: 10, gap: 15,
  },
  headerTitle: {
    fontSize: 20, fontFamily: Typography.fontFamilies.bold, color: '#000',
  },
  backBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF',
    alignItems: 'center', justifyContent: 'center', ...Shadows.sm,
  },
});

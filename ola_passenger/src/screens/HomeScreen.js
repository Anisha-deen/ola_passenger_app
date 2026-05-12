import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Alert,
  ActivityIndicator,
  Animated,
  Keyboard,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets, SafeAreaView as RNSafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '../theme';
import Button from '../components/Button';
import { useRide } from '../context/RideContext';
import ApiService from '../services/apiService';
import LeafletMap from '../components/LeafletMap';
import osmService from '../services/osmService';

const { width, height } = Dimensions.get('window');

const SEARCH_MOCK_RESULTS = [
  { name: 'Gandhipuram Bus Stand', address: 'Tamil Nadu 641012', coords: { latitude: 11.0183, longitude: 76.9644 } },
  { name: 'Coimbatore Railway Station', address: 'Railway Station Rd, Coimbatore', coords: { latitude: 10.9990, longitude: 76.9649 } },
  { name: 'Brookefields Mall', address: 'Dr Krishnasamy Mudaliyar Rd, Coimbatore', coords: { latitude: 11.0029, longitude: 76.9602 } },
  { name: 'Prozone Mall', address: 'Sathy Rd, Saravanampatti, Coimbatore', coords: { latitude: 11.0549, longitude: 77.0113 } },
  { name: 'Chhatrapati Shivaji Terminal', address: 'Fort, Mumbai', coords: { latitude: 18.9402, longitude: 72.8351 } },
  { name: 'Gateway of India', address: 'Colaba, Mumbai', coords: { latitude: 18.9220, longitude: 72.8347 } },
];

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { 
    pickup, setPickup, 
    destination, setDestination, 
    user, refreshLocation, 
    locationPermission, isLoading, isLocationLoading,
    fetchRoute, GOOGLE_MAPS_API_KEY, routeCoordinates,
    setEstimatedTime, setEstimatedDistance, estimatedTime, estimatedDistance,
    requestLocationPermission, setRealDistance, availableDrivers, currentLocation
  } = useRide();

  const [searchMode, setSearchMode] = useState(null); // 'pickup' | 'destination' | null
  const [searchResults, setSearchResults] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [isDriversLoading, setIsDriversLoading] = useState(false);
  
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Sync animation with searchMode
  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: searchMode ? 1 : 0,
      useNativeDriver: true,
      friction: 8,
      tension: 40,
    }).start();
  }, [searchMode]);

  // Debounced search for Nominatim
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchText.length > 2) {
        const results = await osmService.searchPlaces(searchText);
        setSearchResults(results);
      } else {
        setSearchResults([]);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [searchText]);

  const fetchDrivers = async () => {
    // Note: availableDrivers is now handled centrally in RideContext
  };

  const handleSearchFocus = (mode) => {
    setSearchMode(mode);
    setSearchText('');
    setSearchResults([]);
  };

  const handleSelectLocation = async (loc) => {
    const data = { address: loc.name, details: loc.address, coordinates: loc.coords };
    
    if (searchMode === 'pickup') {
      setPickup(data);
      if (destination) await fetchRoute(loc.coords, destination.coordinates);
    } else {
      setDestination(data);
      if (pickup) await fetchRoute(pickup.coordinates, loc.coords);
    }
    
    setSearchMode(null);
    setSearchResults([]);
    setSearchText('');
    Keyboard.dismiss();
  };

  const handleSearchText = (text) => {
    setSearchText(text);
  };

  const handleSearchRide = () => {
    if (!pickup?.coordinates || !destination?.coordinates) {
      Alert.alert('Selection Required', 'Please select both pickup and destination.');
      return;
    }
    navigation.navigate('RideOptions');
  };

  const handleCurrentLoc = async () => {
    await refreshLocation();
    setSearchMode(null);
    Keyboard.dismiss();
  };

  if (locationPermission === 'denied') {
    return (
      <View style={styles.errorContainer}>
        <MaterialIcons name="location-off" size={64} color={Colors.textMuted} />
        <Text style={styles.errorTitle}>Location Access Denied</Text>
        <Text style={styles.errorText}>We need your location to find rides near you. Please enable it in settings.</Text>
        <Button 
          title="Grant Permission" 
          onPress={requestLocationPermission} 
          style={styles.errorBtn}
        />
      </View>
    );
  }

  if (isLocationLoading && !pickup) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loaderText}>Finding your location...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Header Row */}
      {!searchMode && (
        <View style={[styles.headerRow, { top: Math.max(insets.top, 20) + 10 }]}>
          <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.navigate('Profile')}>
            <MaterialIcons name="person" size={24} color="#000000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>OLA</Text>
        </View>
      )}

      {/* OpenStreetMap Integration */}
      <LeafletMap 
        userLocation={currentLocation}
        pickup={pickup}
        destination={destination}
        drivers={availableDrivers}
        onMapClick={async (coords) => {
          if (searchMode) {
            const geo = await osmService.getReverseGeocode(coords.latitude, coords.longitude);
            const data = { 
              address: geo?.name || `Selected Location (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`, 
              details: geo?.address || '',
              coordinates: coords 
            };
            
            if (searchMode === 'pickup') {
              setPickup(data);
              if (destination) await fetchRoute(coords, destination.coordinates);
            } else {
              setDestination(data);
              if (pickup) await fetchRoute(pickup.coordinates, coords);
            }
            setSearchMode(null);
            setSearchResults([]);
          } else {
            // If not in search mode, maybe default to setting destination if pickup exists?
            // Or just allow tapping to start selection
            setSearchMode('destination');
            Alert.alert('Selection', 'Tap again to set your destination, or use the search bar above.');
          }
        }}
      />

      {/* Bottom Interface - Responsive Ride Search Container */}
      {!searchMode && (
        <View style={[
          styles.bottomContainer, 
          { paddingBottom: Math.max(insets.bottom, 20) + 10 },
          Shadows.lg
        ]}>
          <View style={styles.dragHandle} />
          
          <Text style={styles.bottomTitle}>Where to?</Text>
          
          <View style={styles.combinedTopCard}>
            <View style={styles.searchRow}>
              <View style={[styles.dot, { backgroundColor: Colors.success }]} />
              <TouchableOpacity 
                style={styles.inputWrapper} 
                onPress={() => handleSearchFocus('pickup')}
              >
                <Text style={[styles.inputText, !pickup && { color: Colors.textMuted }]} numberOfLines={1}>
                  {pickup?.address || 'Enter pickup point'}
                </Text>
              </TouchableOpacity>
              {isLocationLoading && <ActivityIndicator size="small" color={Colors.primary} />}
            </View>

            <View style={styles.divider} />

            <View style={styles.searchRow}>
              <View style={[styles.dot, { backgroundColor: Colors.danger }]} />
              <TouchableOpacity 
                style={styles.inputWrapper} 
                onPress={() => handleSearchFocus('destination')}
              >
                <Text style={[styles.inputText, !destination && { color: Colors.textMuted }]} numberOfLines={1}>
                  {destination?.address || 'Where to?'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* {estimatedDistance && (
            <View style={styles.infoBadge}>
              <Text style={styles.infoText}>{estimatedDistance} • {estimatedTime}</Text>
            </View>
          )}

          {availableDrivers.length > 0 && !estimatedDistance && (
            <View style={[styles.infoBadge, { backgroundColor: Colors.success }]}>
              <Text style={[styles.infoText, { color: '#FFF' }]}>{availableDrivers.length} drivers nearby</Text>
            </View>
          )} */}

          <Button
            title="Search Ride"
            onPress={handleSearchRide}
            disabled={!pickup || !destination}
            style={styles.searchBtn}
            size="lg"
          />
        </View>
      )}

      {searchMode && (
        <Animated.View 
          style={[
            styles.searchOverlay, 
            { paddingTop: Math.max(insets.top, 20) },
            { transform: [{ translateY: slideAnim.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] }
          ]}
        >
          <View style={styles.searchHeader}>
            <TouchableOpacity onPress={() => setSearchMode(null)} style={styles.backBtn}>
              <MaterialIcons name="arrow-back" size={24} color="#000" />
            </TouchableOpacity>
            <View style={styles.searchInputCont}>
              <MaterialIcons name="search" size={20} color={Colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder={searchMode === 'pickup' ? 'Enter pickup point' : 'Where to?'}
                autoFocus
                placeholderTextColor={Colors.textMuted}
                onChangeText={handleSearchText}
              />
            </View>
          </View>

          <ScrollView style={styles.searchList} keyboardShouldPersistTaps="handled">
            <TouchableOpacity style={styles.currentLocSelection} onPress={handleCurrentLoc}>
              <View style={styles.currentLocIcon}>
                <MaterialIcons name="my-location" size={20} color={Colors.primary} />
              </View>
              <Text style={styles.currentLocText}>Use Current Location</Text>
            </TouchableOpacity>

            <Text style={styles.listSectionTitle}>Search Results</Text>
            {searchResults.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.resultRow}
                onPress={() => handleSelectLocation(item)}
              >
                <View style={styles.resultIcon}>
                  <MaterialIcons name="place" size={20} color={Colors.textMuted} />
                </View>
                <View style={styles.resultInfo}>
                  <Text style={styles.resultName}>{item.name}</Text>
                  <Text style={styles.resultAddr} numberOfLines={1}>{item.address}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Animated.View>
      )}

      {/* Floating Action Button */}
      {!searchMode && (
        <TouchableOpacity style={styles.gpsFab} onPress={refreshLocation}>
          <MaterialIcons name="my-location" size={24} color="#000" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  
  // Static Map Placeholder
  mapPlaceholder: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#EEF1F5',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  gridLineHorizontal: {
    position: 'absolute',
    width: '200%',
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.03)',
    top: '30%',
    transform: [{ rotate: '15deg' }],
  },
  gridLineVertical: {
    position: 'absolute',
    height: '200%',
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.03)',
    left: '40%',
    transform: [{ rotate: '15deg' }],
  },
  dummyRoute: {
    position: 'absolute',
    width: 120,
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 2,
    transform: [{ rotate: '-35deg' }],
  },
  dummyRouteDot1: {
    position: 'absolute',
    width: 12, height: 12, borderRadius: 6,
    backgroundColor: Colors.success,
    transform: [{ translateX: -45 }, { translateY: 35 }],
  },
  dummyRouteDot2: {
    position: 'absolute',
    width: 12, height: 12, borderRadius: 6,
    backgroundColor: Colors.danger,
    transform: [{ translateX: 45 }, { translateY: -35 }],
  },

   // Loader & Error
  loaderContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF' },
  loaderText: { marginTop: 16, fontSize: 16, color: Colors.textSecondary, fontFamily: Typography.fontFamilies.medium },
  errorContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, backgroundColor: '#FFF' },
  errorTitle: { fontSize: 20, fontFamily: Typography.fontFamilies.bold, marginTop: 20, color: '#000' },
  errorText: { fontSize: 16, color: Colors.textSecondary, textAlign: 'center', marginTop: 10, lineHeight: 24 },
  errorBtn: { marginTop: 30, width: '100%' },

  // Top Card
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
  menuBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Bottom Container Refactored
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    zIndex: 10,
    elevation: 10,
    flexDirection: 'column',
    justifyContent: 'center',
    minHeight: 280,
  },
  dragHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  bottomTitle: {
    fontSize: 20,
    fontFamily: Typography.fontFamilies.bold,
    color: '#000',
    marginBottom: 16,
  },
  combinedTopCard: {
    borderRadius: 16,
    backgroundColor: '#F7F7F7',
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  searchRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: 52, gap: 12 },
  inputWrapper: { flex: 1, height: '100%', justifyContent: 'center' },
  inputText: { fontSize: 16, fontFamily: Typography.fontFamilies.medium, color: '#000' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  divider: { height: 1, backgroundColor: '#EEEEEE', marginLeft: 40 },
  infoBadge: {
    alignSelf: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
  },
  infoText: { color: '#000', fontFamily: Typography.fontFamilies.bold, fontSize: 12 },
  searchBtn: { 
    borderRadius: 16, 
    width: '100%', 
    marginTop: 10,
    minHeight: 56,
  },

  gpsFab: {
    position: 'absolute', 
    bottom: 300, // Adjusted to be above the new bottom container
    right: 20, 
    width: 56, 
    height: 56, 
    borderRadius: 28,
    backgroundColor: '#FFF', 
    alignItems: 'center', 
    justifyContent: 'center', 
    elevation: 4,
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.15, 
    shadowRadius: 4,
  },

  // Search Screen Logic
  searchOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#FFF', zIndex: 100,
  },
  searchHeader: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20, gap: 16
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F5F5F5', alignItems: 'center', justifyContent: 'center' },
  searchTitle: { fontSize: 18, fontFamily: Typography.fontFamilies.bold, color: '#000' },
  autocompleteContainer: { flex: 1, width: '100%', backgroundColor: '#FFF' },
  autocompleteInputContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5',
    marginHorizontal: 20, borderRadius: 12, paddingHorizontal: 12,
  },
  autocompleteInput: {
    height: 50, color: '#000', fontSize: 16, backgroundColor: 'transparent',
  },
  autocompleteList: { flex: 1, backgroundColor: '#FFF', marginTop: 10 },
  autocompleteRow: { padding: 0 },
  autocompleteDescription: { fontSize: 14, color: '#333' },
  searchIconSide: { marginRight: 10 },
  currentLocSelection: {
    flexDirection: 'row', alignItems: 'center', padding: 20, gap: 12,
    borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
  },
  resultRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 16 },
  resultInfo: { flex: 1 },
  resultName: { fontSize: 15, fontFamily: Typography.fontFamilies.semibold, color: '#000' },
  resultAddr: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
});

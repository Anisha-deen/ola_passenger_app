import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import * as Location from 'expo-location';
import { Alert } from 'react-native';
import ApiService from '../services/apiService';
import socketService from '../services/socketService';
import osmService from '../services/osmService';
import { useAuth } from './AuthContext';

const RideContext = createContext(null);

// No API key required for OpenStreetMap
const GOOGLE_MAPS_API_KEY = null;


// ... RIDE_OPTIONS and PAYMENT_METHODS remain same ...
export const RIDE_OPTIONS = [
  { id: 'mini', name: 'Mini', icon: 'directions-car', description: 'Affordable, compact rides', basePrice: 80, pricePerKm: 12, eta: '3 min', capacity: 4 },
  { id: 'prime', name: 'Prime', icon: 'local-taxi', description: 'Premium sedans, top comfort', basePrice: 140, pricePerKm: 18, eta: '5 min', capacity: 4 },
  { id: 'auto', name: 'Auto', icon: 'electric-rickshaw', description: 'Quick rides for short trips', basePrice: 50, pricePerKm: 8, eta: '2 min', capacity: 3 },
  { id: 'bike', name: 'Bike', icon: 'two-wheeler', description: 'Beat the traffic, ride fast', basePrice: 35, pricePerKm: 5, eta: '1 min', capacity: 1 },
];

export const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI', icon: 'account-balance', description: 'Pay via UPI apps' },
  { id: 'card', label: 'Card', icon: 'credit-card', description: 'Debit / Credit card' },
  { id: 'cash', label: 'Cash', icon: 'payments', description: 'Pay with cash' },
];

export function RideProvider({ children }) {
  const { user } = useAuth();
  const [isCancelledByServer, setIsCancelledByServer] = useState(false);
  const [locationPermission, setLocationPermission] = useState(null); // 'granted' | 'denied' | 'prompt'
  const [pickup, setPickup] = useState(null);
  const [destination, setDestination] = useState(null);
  const [selectedRide, setSelectedRide] = useState(null);
  const [assignedDriver, setAssignedDriver] = useState(null);
  const [rideStatus, setRideStatus] = useState('idle');
  const [fareAmount, setFareAmount] = useState(0);
  const [selectedPayment, setSelectedPayment] = useState('upi');
  const [isLoading, setIsLoading] = useState(false);
  const [isLocationLoading, setIsLocationLoading] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [estimatedTime, setEstimatedTime] = useState(null);
  const [estimatedDistance, setEstimatedDistance] = useState(null);
  const [realDistance, setRealDistance] = useState(null); // numerical km
  const [rideId, setRideId] = useState(null);
  const [rideData, setRideData] = useState({ fare: 0, distance: 0, eta_minutes: 0, status: 'idle', payment_status: 'pending' });
  const [rideEstimates, setRideEstimates] = useState({});
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const locationWatcher = useRef(null);
  const pollingTimer = useRef(null);

  const fetchRoute = async (origin, dest) => {
    if (!origin || !dest) return;
    try {
      const routeData = await osmService.getRoute(origin, dest);
      if (routeData) {
        setRouteCoordinates(routeData.coordinates);
        setRealDistance(parseFloat(routeData.distance));
        setEstimatedDistance(routeData.distance + ' km');
        setEstimatedTime(routeData.duration + ' min');
        return routeData;
      }
    } catch (error) {
      console.error('Error fetching route:', error);
    }
  };

  useEffect(() => {
    requestLocationPermission();
    socketService.connect();

    // 🔥 Global Cancellation Listener
    socketService.on('rideCancelled', (data) => {
      console.log('[SOCKET] Ride Cancelled by server:', data);
      setIsCancelledByServer(true);
      
      // Cleanup local state
      setRideStatus('idle');
      setAssignedDriver(null);
      setRideId(null);
      if (pollingTimer.current) clearInterval(pollingTimer.current);
    });

    // 🔥 Ride Ended by Driver → Navigate Passenger to Payment Screen
    socketService.on('rideEnded', (data) => {
      console.log('[SOCKET] Ride ended by driver:', data);
      clearInterval(pollingTimer.current);
      setRideStatus('completed');
    });

    // 🔥 Payment Confirmed → Update status to trigger Rating navigation
    socketService.on('paymentConfirmed', (data) => {
      console.log('[SOCKET] Payment confirmed:', data);
      setRideStatus('paid');
    });

    // 🔥 Legacy event name support
    socketService.on('ride_completed', (data) => {
      console.log('[SOCKET] ride_completed (legacy):', data);
      clearInterval(pollingTimer.current);
      setRideStatus('completed');
    });

    return () => {
      stopWatching();
      socketService.off('rideCancelled');
      socketService.off('rideEnded');
      socketService.off('paymentConfirmed');
      socketService.off('ride_completed');
      socketService.disconnect();
    };
  }, []);

  useEffect(() => {
    if (pickup?.coordinates && destination?.coordinates) {
      fetchEstimates();
    }
  }, [pickup, destination]);

  const fetchEstimates = async () => {
    if (!pickup?.coordinates || !destination?.coordinates) return;
    try {
      const response = await ApiService.getEstimates({
        user_id: user?.id || 1,
        pickup_lat: pickup.coordinates.latitude,
        pickup_lng: pickup.coordinates.longitude,
        drop_lat: destination.coordinates.latitude,
        drop_lng: destination.coordinates.longitude
      });
      if (response.status) {
        setRideEstimates(response.estimates);
        setEstimatedDistance(response.distance + ' km');
        setRealDistance(parseFloat(response.distance));
      }
    } catch (e) {
      console.warn('Fetch estimates error:', e);
    }
  };

  const requestLocationPermission = async () => {
    try {
      setIsLocationLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status);

      if (status === 'granted') {
        const coords = await refreshLocation();
        if (coords) startWatching();
        fetchNearbyDrivers();
      }
    } catch (error) {
      console.error('Permission request error:', error);
    } finally {
      setIsLocationLoading(false);
    }
  };

  const fetchNearbyDrivers = async () => {
    try {
      const response = await ApiService.getAvailableDrivers();
      if (response.status === 'success') {
        setAvailableDrivers(response.data);
      }
    } catch (err) {
      console.warn('Failed to fetch drivers:', err);
    }
  };

  const startWatching = async () => {
    if (locationWatcher.current) return;
    try {
      locationWatcher.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 5, // update every 5 meters
        },
        (loc) => {
          setCurrentLocation({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          });
        }
      );
    } catch (e) {
      console.error('Watch error:', e);
    }
  };

  const stopWatching = () => {
    if (locationWatcher.current) {
      locationWatcher.current.remove();
      locationWatcher.current = null;
    }
  };

  const refreshLocation = async () => {
    try {
      setIsLocationLoading(true);
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        const { status: newStatus } = await Location.requestForegroundPermissionsAsync();
        setLocationPermission(newStatus);
        if (newStatus !== 'granted') return null;
      }

      let loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      setCurrentLocation(coords);

      // Nominatim Reverse Geocoding
      const geoResp = await osmService.getReverseGeocode(coords.latitude, coords.longitude);
      if (geoResp) {
        setPickup({
          address: geoResp.name,
          details: geoResp.address,
          coordinates: coords,
        });
      }
      return coords;
    } catch (error) {
      console.error('Error refreshing location:', error);
      return null;
    } finally {
      setIsLocationLoading(false);
    }
  };


  const startSearch = async () => {
    if (!pickup?.coordinates || !destination?.coordinates || !selectedRide) return;

    setIsLoading(true);
    setRideStatus('searching');

    try {
      const response = await ApiService.requestRide({
        user_id: user?.id || 1, // Fallback to 1 for demo if no ID
        pickup_lat: pickup.coordinates.latitude,
        pickup_lng: pickup.coordinates.longitude,
        drop_lat: destination.coordinates.latitude,
        drop_lng: destination.coordinates.longitude,
        pickup_address: pickup.address,
        drop_address: destination.address,
        vehicle_type: selectedRide.name,
      });

      if (response.status) {
        const data = response.data;
        setRideId(data.ride_id);
        setFareAmount(data.fare);
        setRealDistance(data.distance);
        setRideData({
          fare: data.fare,
          distance: data.distance,
          eta_minutes: data.eta_minutes,
          status: 'searching',
          payment_status: 'pending'
        });
        _startStatusPolling(data.ride_id);

        // ✅ Join socket room for this ride
        socketService.emit('join_passenger_room', { ride_id: data.ride_id });

        return true;
      } else {
        const errorMsg = response.message || response.db_error || 'Could not book ride.';
        Alert.alert('Booking Error', errorMsg);
        setRideStatus('idle');
        return false;
      }
    } catch (error) {
      console.error('Request ride error:', error);
      Alert.alert('Network Error', 'Check your API connection.');
      setRideStatus('idle');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const _startStatusPolling = (id) => {
    if (pollingTimer.current) clearInterval(pollingTimer.current);

    pollingTimer.current = setInterval(async () => {
      try {
        const response = await ApiService.getRideStatus(id);
        if (response.status === 'success') {
          const ride = response.data;

          if (ride.status === 'accepted' || ride.status === 'assigned' || ride.status === 'arrived') {
            setRideStatus((prev) => {
              if (ride.driver_id && prev !== 'assigned') {
                const driverLat = parseFloat(ride.driver_lat);
                const driverLng = parseFloat(ride.driver_lng);
                
                setAssignedDriver({
                  id: ride.driver_id,
                  name: ride.driver_name || 'Driver',
                  phone: ride.driver_phone,
                  vehicleNumber: ride.vehicle_number,
                  vehicleType: ride.vehicle_type,
                  location: (!isNaN(driverLat) && !isNaN(driverLng)) ? { latitude: driverLat, longitude: driverLng } : null,
                  otp: ride.otp,
                  rating: ride.driver_rating,
                });
                return 'assigned';
              }
              return prev;
            });
          } else if (ride.status === 'ongoing') {
            setRideStatus((prev) => prev !== 'ongoing' ? 'ongoing' : prev);
          } else if (ride.status === 'completed') {
            clearInterval(pollingTimer.current);
            setRideStatus('completed');
          }

          // ✅ sync backend ride details
          setRideData({
            fare: ride.fare,
            distance: ride.distance,
            eta_minutes: ride.eta_minutes,
            status: ride.status,
            payment_status: ride.payment_status
          });
          if (ride.fare) setFareAmount(ride.fare);
          setIsLoadingData(false);
        }
      } catch (e) {
        console.warn('Polling error:', e);
      }
    }, 2000);
  };

  const startRide = () => setRideStatus('ongoing');
  const completeRide = () => setRideStatus('completed');

  const cancelRide = async () => {
    if (pollingTimer.current) clearInterval(pollingTimer.current);

    // ✅ GUARD: If ride already ongoing or completed, do not call Cancel API
    if (rideStatus === 'ongoing' || rideStatus === 'completed') {
      console.log(`[RIDE_CONTEXT] Skipping cancel API - Ride is already ${rideStatus}`);
      setRideStatus('idle');
      setAssignedDriver(null);
      setSelectedRide(null);
      setRideId(null);
      return true;
    }

    let isSuccess = false;
    if (rideId) {
      try {
        // 1. Notify Backend (REST)
        const response = await ApiService.cancelRide(rideId, user?.name || 'Passenger');
        
        // 2. Notify Socket Server (Realtime)
        socketService.emit('cancelRide', { ride_id: rideId, user_name: user?.name || 'Passenger' });

        if (response.success || response.status === 'success') {
          isSuccess = true;
        } else {
          Alert.alert('Error', response.message || 'Cancel failed');
        }
      } catch (e) {
        console.warn('Cancel API error:', e);
        // Fallback: emit socket anyway if API fails
        socketService.emit('cancelRide', { ride_id: rideId, user_name: user?.name || 'Passenger' });
        isSuccess = true; 
      }
    } else {
      isSuccess = true; // No ride to cancel, considered success
    }

    if (isSuccess) {
      setRideStatus('idle');
      setAssignedDriver(null);
      setSelectedRide(null);
      setRideId(null);
    }
    
    return isSuccess;
  };

  const resetRide = () => {
    if (pollingTimer.current) clearInterval(pollingTimer.current);
    setRideStatus('idle');
    setAssignedDriver(null);
    setSelectedRide(null);
    setDestination(null);
    setFareAmount(0);
    setRideId(null);
  };

  const setAssignedDriverFromData = (driverData) => {
    setAssignedDriver(driverData);
    setRideStatus('assigned');
  };

  const logout = () => {
    resetRide();
  };

  return (
    <RideContext.Provider
      value={{
        user, pickup, destination, selectedRide, assignedDriver, rideStatus,
        fareAmount, selectedPayment, locationPermission, isLoading, isLocationLoading, currentLocation,
        setPickup, setDestination, setSelectedRide, setSelectedPayment,
        setFareAmount, startSearch, startRide, completeRide,
        cancelRide, resetRide, logout, refreshLocation, setIsLoading,
        setAssignedDriverFromData,
        GOOGLE_MAPS_API_KEY, routeCoordinates, estimatedTime, estimatedDistance,
        fetchRoute, setRouteCoordinates, setEstimatedTime, setEstimatedDistance,
        requestLocationPermission, setRealDistance, rideId, rideData,
        rideEstimates, fetchEstimates, isLoadingData, setIsLoadingData,
        availableDrivers, fetchNearbyDrivers,
        isCancelledByServer, setIsCancelledByServer,
      }}
    >
      {children}
    </RideContext.Provider>
  );
}

export const useRide = () => {
  const ctx = useContext(RideContext);
  if (!ctx) throw new Error('useRide must be used within RideProvider');
  return ctx;
};

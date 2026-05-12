
import axios from 'axios';

const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';
const OSRM_BASE_URL = 'https://router.project-osrm.org/trip/v1/driving'; // Trip for optimized path or Route for simple

class OSMService {
  /**
   * Search for places using Nominatim
   */
  async searchPlaces(query) {
    if (!query || query.length < 3) return [];
    try {
      const response = await axios.get(`${NOMINATIM_BASE_URL}/search`, {
        params: {
          q: query,
          format: 'json',
          addressdetails: 1,
          limit: 5,
          countrycodes: 'in', // Restrict to India for better results in this app
        },
        headers: {
          'User-Agent': 'OlaCloneApp/1.0',
        },
      });

      return response.data.map((item) => ({
        name: item.display_name.split(',')[0],
        address: item.display_name,
        coords: {
          latitude: parseFloat(item.lat),
          longitude: parseFloat(item.lon),
        },
      }));
    } catch (error) {
      console.error('Nominatim Search Error:', error);
      return [];
    }
  }

  /**
   * Reverse geocode coordinates to address
   */
  async getReverseGeocode(lat, lon) {
    try {
      const response = await axios.get(`${NOMINATIM_BASE_URL}/reverse`, {
        params: {
          lat,
          lon,
          format: 'json',
          addressdetails: 1,
        },
        headers: {
          'User-Agent': 'OlaCloneApp/1.0',
        },
      });

      if (response.data) {
        const addr = response.data.address;
        const name = addr.road || addr.suburb || addr.neighbourhood || addr.city;
        return {
          name: name || 'Current Location',
          address: response.data.display_name,
        };
      }
      return null;
    } catch (error) {
      console.error('Nominatim Reverse Error:', error);
      return null;
    }
  }

  /**
   * Get route coordinates, distance, and duration using OSRM
   */
  async getRoute(origin, destination) {
    if (!origin || !destination) return null;
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}?overview=full&geometries=geojson`;
      const response = await axios.get(url);

      if (response.data.code === 'Ok') {
        const route = response.data.routes[0];
        return {
          coordinates: route.geometry.coordinates.map((coord) => ({
            latitude: coord[1],
            longitude: coord[0],
          })),
          distance: (route.distance / 1000).toFixed(1), // km
          duration: Math.ceil(route.duration / 60), // minutes
        };
      }
      return null;
    } catch (error) {
      console.error('OSRM Routing Error:', error);
      return null;
    }
  }
}

export default new OSMService();

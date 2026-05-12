
import React, { useRef, useEffect, memo } from 'react';
import { StyleSheet, View, ActivityIndicator, Platform } from 'react-native';
import { WebView } from 'react-native-webview';

const LeafletMap = ({
  userLocation,
  pickup,
  destination,
  drivers = [],
  routeCoordinates = [],
  onMapClick,
  zoom = 13,
  mapStyle = { flex: 1 },
}) => {
  const webViewRef = useRef(null);

  // HTML Template for Leaflet
  const mapHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          body { margin: 0; padding: 0; }
          #map { height: 100vh; width: 100vw; background: #EEF1F5; }
          .leaflet-control-attribution { display: none !important; }
          /* Custom marker styling */
          .driver-marker { filter: hue-rotate(180deg); }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map;
          var userMarker, pickupMarker, destinationMarker;
          var driverMarkers = {};
          var routeLayer;

          // Icons
          var userIcon = L.icon({
            iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
            iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
          });

          var pickupIcon = L.icon({
            iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
            iconSize: [25, 41], iconAnchor: [12, 41]
          });

          var destIcon = L.icon({
            iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
            iconSize: [25, 41], iconAnchor: [12, 41]
          });

          var driverIcon = L.icon({
            iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png',
            iconSize: [25, 41], iconAnchor: [12, 41], className: 'driver-marker'
          });

          function initMap(lat, lon, zoom) {
            map = L.map('map', {
                zoomControl: false,
                attributionControl: false
            }).setView([lat, lon], zoom);
            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

            map.on('click', function(e) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'onMapClick',
                payload: { latitude: e.latlng.lat, longitude: e.latlng.lng }
              }));
            });
          }

          function updateUserLocation(lat, lon) {
             if (!userMarker) {
               userMarker = L.marker([lat, lon], { icon: userIcon }).addTo(map);
               map.setView([lat, lon], 15);
             } else {
               userMarker.setLatLng([lat, lon]);
             }
          }

          function updateMarkers(pickup, destination) {
            if (pickupMarker) map.removeLayer(pickupMarker);
            if (destinationMarker) map.removeLayer(destinationMarker);

            if (pickup) {
              pickupMarker = L.marker([pickup.latitude, pickup.longitude], { icon: pickupIcon }).addTo(map);
            }
            if (destination) {
              destinationMarker = L.marker([destination.latitude, destination.longitude], { icon: destIcon }).addTo(map);
            }

            // Fit bounds if both exist
            if (pickup && destination) {
              var bounds = L.latLngBounds([pickup.latitude, pickup.longitude], [destination.latitude, destination.longitude]);
              map.fitBounds(bounds, { padding: [50, 50] });
            }
          }

          function updateDrivers(driversJson) {
            var drivers = JSON.parse(driversJson);
            
            // Remove old ones not in list
            var currentIds = drivers.map(d => d.id.toString());
            for (var id in driverMarkers) {
              if (!currentIds.includes(id)) {
                map.removeLayer(driverMarkers[id]);
                delete driverMarkers[id];
              }
            }

            // Add or move
            drivers.forEach(d => {
              if (d.location) {
                if (driverMarkers[d.id]) {
                  driverMarkers[d.id].setLatLng([d.location.latitude, d.location.longitude]);
                } else {
                  driverMarkers[d.id] = L.marker([d.location.latitude, d.location.longitude], { icon: driverIcon }).addTo(map);
                }
              }
            });
          }

          function drawRoute(coordsJson) {
            var coords = JSON.parse(coordsJson);
            if (routeLayer) map.removeLayer(routeLayer);
            if (coords.length > 0) {
              routeLayer = L.polyline(coords.map(c => [c.latitude, c.longitude]), { 
                color: '#3498db', 
                weight: 5,
                opacity: 0.7 
              }).addTo(map);
              map.fitBounds(routeLayer.getBounds(), { padding: [50, 50] });
            }
          }

          // Initial load
          initMap(${userLocation?.latitude || 19.076}, ${userLocation?.longitude || 72.8777}, ${zoom});
          ${userLocation ? `updateUserLocation(${userLocation.latitude}, ${userLocation.longitude});` : ''}
        </script>
      </body>
    </html>
  `;

  // Message Handler from Map to React Native
  const onMessage = (event) => {
    try {
      const { type, payload } = JSON.parse(event.nativeEvent.data);
      if (type === 'onMapClick' && onMapClick) {
        onMapClick(payload);
      }
    } catch (e) {
      console.warn('Map Message Error:', e);
    }
  };

  // Sync Logic (RN to Map)
  useEffect(() => {
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(`
        ${userLocation ? `updateUserLocation(${userLocation.latitude}, ${userLocation.longitude});` : ''}
        updateMarkers(${JSON.stringify(pickup?.coordinates)}, ${JSON.stringify(destination?.coordinates)});
        updateDrivers('${JSON.stringify(drivers)}');
        drawRoute('${JSON.stringify(routeCoordinates)}');
      `);
    }
  }, [userLocation, pickup, destination, drivers, routeCoordinates]);

  return (
    <View style={mapStyle}>
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: mapHtml }}
        onMessage={onMessage}
        scrollEnabled={false}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        allowFileAccess={true}
        onLoadEnd={() => {
           // Ensure initial data is synced after load
           if (webViewRef.current) {
             webViewRef.current.injectJavaScript(`
               updateMarkers(${JSON.stringify(pickup?.coordinates)}, ${JSON.stringify(destination?.coordinates)});
               updateDrivers('${JSON.stringify(drivers)}');
               drawRoute('${JSON.stringify(routeCoordinates)}');
             `);
           }
        }}
        renderLoading={() => (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color="#000" />
          </View>
        )}
        style={styles.webview}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  webview: { flex: 1, backgroundColor: 'transparent' },
  loader: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' },
});

export default memo(LeafletMap);

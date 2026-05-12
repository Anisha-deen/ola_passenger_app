import React from 'react';
import MapView, { UrlTile } from 'react-native-maps';
import { StyleSheet } from 'react-native';

export default function OSMMap({ children, style, initialRegion, ...props }) {
  return (
    <MapView
      style={[styles.map, style]}
      initialRegion={initialRegion}
      mapType="none" // ✅ MUST
      {...props}
    >
      <UrlTile
        urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maximumZ={19}
      />

      {children}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
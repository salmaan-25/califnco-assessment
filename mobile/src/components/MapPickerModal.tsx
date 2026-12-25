import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius } from '../constants/theme';
import { Button } from './Button';

export interface PickedLocation {
  latitude: number;
  longitude: number;
  addressLine?: string;
  city?: string;
  postalCode?: string;
}

interface MapPickerModalProps {
  visible: boolean;
  initialLat?: number;
  initialLng?: number;
  onClose: () => void;
  onConfirm: (loc: PickedLocation) => void;
}

function buildLeafletHtml(lat: number, lng: number): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; height: 100%; width: 100%; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map').setView([${lat}, ${lng}], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    var marker = L.marker([${lat}, ${lng}], { draggable: true }).addTo(map);

    function emit(ll) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ lat: ll.lat, lng: ll.lng }));
    }

    marker.on('dragend', function() {
      emit(marker.getLatLng());
    });

    map.on('click', function(e) {
      marker.setLatLng(e.latlng);
      emit(e.latlng);
    });

    window.moveTo = function(nlat, nlng) {
      map.setView([nlat, nlng], 16);
      marker.setLatLng([nlat, nlng]);
      emit({ lat: nlat, lng: nlng });
    };
  </script>
</body>
</html>`;
}

export function MapPickerModal({
  visible,
  initialLat = 13.0827,
  initialLng = 80.2707,
  onClose,
  onConfirm,
}: MapPickerModalProps) {
  const webViewRef = useRef<{ injectJavaScript: (script: string) => void } | null>(null);
  const [coords, setCoords] = useState({ latitude: initialLat, longitude: initialLng });
  const [loadingGps, setLoadingGps] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [statusNote, setStatusNote] = useState('Tap anywhere or drag the pin to select location.');

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data) as { lat: number; lng: number };
      setCoords({ latitude: data.lat, longitude: data.lng });
      setStatusNote(`Selected: ${data.lat.toFixed(5)}, ${data.lng.toFixed(5)}`);
    } catch {
      // Ignore malformed webview messages
    }
  };

  const handleUseMyLocation = async () => {
    setLoadingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setStatusNote('Location permission denied. Tap the map manually to place a pin.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = pos.coords;
      setCoords({ latitude, longitude });
      webViewRef.current?.injectJavaScript(`window.moveTo(${latitude}, ${longitude}); true;`);
      setStatusNote(`GPS pin set: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
    } catch {
      setStatusNote('Unable to fetch GPS. Please pick a pin directly on the map.');
    } finally {
      setLoadingGps(false);
    }
  };

  const handleConfirm = async () => {
    setConfirming(true);
    let addressLine: string | undefined;
    let city: string | undefined;
    let postalCode: string | undefined;

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}`,
        { headers: { 'User-Agent': 'CalifncoAssessmentApp/1.0' } },
      );
      if (res.ok) {
        const json = (await res.json()) as {
          display_name?: string;
          address?: {
            city?: string;
            town?: string;
            village?: string;
            county?: string;
            postcode?: string;
          };
        };
        addressLine = json.display_name;
        city =
          json.address?.city ??
          json.address?.town ??
          json.address?.village ??
          json.address?.county;
        postalCode = json.address?.postcode;
      }
    } catch {
      // Reverse geocoding is optional; coordinates still get saved!
    } finally {
      setConfirming(false);
    }

    onConfirm({
      latitude: coords.latitude,
      longitude: coords.longitude,
      addressLine,
      city,
      postalCode,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Select Delivery Pin</Text>
            <Text style={styles.subtitle}>Powered by OpenStreetMap (free, no billing)</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={Colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.mapWrap}>
          {React.createElement(
            WebView as unknown as React.ComponentType<
              WebViewProps & { ref?: React.Ref<{ injectJavaScript: (script: string) => void }> }
            >,
            {
              ref: webViewRef,
              originWhitelist: ['*'],
              source: { html: buildLeafletHtml(coords.latitude, coords.longitude) },
              onMessage: handleMessage,
              javaScriptEnabled: true,
              domStorageEnabled: true,
              startInLoadingState: true,
              renderLoading: () => (
                <View style={styles.loader}>
                  <ActivityIndicator size="large" color={Colors.primary} />
                </View>
              ),
            },
          )}
          <TouchableOpacity
            style={styles.gpsBtn}
            onPress={handleUseMyLocation}
            disabled={loadingGps}
          >
            {loadingGps ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Ionicons name="locate" size={20} color={Colors.primary} />
            )}
            <Text style={styles.gpsText}>Use GPS</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.status}>{statusNote}</Text>
          <Button
            title="Confirm Pin & Fill Address"
            onPress={handleConfirm}
            loading={confirming}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: { fontSize: 17, fontWeight: '700', color: Colors.text },
  subtitle: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapWrap: { flex: 1, position: 'relative' },
  loader: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  gpsBtn: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 4,
  },
  gpsText: { fontSize: 13, fontWeight: '600', color: Colors.primaryDark },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 10,
  },
  status: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center' },
});

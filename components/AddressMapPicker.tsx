import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  TextInput,
  Platform,
  Alert,
  Keyboard,
} from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { MapPin, Navigation, X, Check, Search } from 'lucide-react-native';
import axios from 'axios';

interface AddressMapPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelectAddress: (address: string, latitude: number, longitude: number) => void;
  title: string;
  initialAddress?: string;
}

const LEAFLET_HTML = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <style>
        body, html { margin: 0; padding: 0; height: 100%; width: 100%; }
        #map { height: 100%; width: 100%; }
        .custom-pin {
            background-color: transparent;
            border: none;
        }
        .pin-inner {
            background-color: #10B981;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: 3px solid white;
            box-shadow: 0 4px 6px rgba(0,0,0,0.3);
            margin: 0 auto;
        }
        .pulse {
            position: absolute;
            width: 50px;
            height: 50px;
            border-radius: 25px;
            background-color: rgba(16, 185, 129, 0.2);
            top: -13px;
            left: -13px;
        }
    </style>
</head>
<body>
    <div id="map"></div>
    <script>
        var map = L.map('map', { zoomControl: false }).setView([9.0320, 38.7469], 15);
        
        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
            subdomains: 'abcd',
            maxZoom: 20
        }).addTo(map);

        var customIcon = L.divIcon({
            className: 'custom-pin',
            html: '<div class="pulse"></div><div class="pin-inner"></div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        });

        var marker = L.marker([9.0320, 38.7469], { 
            draggable: true,
            icon: customIcon
        }).addTo(map);

        function updateRN(lat, lng) {
            if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({ 
                    type: 'locationSelected', 
                    payload: { latitude: lat, longitude: lng } 
                }));
            }
        }

        marker.on('dragend', function(e) {
            var latlng = marker.getLatLng();
            updateRN(latlng.lat, latlng.lng);
            map.panTo(latlng);
        });

        map.on('click', function(e) {
            marker.setLatLng(e.latlng);
            updateRN(e.latlng.lat, e.latlng.lng);
            map.panTo(e.latlng);
        });

        // Handle messages from React Native
        document.addEventListener("message", handleMessage);
        window.addEventListener("message", handleMessage);

        function handleMessage(event) {
            try {
                var data = JSON.parse(event.data);
                if (data.type === 'updateLocation') {
                    var lat = data.payload.latitude;
                    var lng = data.payload.longitude;
                    var newLatLng = new L.LatLng(lat, lng);
                    marker.setLatLng(newLatLng);
                    map.setView(newLatLng, 17);
                }
            } catch (e) {
                console.error("Error handling message", e);
            }
        }
    </script>
</body>
</html>
`;

const AddressMapPicker: React.FC<AddressMapPickerProps> = ({
  visible,
  onClose,
  onSelectAddress,
  title,
  initialAddress = '',
}) => {
  const [markerPosition, setMarkerPosition] = useState({
    latitude: 9.0320, // Addis Ababa default
    longitude: 38.7469,
  });
  const [address, setAddress] = useState(initialAddress);
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const webViewRef = useRef<WebView>(null);

  useEffect(() => {
    if (visible) {
      requestLocationPermission();
    }
  }, [visible]);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        getCurrentLocation();
      } else {
        // Fallback to initial marker position if denied
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
    }
  };

  const updateMapLocation = (lat: number, lng: number) => {
    setMarkerPosition({ latitude: lat, longitude: lng });
    const script = `
        window.postMessage(JSON.stringify({
          type: 'updateLocation',
          payload: { latitude: ${lat}, longitude: ${lng} }
        }), '*');
        if (typeof handleMessage === 'function') {
            handleMessage({ data: JSON.stringify({
                type: 'updateLocation',
                payload: { latitude: ${lat}, longitude: ${lng} }
            })});
        }
    `;
    webViewRef.current?.injectJavaScript(script);
  };

  const getCurrentLocation = async () => {
    try {
      setGettingLocation(true);
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const { latitude, longitude } = location.coords;
      updateMapLocation(latitude, longitude);
      await reverseGeocode(latitude, longitude);
    } catch (error) {
      console.error('Error getting current location:', error);
      Alert.alert('Error', 'Failed to get current location.');
    } finally {
      setGettingLocation(false);
    }
  };

  // Switch to OSM Nominatim for Geocoding to allow search without Google API Key
  const performSearch = async () => {
    if (!address.trim()) return;

    Keyboard.dismiss();
    setSearchLoading(true);

    try {
      // Nominatim Search API
      const response = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: {
          q: address,
          format: 'json',
          limit: 1,
          addressdetails: 1,
          countrycodes: 'et', // Focus on Ethiopia
        },
        headers: {
          'User-Agent': 'WashLink-App/1.0'
        }
      });

      if (response.data && response.data.length > 0) {
        const result = response.data[0];
        const lat = parseFloat(result.lat);
        const lon = parseFloat(result.lon);

        updateMapLocation(lat, lon);

        // Format address better if possible
        const displayName = result.display_name;
        // Optionally update address text to the canonical one, or keep user input
        // setAddress(displayName); 
      } else {
        Alert.alert('Not Found', 'Could not find that location. Try a more specific address.');
      }
    } catch (error) {
      console.error('Search error:', error);
      Alert.alert('Error', 'Search failed. Please try again.');
    } finally {
      setSearchLoading(false);
    }
  };

  const reverseGeocode = async (latitude: number, longitude: number) => {
    try {
      setLoading(true);

      // Use Nominatim for reverse geocoding instead of Google
      const response = await axios.get('https://nominatim.openstreetmap.org/reverse', {
        params: {
          lat: latitude,
          lon: longitude,
          format: 'json',
          zoom: 18,
          addressdetails: 1
        },
        headers: {
          'User-Agent': 'WashLink-App/1.0'
        }
      });

      if (response.data && response.data.display_name) {
        // Clean up the address a bit if needed
        // Often Nominatim returns a very long string
        let formattedAddress = response.data.display_name;

        // Try to construct a shorter address from parts if available
        const addr = response.data.address;
        if (addr) {
          const parts = [
            addr.road,
            addr.suburb || addr.neighbourhood,
            addr.city || addr.town || addr.village,
            // addr.state,
          ].filter(Boolean);
          if (parts.length >= 2) {
            formattedAddress = parts.join(', ');
          }
        }

        setAddress(formattedAddress);
      } else {
        setAddress(`Lat: ${latitude.toFixed(5)}, Lng: ${longitude.toFixed(5)}`);
      }
    } catch (error) {
      console.error('Error reverse geocoding:', error);
      // Fallback
      setAddress(`Lat: ${latitude.toFixed(5)}, Lng: ${longitude.toFixed(5)}`);
    } finally {
      setLoading(false);
    }
  };

  const handleWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'locationSelected') {
        const { latitude, longitude } = data.payload;
        setMarkerPosition({ latitude, longitude });
        reverseGeocode(latitude, longitude);
      }
    } catch (error) {
      console.error('Error parsing WebView message:', error);
    }
  };

  const handleConfirm = () => {
    if (!address.trim()) {
      Alert.alert('Error', 'Please select a location on the map');
      return;
    }
    // ensure we pass valid numbers
    const validLat = typeof markerPosition.latitude === 'number' ? markerPosition.latitude : 0;
    const validLon = typeof markerPosition.longitude === 'number' ? markerPosition.longitude : 0;

    onSelectAddress(address, validLat, validLon);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <LinearGradient
          colors={['#10B981', '#059669']}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <X color="#ffffff" size={24} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{title}</Text>
            <View style={styles.placeholder} />
          </View>
        </LinearGradient>

        {/* Map WebView */}
        <View style={styles.mapContainer}>
          <WebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: LEAFLET_HTML }}
            style={styles.map}
            onMessage={handleWebViewMessage}
            javaScriptEnabled={true}
            domStorageEnabled={true}
          />

          <View style={styles.attributionContainer} pointerEvents="none">
            <Text style={styles.attributionText}>© OpenStreetMap contributors</Text>
          </View>

          {/* Current Location Button */}
          <TouchableOpacity
            style={styles.locationButton}
            onPress={getCurrentLocation}
            disabled={gettingLocation}
          >
            <LinearGradient
              colors={['#10B981', '#059669']}
              style={styles.locationButtonGradient}
            >
              {gettingLocation ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Navigation color="#ffffff" size={20} />
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Address Input Section */}
        <View style={styles.addressSection}>
          <LinearGradient
            colors={['#ffffff', '#f8fafc']}
            style={styles.addressGradient}
          >
            <View style={styles.addressHeader}>
              <MapPin color="#10B981" size={20} />
              <Text style={styles.addressLabel}>Search or Select</Text>
            </View>

            <View style={styles.addressInputContainer}>
              <TouchableOpacity onPress={performSearch} style={styles.searchButton}>
                {searchLoading ? (
                  <ActivityIndicator color="#10B981" size="small" />
                ) : (
                  <Search color="#10B981" size={20} />
                )}
              </TouchableOpacity>

              <TextInput
                style={styles.addressInput}
                value={address}
                onChangeText={setAddress}
                placeholder="Search area or type address..."
                placeholderTextColor="#9CA3AF"
                multiline={false} // Single line better for search
                onSubmitEditing={performSearch}
                returnKeyType="search"
              />

              {loading && !searchLoading && (
                <View style={styles.loadingIndicator}>
                  <ActivityIndicator color="#10B981" size="small" />
                </View>
              )}
            </View>

            <Text style={styles.hint}>
              Type to search or drag pin on map
            </Text>

            {/* Confirm Button */}
            <TouchableOpacity
              style={styles.confirmButton}
              onPress={handleConfirm}
              disabled={!address.trim()}
            >
              <LinearGradient
                colors={address.trim() ? ['#10B981', '#059669'] : ['#D1D5DB', '#9CA3AF']}
                style={styles.confirmButtonGradient}
              >
                <Check color="#ffffff" size={20} />
                <Text style={styles.confirmButtonText}>Confirm Location</Text>
              </LinearGradient>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 16,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    flex: 1,
    textAlign: 'center',
  },
  placeholder: {
    width: 40,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
    backgroundColor: '#E5E7EB',
  },
  locationButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  locationButtonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addressSection: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  addressGradient: {
    padding: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  addressLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  addressInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 50,
  },
  searchButton: {
    padding: 4,
  },
  addressInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    marginLeft: 8,
    paddingVertical: 4,
  },
  loadingIndicator: {
    marginLeft: 8,
  },
  hint: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
  },
  confirmButton: {
    marginTop: 16,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  confirmButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  attributionContainer: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
    zIndex: 10,
  },
  attributionText: {
    fontSize: 10,
    color: '#4B5563',
  },
});

export default AddressMapPicker;

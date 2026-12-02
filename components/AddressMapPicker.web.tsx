import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { X, Check, MapPin } from 'lucide-react-native';

interface AddressMapPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelectAddress: (address: string, latitude: number, longitude: number) => void;
  title: string;
  initialAddress?: string;
}

const AddressMapPicker: React.FC<AddressMapPickerProps> = ({
  visible,
  onClose,
  onSelectAddress,
  title,
  initialAddress = '',
}) => {
  const [address, setAddress] = useState(initialAddress);

  useEffect(() => {
    if (visible) setAddress(initialAddress);
  }, [visible, initialAddress]);

  const handleConfirm = () => {
    if (!address.trim()) {
      Alert.alert('Error', 'Please enter an address');
      return;
    }

    onSelectAddress(address.trim(), 0, 0);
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
        <LinearGradient colors={['#10B981', '#059669']} style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <X color="#ffffff" size={24} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{title}</Text>
            <View style={styles.placeholder} />
          </View>
        </LinearGradient>

        <View style={styles.body}>
          <View style={styles.infoCard}>
            <MapPin color="#10B981" size={20} />
            <Text style={styles.infoText}>
              Map selection is not available on web. Please type your address.
            </Text>
          </View>

          <TextInput
            style={styles.input}
            value={address}
            onChangeText={setAddress}
            placeholder="Enter address..."
            placeholderTextColor="#9CA3AF"
            multiline
          />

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
    paddingTop: 20,
    paddingBottom: 16,
    paddingHorizontal: 16,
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
  body: {
    padding: 16,
    gap: 12,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  input: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minHeight: 120,
    fontSize: 14,
    color: '#111827',
    textAlignVertical: 'top',
  },
  confirmButton: {
    marginTop: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  confirmButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
});

export default AddressMapPicker;

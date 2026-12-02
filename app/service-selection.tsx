import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Dimensions,
  RefreshControl,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, Hand, Cog, Diamond, Package, Plus, Star, Clock } from 'lucide-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeInRight,
} from 'react-native-reanimated';
import { apiService, Item } from '@/services/api';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useLanguage } from '@/context/LanguageContext';
import { Colors, Fonts, Radii, TabularNums } from '@/constants/theme';

const { width } = Dimensions.get('window');

interface ServiceType {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
  description: string;
}

const ServiceSelectionScreen: React.FC = () => {
  const { user } = useAuth();
  const { addToCart, itemCount, openCart } = useCart();
  const { showToast } = useToast();
  const { t, language } = useLanguage();
  
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedService, setSelectedService] = useState<string>('');
  const [showItems, setShowItems] = useState(false);

  const scaleValue = useSharedValue(1);

  const serviceTypes: ServiceType[] = [
    {
      id: 'hand_laundry',
      name: t('services.hand_laundry'),
      icon: <Hand size={40} color="white" />,
      color: '#10B981',
      description: t('services.hand_laundry_desc'),
    },
    {
      id: 'machine',
      name: t('services.machine'),
      icon: <Cog size={40} color="white" />,
      color: '#F59E0B',
      description: t('services.machine_desc'),
    },
    {
      id: 'premium',
      name: t('services.premium'),
      icon: <Diamond size={40} color="white" />,
      color: '#3B82F6',
      description: t('services.premium_desc'),
    },
  ];

  useEffect(() => {
    if (selectedService) {
      loadItemsByService();
    }
  }, [selectedService]);

  const loadItemsByService = async () => {
    try {
      setLoading(true);
      // Load ALL items - service type is only used when adding to cart, not for filtering
      const response = await apiService.getItems();
      if (response.data) {
        setItems(response.data);
        setShowItems(true);
      } else {
        setItems([]);
      }
    } catch (error) {
      console.error('Failed to load items:', error);
      showToast(t('errors.load_items'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    if (selectedService) {
      setRefreshing(true);
      await loadItemsByService();
      setRefreshing(false);
    }
  };

  const handleServiceSelect = (serviceId: string) => {
    scaleValue.value = withSpring(0.95, { duration: 100 }, () => {
      scaleValue.value = withSpring(1, { duration: 100 });
    });
    
    setSelectedService(serviceId);
    const service = serviceTypes.find(s => s.id === serviceId);
    if (service) {
      showToast(`${service.name} ${t('services.selected')}!`, 'success');
    }
  };

  const handleAddToCart = (item: Item) => {
    addToCart({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: 1,
      selectedService: selectedService,
      description: item.description || '',
      estimatedTime: item.estimated_time || '',
      category: selectedService,
      currency: item.currency,
      is_active: item.is_active,
      created_at: item.created_at,
      updated_at: item.updated_at,
    });
    showToast(`${item.name} ${t('cart.added')}`, 'success');
  };

  const animatedButtonStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scaleValue.value }],
    };
  });

  const renderServiceCard = (service: ServiceType) => (
    <Animated.View entering={FadeInRight.delay(serviceTypes.indexOf(service) * 100).duration(300)}>
      <TouchableOpacity
        style={[
          styles.serviceCard,
          { backgroundColor: service.color },
          selectedService === service.id && styles.selectedServiceCard,
        ]}
        onPress={() => handleServiceSelect(service.id)}
        activeOpacity={0.8}
      >
        <View style={styles.serviceIconContainer}>
          {service.icon}
        </View>
        <Text style={styles.serviceName}>{service.name}</Text>
        <Text style={styles.serviceDescription}>{service.description}</Text>
        {selectedService === service.id && (
          <View style={styles.selectedIndicator}>
            <Star size={16} color="white" fill="white" />
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );

  const renderItemCard = (item: Item) => (
    <View style={styles.itemCard}>
      <View style={styles.itemHeader}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemPrice}>
          {item.price} {item.currency}
        </Text>
      </View>
      <Text style={styles.itemDescription}>{item.description}</Text>
      <View style={styles.itemFooter}>
        <View style={styles.itemMeta}>
          <Clock size={14} color="#6B7280" />
          <Text style={styles.itemTime}>{item.estimated_time}</Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => handleAddToCart(item)}
        >
          <Plus size={16} color="white" />
          <Text style={styles.addButtonText}>{t('cart.add')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" backgroundColor={Colors.surface} />
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={20} color={Colors.ink} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('services.select_service')}</Text>
        <TouchableOpacity style={styles.cartButton} onPress={openCart}>
          <Package size={20} color={Colors.ink} />
          {itemCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={[styles.cartBadgeText, TabularNums]}>{itemCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.brand} />
        }
      >
        <Text style={styles.sectionTitle}>{t('services.choose_type')}</Text>
        <View style={styles.servicesContainer}>
          {serviceTypes.map(renderServiceCard)}
        </View>

        {showItems && selectedService && (
          <>
            <Text style={styles.sectionTitle}>
              {t('services.available_items')} - {serviceTypes.find(s => s.id === selectedService)?.name}
            </Text>
            {loading ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>{t('common.loading')}</Text>
              </View>
            ) : items.length > 0 ? (
              <View style={styles.itemsContainer}>
                {items.map(renderItemCard)}
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <Package size={48} color="#6B7280" />
                <Text style={styles.emptyText}>{t('services.no_items')}</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.ink,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 12,
  },
  cartButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Colors.danger,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  cartBadgeText: {
    fontFamily: Fonts.bold,
    color: Colors.white,
    fontSize: 10,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: Colors.ink,
    marginBottom: 14,
    marginTop: 20,
  },
  servicesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  serviceCard: {
    width: width * 0.29,
    height: 136,
    borderRadius: Radii.lg,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  selectedServiceCard: {
    borderWidth: 2.5,
    borderColor: Colors.ink,
  },
  serviceIconContainer: {
    marginBottom: 8,
  },
  serviceName: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.white,
    textAlign: 'center',
    marginBottom: 4,
  },
  serviceDescription: {
    fontFamily: Fonts.regular,
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 13,
  },
  selectedIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemsContainer: {
    paddingBottom: 24,
  },
  itemCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  itemName: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.ink,
    flex: 1,
    marginRight: 12,
  },
  itemPrice: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.brand,
  },
  itemDescription: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.muted,
    marginBottom: 12,
    lineHeight: 20,
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSubtle,
  },
  itemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemTime: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    marginLeft: 6,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.brand,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.md,
  },
  addButtonText: {
    fontFamily: Fonts.semiBold,
    color: Colors.white,
    fontSize: 13,
    marginLeft: 4,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontFamily: Fonts.medium,
    color: Colors.muted,
    fontSize: 15,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontFamily: Fonts.medium,
    color: Colors.muted,
    fontSize: 15,
    marginTop: 12,
  },
});

export default ServiceSelectionScreen;

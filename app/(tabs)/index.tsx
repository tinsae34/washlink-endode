import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Image,
  RefreshControl,
  Alert,
  Platform,
  TextInput,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Bell, Search, Clock, Plus, Globe, ShoppingCart, Send } from 'lucide-react-native';
import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  interpolate,
  runOnJS,
  withSpring,
  withSequence,
} from 'react-native-reanimated';
import { apiService, Item, PremiumProvider, ServiceCategory } from '@/services/api';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useLanguage } from '@/context/LanguageContext';
import LanguageSelector from '@/components/LanguageSelector';
import CategoriesSection from '@/components/CategoriesSection';
import PremiumProviderBanners from '@/components/PremiumProviderBanners';
import { Colors, Fonts, Gradients, Radii } from '@/constants/theme';

const { width } = Dimensions.get('window');
const BANNER_GAP = 12;
const BANNER_WIDTH = width - 32;
const BANNER_SNAP = BANNER_WIDTH + BANNER_GAP;

// Banners will be loaded dynamically
const staticChoicesData = [
  { id: 'hand_laundry', icon: 'water', color: '#10B981' },
];

const HomeScreen: React.FC = () => {
  const { user } = useAuth();
  const { addToCart, itemCount } = useCart();
  const { showToast } = useToast();
  const { t, language } = useLanguage();
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [banners] = useState<any[]>([
    { id: 'banner1', uri: 'https://washlinnk.com/hero/Google_AI_Studio_2025-08-21T08_01_17.321Z.png', categoryId: '',categoryName:'laundry' }, 
    {id: 'banner5',uri: 'https://washlinnk.com/hero/Gemini_Generated_Image_mz5jmtmz5jmtmz5j.png', categoryId:'',categoryName:'home cleaning'},
    {id:'banner6', uri: 'https://washlinnk.com/hero/Gemini_Generated_Image_3cexa33cexa33cex.png', categoryId: '',categoryName:'office_cleaning'},
    {id:'banner7',uri:'https://washlinnk.com/hero/Gemini_Generated_Image_bof49pbof49pbof4.png', categoryId:'',categoryName:'carwash'},

  ]);
  const [notifications, setNotifications] = useState<Array<{ id: string; title: string; body: string; time: string; read: boolean; status: string }>>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [premiumProviders, setPremiumProviders] = useState<PremiumProvider[]>([]);
  const [selectedBannerCategory, setSelectedBannerCategory] = useState<ServiceCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPremiumProvidersModal, setShowPremiumProvidersModal] = useState(false);
  const [showProviderServicesModal, setShowProviderServicesModal] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<PremiumProvider | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedChoice, setSelectedChoice] = useState('');
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [telegramBotUrl, setTelegramBotUrl] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [showItemModal, setShowItemModal] = useState(false);
  const [showItemsListModal, setShowItemsListModal] = useState(false);
  const scrollY = useSharedValue(0);
  const bannerScrollX = useSharedValue(0);
  const cartBadgeScale = useSharedValue(1);

  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  // Filter items based on search query
  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getGreeting = () => {
    const currentHour = new Date().getHours();
    if (currentHour < 12) {
      return t('home.good_morning');
    } else if (currentHour < 18) {
      return t('home.good_afternoon');
    }
    return t('home.good_evening');
  };

  const greeting = getGreeting();

  console.log('Total items:', items.length, 'Filtered items:', filteredItems.length, 'Search query:', searchQuery);

  useEffect(() => {
    loadItems();
    loadCategories();
    loadPremiumProviders();
    loadOrderNotifications();
  }, [selectedChoice, selectedCategory]);

  // Auto-scroll main banner to the right every 4 seconds
  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      const nextIndex = (currentBannerIndex + 1) % banners.length;
      flatListRef.current?.scrollToOffset({
        offset: nextIndex * BANNER_SNAP,
        animated: true,
      });
      setCurrentBannerIndex(nextIndex);
    }, 4000);
    return () => clearInterval(interval);
  }, [currentBannerIndex, banners.length]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await apiService.getPublicMeta();
      if (cancelled) return;
      const u = res.data?.telegram_bot_url?.trim();
      if (u) setTelegramBotUrl(u);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadOrderNotifications = async () => {
    try {
      const response = await apiService.getMyOrders();
      if (response.data && response.data.length > 0) {
        const statusMap: Record<string, string> = {
          pending: '🕐 Pending approval',
          assigned: '👤 Assigned to provider',
          accepted: '✅ Accepted by provider',
          rejected: '❌ Rejected',
          in_progress: '🔄 Laundry in progress',
          ready_for_pickup: '📦 Ready for pickup',
          out_for_delivery: '🚚 Out for delivery',
          delivered: '🎉 Delivered!',
          completed: '✔️ Completed',
          cancelled: '🚫 Cancelled',
        };
        const statusColorMap: Record<string, string> = {
          pending: '#F59E0B',
          assigned: '#3B82F6',
          accepted: '#10B981',
          rejected: '#EF4444',
          in_progress: '#8B5CF6',
          ready_for_pickup: '#06B6D4',
          out_for_delivery: '#F97316',
          delivered: '#10B981',
          completed: '#059669',
          cancelled: '#6B7280',
        };
        const notifs = response.data.slice(0, 10).map((order: any) => ({
          id: order.id,
          title: `Order #${order.id.slice(-6)}`,
          body: statusMap[order.status] || order.status,
          time: new Date(order.updated_at || order.created_at).toLocaleString(),
          read: false,
          status: order.status,
        }));
        setNotifications(notifs);
      }
    } catch (e) {
      console.log('Could not load order notifications', e);
    }
  };

  useEffect(() => {
    console.log('Modal state changed:', showItemModal, 'Selected item:', selectedItem?.name);
  }, [showItemModal, selectedItem]);

  const loadItems = async () => {
    try {
      // Only load items if a choice is selected -> REMOVED to support Categories flow
      // if (!selectedChoice) {
      //   console.log('No choice selected, clearing items');
      //   setItems([]);
      //   setLoading(false);
      //   return;
      // }

      console.log('Loading all items for choice:', selectedChoice);
      // Load ALL items - choice is only used for service_type in cart, not for filtering
      const response = await apiService.getItems();
      console.log('API Response:', response);
      console.log('Items loaded:', response.data?.length, 'items');
      
      if (response.error) {
        console.error('API Error:', response.error);
        showToast(response.error, 'error');
        setItems([]);
      } else if (response.data) {
        console.log('Setting items:', response.data);
        setItems(response.data);
      } else {
        console.log('No data in response');
        setItems([]);
      }
    } catch (error) {
      console.error('Failed to load items:', error);
      showToast('Failed to load items', 'error');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await apiService.getServiceCategories();
      if (response.data) {
        setCategories(response.data);
      }
    } catch (e) {
      console.error('Failed to load categories', e);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadItems();
    setRefreshing(false);
  };

  const handleBannerSelect = (category: ServiceCategory | null) => {
    if (category) {
      console.log('Banner selected category:', category.name);
      // Pass this to CategoriesSection via prop
      setSelectedBannerCategory(category);
      // Reset after a short delay so it can be re-triggered if needed, 
      // or just rely on the Prop change effect in child
    }
  };

  const loadPremiumProviders = async () => {
    try {
      setLoading(true);
      console.log('📱 Loading premium providers...');
      const response = await apiService.getPremiumProviders();
      console.log('📱 Response:', response);
      if (response.error) {
        console.error('📱 Error response:', response.error);
        showToast(response.error, 'error');
        setPremiumProviders([]);
      } else if (response.data) {
        console.log('📱 Success! Providers:', response.data.length);
        setPremiumProviders(response.data);
      } else {
        console.warn('📱 No data or error in response');
      }
    } catch (error) {
      console.error('📱 Failed to load premium providers:', error);
      showToast('Failed to load premium providers', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Scroll handlers
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      'worklet';
      if (event?.contentOffset?.y !== undefined) {
        scrollY.value = event.contentOffset.y;
      }
    },
  });

  const bannerScrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      'worklet';
      if (event?.contentOffset?.x !== undefined) {
        bannerScrollX.value = event.contentOffset.x;
        const index = Math.round(event.contentOffset.x / BANNER_WIDTH);
        runOnJS(setCurrentBannerIndex)(index);
      }
    },
  });

  // Web-specific scroll handlers
  const handleWebScroll = (event: any) => {
    'worklet';
    if (event?.contentOffset?.y !== undefined) {
      scrollY.value = event.contentOffset.y;
    }
  };

  const handleWebBannerScroll = (event: any) => {
    'worklet';
    if (event?.contentOffset?.x !== undefined) {
      const x = event.contentOffset.x;
      bannerScrollX.value = x;
      const index = Math.round(x / BANNER_WIDTH);
      runOnJS(setCurrentBannerIndex)(index);
    }
  };

  const headerStyle = useAnimatedStyle(() => {
    const scale = interpolate(scrollY.value, [0, 100], [1, 0.95], 'clamp');
    return {
      transform: [{ scale }],
    };
  });

  const cartBadgeStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: cartBadgeScale.value }],
    };
  });

  const handleAddToCart = (item: Item) => {
    // Check if a choice is selected
    // Check if a choice is selected -> VALIDATION DISABLED as requested
    // if (!selectedChoice) {
    //   showToast(t('choices.select_first'), 'error');
    //   return;
    // }

    // const selectedChoiceData = choicesData.find(c => c.id === selectedChoice);
    // const choiceName = selectedChoice ? t(`choices.${selectedChoice}`) : 'Standard';
    const choiceName = 'Standard';

    addToCart({
      id: item.id,
      name: item.name,
      price: typeof item.price === 'string' ? parseFloat(item.price as string) : item.price,
      quantity: 1,
      selectedService: choiceName,
      description: item.description || '',
      estimatedTime: item.estimated_time || 'N/A',
      category: selectedChoice || 'standard', // Store the choice ID
    });
    showToast(`${item.name} ${t('services.added_to_cart')}!`, 'success');

    // Animate cart badge
    cartBadgeScale.value = withSequence(
      withSpring(1.3, { damping: 8, stiffness: 200 }),
      withSpring(1, { damping: 8, stiffness: 200 })
    );
  };

const renderBanner = ({ item }: { item: any }) => (
  <TouchableOpacity 
    activeOpacity={0.9}
    onPress={() => {
      // Normalize names: remove underscores/spaces and compare
      const normalize = (str: string) => str?.toLowerCase().replace(/[_\s-]/g, '') || '';
      const bannerName = normalize(item.categoryName);
      
      const targetCategory = categories.find(c => {
        const catName = normalize(c.name);
        return catName.includes(bannerName) || bannerName.includes(catName);
      }); 
      console.log('Banner clicked:', item.categoryName, '-> Category found:', targetCategory?.name, '| Available:', categories.map(c => c.name).join(', '));
      handleBannerSelect(targetCategory || null);
    }}
    style={[styles.bannerItem, { width: BANNER_WIDTH }]}
  >
    <Image
      source={{ uri: item.uri }}
      style={styles.bannerImage}
      resizeMode="cover"
    />
  </TouchableOpacity>
);

  const handleOpenItemModal = (item: Item) => {
    console.log('Opening modal for item:', item.name);
    setSelectedItem(item);
    setShowItemsListModal(false); // Close items list modal
    setShowItemModal(true); // Open item detail modal
  };

  const handleCloseItemModal = () => {
    setShowItemModal(false);
    setTimeout(() => setSelectedItem(null), 300);
  };

  const handleAddToCartFromModal = () => {
    if (selectedItem) {
      handleAddToCart(selectedItem);
      handleCloseItemModal();
    }
  };

  const renderServiceItem = ({ item }: { item: Item }) => {
    console.log('Rendering service item:', item.name);
    return (
      <View style={styles.serviceCard}>
        <TouchableOpacity
          style={styles.serviceGradient}
          onPress={() => {
            console.log('Service card pressed:', item.name);
            handleOpenItemModal(item);
          }}
          activeOpacity={0.7}
          delayPressIn={0}
        >
          <LinearGradient
            colors={['#ffffff', '#f8fafc']}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          {/* Left: Icon */}
          <View style={styles.serviceHeader}>
            <View style={styles.serviceIconContainer}>
              <LinearGradient colors={['#10B981', '#3B82F6']} style={styles.serviceIcon}>
                <Ionicons name="shirt" size={24} color="#ffffff" />
              </LinearGradient>
            </View>
          </View>

          {/* Middle: Content */}
          <View style={styles.serviceContent}>
            <View style={styles.serviceTopRow}>
              <Text style={styles.serviceName} numberOfLines={1}>{item.name}</Text>
              <View style={styles.serviceBadge}>
                <Text style={styles.serviceBadgeText}>{item.category}</Text>
              </View>
            </View>
            <Text style={styles.serviceDescription} numberOfLines={2}>{item.description}</Text>
            <View style={styles.serviceDetails}>
              <View style={styles.serviceDetailItem}>
                <Clock color="#6B7280" size={14} />
                <Text style={styles.serviceDetailText}>{item.estimated_time}</Text>
              </View>
            </View>
          </View>

          {/* Right: Price */}
          <View style={styles.servicePriceContainer}>
            <Text style={styles.servicePrice}>ETB {item.price.toFixed(2)}</Text>
          </View>
        </TouchableOpacity>

        {/* Add Button - Separate touchable */}
        <TouchableOpacity
          style={styles.addButtonContainer}
          onPress={(e) => {
            e.stopPropagation();
            handleAddToCart(item);
          }}
          activeOpacity={0.7}
        >
          <LinearGradient colors={['#10B981', '#059669']} style={styles.addButtonGradient}>
            <Plus color="#ffffff" size={18} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#08543C" />

      <Animated.View style={[styles.header, headerStyle]}>
        <LinearGradient
          colors={Gradients.brandHeader}
          style={styles.headerGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {/* Top Row: Greeting + Actions */}
          <View style={styles.headerTopRow}>
            <View style={styles.headerGreetingArea}>
              <Text style={styles.greetingText}>{greeting}</Text>
              <Text style={styles.username}>{user?.full_name || 'User'}</Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.headerLanguageButton}
                onPress={() => setShowLanguageSelector(true)}
              >
                <Globe color={Colors.white} size={15} />
                <Text style={styles.headerLanguageText}>{language.toUpperCase()}</Text>
              </TouchableOpacity>

              {telegramBotUrl ? (
                <TouchableOpacity
                  style={styles.headerButton}
                  onPress={() => WebBrowser.openBrowserAsync(telegramBotUrl)}
                  accessibilityLabel="Telegram bot"
                >
                  <Send color={Colors.white} size={17} />
                </TouchableOpacity>
              ) : null}

              {/* Notification Bell */}
              <TouchableOpacity
                style={styles.headerButton}
                onPress={() => setShowNotifications(true)}
              >
                <View style={styles.notificationContainer}>
                  <Bell color={Colors.white} size={18} />
                  {notifications.filter(n => !n.read).length > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{notifications.filter(n => !n.read).length}</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInner}>
          <Search color={Colors.muted} size={18} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('common.search')}
            placeholderTextColor={Colors.subtle}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close-circle" size={18} color={Colors.subtle} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <Animated.ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        onScroll={Platform.OS === 'web' ? handleWebScroll : scrollHandler}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View style={styles.bannerSection}>
          <FlatList
            ref={flatListRef}
            data={banners}
            renderItem={renderBanner}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={BANNER_SNAP}
            snapToAlignment="start"
            decelerationRate="fast"
            onMomentumScrollEnd={(event) => {
              const index = Math.round(event.nativeEvent.contentOffset.x / BANNER_SNAP);
              setCurrentBannerIndex(index);
            }}
            contentContainerStyle={styles.bannerContainer}
          />

          <View style={styles.bannerIndicators}>
            {banners.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.bannerIndicator,
                  currentBannerIndex === index && styles.bannerIndicatorActive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* Stats section removed - replaced with service-based banners */}

        <PremiumProviderBanners
          providers={premiumProviders}
          onSelect={(provider) => {
            setSelectedProvider(provider);
            setShowProviderServicesModal(true);
          }}
        />

        {/* Categories Section - Category → Subcategory → Services flow */}
        <View style={styles.servicesSectionWrap}>
          <CategoriesSection
            premiumProviders={premiumProviders}
            items={items}
            onProviderSelect={(provider, subcategoryId, subcategoryName) => {
              console.log('Provider selected:', provider.company_name);
              setSelectedProvider(provider);
              setShowProviderServicesModal(true);
            }}
            onItemSelect={(item) => {
              console.log('Item selected from category:', item.name);
              handleAddToCart(item);
            }}
            externalCategory={selectedBannerCategory}
          />
        </View>


        {/* Choices Section Removed as requested */}

        {/* Choices Section Removed as requested */}

      </Animated.ScrollView>

      {/* Language Selector Modal */}
      <LanguageSelector
        visible={showLanguageSelector}
        onClose={() => setShowLanguageSelector(false)}
      />

      {/* Items List Modal */}
      <Modal
        visible={showItemsListModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowItemsListModal(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowItemsListModal(false)}
          />
          <View style={styles.itemsListModalContainer}>
            <LinearGradient
              colors={['#ffffff', '#f8fafc']}
              style={styles.itemsListModalContent}
            >
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>{t('services.title')}</Text>
                  <Text style={styles.modalSubtitle}>
                    {selectedChoice && t(`choices.${selectedChoice}`)}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => setShowItemsListModal(false)}
                >
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <FlatList
                data={loading ? [] : filteredItems}
                renderItem={renderServiceItem}
                keyExtractor={(item) => item.id.toString()}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, paddingTop: 10 }}
                refreshing={refreshing}
                onRefresh={onRefresh}
                ListEmptyComponent={
                  loading ? (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                      <Text style={{ color: '#9CA3AF', fontSize: 16 }}>{t('common.loading')}</Text>
                    </View>
                  ) : (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                      <Ionicons name="shirt-outline" size={48} color="#9CA3AF" />
                      <Text style={{ color: '#9CA3AF', fontSize: 16, marginTop: 12 }}>
                        No items available
                      </Text>
                    </View>
                  )
                }
              />
            </LinearGradient>

            {/* Floating Cart Button in Items List Modal */}
            {itemCount > 0 && (
              <TouchableOpacity
                style={styles.floatingCartButton}
                onPress={() => {
                  setShowItemsListModal(false);
                  setTimeout(() => router.push('/(tabs)/cart'), 300);
                }}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={['#10B981', '#059669']}
                  style={styles.floatingCartGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <ShoppingCart color="#ffffff" size={24} />
                  <Animated.View style={[styles.floatingCartBadge, cartBadgeStyle]}>
                    <Text style={styles.floatingCartBadgeText}>{itemCount}</Text>
                  </Animated.View>
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      {/* Item Details Modal */}
      <Modal
        visible={!!selectedItem}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCloseItemModal}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={handleCloseItemModal}
          />
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={['#ffffff', '#f8fafc']}
              style={styles.modalContent}
            >
              {!selectedItem ? (
                <View style={{ padding: 40, alignItems: 'center' }}>
                  <Text style={{ fontSize: 18, color: '#6B7280' }}>Loading...</Text>
                </View>
              ) : (
                <>
                  <View style={styles.modalHeader}>
                    <View style={styles.modalIconContainer}>
                      <LinearGradient colors={['#10B981', '#3B82F6']} style={styles.modalIcon}>
                        <Ionicons name="shirt" size={32} color="#ffffff" />
                      </LinearGradient>
                    </View>
                    <TouchableOpacity
                      style={styles.modalCloseButton}
                      onPress={handleCloseItemModal}
                    >
                      <Ionicons name="close" size={24} color="#6B7280" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.modalBody}>
                    <View style={styles.modalTitleSection}>
                      <Text style={styles.modalTitle}>{selectedItem.name}</Text>
                      <View style={styles.modalBadge}>
                        <Text style={styles.modalBadgeText}>{selectedItem.category}</Text>
                      </View>
                    </View>

                    <Text style={styles.modalDescription}>{selectedItem.description}</Text>

                    <View style={styles.modalDetailsGrid}>
                      <View style={styles.modalDetailCard}>
                        <Clock color="#10B981" size={20} />
                        <Text style={styles.modalDetailLabel}>{t('common.time')}</Text>
                        <Text style={styles.modalDetailValue}>{selectedItem.estimated_time}</Text>
                      </View>
                    </View>

                    <View style={styles.modalPriceSection}>
                      <View>
                        <Text style={styles.modalPriceLabel}>{t('common.price')}</Text>
                        <Text style={styles.modalPrice}>ETB {selectedItem.price.toFixed(2)}</Text>
                        <Text style={styles.modalPriceSub}>{t('cart.per_item')}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.modalFooter}>
                    <TouchableOpacity
                      style={styles.modalAddButton}
                      onPress={handleAddToCartFromModal}
                      activeOpacity={0.8}
                    >
                      <LinearGradient
                        colors={['#10B981', '#059669']}
                        style={styles.modalAddButtonGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                      >
                        <Plus color="#ffffff" size={24} />
                        <Text style={styles.modalAddButtonText}>{t('cart.add')}</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </LinearGradient>

            {/* Floating Cart Button in Item Detail Modal */}
            {itemCount > 0 && (
              <TouchableOpacity
                style={styles.floatingCartButton}
                onPress={() => {
                  handleCloseItemModal();
                  setTimeout(() => router.push('/(tabs)/cart'), 300);
                }}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={['#10B981', '#059669']}
                  style={styles.floatingCartGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <ShoppingCart color="#ffffff" size={24} />
                  <Animated.View style={[styles.floatingCartBadge, cartBadgeStyle]}>
                    <Text style={styles.floatingCartBadgeText}>{itemCount}</Text>
                  </Animated.View>
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      {/* Premium Providers Modal */}
      <Modal
        visible={showPremiumProvidersModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPremiumProvidersModal(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowPremiumProvidersModal(false)}
          />
          <View style={styles.itemsListModalContainer}>
            <LinearGradient
              colors={['#ffffff', '#f8fafc']}
              style={styles.itemsListModalContent}
            >
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>{t('choices.premium')}</Text>
                  <Text style={styles.modalSubtitle}>
                    {premiumProviders.length} providers available
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => setShowPremiumProvidersModal(false)}
                >
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <FlatList
                data={loading ? [] : premiumProviders}
                renderItem={({ item: provider }) => (
                  <View style={styles.premiumProviderCard}>
                    <View style={styles.premiumProviderHeader}>
                      <View style={styles.premiumProviderLogo}>
                        {provider.logo_url ? (
                          <Image source={{ uri: provider.logo_url }} style={styles.premiumProviderLogoImage} />
                        ) : (
                          <LinearGradient colors={['#3B82F6', '#8B5CF6']} style={styles.premiumProviderLogoPlaceholder}>
                            <Ionicons name="business" size={24} color="#ffffff" />
                          </LinearGradient>
                        )}
                      </View>
                      <View style={styles.premiumProviderInfo}>
                        <Text style={styles.premiumProviderName}>{provider.company_name}</Text>
                        <Text style={styles.premiumProviderAddress} numberOfLines={1}>
                          <Ionicons name="location-outline" size={12} color="#6B7280" /> {provider.address || provider.city}
                        </Text>
                      </View>
                      {provider.has_express_service && (
                        <View style={styles.expressServiceBadge}>
                          <Ionicons name="flash" size={12} color="#F59E0B" />
                          <Text style={styles.expressServiceText}>Express</Text>
                        </View>
                      )}
                    </View>

                    {provider.services && provider.services.length > 0 && (
                      <View style={styles.premiumProviderServices}>
                        <Text style={styles.premiumProviderServicesTitle}>Services</Text>
                        <View style={styles.premiumProviderServicesList}>
                          {provider.services.slice(0, 3).map((service, idx) => (
                            <View key={idx} style={styles.premiumServiceItem}>
                              <Text style={styles.premiumServiceName} numberOfLines={1}>{service.name}</Text>
                              <Text style={styles.premiumServicePrice}>{service.price} {service.currency}</Text>
                            </View>
                          ))}
                          {provider.services.length > 3 && (
                            <Text style={styles.premiumMoreServices}>+{provider.services.length - 3} more</Text>
                          )}
                        </View>
                      </View>
                    )}
                  </View>
                )}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, paddingTop: 10 }}
                ListEmptyComponent={
                  loading ? (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                      <Text style={{ color: '#9CA3AF', fontSize: 16 }}>{t('common.loading')}</Text>
                    </View>
                  ) : (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                      <Ionicons name="business-outline" size={48} color="#9CA3AF" />
                      <Text style={{ color: '#9CA3AF', fontSize: 16, marginTop: 12 }}>
                        No premium providers available
                      </Text>
                    </View>
                  )
                }
              />
            </LinearGradient>
          </View>
        </View>
      </Modal>

      {/* Provider Services Modal (New) */}
      <Modal
        visible={showProviderServicesModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowProviderServicesModal(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowProviderServicesModal(false)}
          />
          <View style={styles.itemsListModalContainer}>
            <LinearGradient
              colors={['#ffffff', '#f8fafc']}
              style={styles.itemsListModalContent}
            >
              {/* Provider Header */}
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>{selectedProvider?.company_name}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                    <Ionicons name="location-outline" size={14} color="#6B7280" />
                    <Text style={[styles.modalSubtitle, { marginLeft: 4 }]}>
                      {selectedProvider?.address}, {selectedProvider?.city}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => setShowProviderServicesModal(false)}
                >
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>

              {/* Services List */}
              <FlatList
                data={selectedProvider?.services || []}
                keyExtractor={(item, index) => `${selectedProvider?.id}_${index}`}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, paddingTop: 10 }}
                ListEmptyComponent={
                  <View style={{ padding: 40, alignItems: 'center' }}>
                    <Ionicons name="construct-outline" size={48} color="#9CA3AF" />
                    <Text style={{ color: '#9CA3AF', fontSize: 16, marginTop: 12 }}>
                      No services listed
                    </Text>
                  </View>
                }
                renderItem={({ item }) => (
                  <View style={styles.serviceCard}>
                    <View style={styles.serviceContent}>
                      <View style={styles.serviceTopRow}>
                        <Text style={styles.serviceName}>{item.name}</Text>
                      </View>
                      {item.description && (
                        <Text style={styles.serviceDescription} numberOfLines={2}>
                          {item.description}
                        </Text>
                      )}
                      <View style={styles.serviceDetails}>
                        <View style={styles.serviceDetailItem}>
                          <Clock color="#6B7280" size={14} />
                          <Text style={styles.serviceDetailText}>
                            {item.estimated_duration_minutes ? `${item.estimated_duration_minutes} mins` : 'Flexible'}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.servicePriceContainer}>
                      <Text style={styles.servicePrice}>
                        {item.currency} {item.price.toFixed(2)}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={styles.addButtonContainer}
                      onPress={() => {
                        if (!selectedProvider) return;

                        // Construct a Cart Item from Provider Service
                        // Composite ID: providerId_serviceName (sanitized)
                        const serviceId = `${selectedProvider.id}_${item.name.replace(/\s+/g, '_').toLowerCase()}`;

                        const cartItem: any = {
                          id: serviceId,
                          name: `${item.name} (${selectedProvider.company_name})`,
                          price: item.price,
                          currency: item.currency,
                          quantity: 1,
                          selectedService: 'Premium',
                          description: item.description || '',
                          estimated_time: item.estimated_duration_minutes ? `${item.estimated_duration_minutes} mins` : undefined,
                          category: 'premium',
                          providerId: selectedProvider.id // Optional: track provider
                        };

                        addToCart(cartItem);
                        showToast(`${item.name} added to cart`, 'success');
                      }}
                    >
                      <LinearGradient colors={['#10B981', '#059669']} style={styles.addButtonGradient}>
                        <Plus color="#ffffff" size={18} />
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                )}
              />

              {/* Floating Cart Button */}
              {itemCount > 0 && (
                <TouchableOpacity
                  style={styles.floatingCartButton}
                  onPress={() => {
                    setShowProviderServicesModal(false);
                    setTimeout(() => router.push('/(tabs)/cart'), 300);
                  }}
                  activeOpacity={0.9}
                >
                  <LinearGradient
                    colors={['#10B981', '#059669']}
                    style={styles.floatingCartGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <ShoppingCart color="#ffffff" size={24} />
                    <Animated.View style={[styles.floatingCartBadge, cartBadgeStyle]}>
                      <Text style={styles.floatingCartBadgeText}>{itemCount}</Text>
                    </Animated.View>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </LinearGradient>
          </View>
        </View>
      </Modal>

      {/* Notifications Dropdown Modal */}
      <Modal
        visible={showNotifications}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowNotifications(false)}
      >
        <TouchableOpacity
          style={styles.notificationOverlay}
          activeOpacity={1}
          onPress={() => setShowNotifications(false)}
        >
          <View style={styles.notificationDropdown}>
            <View style={styles.notificationDropdownHeader}>
              <Text style={styles.notificationDropdownTitle}>Order Updates</Text>
              <TouchableOpacity onPress={() => setShowNotifications(false)}>
                <Ionicons name="close" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.notificationList} showsVerticalScrollIndicator={false}>
              {notifications.length === 0 ? (
                <View style={styles.notificationEmpty}>
                  <Ionicons name="notifications-off-outline" size={32} color="#9CA3AF" />
                  <Text style={styles.notificationEmptyText}>No recent orders</Text>
                </View>
              ) : (
                notifications.slice(0, 5).map((notif) => (
                  <TouchableOpacity
                    key={notif.id}
                    style={styles.notificationItem}
                    onPress={() => {
                      setShowNotifications(false);
                      router.push('/(tabs)/orders');
                    }}
                  >
                    <View style={[
                      styles.notificationStatusDot,
                      { backgroundColor: notif.status === 'delivered' || notif.status === 'completed' ? '#10B981' : 
                        notif.status === 'cancelled' || notif.status === 'rejected' ? '#EF4444' : '#F59E0B' }
                    ]} />
                    <View style={styles.notificationContent}>
                      <Text style={styles.notificationTitle}>{notif.title}</Text>
                      <Text style={styles.notificationBody}>{notif.body}</Text>
                      <Text style={styles.notificationTime}>{notif.time}</Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.notificationViewAll}
              onPress={() => {
                setShowNotifications(false);
                router.push('/(tabs)/orders');
              }}
            >
              <Text style={styles.notificationViewAllText}>View All Orders</Text>
              <Ionicons name="arrow-forward" size={16} color="#10B981" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View >
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    paddingTop: Platform.OS === 'ios' ? 44 : 0, // Only top padding for status bar on iOS
  },
  header: {
    zIndex: 10,
  },
  headerGradient: {
    paddingTop: Platform.OS === 'ios' ? 52 : 38,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerGreetingArea: {
    flex: 1,
  },
  greetingText: {
    fontFamily: Fonts.regular,
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 13,
  },
  username: {
    fontFamily: Fonts.bold,
    color: Colors.white,
    fontSize: 20,
    marginTop: 1,
    letterSpacing: -0.3,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerLanguageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    paddingHorizontal: 10,
    height: 36,
    borderRadius: 18,
    gap: 5,
  },
  headerLanguageText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    color: Colors.white,
  },
  headerBottomRow: {
    marginTop: 12,
    zIndex: 1,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 24,
    alignSelf: 'flex-start',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  locationText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    maxWidth: 180,
  },
  notificationContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
  },
  bannerSection: {
    marginTop: 6,
    marginBottom: 4,
  },
  servicesSectionWrap: {
    marginTop: 0,
  },
  bannerContainer: {
    paddingLeft: 16,
    paddingRight: 16,
  },
  bannerItem: {
    marginRight: BANNER_GAP,
    borderRadius: 16,
    overflow: 'hidden',
    height: 110,
    backgroundColor: '#F3F4F6',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  bannerContent: {
    flex: 1,
    flexDirection: 'row',
    padding: 16, // Reduced from 20
    alignItems: 'center',
  },
  bannerText: {
    flex: 1,
    marginRight: 12, // Reduced spacing
  },
  bannerTitle: {
    fontSize: 18, // Reduced from 20
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 13, // Reduced from 14
    color: '#ffffff',
    marginBottom: 6,
    opacity: 0.95,
  },
  bannerDescription: {
    fontSize: 11,
    color: '#ffffff',
    opacity: 0.85,
    lineHeight: 16,
  },
  bannerButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  bannerButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  bannerIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 16,
  },
  bannerIndicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  bannerIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 4,
  },
  bannerIndicatorActive: {
    backgroundColor: '#10B981',
    width: 24,
  },
  statsSection: {
    marginBottom: 24,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  choicesSection: {
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  choicesContainer: {
    flexDirection: 'column',
    gap: 8,
  },
  choiceItem: {
    width: '100%',
    height: 80,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  choiceItemActive: {
    shadowColor: '#3B82F6',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  choiceItemGradient: {
    flex: 1,
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  choiceIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  choiceTextContainer: {
    flex: 1,
  },
  choiceText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 4,
  },
  choiceTextActive: {
    color: '#ffffff',
  },
  choiceDescription: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },
  choiceDescriptionActive: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  choiceCheckmark: {
    marginLeft: 8,
  },
  selectedChoiceIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 12,
    marginHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  selectedChoiceText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#065F46',
    marginLeft: 6,
  },
  servicePrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
  },
  servicesSection: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  languageButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3b82f6',
    marginLeft: 4,
  },
  sectionLink: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: '600',
  },
  serviceRow: {
    justifyContent: 'space-between',
  },
  serviceCard: {
    width: '100%',
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'visible',
    position: 'relative',
  },
  serviceGradient: {
    flexDirection: 'row',
    padding: 16,
    paddingRight: 60,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  serviceHeader: {
    flexDirection: 'column',
    alignItems: 'center',
    marginRight: 12,
  },
  serviceIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
  },
  serviceContent: {
    flex: 1,
    marginRight: 12,
  },
  serviceTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  serviceIcon: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  serviceBadge: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  serviceBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
  },
  serviceName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  serviceDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 6,
    lineHeight: 16,
  },
  serviceDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  serviceDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceDetailText: {
    fontSize: 11,
    color: '#6B7280',
    marginLeft: 4,
    fontWeight: '500',
  },
  servicePriceContainer: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },

  addButtonContainer: {
    position: 'absolute',
    right: 12,
    top: '50%',
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
  },
  addButtonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#f8fafc',
  },
  searchInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 15,
    color: Colors.ink,
  },
  noChoiceSelectedSection: {
    paddingHorizontal: 20,
    paddingVertical: 40,
    alignItems: 'center',
  },
  noChoiceContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderStyle: 'dashed',
  },
  noChoiceTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  noChoiceSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    flex: 1,
  },
  modalContainer: {
    maxHeight: '80%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  modalContent: {
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  itemsListModalContainer: {
    height: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  itemsListModalContent: {
    flex: 1,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  modalIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
  },
  modalIcon: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    paddingHorizontal: 20,
  },
  modalTitleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    flex: 1,
    marginRight: 12,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  itemsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  gridItem: {
    width: '48%',
    marginBottom: 12,
  },
  modalBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  modalBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0369A1',
  },
  modalDescription: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
    marginBottom: 24,
  },
  modalDetailsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  modalDetailCard: {
    flex: 1,
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  modalDetailLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 8,
    marginBottom: 4,
  },
  modalDetailValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  modalPriceSection: {
    backgroundColor: '#F0FDF4',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  modalPriceLabel: {
    fontSize: 14,
    color: '#15803D',
    marginBottom: 4,
  },
  modalPrice: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#15803D',
  },
  modalPriceSub: {
    fontSize: 14,
    color: '#16A34A',
    marginTop: 2,
  },
  modalFooter: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  modalAddButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalAddButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 8,
  },
  modalAddButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  floatingCartButton: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
    zIndex: 1000,
  },
  floatingCartGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  floatingCartBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  floatingCartBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  // Premium Providers Styles
  premiumProviderCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  premiumProviderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  premiumProviderLogo: {
    width: 56,
    height: 56,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: 12,
  },
  premiumProviderLogoImage: {
    width: '100%',
    height: '100%',
  },
  premiumProviderLogoPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  premiumProviderInfo: {
    flex: 1,
  },
  premiumProviderName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  premiumProviderRating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  premiumProviderRatingText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginLeft: 4,
  },
  premiumProviderOrders: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 6,
  },
  premiumProviderAddress: {
    fontSize: 12,
    color: '#6B7280',
  },
  expressServiceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  expressServiceText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#D97706',
  },
  premiumProviderServices: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  premiumProviderServicesTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  premiumProviderServicesList: {
    gap: 6,
  },
  premiumServiceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  premiumServiceName: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
    marginRight: 8,
  },
  premiumServicePrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  premiumMoreServices: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  // Notification Dropdown Styles
  notificationOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'flex-start',
    paddingTop: Platform.OS === 'ios' ? 100 : 80,
    paddingHorizontal: 16,
  },
  notificationDropdown: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    maxHeight: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  notificationDropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  notificationDropdownTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  notificationList: {
    maxHeight: 260,
  },
  notificationEmpty: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  notificationEmptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F9FAFB',
  },
  notificationStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
    marginRight: 12,
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  notificationBody: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 4,
  },
  notificationTime: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  notificationViewAll: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    gap: 6,
  },
  notificationViewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
});

export default HomeScreen;
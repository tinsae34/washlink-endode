import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Modal,
    Dimensions,
    ActivityIndicator,
    FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Star, Clock, Plus, MapPin } from 'lucide-react-native';
import * as Location from 'expo-location';
import { apiService } from '../services/api';
import type { PremiumProvider, ServiceCategory, ServiceSubcategory, Item } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useCart } from '../context/CartContext';

const { width, height } = Dimensions.get('window');

// Icon mapping from icon name to Ionicons
const getIconName = (iconName: string): keyof typeof Ionicons.glyphMap => {
    const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
        'shirt': 'shirt-outline',
        'car': 'car-outline',
        'home': 'home-outline',
        'business': 'business-outline',
        'construct': 'construct-outline',
        'leaf': 'leaf-outline',
        'water': 'water-outline',
        'sparkles': 'sparkles-outline',
        'flash': 'flash-outline',
        'star': 'star-outline',
        'hand-left': 'hand-left-outline',
        'layers': 'layers-outline',
        'grid': 'grid-outline',
        'bed': 'bed-outline',
        'square': 'square-outline',
        'shield-checkmark': 'shield-checkmark-outline',
        'calendar': 'calendar-outline',
        'arrow-forward-circle': 'arrow-forward-circle-outline',
        'thunderstorm': 'thunderstorm-outline',
        'car-sport': 'car-sport-outline',
    };
    return iconMap[iconName] || 'sparkles-outline';
};

interface CategoriesSectionProps {
    premiumProviders: PremiumProvider[];
    items?: Item[];
    onProviderSelect?: (provider: PremiumProvider, subcategoryId: string, subcategoryName: string) => void;
    onItemSelect?: (item: Item) => void;
    externalCategory?: ServiceCategory | null;
}

// Haversine formula to calculate distance
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    return d;
};

const deg2rad = (deg: number) => {
    return deg * (Math.PI / 180);
};

export default function CategoriesSection({ premiumProviders, items = [], onProviderSelect, onItemSelect, externalCategory }: CategoriesSectionProps) {
    const { t, language } = useLanguage();
    const { showToast } = useToast();
    const { itemCount, total } = useCart();
    const router = useRouter();

    const [categories, setCategories] = useState<ServiceCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | null>(null);
    const [selectedSubcategory, setSelectedSubcategory] = useState<ServiceSubcategory | null>(null);
    const [showSubcategoriesModal, setShowSubcategoriesModal] = useState(false);
    const [showProvidersModal, setShowProvidersModal] = useState(false);

    // Location state
    const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
    const [sortedProviders, setSortedProviders] = useState<PremiumProvider[]>([]);
    const [isSortingProviders, setIsSortingProviders] = useState(false);

    // Items Logic
    const [showItemsModal, setShowItemsModal] = useState(false);
    const [filteredItems, setFilteredItems] = useState<Item[]>([]);

    useEffect(() => {
        loadCategories();
    }, []);

    // Watch for external category changes
    useEffect(() => {
        if (externalCategory) {
            console.log('External category trigger:', externalCategory.name);
            handleCategorySelect(externalCategory);
        }
    }, [externalCategory]);

    const loadCategories = async () => {
        try {
            setLoading(true);
            const response = await apiService.getServiceCategories();
            if (response.data) {
                setCategories(response.data);
            } else if (response.error) {
                console.error('Failed to load categories:', response.error);
            }
        } catch (error) {
            console.error('Error loading categories:', error);
        } finally {
            setLoading(false);
        }
    };

    const getUserLocation = async () => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                console.log('Permission to access location was denied');
                return null;
            }

            const location = await Location.getCurrentPositionAsync({});
            setUserLocation(location.coords);
            return location.coords;
        } catch (error) {
            console.error('Error getting location:', error);
            return null;
        }
    };

    const handleCategorySelect = async (category: ServiceCategory) => {
        console.log('Category selected:', category.name, category.id);
        setSelectedCategory(category);

        // Logic Branching based on Category Name
        const isLaundry = category.name.toLowerCase().includes('laundry') && !category.name.toLowerCase().includes('premium');

        if (isLaundry) {
            // Standard Laundry Flow -> Subcategories -> Items
            console.log('Laundry flow detected');
            setShowSubcategoriesModal(true);
        } else {
            // Premium laundry, home cleaning, office, car wash, etc. — provider list (not catalog Items).
            console.log('Provider-category flow:', category.name);
            setIsSortingProviders(true);
            setShowProvidersModal(true);

            const applySubcategoryFallback = (): PremiumProvider[] => {
                const subIds = new Set((category.subcategories || []).map((s) => String(s.id)));
                return (premiumProviders || []).filter((p) =>
                    (p.services || []).some(
                        (s) =>
                            s.is_active &&
                            s.subcategory_id &&
                            subIds.has(String(s.subcategory_id))
                    )
                );
            };

            try {
                const location = await getUserLocation();

                let response = await apiService.getNearbyServices(
                    category.id,
                    location?.latitude,
                    location?.longitude,
                    80
                );

                let list = response.error ? [] : response.data || [];

                // Location + radius can hide everyone; same API without coords sorts by rating (no distance filter).
                if (
                    !response.error &&
                    list.length === 0 &&
                    location?.latitude != null &&
                    location?.longitude != null
                ) {
                    const wider = await apiService.getNearbyServices(category.id, undefined, undefined, 80);
                    if (!wider.error && wider.data?.length) {
                        list = wider.data;
                    }
                }

                if (list.length === 0) {
                    list = applySubcategoryFallback();
                }

                if (response.error && list.length === 0) {
                    console.error('Failed to fetch nearby services:', response.error);
                    showToast(t('common.error') || 'Failed to load providers', 'error');
                }

                setSortedProviders(list);
            } catch (error) {
                console.error('Error in category select:', error);
                setSortedProviders(applySubcategoryFallback());
            } finally {
                setIsSortingProviders(false);
            }
        }
    };

    const handleSubcategorySelect = (subcategory: ServiceSubcategory) => {
        console.log('Selected subcategory:', subcategory.name, subcategory.id);
        setSelectedSubcategory(subcategory);
        setShowSubcategoriesModal(false);

        // Standard Laundry Flow: Check for Items
        const matchedItems = items.filter(item =>
            item.subcategory_id === subcategory.id ||
            // Fallback: Check if item category name matches parent category (legacy)
            (selectedCategory && item.category === selectedCategory.name && !item.subcategory_id)
        );

        console.log(`Found ${matchedItems.length} items for subcategory`);
        setFilteredItems(matchedItems);
        setShowItemsModal(true);
    };

    const handleProviderSelect = (provider: PremiumProvider) => {
        // In the new flow, the provider object itself contains the filtered services for this category.
        // We don't need to pass a specific subcategory because the next screen (ProviderDetails) 
        // should display the services attached to this provider object.

        // However, existing logic might expect a subcategory ID. 
        // For the new flow, we simply pass the category ID or a generic placeholder.

        const subcategoryId = selectedSubcategory?.id || selectedCategory?.id || 'premium_service';
        const subcategoryName = selectedSubcategory
            ? (language === 'am' && selectedSubcategory.name_am ? selectedSubcategory.name_am : selectedSubcategory.name)
            : (selectedCategory ? (language === 'am' && selectedCategory.name_am ? selectedCategory.name_am : selectedCategory.name) : 'Service');

        if (onProviderSelect) {
            onProviderSelect(provider, subcategoryId, subcategoryName);
        }
        setShowProvidersModal(false);
    };

    const getName = (item: { name: string; name_am?: string }) => {
        return language === 'am' && item.name_am ? item.name_am : item.name;
    };

    const getDescription = (item: { description?: string; description_am?: string }) => {
        return language === 'am' && item.description_am ? item.description_am : item.description;
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#10B981" />
            </View>
        );
    }

    if (categories.length === 0) {
        return null;
    }

    return (
        <>
            {/* Categories Grid */}
            <View style={styles.container}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>{t('categories.title') || 'Services'}</Text>
                    <Text style={styles.sectionSubtitle}>{t('categories.subtitle') || 'Choose a category to get started'}</Text>
                </View>

                <View style={styles.categoriesGridContainer}>
                    {categories.map((category) => (
                        <TouchableOpacity
                            key={category.id}
                            style={styles.categoryCard}
                            onPress={() => handleCategorySelect(category)}
                            activeOpacity={0.8}
                        >
                            <View style={[styles.categoryIconContainer, { backgroundColor: category.color }]}>
                                <Ionicons name={getIconName(category.icon)} size={30} color="#fff" />
                            </View>
                            <Text style={styles.categoryName} numberOfLines={2}>
                                {getName(category)}
                            </Text>

                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Subcategories Modal (Only for Laundry Flow) */}
            <Modal
                visible={showSubcategoriesModal}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setShowSubcategoriesModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowSubcategoriesModal(false)}
                    />
                    <View style={styles.modalContainer}>
                        <LinearGradient
                            colors={['#ffffff', '#f8fafc']}
                            style={styles.modalContent}
                        >
                            {/* Header */}
                            <View style={styles.modalHeader}>
                                <View style={[styles.modalHeaderIcon, { backgroundColor: selectedCategory?.color || '#10B981' }]}>
                                    <Ionicons
                                        name={getIconName(selectedCategory?.icon || 'sparkles')}
                                        size={24}
                                        color="#fff"
                                    />
                                </View>
                                <View style={styles.modalHeaderText}>
                                    <Text style={styles.modalTitle}>{selectedCategory ? getName(selectedCategory) : ''}</Text>
                                    <Text style={styles.modalSubtitle}>
                                        {selectedCategory?.subcategories.length} {t('categories.options') || 'options'}
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    style={styles.modalCloseButton}
                                    onPress={() => setShowSubcategoriesModal(false)}
                                >
                                    <Ionicons name="close" size={24} color="#6B7280" />
                                </TouchableOpacity>
                            </View>

                            {/* Subcategories List */}
                            <ScrollView style={styles.subcategoriesList} showsVerticalScrollIndicator={false}>
                                {selectedCategory?.subcategories.filter((subcategory) => {
                                    // Only show Machine Wash and Hand Wash for Laundry
                                    if (selectedCategory.name.toLowerCase().includes('laundry')) {
                                        return ['machine', 'hand'].some(type => subcategory.name.toLowerCase().includes(type));
                                    }
                                    return true;
                                }).map((subcategory) => (
                                    <TouchableOpacity
                                        key={subcategory.id}
                                        style={styles.subcategoryItem}
                                        onPress={() => handleSubcategorySelect(subcategory)}
                                        activeOpacity={0.7}
                                    >
                                        <View style={[styles.subcategoryIcon, { backgroundColor: (selectedCategory?.color || '#10B981') + '20' }]}>
                                            <Ionicons
                                                name={getIconName(subcategory.icon || selectedCategory?.icon || 'sparkles')}
                                                size={22}
                                                color={selectedCategory?.color || '#10B981'}
                                            />
                                        </View>
                                        <View style={styles.subcategoryContent}>
                                            <Text style={styles.subcategoryName}>{getName(subcategory)}</Text>
                                            {subcategory.description && (
                                                <Text style={styles.subcategoryDescription} numberOfLines={1}>
                                                    {getDescription(subcategory)}
                                                </Text>
                                            )}
                                        </View>
                                        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </LinearGradient >
                    </View >
                </View >
            </Modal >

            {/* Providers Modal */}
            <Modal
                visible={showProvidersModal}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setShowProvidersModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowProvidersModal(false)}
                    />
                    <View style={styles.modalContainer}>
                        <LinearGradient
                            colors={['#ffffff', '#f8fafc']}
                            style={styles.modalContent}
                        >
                            {/* Header */}
                            <View style={styles.modalHeader}>
                                {/* Back button only if we came from subcategories (Laundry flow fallback) */}
                                {selectedSubcategory && (
                                    <TouchableOpacity
                                        style={styles.backButton}
                                        onPress={() => {
                                            setShowProvidersModal(false);
                                            setShowSubcategoriesModal(true);
                                        }}
                                    >
                                        <Ionicons name="arrow-back" size={24} color="#1F2937" />
                                    </TouchableOpacity>
                                )}

                                <View style={styles.modalHeaderText}>
                                    <Text style={styles.modalTitle}>
                                        {selectedCategory ? getName(selectedCategory) : 'Providers'}
                                    </Text>
                                    <Text style={styles.modalSubtitle}>
                                        {sortedProviders.length || premiumProviders.length} {t('categories.providers') || 'providers'} nearby
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    style={styles.modalCloseButton}
                                    onPress={() => setShowProvidersModal(false)}
                                >
                                    <Ionicons name="close" size={24} color="#6B7280" />
                                </TouchableOpacity>
                            </View>

                            {/* Providers List */}
                            {isSortingProviders ? (
                                <View style={styles.loadingContainer}>
                                    <ActivityIndicator size="large" color="#10B981" />
                                    <Text style={{ marginTop: 10, color: '#6B7280' }}>Finding nearest providers...</Text>
                                </View>
                            ) : (
                                <FlatList
                                    data={sortedProviders}
                                    keyExtractor={(item) => item.id}
                                    showsVerticalScrollIndicator={false}
                                    contentContainerStyle={styles.providersList}
                                    ListEmptyComponent={
                                        <View style={styles.emptyState}>
                                            <Ionicons name="business-outline" size={48} color="#9CA3AF" />
                                            <Text style={styles.emptyStateText}>
                                                {t('categories.noProviders') || 'No providers available for this service'}
                                            </Text>
                                        </View>
                                    }
                                    renderItem={({ item: provider }) => (
                                        <TouchableOpacity
                                            style={styles.providerCard}
                                            onPress={() => handleProviderSelect(provider)}
                                            activeOpacity={0.7}
                                        >
                                            <View style={styles.providerAvatar}>
                                                <Text style={styles.providerInitial}>
                                                    {provider.company_name.charAt(0).toUpperCase()}
                                                </Text>
                                            </View>
                                            <View style={styles.providerInfo}>
                                                <View style={styles.providerHeader}>
                                                    <Text style={styles.providerName}>{provider.company_name}</Text>
                                                    {(provider as any).distance && (
                                                        <View style={styles.distanceBadge}>
                                                            <MapPin size={10} color="#10B981" />
                                                            <Text style={styles.distanceText}>
                                                                {(provider as any).distance.toFixed(1)} km
                                                            </Text>
                                                        </View>
                                                    )}
                                                </View>

                                                <Text style={styles.providerAddress} numberOfLines={1}>
                                                    {provider.address}, {provider.city}
                                                </Text>
                                                <View style={styles.providerMeta}>
                                                    {provider.has_express_service && (
                                                        <View style={styles.expressBadge}>
                                                            <Ionicons name="flash" size={10} color="#F59E0B" />
                                                            <Text style={styles.expressText}>Express</Text>
                                                        </View>
                                                    )}
                                                </View>
                                            </View>
                                            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                                        </TouchableOpacity>
                                    )}
                                />
                            )}
                        </LinearGradient>
                    </View>
                </View>
            </Modal>

            {/* Items List Modal (New) */}
            {
                (
                    <Modal
                        visible={showItemsModal}
                        transparent={true}
                        animationType="slide"
                        onRequestClose={() => setShowItemsModal(false)}
                    >
                        <View style={styles.modalOverlay}>
                            <TouchableOpacity
                                style={styles.modalBackdrop}
                                activeOpacity={1}
                                onPress={() => setShowItemsModal(false)}
                            />
                            <View style={[styles.modalContent, styles.itemsModalContent]}>
                                <View style={styles.dragHandle} />
                                <View style={styles.modalHeader}>
                                    <TouchableOpacity onPress={() => setShowItemsModal(false)} style={styles.backButton}>
                                        <Ionicons name="arrow-back" size={24} color="#374151" />
                                    </TouchableOpacity>
                                    <View style={styles.modalHeaderText}>
                                        <Text style={styles.modalTitle}>{selectedSubcategory?.name || 'Items'}</Text>
                                        <Text style={styles.modalSubtitle}>
                                            {filteredItems.length} {t('categories.services') || 'items'}
                                        </Text>
                                    </View>
                                    <TouchableOpacity
                                        style={styles.modalCloseButton}
                                        onPress={() => setShowItemsModal(false)}
                                    >
                                        <Ionicons name="close" size={24} color="#6B7280" />
                                    </TouchableOpacity>
                                </View>

                                <FlatList
                                    data={filteredItems}
                                    keyExtractor={(item) => item.id}
                                    showsVerticalScrollIndicator={false}
                                    contentContainerStyle={styles.providersList}
                                    renderItem={({ item }) => (
                                        <View style={styles.itemCard}>
                                            <View style={styles.itemIconContainer}>
                                                <LinearGradient
                                                    colors={['#ECFDF5', '#D1FAE5']}
                                                    style={styles.itemIconGradient}
                                                >
                                                    <Ionicons name="shirt-outline" size={24} color="#10B981" />
                                                </LinearGradient>
                                            </View>

                                            <View style={styles.itemContent}>
                                                <Text style={styles.itemName}>{item.name}</Text>
                                                {item.description && (
                                                    <Text style={styles.itemDescription} numberOfLines={1}>
                                                        {item.description}
                                                    </Text>
                                                )}
                                                <View style={styles.itemPriceTag}>
                                                    <Text style={styles.itemPriceCurrency}>{item.currency}</Text>
                                                    <Text style={styles.itemPriceValue}>{item.price}</Text>
                                                </View>
                                            </View>

                                            <TouchableOpacity
                                                style={styles.addButton}
                                                onPress={() => {
                                                    if (onItemSelect) {
                                                        onItemSelect(item);
                                                        // Do NOT close modal
                                                    }
                                                }}
                                                activeOpacity={0.7}
                                            >
                                                <LinearGradient
                                                    colors={['#10B981', '#059669']}
                                                    style={styles.addButtonGradient}
                                                >
                                                    <Plus color="#ffffff" size={20} />
                                                </LinearGradient>
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                    ListEmptyComponent={
                                        <View style={styles.emptyState}>
                                            <Ionicons name="shirt-outline" size={48} color="#9CA3AF" />
                                            <Text style={styles.emptyStateText}>
                                                No items available
                                            </Text>
                                        </View>
                                    }
                                />
                                {itemCount > 0 && (
                                    <View style={styles.cartFloatingContainer}>
                                        <TouchableOpacity
                                            style={styles.cartFloatingButton}
                                            onPress={() => {
                                                setShowItemsModal(false);
                                                router.push('/cart');
                                            }}
                                            activeOpacity={0.9}
                                        >
                                            <View style={styles.cartInfo}>
                                                <View style={styles.cartCountBadge}>
                                                    <Text style={styles.cartCountText}>{itemCount}</Text>
                                                </View>
                                                <Text style={styles.cartTotalText}>{itemCount} {t('common.items') || 'Items'} • {total.toFixed(2)}</Text>
                                            </View>
                                            <View style={styles.viewCartContainer}>
                                                <Text style={styles.viewCartText}>{t('cart.view_cart') || 'View Cart'}</Text>
                                                <Ionicons name="arrow-forward" size={18} color="#fff" />
                                            </View>
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        </View>
                    </Modal>
                )
            }
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 6,
        paddingHorizontal: 16,
    },
    loadingContainer: {
        padding: 20,
        alignItems: 'center',
    },
    sectionHeader: {
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1F2937',
        marginBottom: 4,
    },
    sectionSubtitle: {
        fontSize: 14,
        color: '#6B7280',
    },
    categoriesGridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'flex-start',
        gap: 8,
        paddingBottom: 20,
    },
    categoryCard: {
        width: (width - 56) / 4, // 4 columns with spacing
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 13,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    categoryIconContainer: {
        width: 52,
        height: 52,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 6,
    },
    categoryName: {
        fontSize: 12,
        fontWeight: '600',
        color: '#1F2937',
        textAlign: 'center',
        lineHeight: 15,
    },

    // Modal styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalBackdrop: {
        flex: 1,
    },
    modalContainer: {
        maxHeight: '90%',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        overflow: 'hidden',
    },
    modalContent: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingTop: 20,
        paddingBottom: 40,
        minHeight: 300,
        maxHeight: '100%',
    },
    itemsModalContent: {
        height: '60%',
        marginTop: 'auto',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingTop: 8,
        backgroundColor: '#fff',
    },
    dragHandle: {
        width: 40,
        height: 5,
        backgroundColor: '#E5E7EB',
        borderRadius: 3,
        alignSelf: 'center',
        marginTop: 8,
        marginBottom: 4,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    modalHeaderIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    modalHeaderText: {
        flex: 1,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1F2937',
    },
    modalSubtitle: {
        fontSize: 14,
        color: '#6B7280',
        marginTop: 2,
    },
    modalCloseButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    // Subcategories
    subcategoriesList: {
        paddingHorizontal: 20,
        paddingTop: 16,
    },
    subcategoryItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 14,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    subcategoryIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    subcategoryContent: {
        flex: 1,
    },
    subcategoryName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
    },
    subcategoryDescription: {
        fontSize: 13,
        color: '#6B7280',
        marginTop: 2,
    },
    // Providers
    providersList: {
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 20,
    },
    providerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 14,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    providerAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#10B981',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    providerInitial: {
        fontSize: 20,
        fontWeight: '700',
        color: '#fff',
    },
    providerInfo: {
        flex: 1,
    },
    providerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    providerName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        flex: 1,
    },
    distanceBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ECFDF5',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
        marginLeft: 8,
    },
    distanceText: {
        fontSize: 10,
        color: '#10B981',
        fontWeight: '600',
        marginLeft: 2,
    },
    providerAddress: {
        fontSize: 13,
        color: '#6B7280',
        marginTop: 2,
    },
    providerMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    providerRating: {
        fontSize: 13,
        fontWeight: '600',
        color: '#1F2937',
        marginLeft: 4,
    },
    providerOrders: {
        fontSize: 13,
        color: '#6B7280',
        marginLeft: 4,
    },
    expressBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF3C7',
        paddingHorizontal: 4,
        paddingVertical: 2,
        borderRadius: 4,
        marginLeft: 8,
    },
    expressText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#D97706',
        marginLeft: 2,
    },
    // Item Card Styles
    itemCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    itemIconContainer: {
        marginRight: 16,
    },
    itemIconGradient: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemContent: {
        flex: 1,
    },
    itemName: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1F2937',
    },
    itemDescription: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 2,
    },
    itemPriceTag: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginTop: 4,
    },
    itemPriceCurrency: {
        fontSize: 10,
        color: '#10B981',
        fontWeight: '600',
        marginRight: 2,
    },
    itemPriceValue: {
        fontSize: 14,
        color: '#10B981',
        fontWeight: '700',
    },
    addButton: {
        marginLeft: 12,
    },
    addButtonGradient: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Empty state
    emptyState: {
        padding: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyStateText: {
        marginTop: 16,
        fontSize: 16,
        color: '#9CA3AF',
        textAlign: 'center',
    },
    // Cart floating button
    cartFloatingContainer: {
        position: 'absolute',
        bottom: 20,
        left: 20,
        right: 20,
    },
    cartFloatingButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#10B981',
        borderRadius: 16,
        padding: 16,
        shadowColor: '#10B981',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    cartInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    cartCountBadge: {
        backgroundColor: '#fff',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        marginRight: 12,
    },
    cartCountText: {
        color: '#10B981',
        fontWeight: '700',
        fontSize: 14,
    },
    cartTotalText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 14,
    },
    viewCartContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    viewCartText: {
        color: '#fff',
        fontWeight: '600',
        marginRight: 8,
    },
});

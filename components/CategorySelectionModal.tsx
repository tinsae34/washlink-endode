import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    Modal,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    ActivityIndicator,
    Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiService } from '../services/api';
import type { ServiceCategory, ServiceSubcategory, PremiumProvider } from '../services/api';
import { useLanguage } from '../contexts/LanguageContext';

const { width } = Dimensions.get('window');

interface CategorySelectionModalProps {
    visible: boolean;
    onClose: () => void;
    onSelectProvider: (provider: PremiumProvider, subcategoryId: string, subcategoryName: string) => void;
    premiumProviders: PremiumProvider[];
}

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

type ViewState = 'categories' | 'subcategories' | 'providers';

export default function CategorySelectionModal({
    visible,
    onClose,
    onSelectProvider,
    premiumProviders,
}: CategorySelectionModalProps) {
    const { t, language } = useLanguage();
    const [loading, setLoading] = useState(true);
    const [categories, setCategories] = useState<ServiceCategory[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | null>(null);
    const [selectedSubcategory, setSelectedSubcategory] = useState<ServiceSubcategory | null>(null);
    const [viewState, setViewState] = useState<ViewState>('categories');

    useEffect(() => {
        if (visible) {
            loadCategories();
            setViewState('categories');
            setSelectedCategory(null);
            setSelectedSubcategory(null);
        }
    }, [visible]);

    const loadCategories = async () => {
        setLoading(true);
        try {
            const response = await apiService.getServiceCategories();
            if (response.data) {
                setCategories(response.data);
            }
        } catch (error) {
            console.error('Failed to load categories:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCategorySelect = (category: ServiceCategory) => {
        setSelectedCategory(category);
        setViewState('subcategories');
    };

    const handleSubcategorySelect = (subcategory: ServiceSubcategory) => {
        setSelectedSubcategory(subcategory);
        setViewState('providers');
    };

    const handleProviderSelect = (provider: PremiumProvider) => {
        if (selectedSubcategory) {
            const subcategoryName = language === 'am' && selectedSubcategory.name_am
                ? selectedSubcategory.name_am
                : selectedSubcategory.name;
            onSelectProvider(provider, selectedSubcategory.id, subcategoryName);
        }
    };

    const handleBack = () => {
        if (viewState === 'subcategories') {
            setViewState('categories');
            setSelectedCategory(null);
        } else if (viewState === 'providers') {
            setViewState('subcategories');
            setSelectedSubcategory(null);
        }
    };

    const getTitle = () => {
        if (viewState === 'categories') return t('selectCategory') || 'Select Category';
        if (viewState === 'subcategories') {
            const name = language === 'am' && selectedCategory?.name_am
                ? selectedCategory.name_am
                : selectedCategory?.name;
            return name || 'Select Service Type';
        }
        if (viewState === 'providers') {
            const name = language === 'am' && selectedSubcategory?.name_am
                ? selectedSubcategory.name_am
                : selectedSubcategory?.name;
            return `${name || 'Service'} ${t('providers') || 'Providers'}`;
        }
        return 'Select';
    };

    const renderCategories = () => (
        <ScrollView contentContainerStyle={styles.categoriesGrid}>
            {categories.map((category) => (
                <TouchableOpacity
                    key={category.id}
                    style={styles.categoryCard}
                    onPress={() => handleCategorySelect(category)}
                    activeOpacity={0.8}
                >
                    <View style={[styles.categoryIconContainer, { backgroundColor: category.color }]}>
                        <Ionicons name={getIconName(category.icon)} size={32} color="#fff" />
                    </View>
                    <Text style={styles.categoryName}>
                        {language === 'am' && category.name_am ? category.name_am : category.name}
                    </Text>
                    <Text style={styles.subcategoryCount}>
                        {category.subcategories.length} {t('services') || 'services'}
                    </Text>
                </TouchableOpacity>
            ))}
        </ScrollView>
    );

    const renderSubcategories = () => (
        <ScrollView style={styles.listContainer}>
            {selectedCategory?.subcategories.map((subcategory) => (
                <TouchableOpacity
                    key={subcategory.id}
                    style={styles.listItem}
                    onPress={() => handleSubcategorySelect(subcategory)}
                    activeOpacity={0.7}
                >
                    <View style={[styles.listIconContainer, { backgroundColor: selectedCategory.color + '20' }]}>
                        <Ionicons
                            name={getIconName(subcategory.icon || selectedCategory.icon)}
                            size={24}
                            color={selectedCategory.color}
                        />
                    </View>
                    <View style={styles.listItemContent}>
                        <Text style={styles.listItemTitle}>
                            {language === 'am' && subcategory.name_am ? subcategory.name_am : subcategory.name}
                        </Text>
                        {subcategory.description && (
                            <Text style={styles.listItemDescription} numberOfLines={1}>
                                {language === 'am' && subcategory.description_am
                                    ? subcategory.description_am
                                    : subcategory.description}
                            </Text>
                        )}
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                </TouchableOpacity>
            ))}
        </ScrollView>
    );

    const renderProviders = () => (
        <ScrollView style={styles.listContainer}>
            {premiumProviders.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="store-outline" size={48} color="#9CA3AF" />
                    <Text style={styles.emptyStateText}>
                        {t('noProvidersAvailable') || 'No providers available for this service'}
                    </Text>
                </View>
            ) : (
                premiumProviders.map((provider) => (
                    <TouchableOpacity
                        key={provider.id}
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
                            <Text style={styles.providerName}>{provider.company_name}</Text>
                            <Text style={styles.providerAddress}>{provider.address}, {provider.city}</Text>
                            <View style={styles.providerMeta}>
                                <Ionicons name="star" size={14} color="#FCD34D" />
                                <Text style={styles.providerRating}>{provider.rating.toFixed(1)}</Text>
                                <Text style={styles.providerOrders}>
                                    • {provider.total_orders_completed} {t('orders') || 'orders'}
                                </Text>
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                    </TouchableOpacity>
                ))
            )}
        </ScrollView>
    );

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={onClose}
        >
            <View style={styles.container}>
                {/* Header */}
                <LinearGradient
                    colors={['#10B981', '#059669']}
                    style={styles.header}
                >
                    <View style={styles.headerContent}>
                        {viewState !== 'categories' ? (
                            <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                                <Ionicons name="arrow-back" size={24} color="#fff" />
                            </TouchableOpacity>
                        ) : (
                            <View style={styles.backButton} />
                        )}
                        <Text style={styles.headerTitle}>{getTitle()}</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color="#fff" />
                        </TouchableOpacity>
                    </View>
                </LinearGradient>

                {/* Content */}
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color="#10B981" />
                        <Text style={styles.loadingText}>{t('loading') || 'Loading...'}</Text>
                    </View>
                ) : (
                    <>
                        {viewState === 'categories' && renderCategories()}
                        {viewState === 'subcategories' && renderSubcategories()}
                        {viewState === 'providers' && renderProviders()}
                    </>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    header: {
        paddingTop: 50,
        paddingBottom: 20,
        paddingHorizontal: 16,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        flex: 1,
        fontSize: 20,
        fontWeight: '700',
        color: '#fff',
        textAlign: 'center',
    },
    closeButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: '#6B7280',
    },
    categoriesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        padding: 16,
        justifyContent: 'space-between',
    },
    categoryCard: {
        width: (width - 48) / 2,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    categoryIconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    categoryName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        textAlign: 'center',
        marginBottom: 4,
    },
    subcategoryCount: {
        fontSize: 13,
        color: '#6B7280',
    },
    listContainer: {
        flex: 1,
        paddingHorizontal: 16,
        paddingTop: 16,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    listIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    listItemContent: {
        flex: 1,
    },
    listItemTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 4,
    },
    listItemDescription: {
        fontSize: 14,
        color: '#6B7280',
    },
    providerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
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
        marginRight: 16,
    },
    providerInitial: {
        fontSize: 20,
        fontWeight: '700',
        color: '#fff',
    },
    providerInfo: {
        flex: 1,
    },
    providerName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 4,
    },
    providerAddress: {
        fontSize: 13,
        color: '#6B7280',
        marginBottom: 4,
    },
    providerMeta: {
        flexDirection: 'row',
        alignItems: 'center',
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
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 60,
    },
    emptyStateText: {
        marginTop: 16,
        fontSize: 16,
        color: '#6B7280',
        textAlign: 'center',
        paddingHorizontal: 32,
    },
});

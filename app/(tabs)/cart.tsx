import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import {
  Minus,
  Plus,
  Trash2,
  ShoppingCart,
  Truck,
  Check,
} from 'lucide-react-native';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { useLanguage } from '@/context/LanguageContext';
import { Colors, Fonts, Radii, TabularNums } from '@/constants/theme';

const CartScreen: React.FC = () => {
  const { items, total, itemCount, updateQuantity, removeItem, clearCart } = useCart();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const [isClearing, setIsClearing] = useState(false);
  const [isDeliveryEnabled, setIsDeliveryEnabled] = useState(true);

  const deliveryFee = isDeliveryEnabled ? 50.0 : 0;
  const finalTotal = total + deliveryFee;

  const handleCheckout = () => {
    showToast(t('cart.proceed_checkout'), 'info');
    router.push({
      pathname: '/create-order',
      params: { delivery: isDeliveryEnabled.toString() },
    });
  };

  const handleClearCart = () => {
    Alert.alert(
      t('cart.clear_cart'),
      t('cart.empty_subtitle'),
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            setIsClearing(true);
            await clearCart();
            setIsClearing(false);
          },
        },
      ]
    );
  };

  const handleRemoveItem = (id: string | number, name: string) => {
    Alert.alert(
      t('cart.remove'),
      `${t('cart.remove')} ${name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => removeItem(id),
        },
      ]
    );
  };

  if (itemCount === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar style="dark" backgroundColor={Colors.surface} />
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('cart.title')}</Text>
        </View>

        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBox}>
            <ShoppingCart color={Colors.muted} size={32} />
          </View>
          <Text style={styles.emptyTitle}>{t('cart.empty_title')}</Text>
          <Text style={styles.emptySubtitle}>{t('cart.empty_subtitle')}</Text>
          <TouchableOpacity
            style={styles.browseButton}
            onPress={() => router.push('/(tabs)')}
            activeOpacity={0.85}
          >
            <Text style={styles.browseButtonText}>{t('cart.browse_services')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" backgroundColor={Colors.surface} />

      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{t('cart.title')}</Text>
          <Text style={styles.headerSubtitle}>{t('cart.review_services')}</Text>
        </View>
        <View style={styles.itemCountBadge}>
          <Text style={[styles.itemCountText, TabularNums]}>
            {itemCount} {t('cart.items')}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {items.map((item) => (
          <View key={`${item.id}-${item.selectedService}`} style={styles.cartItem}>
            <View style={styles.itemHeader}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.name}</Text>
                <View style={styles.serviceBadge}>
                  <Text style={styles.serviceBadgeText}>
                    {item.selectedService || 'Standard'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => handleRemoveItem(item.id, item.name)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Trash2 color={Colors.danger} size={18} />
              </TouchableOpacity>
            </View>

            <View style={styles.itemFooter}>
              <View>
                <Text style={[styles.itemPrice, TabularNums]}>
                  ETB {(item.price * item.quantity).toFixed(2)}
                </Text>
                <Text style={[styles.unitPrice, TabularNums]}>
                  ETB {item.price.toFixed(2)} {t('cart.per_item')}
                </Text>
              </View>

              <View style={styles.quantityControls}>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() => updateQuantity(item.id, item.quantity - 1)}
                >
                  <Minus color={Colors.ink} size={15} />
                </TouchableOpacity>
                <Text style={[styles.quantityText, TabularNums]}>{item.quantity}</Text>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() => updateQuantity(item.id, item.quantity + 1)}
                >
                  <Plus color={Colors.ink} size={15} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}

        {/* Delivery Toggle */}
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.deliveryCard, isDeliveryEnabled && styles.deliveryCardActive]}
          onPress={() => setIsDeliveryEnabled(!isDeliveryEnabled)}
        >
          <View style={[styles.deliveryIconBox, isDeliveryEnabled && styles.deliveryIconBoxActive]}>
            <Truck color={isDeliveryEnabled ? Colors.brand : Colors.muted} size={20} />
          </View>
          <View style={styles.deliveryTextContainer}>
            <Text style={styles.deliveryTitle}>{t('cart.delivery_service')}</Text>
            <Text style={styles.deliverySubtitle}>
              {isDeliveryEnabled ? t('cart.delivery_subtitle_on') : t('cart.delivery_subtitle_off')}
            </Text>
          </View>
          <View style={[styles.checkbox, isDeliveryEnabled && styles.checkboxChecked]}>
            {isDeliveryEnabled && <Check color={Colors.white} size={14} />}
          </View>
        </TouchableOpacity>

        {/* Order Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>{t('cart.order_summary')}</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              {t('cart.subtotal')} ({itemCount} {t('cart.items')})
            </Text>
            <Text style={[styles.summaryValue, TabularNums]}>ETB {total.toFixed(2)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{t('cart.delivery_fee')}</Text>
            <Text style={[styles.summaryValue, TabularNums]}>
              {isDeliveryEnabled ? `ETB ${deliveryFee.toFixed(2)}` : 'ETB 0.00'}
            </Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>{t('cart.total')}</Text>
            <Text style={[styles.totalValue, TabularNums]}>ETB {finalTotal.toFixed(2)}</Text>
          </View>
        </View>

        {/* Secondary Actions */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.continueButton}
            onPress={() => router.push('/(tabs)')}
            activeOpacity={0.8}
          >
            <Text style={styles.continueButtonText}>{t('cart.continue_shopping')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.clearButton}
            onPress={handleClearCart}
            disabled={isClearing}
            activeOpacity={0.8}
          >
            <Text style={styles.clearButtonText}>
              {isClearing ? t('cart.clearing') : t('cart.clear_cart')}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Checkout Footer */}
      <View style={styles.checkoutFooter}>
        <View style={styles.totalContainer}>
          <Text style={styles.totalText}>{t('cart.total')}</Text>
          <Text style={[styles.totalAmount, TabularNums]}>ETB {finalTotal.toFixed(2)}</Text>
        </View>
        <TouchableOpacity
          style={styles.checkoutButton}
          onPress={handleCheckout}
          activeOpacity={0.85}
        >
          <Text style={styles.checkoutButtonText}>{t('cart.proceed_checkout')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.canvas },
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
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: Colors.ink,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    marginTop: 2,
  },
  itemCountBadge: {
    backgroundColor: Colors.brandTint,
    borderWidth: 1,
    borderColor: Colors.brandBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  itemCountText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.brand,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIconBox: {
    width: 68,
    height: 68,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.ink,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  browseButton: {
    backgroundColor: Colors.brand,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: Radii.md,
  },
  browseButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.white,
  },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 24 },
  cartItem: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 12,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  itemInfo: { flex: 1, marginRight: 12 },
  itemName: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.ink,
    marginBottom: 6,
  },
  serviceBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
  },
  serviceBadgeText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.muted,
    textTransform: 'capitalize',
  },
  removeButton: {
    padding: 6,
    borderRadius: Radii.sm,
    backgroundColor: Colors.dangerTint,
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSubtle,
  },
  itemPrice: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.brand,
  },
  unitPrice: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.canvas,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 2,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.ink,
    minWidth: 28,
    textAlign: 'center',
  },
  deliveryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 12,
  },
  deliveryCardActive: {
    borderColor: Colors.brandBorder,
    backgroundColor: Colors.brandTint,
  },
  deliveryIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  deliveryIconBoxActive: {
    backgroundColor: Colors.surface,
  },
  deliveryTextContainer: { flex: 1, marginRight: 12 },
  deliveryTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.ink,
  },
  deliverySubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  checkboxChecked: {
    backgroundColor: Colors.brand,
    borderColor: Colors.brand,
  },
  summaryCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 14,
  },
  summaryTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.ink,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.muted,
  },
  summaryValue: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.ink,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 10,
  },
  totalLabel: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.ink,
  },
  totalValue: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: Colors.brand,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  continueButton: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  continueButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.ink,
  },
  clearButton: {
    flex: 1,
    backgroundColor: Colors.dangerTint,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    borderRadius: Radii.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  clearButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.danger,
  },
  checkoutFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  totalContainer: {},
  totalText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.muted,
  },
  totalAmount: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.ink,
  },
  checkoutButton: {
    flex: 1,
    backgroundColor: Colors.brand,
    borderRadius: Radii.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  checkoutButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.white,
  },
});

export default CartScreen;

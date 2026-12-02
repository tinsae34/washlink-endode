import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, MapPin, CreditCard, Truck, CircleCheck as CheckCircle, Phone, Banknote, Smartphone, Clock, Sparkles, Target, Chrome as Home, Package } from 'lucide-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeInRight,
  FadeOutLeft
} from 'react-native-reanimated';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useLanguage } from '@/context/LanguageContext';
import { apiService } from '@/services/api';
import AddressMapPicker from '@/components/AddressMapPicker';
import { Colors, Fonts, Radii, TabularNums } from '@/constants/theme';

interface OrderForm {
  pickup_address: string;
  delivery_address: string;
  delivery: boolean;
  phone_number: string;
  special_instructions: string;
  payment_method: 'chapa' | 'telebirr' | 'cash_on_delivery';
  pickup_latitude?: number;
  pickup_longitude?: number;
  delivery_latitude?: number;
  delivery_longitude?: number;
}

const CreateOrderScreen: React.FC = () => {
  const { user } = useAuth();
  const { items, total, clearCart } = useCart();
  const { showToast } = useToast();
  const { t } = useLanguage();

  const params = useLocalSearchParams<{ delivery?: string }>();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPickupMap, setShowPickupMap] = useState(false);
  const [showDeliveryMap, setShowDeliveryMap] = useState(false);

  const phoneRef = useRef<TextInput>(null);
  const instructionsRef = useRef<TextInput>(null);

  const [orderForm, setOrderForm] = useState<OrderForm>({
    pickup_address: '',
    delivery_address: '',
    delivery: params.delivery === 'false' ? false : true,
    phone_number: user?.phone || '',
    special_instructions: '',
    payment_method: 'cash_on_delivery',
  });

  const deliveryFee = orderForm.delivery ? 50 : 0;
  const totalWithDelivery = total + deliveryFee;
  const buttonScale = useSharedValue(1);

  useEffect(() => {
    console.log('CreateOrder: items length:', items.length);
    if (items.length === 0) {
      console.log('CreateOrder: No items in cart, going back');
      router.back();
    }
  }, [items]);

  const animatedButtonStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: buttonScale.value }],
    };
  });

  const handleButtonPress = (callback: () => void) => {
    buttonScale.value = withSpring(0.95, { duration: 100 }, () => {
      buttonScale.value = withSpring(1, { duration: 100 });
    });
    setTimeout(callback, 50);
  };

  const handleInputChange = (field: keyof OrderForm, value: string | boolean) => {
    setOrderForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return orderForm.pickup_address.trim() !== '' &&
          (!orderForm.delivery || orderForm.delivery_address.trim() !== '');
      case 2:
        return orderForm.phone_number.trim() !== '';
      case 3:
        return true;
      case 4:
        return true;
      default:
        return true;
    }
  };

  const nextStep = () => {
    if (validateStep(currentStep) && currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const submitOrder = async () => {
    try {
      setLoading(true);

      const orderData = {
        pickup_address: orderForm.pickup_address,
        delivery_address: orderForm.delivery ? orderForm.delivery_address : orderForm.pickup_address,
        delivery: orderForm.delivery,
        total_amount: totalWithDelivery,
        payment_method: orderForm.payment_method,
        cash_on_delivery: orderForm.payment_method === 'cash_on_delivery',
        items: items.map(item => ({
          product_id: item.id.toString(),
          category_id: 1,
          quantity: item.quantity,
          price: item.price,
          service_type: item.selectedService || 'Standard'
        })),
        notes: orderForm.special_instructions
      };

      const response = await apiService.createOrder(orderData);

      if (response.data) {
        const order = response.data;

        // If payment method is Chapa or Telebirr, initiate payment
        if (orderForm.payment_method === 'chapa' || orderForm.payment_method === 'telebirr') {
          console.log('Starting payment initiation for order:', order.id);
          console.log('Payment method:', orderForm.payment_method);

          const paymentResponse = await apiService.initiatePayment({
            order_id: order.id,
            payment_method: orderForm.payment_method,
            return_url: 'https://washlink.app/payment-complete'
          });

          console.log('Payment response received:', paymentResponse);
          console.log('Payment response data:', paymentResponse.data);
          console.log('Payment response error:', paymentResponse.error);

          if (paymentResponse.data && paymentResponse.data.payment_url) {
            console.log('Payment successful, navigating to payment screen...');
            console.log('Payment URL:', paymentResponse.data.payment_url);
            console.log('Transaction Reference:', paymentResponse.data.transaction_reference);

            // Show alert to confirm we're about to navigate
            console.log('About to navigate to payment screen');

            // Navigate to payment screen with payment URL
            console.log('Calling router.replace...');

            try {
              router.replace({
                pathname: '/payment',
                params: {
                  payment_url: paymentResponse.data.payment_url,
                  transaction_reference: paymentResponse.data.transaction_reference,
                  order_id: order.id.toString(),
                  payment_method: orderForm.payment_method,
                },
              });
              console.log('Navigation command sent successfully');
            } catch (navError) {
              console.error('Navigation error:', navError);
              Alert.alert('Navigation Error', 'Failed to navigate to payment screen');
            }

            // Clear cart AFTER navigation to prevent going back
            setTimeout(() => {
              console.log('Clearing cart after navigation...');
              clearCart();
            }, 1000);
          } else {
            console.error('Payment failed:', paymentResponse.error);
            throw new Error(paymentResponse.error || 'Failed to initiate payment');
          }
        } else {
          // Cash on delivery - show success
          setSuccess(true);
          clearCart();
          showToast('Order placed successfully!', 'success');

          setTimeout(() => {
            router.push('/(tabs)/orders');
          }, 2000);
        }
      } else {
        throw new Error(response.error || 'Failed to create order');
      }
    } catch (error) {
      console.error('Order creation failed:', error);
      Alert.alert('Error', 'Failed to create order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" backgroundColor={Colors.canvas} />
        <View style={styles.successContainer}>
          <View style={styles.successContent}>
            <View style={styles.successIcon}>
              <CheckCircle color={Colors.brand} size={48} />
            </View>

            <Text style={styles.successTitle}>Order Confirmed</Text>
            <Text style={styles.successSubtitle}>
              Your order has been placed. A driver will collect your items soon.
            </Text>

            <View style={styles.successDetails}>
              <Text style={[styles.successAmount, TabularNums]}>ETB {totalWithDelivery.toFixed(2)}</Text>
              <View style={styles.successTime}>
                <Clock color={Colors.muted} size={16} />
                <Text style={styles.successTimeText}>Estimated pickup: 2-4 hours</Text>
              </View>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft}>
            {/* Address Step */}
            <View style={styles.stepCard}>
              <View style={styles.stepGradient}>
                <View style={styles.stepHeader}>
                  <Target color="#10B981" size={28} />
                  <View style={styles.stepTitle}>
                    <Text style={styles.stepTitleText}>Pickup Address</Text>
                    <Text style={styles.stepSubtitle}>Where should we collect your items?</Text>
                  </View>
                </View>

                <View style={styles.addressInputWrapper}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Enter your pickup address..."
                    value={orderForm.pickup_address}
                    onChangeText={(text) => handleInputChange('pickup_address', text)}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                {/* Map Button (Outside Input) */}
                <TouchableOpacity
                  style={styles.mapButtonBlock}
                  onPress={() => setShowPickupMap(true)}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#10B981', '#059669']}
                    style={styles.mapButtonBlockGradient}
                  >
                    <MapPin color="#ffffff" size={20} />
                    <Text style={styles.mapButtonBlockText}>Select Location on Map</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>

            {/* Delivery Toggle */}
            <View style={styles.stepCard}>
              <TouchableOpacity
                onPress={() => handleInputChange('delivery', !orderForm.delivery)}
              >
                <LinearGradient
                  colors={orderForm.delivery ? ['#10B981', '#059669'] : ['#F3F4F6', '#E5E7EB']}
                  style={styles.deliveryToggle}
                >
                  <View style={styles.deliveryContent}>
                    <Truck color={orderForm.delivery ? '#ffffff' : '#6B7280'} size={24} />
                    <View style={styles.deliveryText}>
                      <Text style={[
                        styles.deliveryTitle,
                        { color: orderForm.delivery ? '#ffffff' : '#111827' }
                      ]}>
                        Delivery Service
                      </Text>
                      <Text style={[
                        styles.deliverySubtitle,
                        { color: orderForm.delivery ? 'rgba(255,255,255,0.9)' : '#6B7280' }
                      ]}>
                        We'll deliver your clean clothes back to you (+ETB {deliveryFee})
                      </Text>
                    </View>
                    <View style={[
                      styles.checkbox,
                      { backgroundColor: orderForm.delivery ? '#ffffff' : 'transparent' }
                    ]}>
                      {orderForm.delivery && <CheckCircle color="#10B981" size={20} />}
                    </View>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* Delivery Address */}
            {orderForm.delivery && (
              <Animated.View entering={FadeInRight} style={styles.stepCard}>
                <View style={styles.stepGradient}>
                  <View style={styles.stepHeader}>
                    <Home color="#3B82F6" size={28} />
                    <View style={styles.stepTitle}>
                      <Text style={styles.stepTitleText}>Delivery Address</Text>
                      <Text style={styles.stepSubtitle}>Where should we deliver your clean items?</Text>
                    </View>
                  </View>

                  <View style={styles.addressInputWrapper}>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Enter your delivery address..."
                      value={orderForm.delivery_address}
                      onChangeText={(text) => handleInputChange('delivery_address', text)}
                      multiline
                      numberOfLines={3}
                    />
                  </View>

                  <TouchableOpacity
                    style={styles.mapButtonBlock}
                    onPress={() => setShowDeliveryMap(true)}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={['#3B82F6', '#2563EB']}
                      style={styles.mapButtonBlockGradient}
                    >
                      <MapPin color="#ffffff" size={20} />
                      <Text style={styles.mapButtonBlockText}>Select Location on Map</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            )}
          </Animated.View>
        );

      case 2:
        return (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft}>
            {/* Contact Info */}
            <View style={styles.stepCard}>
              <View style={styles.stepGradient}>
                <View style={styles.stepHeader}>
                  <Phone color="#8B5CF6" size={28} />
                  <View style={styles.stepTitle}>
                    <Text style={styles.stepTitleText}>Contact Information</Text>
                    <Text style={styles.stepSubtitle}>How can we reach you?</Text>
                  </View>
                </View>

                <TextInput
                  ref={phoneRef}
                  style={styles.textInput}
                  placeholder="+251 9XX XXX XXX"
                  value={orderForm.phone_number}
                  onChangeText={(text) => handleInputChange('phone_number', text)}
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            {/* Special Instructions */}
            <View style={styles.stepCard}>
              <View style={styles.stepGradient}>
                <View style={styles.stepHeader}>
                  <Sparkles color="#F59E0B" size={28} />
                  <View style={styles.stepTitle}>
                    <Text style={styles.stepTitleText}>Special Instructions</Text>
                    <Text style={styles.stepSubtitle}>Any special care instructions?</Text>
                  </View>
                </View>

                <TextInput
                  ref={instructionsRef}
                  style={[styles.textInput, styles.textArea]}
                  placeholder="Any special care instructions for your laundry..."
                  value={orderForm.special_instructions}
                  onChangeText={(text) => handleInputChange('special_instructions', text)}
                  multiline
                  numberOfLines={4}
                />
              </View>
            </View>
          </Animated.View>
        );

      case 3:
        return (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft}>
            {/* Payment Method */}
            <View style={styles.stepCard}>
              <View style={styles.stepGradient}>
                <View style={styles.stepHeader}>
                  <CreditCard color="#EF4444" size={28} />
                  <View style={styles.stepTitle}>
                    <Text style={styles.stepTitleText}>Payment Method</Text>
                    <Text style={styles.stepSubtitle}>Choose how you'd like to pay</Text>
                  </View>
                </View>

                <View style={styles.paymentMethods}>
                  <TouchableOpacity
                    style={[
                      styles.paymentMethod,
                      orderForm.payment_method === 'cash_on_delivery' && styles.paymentMethodSelected
                    ]}
                    onPress={() => handleInputChange('payment_method', 'cash_on_delivery')}
                  >
                    <View style={styles.paymentContent}>
                      <View style={styles.paymentIconBox}>
                        <Banknote color={Colors.brand} size={20} />
                      </View>
                      <View style={styles.paymentText}>
                        <Text style={styles.paymentTitle}>Cash on Delivery</Text>
                        <Text style={styles.paymentSubtitle}>Pay when we deliver</Text>
                      </View>
                      <View style={styles.paymentBadge}>
                        <Text style={styles.paymentBadgeText}>Recommended</Text>
                      </View>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.paymentMethod,
                      orderForm.payment_method === 'chapa' && styles.paymentMethodSelected
                    ]}
                    onPress={() => handleInputChange('payment_method', 'chapa')}
                  >
                    <View style={styles.paymentContent}>
                      <View style={styles.paymentIconBox}>
                        <CreditCard color={Colors.brand} size={20} />
                      </View>
                      <View style={styles.paymentText}>
                        <Text style={styles.paymentTitle}>Chapa</Text>
                        <Text style={styles.paymentSubtitle}>Cards, Mobile Money & Bank</Text>
                      </View>
                      {orderForm.payment_method === 'chapa' && (
                        <View style={styles.paymentBadge}>
                          <Text style={styles.paymentBadgeText}>Selected</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>

                  <View
                    style={[styles.paymentMethod, styles.paymentMethodDisabled]}
                    pointerEvents="none"
                  >
                    <View style={styles.paymentContent}>
                      <View style={styles.paymentIconBox}>
                        <Smartphone color={Colors.muted} size={20} />
                      </View>
                      <View style={styles.paymentText}>
                        <Text style={[styles.paymentTitle, styles.paymentTitleDisabled]}>TeleBirr</Text>
                        <Text style={[styles.paymentSubtitle, styles.paymentSubtitleDisabled]}>Mobile money</Text>
                      </View>
                      <View style={styles.comingSoonBadge}>
                        <Text style={styles.comingSoonBadgeText}>Coming Soon</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          </Animated.View>
        );

      case 4:
        return (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft}>
            {/* Order Summary */}
            <View style={styles.stepCard}>
              <View style={styles.stepGradient}>
                <View style={styles.stepHeader}>
                  <Package color="#10B981" size={28} />
                  <View style={styles.stepTitle}>
                    <Text style={styles.stepTitleText}>Order Summary</Text>
                    <Text style={styles.stepSubtitle}>Review your order details</Text>
                  </View>
                </View>

                <View style={styles.orderItems}>
                  {items.map((item, index) => (
                    <View key={`${item.id}-${item.selectedService}`} style={styles.orderItem}>
                      <Text style={styles.orderItemName}>{item.name}</Text>
                      <Text style={styles.orderItemDetails}>
                        {item.selectedService} • {item.quantity} items
                      </Text>
                      <Text style={styles.orderItemPrice}>
                        ETB {(item.price * item.quantity).toFixed(2)}
                      </Text>
                    </View>
                  ))}

                  <View style={styles.orderSummary}>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Subtotal</Text>
                      <Text style={styles.summaryValue}>ETB {total.toFixed(2)}</Text>
                    </View>
                    {orderForm.delivery && (
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Delivery Fee</Text>
                        <Text style={styles.summaryValue}>ETB {deliveryFee.toFixed(2)}</Text>
                      </View>
                    )}
                    <View style={[styles.summaryRow, styles.totalRow]}>
                      <Text style={styles.totalLabel}>Total</Text>
                      <Text style={styles.totalValue}>ETB {totalWithDelivery.toFixed(2)}</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Order Details */}
            <View style={styles.stepCard}>
              <View style={styles.stepGradient}>
                <Text style={styles.detailsTitle}>Order Details</Text>

                <View style={styles.detailsContent}>
                  <View style={styles.detailRow}>
                    <MapPin color="#10B981" size={16} />
                    <View style={styles.detailText}>
                      <Text style={styles.detailLabel}>Pickup</Text>
                      <Text style={styles.detailValue}>{orderForm.pickup_address}</Text>
                    </View>
                  </View>

                  {orderForm.delivery && (
                    <View style={styles.detailRow}>
                      <Home color="#3B82F6" size={16} />
                      <View style={styles.detailText}>
                        <Text style={styles.detailLabel}>Delivery</Text>
                        <Text style={styles.detailValue}>{orderForm.delivery_address}</Text>
                      </View>
                    </View>
                  )}

                  <View style={styles.detailRow}>
                    <Phone color="#8B5CF6" size={16} />
                    <View style={styles.detailText}>
                      <Text style={styles.detailLabel}>Phone</Text>
                      <Text style={styles.detailValue}>{orderForm.phone_number}</Text>
                    </View>
                  </View>

                  <View style={styles.detailRow}>
                    <CreditCard color="#EF4444" size={16} />
                    <View style={styles.detailText}>
                      <Text style={styles.detailLabel}>Payment</Text>
                      <Text style={styles.detailValue}>
                        {orderForm.payment_method === 'chapa'
                          ? 'Chapa (Telebirr, CBE Birr, Cards)'
                          : orderForm.payment_method === 'telebirr'
                          ? 'Telebirr'
                          : 'Cash on Delivery'}
                      </Text>
                    </View>
                  </View>

                  {orderForm.special_instructions && (
                    <View style={styles.detailRow}>
                      <Sparkles color="#F59E0B" size={16} />
                      <View style={styles.detailText}>
                        <Text style={styles.detailLabel}>Instructions</Text>
                        <Text style={styles.detailValue}>{orderForm.special_instructions}</Text>
                      </View>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </Animated.View>
        );

      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" backgroundColor={Colors.surface} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft color={Colors.ink} size={20} />
          </TouchableOpacity>

          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Create Order</Text>
            <Text style={[styles.headerSubtitle, TabularNums]}>Step {currentStep} of 4</Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[styles.progressFill, { width: `${(currentStep / 4) * 100}%` }]}
            />
          </View>
          <View style={styles.progressLabels}>
            <Text style={[styles.progressLabel, currentStep >= 1 && styles.progressLabelActive]}>Address</Text>
            <Text style={[styles.progressLabel, currentStep >= 2 && styles.progressLabelActive]}>Contact</Text>
            <Text style={[styles.progressLabel, currentStep >= 3 && styles.progressLabelActive]}>Payment</Text>
            <Text style={[styles.progressLabel, currentStep >= 4 && styles.progressLabelActive]}>Review</Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {renderStep()}
        </ScrollView>

        {/* Navigation Buttons */}
        <View style={styles.navigation}>
          <View style={styles.navigationGradient}>
            <View style={styles.navigationContent}>
              {currentStep > 1 && (
                <TouchableOpacity
                  style={styles.navButton}
                  onPress={prevStep}
                  activeOpacity={0.8}
                >
                  <Text style={styles.navButtonTextSecondary}>Previous</Text>
                </TouchableOpacity>
              )}

              <View style={styles.primaryNavButton}>
                {currentStep < 4 ? (
                  <TouchableOpacity
                    style={[
                      styles.navButtonPrimary,
                      !validateStep(currentStep) && styles.navButtonDisabled,
                    ]}
                    onPress={nextStep}
                    disabled={!validateStep(currentStep)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.navButtonPrimaryGradient}>
                      <Text style={styles.navButtonTextPrimary}>Next</Text>
                    </View>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[
                      styles.navButtonPrimary,
                      loading && styles.navButtonDisabled,
                    ]}
                    onPress={submitOrder}
                    disabled={loading}
                    activeOpacity={0.85}
                  >
                    <View style={styles.navButtonPrimaryGradient}>
                      <Text style={styles.navButtonTextPrimary}>
                        {loading ? 'Processing...' : 'Place Order'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Address Map Pickers */}
      <AddressMapPicker
        visible={showPickupMap}
        onClose={() => setShowPickupMap(false)}
        onSelectAddress={(address, latitude, longitude) => {
          setOrderForm(prev => ({
            ...prev,
            pickup_address: address,
            pickup_latitude: latitude,
            pickup_longitude: longitude,
          }));
        }}
        title="Select Pickup Location"
        initialAddress={orderForm.pickup_address}
      />

      <AddressMapPicker
        visible={showDeliveryMap}
        onClose={() => setShowDeliveryMap(false)}
        onSelectAddress={(address, latitude, longitude) => {
          setOrderForm(prev => ({
            ...prev,
            delivery_address: address,
            delivery_latitude: latitude,
            delivery_longitude: longitude,
          }));
        }}
        title="Select Delivery Location"
        initialAddress={orderForm.delivery_address}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  header: {
    backgroundColor: Colors.surface,
    paddingTop: 12,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.ink,
  },
  headerSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    marginTop: 1,
  },
  progressContainer: {
    paddingBottom: 2,
  },
  progressBar: {
    height: 5,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.brand,
    borderRadius: 3,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: Colors.subtle,
  },
  progressLabelActive: {
    color: Colors.brand,
    fontFamily: Fonts.semiBold,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  stepCard: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: 'hidden',
  },
  stepGradient: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepTitle: {
    flex: 1,
    marginLeft: 12,
  },
  stepTitleText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  textInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#111827',
    minHeight: 48,
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  deliveryToggle: {
    borderRadius: 16,
    padding: 20,
  },
  deliveryContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deliveryText: {
    flex: 1,
    marginLeft: 16,
  },
  deliveryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  deliverySubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  checkbox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentMethods: {
    gap: 12,
  },
  paymentMethod: {
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 16,
    padding: 16,
  },
  paymentMethodSelected: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  paymentMethodDisabled: {
    opacity: 0.5,
  },
  paymentContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  paymentText: {
    flex: 1,
  },
  paymentTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  paymentTitleDisabled: {
    color: '#9CA3AF',
  },
  paymentSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  paymentSubtitleDisabled: {
    color: '#D1D5DB',
  },
  paymentBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  paymentBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  comingSoonBadge: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  comingSoonBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  orderItems: {
    gap: 16,
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  orderItemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    flex: 1,
  },
  orderItemDetails: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  orderItemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10B981',
  },
  orderSummary: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  totalRow: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#10B981',
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  detailsContent: {
    gap: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  detailText: {
    flex: 1,
    marginLeft: 12,
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
  },
  navigation: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  navigationGradient: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  navigationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  navButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  navButtonTextSecondary: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  primaryNavButton: {
    flex: 2,
  },
  navButtonPrimary: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  navButtonPrimaryGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.brand,
    borderRadius: Radii.md,
    paddingVertical: 15,
    paddingHorizontal: 24,
  },
  navButtonTextPrimary: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.white,
  },
  navButtonDisabled: {
    opacity: 0.45,
  },
  paymentIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radii.sm,
    backgroundColor: Colors.brandTint,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  successContainer: {
    flex: 1,
    backgroundColor: Colors.canvas,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successContent: {
    alignItems: 'center',
    maxWidth: 320,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 28,
  },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.brandTint,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  successTitle: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: Colors.ink,
    textAlign: 'center',
    marginBottom: 8,
  },
  successSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  successDetails: {
    alignItems: 'center',
    gap: 8,
  },
  successAmount: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    color: Colors.brand,
  },
  successTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  successTimeText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
  },
  addressInputWrapper: {
    position: 'relative',
  },

  mapButtonBlock: {
    marginTop: 12,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  mapButtonBlockGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 8,
  },
  mapButtonBlockText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});

export default CreateOrderScreen;
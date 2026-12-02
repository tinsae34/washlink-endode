import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react-native';
import { apiService } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import { Colors, Fonts, Radii } from '@/constants/theme';

export default function PaymentScreen() {
  const params = useLocalSearchParams<{
    payment_url: string;
    transaction_reference: string;
    order_id: string;
    payment_method: string;
  }>();

  // Debug: Log received parameters
  console.log('Payment screen loaded');
  console.log('Raw params:', JSON.stringify(params, null, 2));
  console.log('payment_url:', params.payment_url);
  console.log('transaction_reference:', params.transaction_reference);
  console.log('order_id:', params.order_id);
  console.log('payment_method:', params.payment_method);

  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [paymentLoaded, setPaymentLoaded] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'success' | 'failed'>('pending');

  useEffect(() => {
    console.log('useEffect running - checking params...');

    // Check if params exist
    if (!params) {
      console.error('No params received at all');
      Alert.alert('Error', 'No payment parameters received');
      setTimeout(() => router.back(), 1000);
      return;
    }

    // More lenient validation - just check if payment_url exists
    if (!params.payment_url) {
      console.error('Missing payment_url');
      console.log('Available params:', Object.keys(params));
      Alert.alert('Error', 'Payment URL is missing. Please try again.');
      setTimeout(() => router.back(), 1000);
      return;
    }

    console.log('Parameters validated successfully');
    console.log('Payment URL is valid:', params.payment_url);

    // For web platform, open Chapa checkout in new tab
    if (Platform.OS === 'web') {
      console.log('Opening Chapa checkout in new browser tab...');
      window.open(params.payment_url, '_blank');

      // Show payment processing screen
      Alert.alert(
        'Payment Processing',
        'Chapa checkout opened in new tab. Complete your payment there and return here to verify.',
        [{ text: 'OK', onPress: () => console.log('User acknowledged') }]
      );
    }
  }, [params.payment_url]); // Only depend on payment_url to avoid re-running

  const handleNavigationStateChange = async (navState: any) => {
    const { url } = navState;
    console.log('Navigation URL:', url);

    // Check if user returned from payment (customize based on your return_url)
    if (url.includes('payment-success') || url.includes('payment-complete')) {
      setVerifying(true);
      await verifyPayment();
    } else if (url.includes('payment-failed') || url.includes('payment-cancel')) {
      setPaymentStatus('failed');
      showToast('Payment was cancelled or failed', 'error');
    }
  };

  const verifyPayment = async () => {
    try {
      const response = await apiService.verifyPayment(
        params.transaction_reference,
        params.payment_method as any
      );

      if (response.data?.status === 'completed') {
        setPaymentStatus('success');
        showToast('Payment successful!', 'success');

        setTimeout(() => {
          router.replace('/(tabs)/orders');
        }, 2000);
      } else {
        setPaymentStatus('failed');
        showToast('Payment verification failed', 'error');
      }
    } catch (error) {
      console.error('Payment verification error:', error);
      setPaymentStatus('failed');
      showToast('Failed to verify payment', 'error');
    } finally {
      setVerifying(false);
    }
  };

  const handleManualVerify = async () => {
    setVerifying(true);
    await verifyPayment();
  };

  if (verifying) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.statusContainer}>
          <ActivityIndicator size="large" color={Colors.brand} />
          <Text style={styles.statusText}>Verifying payment...</Text>
          <Text style={styles.statusSubtext}>Please wait while we confirm your payment</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (paymentStatus === 'success') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.statusContainer}>
          <View style={[styles.iconContainer, { backgroundColor: Colors.brandTint }]}>
            <CheckCircle color={Colors.brand} size={48} />
          </View>
          <Text style={styles.successTitle}>Payment Confirmed</Text>
          <Text style={styles.statusSubtext}>
            Your payment has been verified. Redirecting to your orders...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (paymentStatus === 'failed') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.statusContainer}>
          <View style={[styles.iconContainer, { backgroundColor: Colors.dangerTint }]}>
            <XCircle color={Colors.danger} size={48} />
          </View>
          <Text style={styles.errorTitle}>Payment Failed</Text>
          <Text style={styles.statusSubtext}>
            Your payment could not be processed. Please try again.
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => router.back()}
          >
            <Text style={styles.retryButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            Alert.alert(
              'Cancel Payment',
              'Are you sure you want to cancel this payment?',
              [
                { text: 'No', style: 'cancel' },
                { text: 'Yes', onPress: () => router.back() },
              ]
            );
          }}
        >
          <ArrowLeft color="#111827" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Complete Payment</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* WebView for Chapa Checkout */}
      {params.payment_url ? (
        <WebView
          source={{ uri: params.payment_url }}
          onNavigationStateChange={handleNavigationStateChange}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => { setLoading(false); setPaymentLoaded(true); }}
          style={styles.webview}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          renderLoading={() => (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#10B981" />
              <Text style={styles.loadingText}>Loading payment page...</Text>
            </View>
          )}
        />
      ) : (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.loadingText}>Initializing payment...</Text>
        </View>
      )}

      {/* Manual Verify Button — only shown after Chapa page has loaded */}
      {paymentLoaded && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.verifyButton}
            onPress={handleManualVerify}
          >
            <Text style={styles.verifyButtonText}>I've Completed Payment — Verify Now</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#ffffff',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  webview: {
    flex: 1,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  footer: {
    padding: 16,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  verifyButton: {
    backgroundColor: Colors.brand,
    paddingVertical: 15,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  verifyButtonText: {
    fontFamily: Fonts.semiBold,
    color: Colors.white,
    fontSize: 15,
  },
  statusContainer: {
    flex: 1,
    backgroundColor: Colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  iconContainer: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  statusText: {
    fontFamily: Fonts.semiBold,
    fontSize: 18,
    color: Colors.ink,
    marginTop: 14,
  },
  statusSubtext: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.muted,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 24,
    lineHeight: 20,
  },
  successTitle: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: Colors.ink,
    marginTop: 8,
    textAlign: 'center',
  },
  errorTitle: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: Colors.ink,
    marginTop: 8,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 28,
    backgroundColor: Colors.danger,
    paddingVertical: 14,
    paddingHorizontal: 36,
    borderRadius: Radii.md,
  },
  retryButtonText: {
    fontFamily: Fonts.semiBold,
    color: Colors.white,
    fontSize: 15,
  },
});

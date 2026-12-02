# Chapa Payment Integration Guide - React Native Expo App

## Overview
This guide explains how the Chapa payment system is integrated into the WashLink React Native Expo mobile application.

## Architecture

### Payment Flow
```
1. User creates order → Selects payment method (Chapa/Telebirr/Cash)
2. Order created → Backend generates order ID
3. If Chapa/Telebirr:
   a. App calls /payments/initiate
   b. Backend returns Chapa checkout URL
   c. App opens WebView with checkout URL
   d. User completes payment on Chapa
   e. Chapa redirects back to app
   f. App verifies payment
   g. Navigate to orders screen
4. If Cash on Delivery:
   a. Show success message
   b. Navigate to orders screen
```

## Files Modified/Created

### 1. `services/api.ts`
**Added Payment Types:**
- `PaymentMethod`: 'chapa' | 'telebirr' | 'cash_on_delivery'
- `PaymentStatus`: 'pending' | 'completed' | 'failed' | 'cancelled'
- `PaymentInitiateRequest`
- `PaymentInitiateResponse`
- `Payment`
- `PaymentVerifyResponse`
- `PaymentMethodInfo`

**Added API Methods:**
```typescript
// Initiate payment for an order
async initiatePayment(data: PaymentInitiateRequest): Promise<APIResponse<PaymentInitiateResponse>>

// Verify payment status
async verifyPayment(transactionId: string, paymentMethod: PaymentMethod): Promise<APIResponse<PaymentVerifyResponse>>

// Get available payment methods
async getPaymentMethods(): Promise<APIResponse<{ payment_methods: PaymentMethodInfo[] }>>

// Get payment for specific order
async getOrderPayment(orderId: string): Promise<APIResponse<Payment>>

// Get user's payment history
async getMyPayments(): Promise<APIResponse<Payment[]>>
```

### 2. `app/payment.tsx` (NEW)
Full-screen payment component with WebView for Chapa checkout.

**Features:**
- WebView for Chapa payment page
- Loading states
- Payment verification
- Success/failure screens
- Manual verification button
- Back navigation with confirmation

**Props (via URL params):**
- `payment_url`: Chapa checkout URL
- `transaction_reference`: Transaction ID for verification
- `order_id`: Order ID
- `payment_method`: Payment method used

### 3. `app/create-order.tsx`
**Updated `submitOrder` function:**
- Detects payment method
- For Chapa/Telebirr: Initiates payment and navigates to payment screen
- For Cash on Delivery: Shows success and navigates to orders

## Usage Examples

### 1. Creating an Order with Chapa Payment

```typescript
// In create-order.tsx
const orderData = {
  pickup_address: "123 Main St",
  delivery_address: "456 Oak Ave",
  delivery: true,
  total_amount: 500,
  payment_method: 'chapa', // or 'telebirr' or 'cash_on_delivery'
  items: [...],
  notes: "Handle with care"
};

// Create order
const response = await apiService.createOrder(orderData);

// If Chapa payment
if (orderData.payment_method === 'chapa') {
  const paymentResponse = await apiService.initiatePayment({
    order_id: response.data.id,
    payment_method: 'chapa',
    return_url: 'washlink://payment-complete',
  });

  // Navigate to payment screen
  router.push({
    pathname: '/payment',
    params: {
      payment_url: paymentResponse.data.payment_url,
      transaction_reference: paymentResponse.data.transaction_reference,
      order_id: response.data.id,
      payment_method: 'chapa',
    },
  });
}
```

### 2. Verifying Payment

```typescript
// Automatic verification in payment.tsx
const verifyPayment = async () => {
  const response = await apiService.verifyPayment(
    transaction_reference,
    'chapa'
  );

  if (response.data?.status === 'completed') {
    // Payment successful
    router.replace('/(tabs)/orders');
  } else {
    // Payment failed
    showToast('Payment verification failed', 'error');
  }
};
```

### 3. Getting Payment History

```typescript
// In profile or orders screen
const loadPayments = async () => {
  const response = await apiService.getMyPayments();
  if (response.data) {
    setPayments(response.data);
  }
};
```

## Deep Linking Configuration

### Required for Payment Return URL

**1. Update `app.json`:**
```json
{
  "expo": {
    "scheme": "washlink",
    "ios": {
      "bundleIdentifier": "com.washlink.app"
    },
    "android": {
      "package": "com.washlink.app"
    }
  }
}
```

**2. Handle Deep Links:**
The app automatically handles `washlink://payment-complete` URL when Chapa redirects back.

## Testing

### Test Mode
1. Use Chapa test API keys in backend `.env`
2. Test card numbers from Chapa documentation
3. Monitor payment flow in console logs

### Test Scenarios
- ✅ Successful payment
- ✅ Failed payment
- ✅ Cancelled payment
- ✅ Network error during payment
- ✅ Manual verification
- ✅ Back navigation during payment

## Payment States

### Loading States
```typescript
- 'loading': Creating order
- 'verifying': Verifying payment
- 'pending': Payment in progress
- 'success': Payment completed
- 'failed': Payment failed
```

### UI States
1. **WebView Loading**: Shows spinner while Chapa page loads
2. **Payment Processing**: User interacts with Chapa checkout
3. **Verifying**: Shows verification screen
4. **Success**: Green screen with checkmark
5. **Failed**: Red screen with error message

## Error Handling

### Common Errors
```typescript
// Payment initiation failed
if (!paymentResponse.data) {
  Alert.alert('Error', 'Failed to initiate payment');
}

// Payment verification failed
if (response.data?.status !== 'completed') {
  showToast('Payment verification failed', 'error');
}

// Network error
catch (error) {
  console.error('Payment error:', error);
  Alert.alert('Error', 'Network error. Please try again.');
}
```

## Security Considerations

1. **HTTPS Only**: All API calls use HTTPS
2. **Token Authentication**: Payment endpoints require auth token
3. **Server-Side Verification**: Payment verification happens on backend
4. **No Sensitive Data**: Payment details never stored in app
5. **Deep Link Validation**: Verify payment status on return

## UI/UX Best Practices

### Payment Screen
- ✅ Clear header with back button
- ✅ Loading indicators
- ✅ Manual verification option
- ✅ Confirmation dialog on back
- ✅ Success/failure animations
- ✅ Auto-redirect after success

### Order Creation
- ✅ Multi-step form
- ✅ Payment method selection
- ✅ Clear pricing breakdown
- ✅ Delivery fee calculation
- ✅ Loading states
- ✅ Error messages

## Troubleshooting

### Payment URL Not Loading
```typescript
// Check WebView console
onError={(syntheticEvent) => {
  const { nativeEvent } = syntheticEvent;
  console.error('WebView error:', nativeEvent);
}}
```

### Payment Not Verifying
```typescript
// Manual verification button
<TouchableOpacity onPress={handleManualVerify}>
  <Text>I've Completed Payment - Verify Now</Text>
</TouchableOpacity>
```

### Deep Link Not Working
1. Check `app.json` scheme configuration
2. Verify return_url in payment initiation
3. Test deep link: `npx uri-scheme open washlink://payment-complete --ios`

## API Endpoints Used

```
POST   /api/v1/payments/initiate        - Initiate payment
GET    /api/v1/payments/verify/{tx_ref} - Verify payment
GET    /api/v1/payments/methods         - Get payment methods
GET    /api/v1/payments/order/{id}      - Get order payment
GET    /api/v1/payments/my-payments     - Get user payments
```

## Environment Variables

Backend requires:
```bash
CHAPA_SECRET_KEY=CHASECK_TEST-xxx
CHAPA_PUBLIC_KEY=CHAPUBK_TEST-xxx
CHAPA_WEBHOOK_SECRET=your-webhook-secret
```

## Next Steps

1. **Test Integration**: Test with Chapa test credentials
2. **Add Payment History**: Create screen to view past payments
3. **Add Refunds**: Implement refund functionality
4. **Add Receipts**: Generate payment receipts
5. **Analytics**: Track payment success rates
6. **Push Notifications**: Notify users of payment status

## Support

- **Chapa Docs**: https://developer.chapa.co/
- **Expo WebView**: https://docs.expo.dev/versions/latest/sdk/webview/
- **Deep Linking**: https://docs.expo.dev/guides/linking/

## Example Payment Flow

```typescript
// 1. User selects Chapa payment
orderForm.payment_method = 'chapa';

// 2. Create order
const order = await apiService.createOrder(orderData);

// 3. Initiate payment
const payment = await apiService.initiatePayment({
  order_id: order.data.id,
  payment_method: 'chapa',
  return_url: 'washlink://payment-complete',
});

// 4. Open payment screen
router.push('/payment', {
  payment_url: payment.data.payment_url,
  transaction_reference: payment.data.transaction_reference,
});

// 5. User completes payment on Chapa

// 6. Chapa redirects to washlink://payment-complete

// 7. App verifies payment
const verified = await apiService.verifyPayment(tx_ref, 'chapa');

// 8. Navigate to orders
if (verified.data.status === 'completed') {
  router.replace('/(tabs)/orders');
}
```

## Customization

### Styling
All styles are in the component files and can be customized:
- Colors: Update LinearGradient colors
- Fonts: Update Text styles
- Icons: Replace Lucide icons
- Animations: Modify Reanimated animations

### Branding
Update in `payment.tsx`:
```typescript
// Success color
colors={['#10B981', '#059669']}

// Error color
colors={['#EF4444', '#DC2626']}

// Loading color
<ActivityIndicator color="#10B981" />
```

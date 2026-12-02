import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  Receipt,
  Package,
  Clock,
  CircleCheck as CheckCircle,
  Circle as XCircle,
  Truck,
  MapPin,
  CircleAlert as AlertCircle,
} from 'lucide-react-native';
import { apiService, Order, OrderStatus } from '@/services/api';
import { Colors, Fonts, Radii, TabularNums } from '@/constants/theme';

const getStatusStyle = (status: OrderStatus) => {
  switch (status) {
    case OrderStatus.PENDING:
      return { bg: Colors.amberTint, text: Colors.amber, label: 'Pending', Icon: Clock };
    case OrderStatus.ASSIGNED:
      return { bg: Colors.skyTint, text: Colors.sky, label: 'Assigned', Icon: CheckCircle };
    case OrderStatus.ACCEPTED:
      return { bg: Colors.brandTint, text: Colors.brand, label: 'Accepted', Icon: CheckCircle };
    case OrderStatus.REJECTED:
      return { bg: Colors.dangerTint, text: Colors.danger, label: 'Rejected', Icon: XCircle };
    case OrderStatus.IN_PROGRESS:
      return { bg: Colors.amberTint, text: Colors.amber, label: 'In Progress', Icon: Package };
    case OrderStatus.READY_FOR_PICKUP:
      return { bg: Colors.brandTint, text: Colors.brand, label: 'Ready for Pickup', Icon: Package };
    case OrderStatus.OUT_FOR_DELIVERY:
      return { bg: Colors.skyTint, text: Colors.sky, label: 'Out for Delivery', Icon: Truck };
    case OrderStatus.DELIVERED:
      return { bg: Colors.brandTint, text: Colors.brand, label: 'Delivered', Icon: CheckCircle };
    case OrderStatus.COMPLETED:
      return { bg: Colors.brandTint, text: Colors.brand, label: 'Completed', Icon: CheckCircle };
    case OrderStatus.CANCELLED:
      return { bg: Colors.dangerTint, text: Colors.danger, label: 'Cancelled', Icon: XCircle };
    default:
      return { bg: Colors.surfaceSubtle, text: Colors.muted, label: 'Unknown', Icon: AlertCircle };
  }
};

const OrdersScreen: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const response = await apiService.getMyOrders();
      if (response.data) {
        setOrders(response.data);
      }
    } catch (error) {
      console.error('Failed to load orders:', error);
      Alert.alert('Error', 'Failed to load orders. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderOrderItem = ({ item }: { item: Order }) => {
    const statusStyle = getStatusStyle(item.status);
    const StatusIcon = statusStyle.Icon;

    return (
      <View style={styles.orderCard}>
        <View style={styles.orderHeader}>
          <View style={styles.orderTitleContainer}>
            <Text style={[styles.orderId, TabularNums]}>Order #{item.id.slice(-6)}</Text>
            <Text style={styles.orderDate}>{formatDate(item.created_at)}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
            <StatusIcon color={statusStyle.text} size={14} />
            <Text style={[styles.statusText, { color: statusStyle.text }]}>{statusStyle.label}</Text>
          </View>
        </View>

        <View style={styles.orderContent}>
          <View style={styles.orderDetail}>
            <Package color={Colors.muted} size={16} />
            <Text style={[styles.orderDetailText, TabularNums]}>
              {item.items.length} item{item.items.length !== 1 ? 's' : ''}
            </Text>
          </View>

          <View style={styles.addressContainer}>
            <View style={styles.addressItem}>
              <MapPin color={Colors.brand} size={15} />
              <View style={styles.addressText}>
                <Text style={styles.addressLabel}>Pickup</Text>
                <Text style={styles.addressValue} numberOfLines={2}>
                  {item.pickup_address}
                </Text>
              </View>
            </View>

            {item.delivery ? (
              <View style={styles.addressItem}>
                <MapPin color={Colors.sky} size={15} />
                <View style={styles.addressText}>
                  <Text style={styles.addressLabel}>Delivery</Text>
                  <Text style={styles.addressValue} numberOfLines={2}>
                    {item.delivery_address}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>

          <View style={styles.paymentInfo}>
            <View>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={[styles.totalValue, TabularNums]}>
                ETB {item.total_amount.toFixed(2)}
              </Text>
            </View>
            <View style={styles.paymentStatus}>
              <Text style={styles.paymentLabel}>Payment</Text>
              <Text
                style={[
                  styles.paymentValue,
                  { color: item.payment_status === 'paid' ? Colors.brand : Colors.amber },
                ]}
              >
                {item.payment_status === 'paid' ? 'Paid' : 'Pending'}
              </Text>
            </View>
          </View>

          {item.notes ? (
            <View style={styles.notesContainer}>
              <Text style={styles.notesLabel}>Notes</Text>
              <Text style={styles.notesText}>{item.notes}</Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar style="dark" backgroundColor={Colors.surface} />
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Orders</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.brand} />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" backgroundColor={Colors.surface} />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Orders</Text>
        <View style={styles.countBadge}>
          <Text style={[styles.countText, TabularNums]}>
            {orders.length} order{orders.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBox}>
            <Receipt color={Colors.muted} size={32} />
          </View>
          <Text style={styles.emptyTitle}>No orders yet</Text>
          <Text style={styles.emptySubtitle}>
            Your laundry and cleaning orders will appear here once placed.
          </Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          renderItem={renderOrderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      )}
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
  countBadge: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  countText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.muted,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.muted,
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
  },
  emptySubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  listContainer: { padding: 16 },
  orderCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 14,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSubtle,
  },
  orderTitleContainer: { flex: 1 },
  orderId: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.ink,
  },
  orderDate: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    marginLeft: 12,
    gap: 4,
  },
  statusText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  orderContent: { padding: 16 },
  orderDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  orderDetailText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.muted,
  },
  addressContainer: { marginBottom: 12, gap: 8 },
  addressItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  addressText: { flex: 1 },
  addressLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: Colors.muted,
    marginBottom: 1,
  },
  addressValue: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.ink,
    lineHeight: 18,
  },
  paymentInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSubtle,
  },
  totalLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.muted,
    marginBottom: 2,
  },
  totalValue: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.brand,
  },
  paymentStatus: { alignItems: 'flex-end' },
  paymentLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.muted,
    marginBottom: 2,
  },
  paymentValue: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
  notesContainer: {
    marginTop: 12,
    backgroundColor: Colors.canvas,
    padding: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  notesLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: Colors.muted,
    marginBottom: 2,
  },
  notesText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.ink,
    lineHeight: 18,
  },
});

export default OrdersScreen;

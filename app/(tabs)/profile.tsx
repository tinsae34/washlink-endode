import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import {
  User,
  Phone,
  CircleHelp as HelpCircle,
  Shield,
  LogOut,
  ChevronRight,
  Package,
} from 'lucide-react-native';
import { useAuth } from '@/context/AuthContext';
import { apiService } from '@/services/api';
import { Colors, Fonts, Radii, TabularNums } from '@/constants/theme';

const ProfileScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({
    totalOrders: 0,
    completedOrders: 0,
    totalSpent: 0,
  });

  useEffect(() => {
    loadUserStats();
  }, []);

  const loadUserStats = async () => {
    try {
      const response = await apiService.getMyOrders();
      if (response.data) {
        const orderData = response.data;
        setStats({
          totalOrders: orderData.length,
          completedOrders: orderData.filter((order) => order.status === 'completed').length,
          totalSpent: orderData.reduce((sum, order) => sum + order.total_amount, 0),
        });
      }
    } catch (error) {
      console.error('Failed to load user stats:', error);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/login');
        },
      },
    ]);
  };

  const handleContactSupport = () => {
    Linking.openURL('tel:9008');
  };

  const menuItems = [
    {
      title: 'Help & Support',
      icon: HelpCircle,
      color: Colors.brand,
      onPress: handleContactSupport,
    },
    {
      title: 'Privacy Policy',
      icon: Shield,
      color: Colors.muted,
      onPress: () => router.push('/privacy-policy'),
    },
  ];

  const appVersion = Constants.expoConfig?.version || '1.0.0';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" backgroundColor={Colors.surface} />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Identity Card */}
        <View style={styles.identityCard}>
          <View style={styles.avatar}>
            <User color={Colors.brand} size={26} />
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.full_name || 'Customer'}</Text>
            <Text style={[styles.userSub, TabularNums]}>
              {user?.phone || user?.email || 'No contact info'}
            </Text>
          </View>
        </View>

        {/* Order Summary Strip */}
        <View style={styles.statsStrip}>
          <View style={styles.statCell}>
            <Text style={[styles.statValue, TabularNums]}>{stats.totalOrders}</Text>
            <Text style={styles.statLabel}>Orders</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={[styles.statValue, TabularNums]}>{stats.completedOrders}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={[styles.statValue, { color: Colors.brand }, TabularNums]}>
              {stats.totalSpent.toFixed(0)}
            </Text>
            <Text style={styles.statLabel}>ETB Spent</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionButtonPrimary}
            onPress={() => router.push('/(tabs)/orders')}
            activeOpacity={0.85}
          >
            <Package color={Colors.white} size={18} />
            <Text style={styles.actionButtonPrimaryText}>View Orders</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButtonSecondary}
            onPress={handleContactSupport}
            activeOpacity={0.85}
          >
            <Phone color={Colors.ink} size={18} />
            <Text style={styles.actionButtonSecondaryText}>Call 9008</Text>
          </TouchableOpacity>
        </View>

        {/* Account Menu */}
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.menuGroup}>
          {menuItems.map((item, idx) => (
            <TouchableOpacity
              key={item.title}
              style={[styles.menuItem, idx > 0 && styles.menuItemBorder]}
              onPress={item.onPress}
              activeOpacity={0.75}
            >
              <View style={styles.menuIcon}>
                <item.icon color={item.color} size={18} />
              </View>
              <Text style={styles.menuItemText}>{item.title}</Text>
              <ChevronRight color={Colors.subtle} size={18} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.8}>
          <LogOut color={Colors.danger} size={18} />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <View style={styles.versionSection}>
          <Text style={[styles.versionText, TabularNums]}>WashLink v{appVersion}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.canvas },
  header: {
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
  scrollView: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.brandTint,
    borderWidth: 1,
    borderColor: Colors.brandBorder,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  userInfo: { flex: 1 },
  userName: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.ink,
    marginBottom: 2,
  },
  userSub: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
  },
  statsStrip: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 14,
    marginBottom: 20,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: Colors.border,
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.ink,
  },
  statLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  sectionTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.muted,
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 22,
  },
  actionButtonPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.brand,
    borderRadius: Radii.md,
    paddingVertical: 13,
  },
  actionButtonPrimaryText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.white,
  },
  actionButtonSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingVertical: 13,
  },
  actionButtonSecondaryText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.ink,
  },
  menuGroup: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
  },
  menuItemBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSubtle,
  },
  menuIcon: {
    width: 34,
    height: 34,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuItemText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    color: Colors.ink,
    flex: 1,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.dangerTint,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    borderRadius: Radii.md,
    paddingVertical: 14,
    marginBottom: 20,
  },
  logoutText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.danger,
  },
  versionSection: {
    alignItems: 'center',
  },
  versionText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.subtle,
  },
});

export default ProfileScreen;

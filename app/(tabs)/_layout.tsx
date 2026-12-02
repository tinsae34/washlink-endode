import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, Text } from 'react-native';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { Colors, Fonts, TabularNums } from '@/constants/theme';

export default function TabLayout() {
  const { t } = useLanguage();
  const { itemCount } = useCart();
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopWidth: 1,
          borderTopColor: Colors.border,
          height: 60 + bottomPadding,
          paddingBottom: bottomPadding,
          paddingTop: 8,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarActiveTintColor: Colors.brand,
        tabBarInactiveTintColor: Colors.subtle,
        tabBarLabelStyle: {
          fontFamily: Fonts.semiBold,
          fontSize: 11,
          marginTop: 4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('nav.home'),
          tabBarIcon: ({ color, size, focused }) => (
            <View style={{
              backgroundColor: focused ? Colors.brand : 'transparent',
              borderRadius: 10,
              width: focused ? 40 : 24,
              height: focused ? 30 : 24,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
              <Ionicons name="home" size={focused ? 19 : size} color={focused ? Colors.white : color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: t('nav.cart'),
          tabBarIcon: ({ color, size, focused }) => (
            <View style={{
              backgroundColor: focused ? Colors.brand : 'transparent',
              borderRadius: 10,
              width: focused ? 40 : 24,
              height: focused ? 30 : 24,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
              <Ionicons name="basket" size={focused ? 19 : size} color={focused ? Colors.white : color} />
              {itemCount > 0 && (
                <View style={{
                  position: 'absolute',
                  top: focused ? -4 : -6,
                  right: focused ? -6 : -8,
                  backgroundColor: Colors.danger,
                  borderRadius: 10,
                  minWidth: 18,
                  height: 18,
                  justifyContent: 'center',
                  alignItems: 'center',
                  borderWidth: 2,
                  borderColor: Colors.surface,
                  paddingHorizontal: 4,
                }}>
                  <Text style={[{ color: Colors.white, fontSize: 10, fontFamily: Fonts.bold }, TabularNums]}>{itemCount}</Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: t('nav.orders'),
          tabBarIcon: ({ color, size, focused }) => (
            <View style={{
              backgroundColor: focused ? Colors.brand : 'transparent',
              borderRadius: 10,
              width: focused ? 40 : 24,
              height: focused ? 30 : 24,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
              <Ionicons name="receipt" size={focused ? 19 : size} color={focused ? Colors.white : color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: t('nav.support') || 'Support',
          tabBarIcon: ({ color, size, focused }) => (
            <View style={{
              backgroundColor: focused ? Colors.brand : 'transparent',
              borderRadius: 10,
              width: focused ? 40 : 24,
              height: focused ? 30 : 24,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
              <Ionicons name="chatbubble" size={focused ? 19 : size} color={focused ? Colors.white : color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('nav.profile'),
          tabBarIcon: ({ color, size, focused }) => (
            <View style={{
              backgroundColor: focused ? Colors.brand : 'transparent',
              borderRadius: 10,
              width: focused ? 40 : 24,
              height: focused ? 30 : 24,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
              <Ionicons name="person" size={focused ? 19 : size} color={focused ? Colors.white : color} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}
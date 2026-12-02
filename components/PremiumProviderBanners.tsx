import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MapPin } from 'lucide-react-native';
import type { PremiumProvider } from '@/services/api';
import { useLanguage } from '@/context/LanguageContext';

const { width } = Dimensions.get('window');
const CARD_GAP = 12;
const CARD_W = width - 32;
const CARD_SNAP = CARD_W + CARD_GAP;

function formatLocation(p: PremiumProvider): string {
  const parts = [p.city?.trim(), p.address?.trim()].filter(Boolean);
  if (parts.length) return parts.join(' · ');
  const d = (p.description || '').replace(/\s+/g, ' ').trim();
  return d.length > 72 ? `${d.slice(0, 72)}…` : d;
}

type Props = {
  providers: PremiumProvider[];
  onSelect: (provider: PremiumProvider) => void;
};

export default function PremiumProviderBanners({ providers, onSelect }: Props) {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const data = providers.slice(0, 24);

  // Auto-scroll to the left every 5 seconds
  useEffect(() => {
    if (data.length <= 1) return;
    const interval = setInterval(() => {
      const nextIndex = (activeIndex + 1) % data.length;
      flatListRef.current?.scrollToOffset({
        offset: nextIndex * CARD_SNAP,
        animated: true,
      });
      setActiveIndex(nextIndex);
    }, 5000);
    return () => clearInterval(interval);
  }, [activeIndex, data.length]);

  if (!data.length) {
    return null;
  }

  return (
    <View style={styles.section}>
      <FlatList
        ref={flatListRef}
        data={data}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        snapToInterval={CARD_SNAP}
        snapToAlignment="start"
        decelerationRate="fast"
        contentContainerStyle={styles.listContent}
        onMomentumScrollEnd={(e) => {
          const x = e.nativeEvent.contentOffset.x;
          const idx = Math.round(x / CARD_SNAP);
          setActiveIndex(Math.min(Math.max(idx, 0), data.length - 1));
        }}
        renderItem={({ item }) => {
          const locationLine = formatLocation(item);
          const leadService = item.services?.[0]?.name;

          return (
            <TouchableOpacity
              activeOpacity={0.92}
              style={[styles.card, { width: CARD_W }]}
              onPress={() => onSelect(item)}
            >
              <LinearGradient
                colors={['#ECFDF5', '#D1FAE5', '#A7F3D0']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.cardGradient}
              >
                <View style={styles.cardRow}>
                  {item.logo_url ? (
                    <View style={styles.logoFrame}>
                      <Image source={{ uri: item.logo_url }} style={styles.logo} resizeMode="contain" />
                    </View>
                  ) : (
                    <LinearGradient
                      colors={['#059669', '#10B981']}
                      style={styles.logoPlaceholder}
                    >
                      <Text style={styles.logoLetter}>
                        {(item.company_name || '?').trim().charAt(0).toUpperCase()}
                      </Text>
                    </LinearGradient>
                  )}
                  <View style={styles.textCol}>
                    <Text style={styles.companyName} numberOfLines={2}>
                      {item.company_name}
                    </Text>
                    {leadService ? (
                      <Text style={styles.serviceName} numberOfLines={1}>
                        {leadService}
                      </Text>
                    ) : null}
                    {locationLine ? (
                      <View style={styles.locationRow}>
                        <MapPin size={14} color="#047857" />
                        <Text style={styles.locationText} numberOfLines={2}>
                          {locationLine}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 12,
    marginBottom: 4,
  },
  listContent: {
    paddingLeft: 16,
    paddingRight: 16,
  },
  card: {
    marginRight: CARD_GAP,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  cardGradient: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    minHeight: 80,
    justifyContent: 'center',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoFrame: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
    marginRight: 8,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  logoPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  logoLetter: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  companyName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#065F46',
  },
  serviceName: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '600',
    color: '#047857',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 8,
    gap: 4,
  },
  locationText: {
    flex: 1,
    fontSize: 12,
    color: '#374151',
    lineHeight: 16,
  },
});

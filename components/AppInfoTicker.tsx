import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import type { PremiumProvider } from '@/services/api';

const { width } = Dimensions.get('window');

function providerChunks(premiumProviders: PremiumProvider[] | undefined): string[] {
    if (!premiumProviders?.length) return [];
    return premiumProviders.slice(0, 12).map((p) => {
        const loc = [p.city, p.address].filter(Boolean).join(' · ');
        const svc = (p.services || [])
            .slice(0, 2)
            .map((s) => s.name)
            .join(', ');
        const desc = (p.description || '').replace(/\s+/g, ' ').trim().slice(0, 72);
        let line = `★ ${p.company_name}`;
        if (svc) line += ` — ${svc}`;
        if (loc) line += ` — 📍 ${loc}`;
        else if (desc) line += ` — ${desc}`;
        return line;
    });
}

function buildTickerLines(
    premiumProviders: PremiumProvider[] | undefined,
    fallback: string
): { line1: string; line2: string } {
    const line1 =
        '✨ WashLink • Book laundry & home services • Pickup & delivery • ' +
        (fallback ? `${fallback} • ` : '');

    const chunks = providerChunks(premiumProviders);
    if (!chunks.length) {
        const line2 =
            'Order online • Same-day options • Trusted providers • Secure checkout • ';
        return { line1, line2 };
    }
    const line2 = `${chunks.join(' • ')} • `;
    return { line1, line2 };
}

const MARQUEE_SPEED = 48;

function MarqueeRow({ text }: { text: string }) {
    const [textWidth, setTextWidth] = useState(0);
    const translateX = useSharedValue(0);

    useEffect(() => {
        setTextWidth(0);
    }, [text]);

    useEffect(() => {
        if (textWidth > 0) {
            const duration = (textWidth / MARQUEE_SPEED) * 1000;
            translateX.value = 0;
            translateX.value = withRepeat(
                withTiming(-textWidth, {
                    duration,
                    easing: Easing.linear,
                }),
                -1,
                false
            );
        }
    }, [textWidth, text]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.value }],
    }));

    return (
        <View style={styles.rowClip}>
            <Animated.View style={[styles.textContainer, animatedStyle]}>
                <Text
                    style={styles.text}
                    numberOfLines={1}
                    onLayout={(e) => {
                        if (textWidth === 0) {
                            setTextWidth(e.nativeEvent.layout.width);
                        }
                    }}
                >
                    {text}
                </Text>
                <Text style={styles.text} numberOfLines={1}>
                    {text}
                </Text>
                <Text style={styles.text} numberOfLines={1}>
                    {text}
                </Text>
            </Animated.View>
        </View>
    );
}

type Props = {
    premiumProviders?: PremiumProvider[];
    fallbackText?: string;
    /** In normal layout above content (e.g. banner); default is fixed bottom bar */
    inline?: boolean;
};

export default function AppInfoTicker({
    premiumProviders = [],
    fallbackText = '',
    inline = false,
}: Props) {
    const { line1, line2 } = useMemo(
        () => buildTickerLines(premiumProviders, fallbackText),
        [premiumProviders, fallbackText]
    );

    return (
        <View style={[styles.container, inline ? styles.containerInline : styles.containerFooter]}>
            <LinearGradient
                colors={['#F0FDF4', '#DCFCE7']}
                style={styles.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
            >
                <View style={styles.rows}>
                    <MarqueeRow text={line1} />
                    <View style={styles.rowDivider} />
                    <MarqueeRow text={line2} />
                </View>
            </LinearGradient>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        zIndex: 10,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    containerFooter: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        borderTopWidth: 1,
        borderTopColor: '#BBF7D0',
        elevation: 4,
        shadowOffset: { width: 0, height: -2 },
    },
    containerInline: {
        marginTop: 6,
        marginHorizontal: 0,
        borderBottomWidth: 1,
        borderBottomColor: '#BBF7D0',
        elevation: 2,
        shadowOffset: { width: 0, height: 2 },
    },
    gradient: {
        flex: 1,
        justifyContent: 'center',
        paddingVertical: 2,
    },
    rows: {
        justifyContent: 'center',
    },
    rowClip: {
        height: 14,
        overflow: 'hidden',
        justifyContent: 'center',
    },
    rowDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(21, 128, 61, 0.12)',
        marginVertical: 1,
        marginHorizontal: 8,
    },
    textContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    text: {
        fontSize: 10,
        lineHeight: 13,
        fontWeight: '600',
        color: '#15803D',
        paddingVertical: 0,
        paddingHorizontal: 0,
        maxWidth: width * 8,
        includeFontPadding: false,
    },
});

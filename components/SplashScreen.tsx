import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, StatusBar } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  interpolate,
  runOnJS,
  withSpring,
  withRepeat,
  withDecay,
  Easing,
  useAnimatedScrollHandler,
  useDerivedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

const { width, height } = Dimensions.get('window');

// --- Enhanced Particle System with Multiple Effects ---
const Particle = ({ index }: { index: number }) => {
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0);
  const rotate = useSharedValue(0);

  useEffect(() => {
    const randomDelay = Math.random() * 3000;
    const randomDuration = 4000 + Math.random() * 4000;
    const randomX = (Math.random() - 0.5) * 100;

    translateY.value = withDelay(randomDelay, withRepeat(withTiming(-height, { duration: randomDuration, easing: Easing.linear }), -1, false));
    translateX.value = withDelay(randomDelay, withRepeat(withTiming(randomX, { duration: randomDuration, easing: Easing.linear }), -1, false));

    opacity.value = withDelay(randomDelay, withTiming(0.8, { duration: 800 }));
    scale.value = withDelay(randomDelay, withSpring(1));
    rotate.value = withDelay(randomDelay, withRepeat(withTiming(360, { duration: 8000, easing: Easing.linear }), -1, false));
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { scale: scale.value },
      { rotate: `${rotate.value}deg` }
    ],
  }));

  const particleSize = 3 + Math.random() * 6;
  const particleColor = index % 3 === 0 ? 'rgba(255, 255, 255, 0.6)' :
    index % 3 === 1 ? 'rgba(147, 197, 253, 0.5)' :
      'rgba(167, 243, 208, 0.5)';

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          width: particleSize,
          height: particleSize,
          borderRadius: particleSize / 2,
          backgroundColor: particleColor,
          left: Math.random() * width,
          top: -20,
          shadowColor: particleColor,
          shadowOpacity: 0.8,
          shadowRadius: 4,
          elevation: 3,
        },
        animatedStyle,
      ]}
    />
  );
};

// --- Floating Bubbles Effect ---
const FloatingBubble = ({ index }: { index: number }) => {
  const translateY = useSharedValue(height + 100);
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.5);

  useEffect(() => {
    const randomDelay = Math.random() * 2000;
    const randomDuration = 6000 + Math.random() * 4000;
    const randomX = (Math.random() - 0.5) * 50;

    translateX.value = withDelay(randomDelay, withRepeat(withTiming(randomX, { duration: randomDuration, easing: Easing.inOut(Easing.quad) }), -1, true));

    opacity.value = withDelay(randomDelay, withTiming(0.3, { duration: 1000 }));
    translateY.value = withDelay(randomDelay, withTiming(-100, { duration: randomDuration, easing: Easing.linear }));
    scale.value = withDelay(randomDelay, withSpring(1.2));
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { scale: scale.value }
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.bubble,
        {
          width: 20 + Math.random() * 30,
          height: 20 + Math.random() * 30,
          borderRadius: 50,
          left: Math.random() * width,
          bottom: -50,
        },
        animatedStyle,
      ]}
    />
  );
};

// --- NEW: Loading Dots Component ---
const Dot = ({ delay }: { delay: number }) => {
  const translateY = useSharedValue(0);

  useEffect(() => {
    translateY.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-10, { duration: 400, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 400, easing: Easing.inOut(Easing.ease) })
        ),
        -1, // Loop indefinitely
        true // Reverse the animation
      )
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: translateY.value }],
    };
  });

  return <Animated.View style={[styles.dot, animatedStyle]} />;
};

const LoadingDots = () => {
  return (
    <View style={styles.dotContainer}>
      <Dot delay={0} />
      <Dot delay={200} />
      <Dot delay={400} />
    </View>
  );
};


interface SplashScreenProps {
  onFinish: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const screenOpacity = useSharedValue(1);
  const backgroundScale = useSharedValue(1.2);
  const titleOpacity = useSharedValue(0);
  const titleScale = useSharedValue(0.5);
  const titleTranslateY = useSharedValue(50);
  const titleRotate = useSharedValue(5);

  const subtitleOpacity = useSharedValue(0);
  const subtitleTranslateY = useSharedValue(20);

  const pulseScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0);

  const contentTranslateY = useSharedValue(0);
  const contentScale = useSharedValue(1);
  const secondaryElementsOpacity = useSharedValue(1);

  useEffect(() => {
    const totalDuration = 5000;

    // --- STAGE 1: BACKGROUND ENTRANCE ---
    backgroundScale.value = withDelay(200, withTiming(1, { duration: 1200, easing: Easing.out(Easing.quad) }));

    // --- STAGE 2: TITLE ENTRANCE WITH BOUNCE ---
    titleOpacity.value = withDelay(600, withTiming(1, { duration: 800 }));
    titleScale.value = withDelay(600, withSequence(
      withTiming(1.1, { duration: 400, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 200, easing: Easing.inOut(Easing.quad) })
    ));
    titleTranslateY.value = withDelay(600, withSpring(0, { damping: 15, stiffness: 100 }));
    titleRotate.value = withDelay(600, withTiming(0, { duration: 600 }));

    // --- STAGE 3: GLOW EFFECT ---
    glowOpacity.value = withDelay(1000, withSequence(
      withTiming(0.6, { duration: 400 }),
      withTiming(0.3, { duration: 600 })
    ));

    // --- STAGE 4: PULSE ANIMATION ---
    pulseScale.value = withDelay(1200, withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1000, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      true
    ));

    // --- STAGE 5: SUBTITLE ENTRANCE ---
    subtitleOpacity.value = withDelay(1400, withTiming(1, { duration: 600 }));
    subtitleTranslateY.value = withDelay(1400, withSpring(0, { damping: 12, stiffness: 80 }));

    // --- STAGE 6: EXIT TRANSITION ---
    setTimeout(() => {
      secondaryElementsOpacity.value = withTiming(0, { duration: 500 });
      contentTranslateY.value = withTiming(-height / 3, { duration: 1000, easing: Easing.inOut(Easing.quad) });
      contentScale.value = withTiming(0.7, { duration: 1000 });
      screenOpacity.value = withDelay(300, withTiming(0, { duration: 600 }, () => {
        runOnJS(onFinish)();
      }));
    }, totalDuration);
  }, []);

  // --- Enhanced Animated Styles ---
  const screenStyle = useAnimatedStyle(() => ({ opacity: screenOpacity.value }));
  const backgroundStyle = useAnimatedStyle(() => ({
    transform: [{ scale: backgroundScale.value }],
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [
      { translateY: titleTranslateY.value },
      { scale: titleScale.value },
      { rotate: `${titleRotate.value}deg` }
    ],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));
  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));
  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
    transform: [{ translateY: subtitleTranslateY.value }],
  }));
  const contentContainerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: contentTranslateY.value }, { scale: contentScale.value }],
  }));
  const secondaryElementsStyle = useAnimatedStyle(() => ({
    opacity: secondaryElementsOpacity.value,
  }));

  return (
    <Animated.View style={[styles.container, screenStyle]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <Animated.View style={[styles.backgroundContainer, backgroundStyle]}>
        <LinearGradient
          colors={['#10B981', '#059669', '#3B82F6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          {/* Enhanced Particle System */}
          <View style={styles.particlesContainer}>
            {Array.from({ length: 15 }).map((_, index) => (
              <Particle key={`particle-${index}`} index={index} />
            ))}
          </View>

          {/* Floating Bubbles */}
          <View style={styles.bubblesContainer}>
            {Array.from({ length: 5 }).map((_, index) => (
              <FloatingBubble key={`bubble-${index}`} index={index} />
            ))}
          </View>

          {/* Main Content */}
          <Animated.View style={[styles.contentContainer, contentContainerStyle]}>
            {/* Glow Effect */}
            <Animated.View style={[styles.glowEffect, glowStyle]} />

            {/* Pulse Ring */}
            <Animated.View style={[styles.pulseRing, pulseStyle]} />

            {/* Title with Enhanced Styling */}
            <Animated.View style={titleStyle}>
              <Text style={styles.title}>Enode</Text>
              <View style={styles.titleUnderline} />
            </Animated.View>
          </Animated.View>

          {/* Bottom Section */}
          <Animated.View style={[styles.bottomContainer, secondaryElementsStyle]}>
            <Animated.View style={subtitleStyle}>
              <Text style={styles.subtitle}>Premium Laundry Service</Text>
              <View style={styles.divider} />
            </Animated.View>

            <View style={styles.loadingSection}>
              <LoadingDots />
              <Text style={styles.loadingText}>Configuring your experience...</Text>
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Powered by WashLink</Text>
            </View>
          </Animated.View>
        </LinearGradient>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  backgroundContainer: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  particlesContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  bubblesContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  particle: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 50,
  },
  bubble: {
    position: 'absolute',
    backgroundColor: 'rgba(147, 197, 253, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(147, 197, 253, 0.2)',
  },
  contentContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  glowEffect: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 40,
    elevation: 20,
  },
  pulseRing: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 15,
  },
  title: {
    fontSize: 56,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
    letterSpacing: 2,
    textShadowColor: 'rgba(59, 130, 246, 0.5)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 8,
    zIndex: 10,
  },
  titleUnderline: {
    width: 100,
    height: 4,
    backgroundColor: 'linear-gradient(90deg, #3B82F6, #10B981)',
    marginTop: 8,
    borderRadius: 2,
    alignSelf: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.6,
    shadowRadius: 4,
    elevation: 5,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 100,
    width: '100%',
    alignItems: 'center',
  },
  subtitle: {
    fontSize: 20,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  divider: {
    width: 60,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginTop: 16,
    borderRadius: 1,
  },
  loadingSection: {
    alignItems: 'center',
    width: '80%',
    marginTop: 40,
  },
  loadingText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 20,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  dotContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    height: 24,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    marginHorizontal: 6,
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 3,
    elevation: 3,
  },
  footer: {
    marginTop: 40,
    opacity: 0.7,
  },
  footerText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '300',
    letterSpacing: 1,
  },
});

export default SplashScreen;
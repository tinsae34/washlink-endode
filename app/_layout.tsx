import { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as ExpoSplashScreen from 'expo-splash-screen';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { ToastProvider } from '@/context/ToastContext';
import { LanguageProvider } from '@/context/LanguageContext';
import SplashScreen from '@/components/SplashScreen'; // Your custom splash screen component
import * as Location from 'expo-location';

// Keep the splash screen visible while we fetch resources
ExpoSplashScreen.preventAutoHideAsync();

/**
 * This is the core navigation component.
 * It's wrapped by providers in RootLayout, so it can use hooks like useAuth.
 */
function RootLayoutNav() {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [appIsReady, setAppIsReady] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  useEffect(() => {
    async function prepare() {
      try {
        // Request location permissions on startup
        const { status } = await Location.requestForegroundPermissionsAsync();
        console.log('Location permission status:', status);
      } catch (e) {
        console.warn('App preparation error:', e);
      } finally {
        setAppIsReady(true);
      }
    }

    prepare();
  }, []);

  useEffect(() => {
    if (appIsReady && (fontsLoaded || fontError) && !isLoading) {
      ExpoSplashScreen.hideAsync();
    }
  }, [appIsReady, fontsLoaded, fontError, isLoading]);

  useEffect(() => {
    // We don't want to run any redirect logic until the authentication state has been loaded.
    if (isLoading || !appIsReady || (!fontsLoaded && !fontError)) {
      return;
    }

    // Always route based on auth state once loading is complete.
    // This avoids briefly showing protected tabs for unauthenticated users.
    if (!isAuthenticated) {
      router.replace('/login');
    } else {
      router.replace('/(tabs)');
    }

    // CRITICAL: This effect should ONLY re-run when the authentication or loading state changes.
    // It should NOT re-run on every navigation change (which is why 'segments' is NOT included).
  }, [isAuthenticated, isLoading, appIsReady, fontsLoaded, fontError]);

  // While the AuthProvider is determining the user's status, we show the splash screen.
  // The useEffect above will handle the correct redirect once isLoading is false.
  if (isLoading || !appIsReady || (!fontsLoaded && !fontError)) {
    return <SplashScreen onFinish={() => { }} />;
  }

  // Once loading is complete and any necessary redirects have been handled,
  // we render the main navigation stack for the app.
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" />
      <Stack.Screen
        name="create-order"
        options={{
          // Presenting this screen as a modal is a common and nice UI pattern for checkout flows.
          presentation: 'modal',
        }}
      />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

/**
 * This is the main root layout for the entire application.
 * Its primary job is to set up all the global context providers.
 * Asset loading and app preparation happens in RootLayoutNav component.
 */
export default function RootLayout() {

  return (
    // The AuthProvider must be one of the outermost providers so that everything
    // inside it, including the RootLayoutNav, can access authentication state.
    <AuthProvider>
      <LanguageProvider>
        <CartProvider>
          <ToastProvider>
            <RootLayoutNav />
            <StatusBar style="auto" />
          </ToastProvider>
        </CartProvider>
      </LanguageProvider>
    </AuthProvider>
  );
}
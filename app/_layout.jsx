import { Stack, usePathname, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { Alert, AppState, BackHandler, Platform, useColorScheme } from "react-native";
import * as NavigationBar from "expo-navigation-bar";
import { Provider, useDispatch, useSelector } from 'react-redux';
import { SafeAreaProvider } from "react-native-safe-area-context";
import "../global.css";
import { store } from '../store/store';
import { loadToken, logout } from '../store/slices/authSlice';
import { getJwtExpiryMs, isJwtExpired } from '../utils/tokenExpiry';
import {
    useFonts,
    Lato_400Regular,
    Lato_700Bold,
    Lato_300Light,
    Lato_900Black,
} from "@expo-google-fonts/lato";
import {
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import PushNotificationRegistrar from "../components/PushNotificationRegistrar";
import AnimatedSplashScreen from "../components/AnimatedSplashScreen";
import {
    Roboto_400Regular,
    Roboto_500Medium,
    Roboto_700Bold,
    Roboto_300Light,
} from "@expo-google-fonts/roboto";

SplashScreen.preventAutoHideAsync();

function AppInit({ children }) {
    const dispatch = useDispatch();
    useEffect(() => {
        dispatch(loadToken());
    }, [dispatch]);
    return children;
}

function AndroidExitGuard() {
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (Platform.OS !== "android") return undefined;

        const onBackPress = () => {
            if (router.canGoBack()) {
                return false;
            }

            if (pathname === "/notifications") {
                router.replace("/");
                return true;
            }

            Alert.alert("Exit app", "Are you sure you want to exit the app?", [
                { text: "Cancel", style: "cancel" },
                { text: "Exit", style: "destructive", onPress: () => BackHandler.exitApp() },
            ]);
            return true;
        };

        const subscription = BackHandler.addEventListener("hardwareBackPress", onBackPress);
        return () => subscription.remove();
    }, [pathname, router]);

    return null;
}

function SessionExpiryGuard() {
    const dispatch = useDispatch();
    const router = useRouter();
    const token = useSelector((state) => state.auth.token);
    const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

    useEffect(() => {
        if (!token || !isLoggedIn) return undefined;

        let expiryTimer;
        let signingOut = false;
        const signOutIfExpired = () => {
            if (signingOut || !isJwtExpired(token)) return;
            signingOut = true;
            dispatch(logout());
            router.replace('/(auth)/login');
        };

        const expiresAt = getJwtExpiryMs(token);
        if (expiresAt !== null) {
            const delay = expiresAt - Date.now();
            if (delay <= 0) {
                signOutIfExpired();
            } else {
                expiryTimer = setTimeout(signOutIfExpired, Math.min(delay, 2147483647));
            }
        }

        const appStateSubscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') signOutIfExpired();
        });

        return () => {
            if (expiryTimer) clearTimeout(expiryTimer);
            appStateSubscription.remove();
        };
    }, [dispatch, isLoggedIn, router, token]);

    return null;
}

export default function AuthLayout() {
    const colorScheme = useColorScheme();
    const [showAnimatedSplash, setShowAnimatedSplash] = useState(true);
    const [fontsLoaded, fontError] = useFonts({
        'Lato-Regular': Lato_400Regular,
        'Lato-Bold': Lato_700Bold,
        'Lato-Light': Lato_300Light,
        'Lato-Black': Lato_900Black,
        Roboto_400Regular,
        Roboto_500Medium,
        Roboto_700Bold,
        Roboto_300Light,
        'Manrope-Regular': Manrope_400Regular,
        'Manrope-Medium': Manrope_500Medium,
        'Manrope-SemiBold': Manrope_600SemiBold,
        'Manrope-Bold': Manrope_700Bold,
        'Inter_500Medium': require('../assets/fonts/Inter_500Medium.ttf'),
        'Inter_600SemiBold': require('../assets/fonts/Inter_600SemiBold.ttf'),
        'Inter_700Bold': require('../assets/fonts/Inter_700Bold.ttf'),
        'Manrope-ExtraBold': Manrope_800ExtraBold,
    });

    useEffect(() => {
        if (Platform.OS !== "android") return;
        NavigationBar.setBackgroundColorAsync("#ffffff").catch(() => { });
        NavigationBar.setButtonStyleAsync("dark").catch(() => { });
    }, [colorScheme]);

    useEffect(() => {
        if (fontsLoaded || fontError) {
            const timer = setTimeout(() => {
                SplashScreen.hideAsync().catch((err) => {
                console.warn("SplashScreen.hideAsync error:", err);
                });
            }, 180);
            return () => clearTimeout(timer);
        }
    }, [fontsLoaded, fontError]);

    if (!fontsLoaded && !fontError) return null;

    return (
        <Provider store={store}>
            <GestureHandlerRootView style={{ flex: 1 }}>
                <SafeAreaProvider>
                    <StatusBar style="dark" backgroundColor="transparent" translucent={true} />
                    <BottomSheetModalProvider>
                        <AppInit>
                            <AndroidExitGuard />
                            <SessionExpiryGuard />
                            <PushNotificationRegistrar />
                            <Stack>
                                <Stack.Screen name="index" options={{ headerShown: false }} />
                                <Stack.Screen name="(auth)" options={{ headerShown: false, animation: "none" }} />
                                <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: "none" }} />
                                <Stack.Screen name="(screens)" options={{ headerShown: false }} />
                            </Stack>
                            {showAnimatedSplash && (
                                <AnimatedSplashScreen onFinish={() => setShowAnimatedSplash(false)} />
                            )}
                        </AppInit>
                    </BottomSheetModalProvider>
                </SafeAreaProvider>
            </GestureHandlerRootView>
        </Provider>
    );
}

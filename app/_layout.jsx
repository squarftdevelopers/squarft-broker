import AppActivityTracker from '../components/AppActivityTracker';
import { Stack, usePathname, useRouter, useSegments } from "expo-router";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import * as SplashScreen from "expo-splash-screen";
import * as Updates from "expo-updates";
import { useEffect, useState } from "react";
import { Alert, AppState, BackHandler, Platform } from "react-native";
import { Provider, useDispatch, useSelector } from 'react-redux';
import { SafeAreaProvider } from "react-native-safe-area-context";
import "../global.css";
import { store } from '../store/store';
import { fetchKyc, loadToken, logout, setKycRouteReady } from '../store/slices/authSlice';
import { getJwtExpiryMs, isJwtExpired } from '../utils/tokenExpiry';
import {
    useFonts,
    Lato_400Regular,
    Lato_400Regular_Italic,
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
import AppLoadingScreen from "../components/AppLoadingScreen";
import AppUpdateChecker from "../components/AppUpdateChecker";
import { AppModalProvider } from "../components/AppModal";
import {
    Roboto_400Regular,
    Roboto_500Medium,
    Roboto_700Bold,
    Roboto_300Light,
} from "@expo-google-fonts/roboto";

SplashScreen.preventAutoHideAsync().catch((error) => {
    console.warn("Unable to prevent native splash auto-hide:", error);
});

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

function KycAccessGate({ children }) {
    const dispatch = useDispatch();
    const router = useRouter();
    const segments = useSegments();
    const {
        authChecked,
        isLoggedIn,
        token,
        kyc,
        kycAccessChecking,
        kycAccessChecked,
        kycRouteReady,
        isKycCompleted,
    } = useSelector((state) => state.auth);
    const isKycRoute = segments.includes('kyc');
    const isAuthRoute = segments[0] === '(auth)';
    const status = String(
        kyc?.status || kyc?.kyc_status || kyc?.verification_status || kyc?.approval_status || ''
    ).toLowerCase();
    const isKycApproved = ['approved', 'verified'].includes(status) || isKycCompleted;
    const shouldCheckKyc = authChecked && isLoggedIn && Boolean(token) && !isAuthRoute && !isKycRoute;
    const isWaitingForKyc = shouldCheckKyc && !kycAccessChecked;
    const mustCompleteKyc = shouldCheckKyc && kycAccessChecked && !isKycApproved;
    const shouldShowRequiredKyc = authChecked && isLoggedIn && Boolean(token) && kycAccessChecked && !isKycApproved;
    const isWaitingForKycRoute = shouldShowRequiredKyc && isKycRoute && !kycRouteReady;
    const isCheckingAccess = !authChecked || isWaitingForKyc || mustCompleteKyc || isWaitingForKycRoute;

    useEffect(() => {
        if (shouldCheckKyc && !kycAccessChecked && !kycAccessChecking) {
            dispatch(fetchKyc({ purpose: 'access' }));
        }
    }, [dispatch, kycAccessChecked, kycAccessChecking, shouldCheckKyc]);

    useEffect(() => {
        if (mustCompleteKyc) {
            dispatch(setKycRouteReady(false));
            router.replace({ pathname: '/(screens)/kyc', params: { required: '1' } });
        }
    }, [dispatch, mustCompleteKyc, router]);

    return (
        <>
            {children}
            {isCheckingAccess && (
                <AppLoadingScreen
                    style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        bottom: 0,
                        left: 0,
                        zIndex: 10000,
                        elevation: 10000,
                    }}
                />
            )}
            <AppUpdateChecker enabled={!isCheckingAccess && !isKycRoute} />
        </>
    );
}

export default function AuthLayout() {
    const canCheckForUpdates = !__DEV__
        && ["android", "ios"].includes(Platform.OS)
        && Updates.isEnabled;
    const [otaCheckFinished, setOtaCheckFinished] = useState(!canCheckForUpdates);
    const [otaUpdateStatus, setOtaUpdateStatus] = useState(canCheckForUpdates ? "checking" : null);
    const [fontLoadTimedOut, setFontLoadTimedOut] = useState(false);
    const [fontsLoaded, fontError] = useFonts({
        'Lato-Regular': Lato_400Regular,
        'Lato-Italic': Lato_400Regular_Italic,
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
        if (!canCheckForUpdates) return undefined;

        let isMounted = true;
        const checkAndApplyUpdate = async () => {
            try {
                const update = await Updates.checkForUpdateAsync();
                if (!isMounted) return;
                if (!update.isAvailable) {
                    setOtaUpdateStatus(null);
                    setOtaCheckFinished(true);
                    return;
                }

                setOtaUpdateStatus("downloading");
                const result = await Updates.fetchUpdateAsync();
                if (!isMounted) return;
                if (!result.isNew && !result.isRollBackToEmbedded) {
                    setOtaUpdateStatus(null);
                    setOtaCheckFinished(true);
                    return;
                }

                setOtaUpdateStatus("applying");
                await Updates.reloadAsync();
                if (isMounted) {
                    setOtaUpdateStatus(null);
                    setOtaCheckFinished(true);
                }
            } catch (error) {
                console.warn("OTA update check/apply failed; continuing with the installed update:", error);
                if (isMounted) {
                    setOtaUpdateStatus(null);
                    setOtaCheckFinished(true);
                }
            }
        };

        void checkAndApplyUpdate();
        return () => {
            isMounted = false;
        };
    }, [canCheckForUpdates]);

    useEffect(() => {
        if (fontsLoaded || fontError) return undefined;

        const timeout = setTimeout(() => {
            setFontLoadTimedOut(true);
        }, 3000);

        return () => clearTimeout(timeout);
    }, [fontsLoaded, fontError]);

    useEffect(() => {
        SplashScreen.hideAsync().catch((error) => {
            console.warn("SplashScreen.hideAsync error:", error);
        });
    }, []);

    if ((!fontsLoaded && !fontError && !fontLoadTimedOut) || !otaCheckFinished) {
        return <AppLoadingScreen updateStatus={otaUpdateStatus} />;
    }

    return (
        <Provider store={store}>
            <GestureHandlerRootView style={{ flex: 1 }}>
                <SafeAreaProvider>
                    <AppModalProvider>
                        <BottomSheetModalProvider>
                            <AppInit>
                                <AndroidExitGuard />
                                <SessionExpiryGuard />
                                <PushNotificationRegistrar />
                                <AppActivityTracker />
                                <KycAccessGate>
                                    <Stack>
                                        <Stack.Screen name="index" options={{ headerShown: false }} />
                                        <Stack.Screen name="(auth)" options={{ headerShown: false, animation: "none" }} />
                                        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: "none" }} />
                                        <Stack.Screen name="(screens)" options={{ headerShown: false, animation: "none" }} />
                                    </Stack>
                                </KycAccessGate>
                            </AppInit>
                        </BottomSheetModalProvider>
                    </AppModalProvider>
                </SafeAreaProvider>
            </GestureHandlerRootView>
        </Provider>
    );
}

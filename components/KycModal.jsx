import React, { useEffect, useState } from 'react';
import { AppState, View, Text, Pressable, StyleSheet, Image, ActivityIndicator, Modal } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { router, usePathname } from 'expo-router';
import { fetchKyc, logout } from '../store/slices/authSlice';

const KycModal = ({ insets = { bottom: 0 } }) => {
    const dispatch = useDispatch();
    const pathname = usePathname();
    const { isLoggedIn, isKycCompleted, kycChecked, kycCheckFailed, kycLoading, token, kyc } = useSelector((state) => state.auth);
    const kycStatus = String(
        kyc?.verification_status || kyc?.kyc_status || kyc?.approval_status || 'missing'
    ).toLowerCase();
    const isSubmitted = ['pending', 'submitted', 'under_review', 'in_review'].includes(kycStatus);
    const isRejected = kycStatus === 'rejected';

    const shouldHideForRoute = pathname.includes('kyc');
    const isApproved = ['approved', 'verified'].includes(kycStatus) || isKycCompleted;
    const shouldPromptKyc = isLoggedIn && Boolean(token) && kycChecked && !kycCheckFailed && !isApproved && !shouldHideForRoute;

    useEffect(() => {
        if (isLoggedIn && token && !shouldHideForRoute && !kycChecked && !kycLoading) {
            dispatch(fetchKyc());
        }
    }, [dispatch, isLoggedIn, kycChecked, kycLoading, shouldHideForRoute, token]);

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'active' && isLoggedIn && token && !kycLoading && !shouldHideForRoute) {
                dispatch(fetchKyc());
            }
        });

        return () => subscription.remove();
    }, [dispatch, isLoggedIn, kycLoading, shouldHideForRoute, token]);

    const [refreshing, setRefreshing] = useState(false);
    const isRefreshing = isSubmitted && (refreshing || kycLoading);
    const bottomBarPaddingBottom = Math.max(insets.bottom, 4);

    const handleKycAction = async () => {
        if (isSubmitted) {
            if (refreshing || kycLoading) return;
            setRefreshing(true);
            try {
                await dispatch(fetchKyc()).unwrap();
            } catch (err) {
                console.log('[KycModal] fetchKyc error:', err);
            } finally {
                setRefreshing(false);
            }
            return;
        }
        router.push('/(screens)/kyc');
    };

    const handleLogout = () => {
        dispatch(logout());
        router.replace('/(auth)/login');
    };

    return (
        <Modal
            visible={shouldPromptKyc}
            transparent
            animationType="slide"
            statusBarTranslucent
            hardwareAccelerated
            onRequestClose={() => {}}
        >
            <View style={styles.overlay}>
                <View style={[styles.contentContainer, styles.modalContainer]}>
                {/* Top Visual Section with Blue Header and Illustration */}
                <View style={styles.visualContainer}>
                    {/* Blue header background covering top part */}
                    <View style={styles.blueHeaderBg} />

                    {/* Centered white handle pill inside the blue header */}
                    <View style={styles.handleBar} />

                    {/* KYC Illustration Image */}
                    <Image
                        source={require('../assets/images/kyc-sheet.png')}
                        style={styles.illustrationImage}
                        resizeMode="contain"
                    />
                </View>

                {/* Text Content */}
                <View style={styles.textContainer}>
                    <Text style={[styles.title, isRejected && styles.rejectedTitle]}>
                        {isRejected ? 'KYC Rejected' : isSubmitted ? 'KYC Submitted' : 'Please Complete Your KYC'}
                    </Text>
                    <Text style={styles.description}>
                        {isRejected
                            ? (kyc?.rejection_reason
                                ? `Reason: ${kyc.rejection_reason}`
                                : 'Your documents did not meet the requirements. Please re-upload valid documents.')
                            : isSubmitted
                            ? 'Your KYC is submitted for admin review. Access will unlock after approval.'
                            : 'Complete your KYC to start uploading your property and reach potential buyers.'}
                    </Text>
                </View>

                {/* Bottom Button Container with top border */}
                <View style={[styles.bottomBar, { paddingBottom: bottomBarPaddingBottom }]}>
                    <Pressable
                        style={[styles.completeButton, isRefreshing && styles.disabledButton]}
                        onPress={handleKycAction}
                        disabled={isRefreshing}
                        android_ripple={{ color: 'rgba(255, 255, 255, 0.3)' }}
                    >
                        {isRefreshing ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                            <Text style={styles.completeButtonText}>
                                {isSubmitted ? 'Refresh Status' : isRejected ? 'Re-upload Documents' : 'Complete KYC'}
                            </Text>
                        )}
                    </Pressable>
                    <Pressable style={styles.logoutButton} onPress={handleLogout} hitSlop={8}>
                        <Text style={styles.logoutText}>Log out</Text>
                    </Pressable>
                </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(15,23,42,0.58)',
    },
    modalContainer: {
        flex: 0,
        width: '100%',
        height: '92%',
        maxHeight: '92%',
    },
    contentContainer: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        overflow: 'hidden',
    },
    visualContainer: {
        width: '100%',
        height: 370,
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'flex-start',
    },
    blueHeaderBg: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 270,
        backgroundColor: '#4A43EC',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
    },
    handleBar: {
        width: 48,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255, 255, 255, 0.75)',
        position: 'absolute',
        top: 14,
        zIndex: 10,
        alignSelf: 'center',
    },
    illustrationImage: {
        width: '80%',
        height: 275,
        marginTop: 65,
        alignSelf: 'center',
    },
    textContainer: {
        alignItems: 'center',
        paddingHorizontal: 30,
        paddingTop: 16,
        paddingBottom: 20,
        flex: 1,
        justifyContent: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 12,
        textAlign: 'center',
        fontFamily: 'Lato-Bold',
        letterSpacing: -0.3,
    },
    rejectedTitle: {
        color: '#DC2626',
    },
    description: {
        fontSize: 14.5,
        color: '#9CA3AF',
        textAlign: 'center',
        lineHeight: 22,
        fontFamily: 'Lato-Regular',
        paddingHorizontal: 8,
    },
    bottomBar: {
        width: '100%',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        paddingHorizontal: 20,
        paddingTop: 20,
        backgroundColor: '#FFFFFF',
    },
    completeButton: {
        backgroundColor: '#4A43EC',
        paddingVertical: 16,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#4A43EC',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 4,
    },
    completeButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
        fontFamily: 'Lato-Bold',
    },
    rejectedButton: {
        backgroundColor: '#DC2626',
        shadowColor: '#DC2626',
    },
    disabledButton: {
        opacity: 0.85,
    },
    logoutButton: {
        alignSelf: 'center',
        paddingHorizontal: 12,
        paddingVertical: 3,
    },
    logoutText: {
        color: '#DC2626',
        fontSize: 12,
        fontWeight: '600',
        fontFamily: 'Lato-Bold',
    },
});

export default KycModal;

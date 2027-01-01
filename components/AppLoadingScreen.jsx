import { useEffect, useMemo } from 'react';
import { Animated, Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';

const updateStatusLabels = {
    checking: 'Checking for updates...',
    downloading: 'Downloading update...',
    applying: 'Applying update...',
};

export default function AppLoadingScreen({ style, updateStatus }) {
    const { width, height } = useWindowDimensions();
    const compact = width < 360 || height < 620;
    const pulse = useMemo(() => new Animated.Value(1), []);
    const progress = useMemo(() => new Animated.Value(0), []);
    const updateStatusLabel = updateStatusLabels[updateStatus] || null;

    useEffect(() => {
        const animation = Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, {
                    toValue: 1.04,
                    duration: 700,
                    useNativeDriver: true,
                }),
                Animated.timing(pulse, {
                    toValue: 1,
                    duration: 700,
                    useNativeDriver: true,
                }),
            ]),
        );
        animation.start();

        return () => animation.stop();
    }, [pulse]);

    useEffect(() => {
        if (!updateStatusLabel) return undefined;

        const animation = Animated.loop(
            Animated.timing(progress, {
                toValue: 1,
                duration: 1100,
                useNativeDriver: true,
            }),
        );
        animation.start();

        return () => animation.stop();
    }, [progress, updateStatusLabel]);

    const progressTranslateX = progress.interpolate({
        inputRange: [0, 1],
        outputRange: [-72, 220],
    });

    return (
        <View
            style={[styles.container, style, { paddingHorizontal: 20, paddingVertical: 16 }]}
            accessibilityRole="progressbar"
            accessibilityLabel={updateStatusLabel || 'Loading'}
        >
            <StatusBar style="light" backgroundColor="#4A43EC" />
            <Animated.View style={{ transform: [{ scale: pulse }] }}>
                <Image
                    source={require('../assets/icons/icon.png')}
                    style={[styles.icon, { width: Math.min(160, width * 0.42), height: Math.min(160, width * 0.42) }]}
                    resizeMode="contain"
                />
            </Animated.View>
            {updateStatusLabel && (
                <View style={[styles.updateProgressContainer, { width: "100%", marginTop: compact ? 16 : 24 }]}>
                    <Text style={styles.updateStatus} maxFontSizeMultiplier={1.5}>{updateStatusLabel}</Text>
                    <View style={[styles.progressTrack, { width: Math.min(220, width - 48) }]}>
                        <Animated.View
                            style={[
                                styles.progressSegment,
                                { transform: [{ translateX: progressTranslateX }] },
                            ]}
                        />
                    </View>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#4A43EC',
    },
    icon: {
        width: 160,
        height: 160,
    },
    updateProgressContainer: {
        alignItems: 'center',
        marginTop: 24,
    },
    updateStatus: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: '600',
    },
    progressTrack: {
        width: 220,
        height: 4,
        marginTop: 12,
        overflow: 'hidden',
        borderRadius: 2,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
    },
    progressSegment: {
        width: 72,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#FFFFFF',
    },
});

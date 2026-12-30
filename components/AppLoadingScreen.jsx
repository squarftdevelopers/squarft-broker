import { useEffect, useMemo } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

export default function AppLoadingScreen({ style }) {
    const pulse = useMemo(() => new Animated.Value(1), []);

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

    return (
        <View
            style={[styles.container, style]}
            accessibilityRole="progressbar"
            accessibilityLabel="Loading"
        >
            <StatusBar style="light" backgroundColor="#4A43EC" />
            <Animated.View style={{ transform: [{ scale: pulse }] }}>
                <Image
                    source={require('../assets/icons/icon.png')}
                    style={styles.icon}
                    resizeMode="contain"
                />
            </Animated.View>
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
});

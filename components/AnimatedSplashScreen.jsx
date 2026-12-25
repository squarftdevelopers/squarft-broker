import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';

const ANIMATION_DURATION_MS = 1500;
const FADE_DURATION_MS = 280;

export default function AnimatedSplashScreen({ onFinish }) {
    const finish = useRef(onFinish);
    const opacity = useMemo(() => new Animated.Value(1), []);

    useEffect(() => {
        finish.current = onFinish;
    }, [onFinish]);

    useEffect(() => {
        const timer = setTimeout(() => {
            Animated.timing(opacity, {
                toValue: 0,
                duration: FADE_DURATION_MS,
                useNativeDriver: true,
            }).start(() => finish.current?.());
        }, ANIMATION_DURATION_MS);

        return () => clearTimeout(timer);
    }, [opacity]);

    return (
        <Animated.View
            style={[styles.container, { opacity }]}
        >
            <StatusBar style="light" backgroundColor="#4848FF" />
            <Image
                source={require('../assets/images/splash-mobile.gif')}
                style={styles.image}
                contentFit="contain"
                priority="high"
            />
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#4848ff',
        zIndex: 9999,
        elevation: 9999,
        alignItems: 'center',
        justifyContent: 'center',
    },
    image: {
        width: '100%',
        height: '100%',
    },
});

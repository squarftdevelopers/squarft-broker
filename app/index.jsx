import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useSelector } from "react-redux";

export default function Index() {
    const token = useSelector((state) => state.auth?.token);
    const authChecked = useSelector((state) => state.auth?.authChecked);
    const isLoggedIn = !!token;

    if (!authChecked) {
        return (
            <View className="flex-1 items-center justify-center bg-white">
                <ActivityIndicator color="#4A43EC" />
            </View>
        );
    }

    if (isLoggedIn) {
        return <Redirect href="/(tabs)/home" />;
    }
    return <Redirect href="/(auth)/login" />;
}

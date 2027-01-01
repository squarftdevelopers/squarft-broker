import FormInput from "../../components/FormInput";
import { useLayout } from "../../utils/useLayout";
import { Text, View, TouchableOpacity, Image, KeyboardAvoidingView, TouchableWithoutFeedback, Keyboard, Platform, ScrollView, ActivityIndicator } from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { clearError, clearOtp, setMobile, startLogin } from "../../store/slices/authSlice";
const logo = require("../../assets/icons/app-icon-internal.png");
const COUNTRY_CODE = "+91";
export default function Login() {
    const { insets, gutter } = useLayout();
    const dispatch = useDispatch();
    const loading = useSelector((s) => s.auth?.loading);
    const error = useSelector((s) => s.auth?.error);
    const [localNumber, setLocalNumber] = useState("");

    useEffect(() => {
        dispatch(clearError());
        dispatch(clearOtp());
    }, [dispatch]);

    const handleSendOtp = useCallback(async () => {
        if (loading || localNumber.length !== 10) return;
        dispatch(clearError());
        const phone = `${COUNTRY_CODE}${localNumber}`;
        dispatch(setMobile(phone));
        const result = await dispatch(startLogin({ phone }));
        if (startLogin.fulfilled.match(result)) {
            router.push(result.payload.needsRegistration ? "/(auth)/register" : "/(auth)/otp-verification");
        }
    }, [loading, localNumber, dispatch]);

    return (
        <KeyboardAvoidingView className="flex-1" behavior="padding">
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <ScrollView className="flex-1 bg-white" keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
                    <StatusBar style="light" backgroundColor="#4A43EC" />
                    <View style={{ paddingTop: insets.top + gutter, paddingBottom: 40, paddingHorizontal: 24, backgroundColor: "#4A43EC" }}>
                        <View style={{ width: 60, height: 60, overflow: "hidden", marginBottom: 1 }}>
                            <Image source={logo} style={{ width: 110, height: 110, margin: -26 }} resizeMode="contain" />
                        </View>
                        <Text className="text-white text-display font-manrope-bold mb-5">Login</Text>
                        <Text className="text-white/80 text-body">Enter your phone number to continue</Text>
                    </View>
                    <View style={{ padding: gutter, paddingTop: 32, paddingBottom: gutter + insets.bottom }}>
                        <Text className="text-gray-500 text-label mb-1.5">Phone Number</Text>
                        <View
                            className="border border-gray-200 rounded-xl px-4 mb-5 flex-row items-center"
                            style={{ paddingVertical: Platform.OS === "ios" ? 14 : 8 }}
                        >
                            <Text className="shrink text-body-md text-black font-lato-bold mr-2">{COUNTRY_CODE}</Text>
                            <View className="w-[1px] h-5 bg-gray-200 mr-2" />
                            <FormInput
                                value={localNumber}
                                onChangeText={(v) => setLocalNumber(v.replace(/[^0-9]/g, "").slice(0, 10))}
                                placeholder="eg. 7867986757"
                                placeholderTextColor="#aaa"
                                keyboardType="phone-pad"
                                maxLength={10}
                                className="flex-1 text-input text-black"
                            />
                        </View>
                        {error && <Text className="text-red-500 text-secondary mb-4 text-center">{error}</Text>}
                        <TouchableOpacity
                            onPress={handleSendOtp}
                            disabled={loading || localNumber.length !== 10}
                            className="bg-[#4A43EC] rounded-2xl py-4 items-center mb-8"
                            style={{ opacity: localNumber.length !== 10 ? 0.5 : 1 }}
                        >
                            {loading ? <ActivityIndicator color="#fff" /> : <Text className="text-white text-body-lg font-lato-bold">Continue</Text>}
                        </TouchableOpacity>

                        <View className="items-center justify-center pt-2 pb-4">
                            <Text className="text-center text-xs text-gray-400 font-lato leading-5">
                                By continuing, you agree to our{"\n"}
                                <Text
                                    onPress={() => router.push("/(screens)/terms-and-conditions")}
                                    className="font-bold text-[#4A43EC]"
                                >
                                    Terms & Conditions
                                </Text>
                                {" "}and{" "}
                                <Text
                                    onPress={() => router.push("/(screens)/privacy-policy")}
                                    className="font-bold text-[#4A43EC]"
                                >
                                    Privacy Policy
                                </Text>
                            </Text>
                        </View>
                    </View>
                </ScrollView>
            </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
    );
}

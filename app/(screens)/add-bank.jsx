import FormViewport from "../../components/FormViewport";
import FormInput from "../../components/FormInput";
import { useLayout } from "../../utils/useLayout";
import React, { useState, useCallback } from 'react';
import { View, Text, Pressable, StatusBar, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useDispatch } from 'react-redux';
import { addBankAccountApi } from '../../store/slices/walletSlice';

const InputField = React.memo(({ label, placeholder, value, onChangeText, keyboardType = "default", autoCapitalize = "none" }) => (
    <View className="mb-5">
        <Text className="text-body font-manrope-bold text-[#272727] mb-2">{label}</Text>
        <View className="border border-gray-100 rounded-xl px-4 py-3.5">
            <FormInput
                className="text-body font-manrope-medium text-[#272727]"
                placeholder={placeholder}
                placeholderTextColor="#9CA3AF"
                value={value}
                onChangeText={onChangeText}
                keyboardType={keyboardType}
                autoCapitalize={autoCapitalize}
            />
        </View>
    </View>
));

InputField.displayName = 'InputField';

const AddBankScreen = () => {
    const { insets } = useLayout();
    const router = useRouter();
    const dispatch = useDispatch();

    const [bankName, setBankName] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [reAccountNumber, setReAccountNumber] = useState('');
    const [ifsc, setIfsc] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleBack = useCallback(() => {
        router.back();
    }, [router]);

    const handleAddBank = useCallback(async () => {
        if (submitting) return;
        if (!bankName || !accountNumber || !reAccountNumber || !ifsc) {
            Alert.alert("Error", "Please fill all fields");
            return;
        }
        if (accountNumber !== reAccountNumber) {
            Alert.alert("Error", "Account numbers do not match");
            return;
        }

        try {
            setSubmitting(true);
            await dispatch(addBankAccountApi({
                bankName: bankName,
                accountNumber: accountNumber,
                ifscCode: ifsc
            })).unwrap();

            router.replace("/(screens)/bank-success");
        } catch (err) {
            Alert.alert("Error", err || "Failed to add bank account");
        } finally {
            setSubmitting(false);
        }
    }, [submitting, bankName, accountNumber, reAccountNumber, ifsc, dispatch, router]);

    return (
        <FormViewport><View className="flex-1 bg-white">
            <StatusBar barStyle="dark-content" />

            {/* Header */}
            <View style={{ paddingTop: insets.top + 16 }} className="pb-4 px-6 flex-row items-center justify-between border-b border-gray-50">
                <Pressable onPress={handleBack} className="p-1">
                    <Ionicons name="arrow-back" size={22} color="black" />
                </Pressable>
                <Text className="shrink text-black text-section font-manrope-bold">Add Bank</Text>
                <View style={{ width: 28 }} />
            </View>

            <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} className="flex-1 px-6 pt-6" showsVerticalScrollIndicator={false}>
                <InputField
                    label="Bank Name"
                    placeholder="enter bank name"
                    value={bankName}
                    onChangeText={setBankName}
                />
                <InputField
                    label="Account number"
                    placeholder="enter account number"
                    value={accountNumber}
                    onChangeText={setAccountNumber}
                    keyboardType="numeric"
                />
                <InputField
                    label="Re-type Account number"
                    placeholder="re-type account number"
                    value={reAccountNumber}
                    onChangeText={setReAccountNumber}
                    keyboardType="numeric"
                />
                <InputField
                    label="IFSC"
                    placeholder="enter IFSC code"
                    value={ifsc}
                    onChangeText={setIfsc}
                    autoCapitalize="characters"
                />

                <Pressable
                    onPress={handleAddBank}
                    disabled={submitting}
                    className={`bg-[#4A43EC] py-4 rounded-xl items-center justify-center mt-4 mb-10 flex-row ${submitting ? 'opacity-70' : ''}`}
                >
                    {submitting ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                        <Text className="shrink text-white text-body-lg font-manrope-bold">Add Bank Account</Text>
                    )}
                </Pressable>
            </ScrollView>
        </View></FormViewport>
    );
};

export default AddBankScreen;

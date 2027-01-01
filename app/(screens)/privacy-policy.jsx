import React, { useCallback } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

export default function BrokerPrivacyPolicyScreen() {
  const router = useRouter();

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleOpenTerms = useCallback(() => {
    router.push("/(screens)/terms-and-conditions");
  }, [router]);

  const handleOpenFaqs = useCallback(() => {
    router.push("/(screens)/faqs");
  }, [router]);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-white">
      <StatusBar style="dark" backgroundColor="#FFFFFF" />

      <View className="min-h-14 flex-row items-center px-4 border-b border-gray-200">
        <Pressable onPress={handleBack} hitSlop={12} className="w-10 h-10 items-center justify-center">
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 48 }}
      >
        <Text className="text-title font-manrope-bold text-gray-900">
          Privacy Policy
        </Text>
        <Text className="mt-2 text-caption font-manrope text-gray-500">
          Channel Partner Application{"\n"}
          squarFT by Paxtrade Global Pvt. Ltd.
        </Text>

        <View className="h-px bg-gray-200 my-6" />

        <Text className="text-body-md font-manrope-bold text-gray-900">1. Information We Process</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          We may process your mobile number and OTP verification records, name, profile photo, device and session identifiers, app preferences, support tickets, and operational audit records.
        </Text>
        <Text className="mt-3 text-[14px] font-manrope leading-6 text-gray-700">
          Where required for partner workflows, this may include KYC documents and status, client requirements and contact details, owner and property information, commission records, and verified bank or payout details.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">2. How Information Is Used</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          Information is used to authenticate partners, complete KYC and compliance checks, review submissions, prevent duplicate claims, calculate commission, process withdrawals, provide support, secure accounts, and meet legal or statutory requirements.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">3. Sharing and Access</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          Information is available to authorized Squar FT personnel according to their role and operational need, including administrators, compliance, finance, support, and audit teams. Banks and payment providers may process payout information necessary to complete transactions.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">4. Security</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          Identity, bank, KYC, and financial records are protected through access controls, transport encryption, masking where appropriate, and audit records. No security measure can guarantee complete protection against all misuse or unauthorized access.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">5. Retention</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          Records are retained for as long as needed for the partner relationship, account security, dispute handling, and applicable tax, corporate, regulatory, or audit obligations.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">6. Device Permissions</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          Camera or media access may be used for identity documents, profile photos, and property images. Location access may be used for property locations and nearby projects. Notification access may be used for account, deal, and withdrawal updates. Permissions can be changed in device settings.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">7. Requests and Account Closure</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          You may request access, correction, or closure of account data by contacting privacy@squarft.com. Closure is subject to payout settlement, commission reconciliation, legal holds, and statutory record-retention obligations.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">8. Contact</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          Privacy questions or grievances can be sent to privacy@squarft.com.
          {"\n"}Squar FT Compliance Desk
          {"\n"}214/Sadhguru Pariyan, Vijay Nagar, Indore
        </Text>

        <View className="mt-8 pt-4 border-t border-gray-200">
          <Pressable onPress={handleOpenTerms} className="py-3 flex-row items-center justify-between">
            <Text className="shrink text-body font-manrope-semibold text-gray-900">Terms & Conditions</Text>
            <Ionicons name="chevron-forward" size={18} color="#6B7280" />
          </Pressable>
          <Pressable onPress={handleOpenFaqs} className="py-3 flex-row items-center justify-between">
            <Text className="shrink text-body font-manrope-semibold text-gray-900">FAQs</Text>
            <Ionicons name="chevron-forward" size={18} color="#6B7280" />
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

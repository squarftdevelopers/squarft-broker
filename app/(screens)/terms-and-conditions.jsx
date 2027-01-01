import React, { useCallback } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

export default function BrokerTermsAndConditionsScreen() {
  const router = useRouter();

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleOpenPrivacyPolicy = useCallback(() => {
    router.push("/(screens)/privacy-policy");
  }, [router]);

  const handleOpenContactDesk = useCallback(() => {
    router.push("/(screens)/contact-us");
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
          Terms & Conditions
        </Text>
        <Text className="mt-2 text-caption font-manrope text-gray-500">
          Channel Partner Application{"\n"}
          squarFT by Paxtrade Global Pvt. Ltd.
        </Text>

        <View className="h-px bg-gray-200 my-6" />

        <Text className="text-body-md font-manrope-bold text-gray-900">1. Acceptance</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          By registering for, logging in to, or using the Squar FT Channel Partner application, you agree to these Terms and the Privacy Policy. The application is part of the connected Squar FT operating system.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">2. Eligibility and Account Security</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          You must provide accurate information and keep your account credentials, OTPs, and mobile number access confidential. OTP verification confirms control of a mobile number and does not by itself guarantee identity, authority, approval, or transaction completion.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">3. Partner Submissions</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          KYC approval is required before operational access. Property and client submissions are subject to review, correction, rejection, deduplication, or approval. You must have lawful authority to submit client, owner, property, bank, and identity information.
        </Text>
        <Text className="mt-3 text-[14px] font-manrope leading-6 text-gray-700">
          Commission is not guaranteed by a submission alone. Commission entitlement follows configured attribution and applicable deal or payment milestones. Withdrawals require verified bank details and administrative processing.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">4. Accurate Information</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          Information, documents, photographs, property details, KYC records, payment references, and other submissions must be accurate and lawfully provided. Do not impersonate another person or submit forged, misleading, unauthorized, or confidential information.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">5. Acceptable Use</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          You may not bypass role or branch restrictions, attempt unauthorized access, interfere with security controls, extract protected data, manipulate records, introduce malicious software, or use the service for unlawful, fraudulent, abusive, or misleading activity.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">6. Third-Party Services</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          The application may use maps, OTP/SMS providers, push notifications, cloud storage, device features, calling, and banking or payout integrations. Availability and terms of those services are controlled by the respective providers.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">7. Availability and Changes</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          Features may be changed, suspended, or discontinued for maintenance, security, legal, or operational reasons. These Terms may be revised, and the current version will be made available in the application.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">8. Suspension and Termination</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          Access may be restricted for security risk, policy breach, invalid or rejected KYC, misuse, fraud indicators, unauthorized activity, or regulatory orders. Account closure is handled separately from logout.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">9. Intellectual Property</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          The application, brand, software, workflows, graphics, and materials are owned by or licensed to squarFT by Paxtrade Global Pvt. Ltd., except user-provided content.
        </Text>

        <Text className="mt-6 text-body-md font-manrope-bold text-gray-900">10. Governing Law</Text>
        <Text className="mt-2 text-[14px] font-manrope leading-6 text-gray-700">
          These Terms are governed by the applicable laws of India. Any dispute arising from this partner agreement is subject to the exclusive jurisdiction of courts in Indore, Madhya Pradesh, India.
        </Text>

        <View className="mt-8 pt-4 border-t border-gray-200">
          <Pressable onPress={handleOpenPrivacyPolicy} className="py-3 flex-row items-center justify-between">
            <Text className="shrink text-body font-manrope-semibold text-gray-900">Privacy Policy</Text>
            <Ionicons name="chevron-forward" size={18} color="#6B7280" />
          </Pressable>
          <Pressable onPress={handleOpenContactDesk} className="py-3 flex-row items-center justify-between">
            <Text className="shrink text-body font-manrope-semibold text-gray-900">Contact Desk</Text>
            <Ionicons name="chevron-forward" size={18} color="#6B7280" />
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

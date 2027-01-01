import FormViewport from "../../components/FormViewport";
import FormInput from "../../components/FormInput";
import React, { useState, useCallback } from "react";
import { View, Text, Pressable, ScrollView, Linking, Alert, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { supportApi } from "../../services/supportApi";
import SuccessNotice from "../../components/SuccessNotice";
import { StatusBar } from "expo-status-bar";

const BROKER_CATEGORIES = [
  "KYC Verification & Correction",
  "Commission & Deal Attribution",
  "Wallet & Bank Account",
  "Withdrawal Status Dispute",
  "Client Deduplication Issue",
  "Property Submission / Edit",
  "Account / Login",
  "Technical Issue",
  "Other"
];

const SCROLL_CONTENT_STYLE = { paddingBottom: 50 };
const BACK_HIT_SLOP = 12;
const EMAIL_URL = "mailto:support@squarft.com?subject=Squar%20FT%20Channel%20Partner%20Support";
const PHONE_URL = "tel:+918225000092";
const WHATSAPP_URL = "https://wa.me/918225000092?text=Hello%20Squar%20FT%20Partner%20Desk";

export default function BrokerContactUsScreen() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState(BROKER_CATEGORIES[0]);
  const [subject, setSubject] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleOpenEmail = useCallback(() => {
    Linking.openURL(EMAIL_URL);
  }, []);

  const handleCall = useCallback(() => {
    Linking.openURL(PHONE_URL);
  }, []);

  const handleWhatsApp = useCallback(() => {
    Linking.openURL(WHATSAPP_URL);
  }, []);

  const handleSubmitTicket = useCallback(async () => {
    if (!subject.trim()) {
      Alert.alert("Required Field", "Please enter a subject for your request.");
      return;
    }
    if (!message.trim()) {
      Alert.alert("Required Field", "Please describe your issue or inquiry.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await supportApi.createTicket({
        category: selectedCategory,
        subject: subject.trim(),
        referenceId: referenceId.trim(),
        message: message.trim(),
      });

      const ticketCode = res?.data?.ticketCode || res?.data?.ticket_code || 'Recorded';
      setSuccessMessage(`Partner ticket created · ${ticketCode}`);
      setSubject("");
      setReferenceId("");
      setMessage("");
    } catch (error) {
      Alert.alert(
        "Submission Failed",
        error.message || "Failed to submit partner ticket. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }, [selectedCategory, subject, referenceId, message]);

  return (
    <FormViewport><SafeAreaView edges={["top"]} className="flex-1 bg-white">
      <StatusBar style="dark" backgroundColor="#FFFFFF" />
      <SuccessNotice message={successMessage} onHide={() => setSuccessMessage("")} />
      <View className="min-h-14 flex-row items-center px-4 bg-white border-b border-gray-200">
        <Pressable
          onPress={handleBack}
          hitSlop={BACK_HIT_SLOP}
          className="w-10 h-10 items-center justify-center"
        >
          <Ionicons name="arrow-back" size={20} color="#111827" />
        </Pressable>
        <Text className="shrink ml-1 text-body-lg font-manrope-semibold text-gray-900">
          Partner Desk
        </Text>
      </View>

      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={SCROLL_CONTENT_STYLE}
        className="px-5"
      >
        <View className="pt-6 pb-5">
          <Text className="text-title font-manrope-bold text-gray-900">How can we help?</Text>
          <Text className="mt-2 text-[13px] font-manrope leading-5 text-gray-500">
            Contact the partner desk or submit an issue for review.
          </Text>
        </View>

        <Text className="mb-2 text-caption font-manrope-semibold text-gray-500">Direct support</Text>
        <Pressable onPress={handleOpenEmail} className="py-3.5 border-t border-gray-200 flex-row items-center">
          <Ionicons name="mail-outline" size={20} color="#4A43EC" />
          <View className="ml-3 flex-1">
            <Text className="text-body font-manrope-semibold text-gray-900">Email</Text>
            <Text className="mt-0.5 text-caption font-manrope text-gray-500">support@squarft.com</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
        </Pressable>
        <Pressable onPress={handleCall} className="py-3.5 border-t border-gray-200 flex-row items-center">
          <Ionicons name="call-outline" size={20} color="#4A43EC" />
          <View className="ml-3 flex-1">
            <Text className="text-body font-manrope-semibold text-gray-900">Phone</Text>
            <Text className="mt-0.5 text-caption font-manrope text-gray-500">+91 8225000092</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
        </Pressable>
        <Pressable onPress={handleWhatsApp} className="py-3.5 border-t border-b border-gray-200 flex-row items-center">
          <Ionicons name="logo-whatsapp" size={20} color="#16A34A" />
          <View className="ml-3 flex-1">
            <Text className="text-body font-manrope-semibold text-gray-900">WhatsApp</Text>
            <Text className="mt-0.5 text-caption font-manrope text-gray-500">Partner support</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
        </Pressable>

        <Text className="mt-6 text-[12px] font-manrope text-gray-500 leading-5">
          Never share OTPs, passwords, PINs, or sensitive banking codes.
        </Text>

        {/* Operating Hours & Office Location */}
        <View className="bg-white rounded-2xl p-4 border border-gray-200 mb-6 shadow-xs">
          <View className="flex-row items-center mb-2">
            <Ionicons name="time-outline" size={16} color="#4B5563" />
            <Text className="shrink text-xs font-manrope-bold text-gray-800 ml-2">
              Desk Hours:
            </Text>
            <Text className="shrink text-xs font-manrope text-gray-600 ml-1">
              Monday – Saturday, 10:00 AM – 8:00 PM IST
            </Text>
          </View>
          <View className="flex-row items-start mt-1">
            <Ionicons name="location-outline" size={16} color="#4B5563" className="mt-0.5" />
            <View className="ml-2 flex-1">
              <Text className="text-xs font-manrope-bold text-gray-800">
                Partner Support Center:
              </Text>
              <Text className="text-xs font-manrope text-gray-600 mt-0.5 leading-relaxed">
                214/Sadhguru Pariyan , Vijay nagar, Indore
              </Text>
            </View>
          </View>
        </View>

        {/* Raise Partner Ticket Form */}
        <Text className="text-xs font-manrope-bold text-gray-500 uppercase tracking-wider mb-2.5">
          Raise Operational Partner Ticket
        </Text>

        <View className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs">
          {/* Category Picker Chips */}
          <Text className="text-xs font-manrope-bold text-gray-800 mb-2">
            Select Issue Category *
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="flex-row mb-4"
          >
            {BROKER_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full mr-2 border ${
                    active
                      ? "bg-[#4A43EC] border-[#4A43EC]"
                      : "bg-gray-50 border-gray-200"
                  }`}
                >
                  <Text
                    className={`text-xs font-manrope-medium ${
                      active ? "text-white font-manrope-bold" : "text-gray-700"
                    }`}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Subject Field */}
          <Text className="text-xs font-manrope-bold text-gray-800 mb-1.5">
            Subject *
          </Text>
          <FormInput
            value={subject}
            onChangeText={setSubject}
            placeholder="e.g. Commission credit missing for Deal #1234"
            placeholderTextColor="#9CA3AF"
            className="bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-manrope text-gray-900 mb-3"
          />

          {/* Reference ID */}
          <Text className="text-xs font-manrope-bold text-gray-800 mb-1.5">
            Reference ID (Optional)
          </Text>
          <FormInput
            value={referenceId}
            onChangeText={setReferenceId}
            placeholder="Deal ID, Withdrawal ID, or Client Phone"
            placeholderTextColor="#9CA3AF"
            className="bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-manrope text-gray-900 mb-3"
          />

          {/* Description */}
          <Text className="text-xs font-manrope-bold text-gray-800 mb-1.5">
            Description *
          </Text>
          <FormInput
            value={message}
            onChangeText={setMessage}
            placeholder="Provide context, dates, and details. Never include confidential PINs or full account passwords."
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            className="bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-manrope text-gray-900 mb-4 min-h-24"
          />

          {/* Submit Button */}
          <Pressable
            onPress={handleSubmitTicket}
            disabled={submitting}
            className={`rounded-xl py-3 items-center justify-center flex-row active:opacity-90 ${
              submitting ? "bg-[#3832bd]" : "bg-[#4A43EC]"
            }`}
          >
            {submitting && (
              <ActivityIndicator size="small" color="#FFFFFF" className="mr-2" />
            )}
            <Text className="shrink text-sm font-manrope-bold text-white">
              {submitting ? "Submitting..." : "Submit Partner Ticket"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView></FormViewport>
  );
}

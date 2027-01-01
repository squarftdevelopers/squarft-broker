import FormInput from "../../components/FormInput";
import React, { useState, useMemo, useCallback } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";

const FAQS_DATA = [
  {
    id: "1",
    question: "Why can't I log in after OTP verification?",
    answer: "OTP verification confirms control of your phone number, but it does not bypass pending, rejected, suspended, or correction-required KYC approval. Your account will activate once KYC is approved by Admin."
  },
  {
    id: "2",
    question: "Which KYC documents are required?",
    answer: "The onboarding flow requires Aadhaar card (front and back), PAN card, and a clear profile photo, subject to regional regulatory configuration."
  },
  {
    id: "3",
    question: "What does 'Correction Required' mean?",
    answer: "An Admin or compliance reviewer has reviewed your KYC or property submission and requested specific corrections. Open the item to view the reviewer notes and resubmit."
  },
  {
    id: "4",
    question: "Can I edit a submitted property?",
    answer: "Edits depend on the approval state. Pending or correction-requested listings allow changes; once a property is fully approved and published, edits may be restricted or require re-verification."
  },
  {
    id: "5",
    question: "Why was my client marked duplicate?",
    answer: "The platform checks existing records across the network to avoid conflicting attribution. If another partner previously registered this client or they are already active, attribution goes to the prior record. You can raise a support ticket if you believe this was in error."
  },
  {
    id: "6",
    question: "Where do I track my property and client progress?",
    answer: "Use 'My Added' in your partner dashboard to view real-time submission review, site visit schedules, deal closures, and milestone payment updates."
  },
  {
    id: "7",
    question: "When do I earn commission?",
    answer: "Commission is earned only when the configured attribution and deal/payment conditions are met. Client or property submission alone does not guarantee a commission credit."
  },
  {
    id: "8",
    question: "What is the Wallet?",
    answer: "The Wallet is your real-time commission ledger showing Available Balance, Pending Balance, Lifetime Earned, and Withdrawn amounts."
  },
  {
    id: "9",
    question: "How do I add or update bank details?",
    answer: "Navigate to Wallet > Bank Details, enter your bank account number and IFSC code, and submit for admin verification before requesting payouts."
  },
  {
    id: "10",
    question: "Why can't I withdraw my full total?",
    answer: "You can submit one withdrawal request every 24 hours, even if it is approved or rejected sooner. If it is still pending after 24 hours, wait for it to be resolved. Withdrawal requests cannot exceed your 'Available Balance'. Funds in 'Pending' or 'Held' states are awaiting milestone reconciliation and cannot be withdrawn yet."
  },
  {
    id: "11",
    question: "Where can I track my withdrawal status?",
    answer: "Open Withdrawal History in your Wallet to check status updates: Requested, Under Review, Approved, Processing, Completed, Rejected, or Reversed."
  },
  {
    id: "12",
    question: "How do I dispute commission or withdrawal status?",
    answer: "Raise a contextual support ticket under 'Commission / Wallet' with the relevant deal ID, commission entry reference, or withdrawal transaction ID."
  }
];

const SCROLL_CONTENT_STYLE = { paddingBottom: 40 };
const BACK_HIT_SLOP = 12;
const CLOSE_HIT_SLOP = 8;

const FaqItem = React.memo(({ item, isExpanded, onToggle }) => {
  const handleToggle = useCallback(() => {
    onToggle(item.id);
  }, [item.id, onToggle]);

  return (
    <View className="mb-1 border-t border-gray-200">
      <Pressable
        onPress={handleToggle}
        className="py-4 flex-row items-center justify-between"
      >
        <Text className="flex-1 pr-4 text-[14px] font-manrope-semibold text-gray-900 leading-5">
          {item.question}
        </Text>
        <Ionicons
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={17}
          color="#6B7280"
        />
      </Pressable>

      {isExpanded && (
        <View className="pb-4 pr-6">
          <Text className="text-[13px] font-manrope leading-6 text-gray-600">
            {item.answer}
          </Text>
        </View>
      )}
    </View>
  );
});

FaqItem.displayName = "FaqItem";

export default function BrokerFAQsScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState({ "1": true });

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
  }, []);

  const handleOpenContactDesk = useCallback(() => {
    router.push("/(screens)/contact-us");
  }, [router]);

  const toggleExpand = useCallback((id) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  }, []);

  const filteredFaqs = useMemo(() => {
    if (!searchQuery.trim()) return FAQS_DATA;
    const q = searchQuery.toLowerCase();
    return FAQS_DATA.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-white">
      <StatusBar style="dark" backgroundColor="#FFFFFF" />
      <View className="min-h-14 flex-row items-center px-4 bg-white border-b border-gray-200">
        <Pressable
          onPress={handleBack}
          hitSlop={BACK_HIT_SLOP}
          className="w-10 h-10 items-center justify-center"
        >
          <Ionicons name="arrow-back" size={20} color="#111827" />
        </Pressable>
        <Text className="shrink ml-1 text-body-lg font-manrope-semibold text-gray-900">
          FAQs
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={SCROLL_CONTENT_STYLE}
      >
        <View className="px-5 pt-6 pb-4">
          <Text className="text-title font-manrope-bold text-gray-900">
            Channel partner help
          </Text>
          <Text className="mt-2 text-[13px] font-manrope leading-5 text-gray-500">
            Find answers about account, KYC, deals, wallet, and operations.
          </Text>
        </View>

        <View className="px-5 pt-5 pb-2">
          <View className="flex-row items-center bg-[#F7F7F8] rounded-xl px-3.5 py-3">
            <Ionicons name="search-outline" size={19} color="#6B7280" />
            <FormInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search questions"
              placeholderTextColor="#9CA3AF"
              className="flex-1 ml-2.5 text-sm font-manrope text-gray-900"
              clearButtonMode="while-editing"
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={handleClearSearch} hitSlop={CLOSE_HIT_SLOP}>
                <Ionicons name="close-circle" size={18} color="#9CA3AF" />
              </Pressable>
            )}
          </View>
        </View>

        <View className="px-5 pt-3 pb-4">
          <Text className="text-caption font-manrope-medium text-gray-500">
            {filteredFaqs.length} {filteredFaqs.length === 1 ? "answer" : "answers"}
          </Text>
        </View>

        {/* Accordion List */}
        <View className="px-5">
          {filteredFaqs.length === 0 ? (
            <View className="bg-white rounded-2xl p-8 items-center justify-center border border-gray-200 mt-2">
              <Ionicons name="help-circle-outline" size={44} color="#D1D5DB" />
              <Text className="text-base font-manrope-bold text-gray-800 mt-3">
                No matching answers
              </Text>
              <Text className="text-xs font-manrope text-gray-500 text-center mt-1">
                Try searching with different keywords or contact the partner desk.
              </Text>
              <Pressable
                onPress={handleClearSearch}
                className="mt-4 px-4 py-2 bg-gray-100 rounded-lg"
              >
                <Text className="text-xs font-manrope-semibold text-gray-700">Clear Search</Text>
              </Pressable>
            </View>
          ) : (
            filteredFaqs.map((item, index) => (
              <FaqItem
                key={item.id}
                item={item}
                index={index}
                isExpanded={!!expandedIds[item.id]}
                onToggle={toggleExpand}
              />
            ))
          )}
        </View>

        <Pressable
          onPress={handleOpenContactDesk}
          className="mx-5 mt-7 py-4 border-t border-b border-gray-200 flex-row items-center"
        >
          <View className="flex-1">
            <Text className="text-body font-manrope-semibold text-gray-900">Still need help?</Text>
            <Text className="mt-1 text-caption font-manrope text-gray-500">Contact the partner desk</Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color="#4A43EC" />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

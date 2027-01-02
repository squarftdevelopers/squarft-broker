import { TAB_CONTENT_HEIGHT, TAB_CORNER_RADIUS } from "../../utils/tabBarLayout";
import PropertyTypeGrid, { compactLabel } from "../../components/property/PropertyTypeGrid";
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image as ExpoImage } from "expo-image";
import {
  Image,
  Platform,
  Pressable,
  RefreshControl,
  useWindowDimensions,
  ScrollView,
  Text,
  View,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSelector, useDispatch } from "react-redux";
import { fetchBrokerStats, fetchMyProjects } from "../../store/slices/brokerSlice";
import { fetchUserProfile } from "../../store/slices/authSlice";
import { fetchShortlistedProperties } from "../../store/slices/propertySlice";
import { fetchNotifications } from "../../store/slices/notificationSlice";
import { sanitizeS3Url } from "../../utils/s3ImageUrl";

const SkeletonBlock = ({ style }) => (
  <View style={[{ backgroundColor: "#E5E7EB", overflow: "hidden" }, style]} />
);


const marketingBanners = [
  require("../../assets/images/banner2.png"),
  require("../../assets/images/banner1.jpeg"),
  require("../../assets/images/banner3.jpeg"),
];
const brokerFooterImage = require("../../assets/images/broker-footer.png");
const loopingMarketingBanners = [...marketingBanners, marketingBanners[0]];

const EMPTY_PROPERTIES = [];
const buyFilter = "Customer Requirement";

const formatIndianEarningAmount = (amount) => {
  const numericAmount = Number(amount);

  if (amount === null || amount === undefined || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    return "₹0";
  }

  if (numericAmount >= 10000000) {
    const cr = (numericAmount / 10000000).toFixed(2).replace(/\.00$/, "").replace(/(\.[1-9])0$/, "$1");
    return `₹${cr} Cr`;
  }

  if (numericAmount >= 100000) {
    const lakh = (numericAmount / 100000).toFixed(2).replace(/\.00$/, "").replace(/(\.[1-9])0$/, "$1");
    return `₹${lakh} Lakh`;
  }

  if (numericAmount >= 1000) {
    const k = (numericAmount / 1000).toFixed(1).replace(/\.0$/, "");
    return `₹${k} K`;
  }

  return `₹${numericAmount.toLocaleString("en-IN")}`;
};

const propertyCategories = [
  {
    id: "residential",
    label: "Residential",
    image: require("../../assets/icons/property-types/House2.png"),
    cloudImage: require("../../assets/icons/property-types/Clouds.png"),
    subTypes: [
      { id: "plot", label: "Plot", image: require("../../assets/icons/property-types/plot.png") },
      { id: "villa", label: "Villa", image: require("../../assets/icons/property-types/villa.png") },
      { id: "apartment", label: "Apartment", image: require("../../assets/icons/property-types/apartment.png") },
      { id: "rowhouse", label: "Rowhouse", image: require("../../assets/icons/property-types/rowhouse.png") },
    ]
  },
  {
    id: "commercial",
    label: "Commercial",
    image: require("../../assets/icons/property-types/commercial.png"),
    subTypes: [
      { id: "shop", label: "Shop", image: require("../../assets/icons/property-types/Shop.png") },
      { id: "showroom", label: "Showroom", image: require("../../assets/icons/property-types/showroom.png") },
      { id: "office", label: "Office", image: require("../../assets/icons/property-types/office.png") },
    ]
  }
];

export default function Home() {
  const { width } = useWindowDimensions();
  const [selectedCategory, setSelectedCategory] = useState("residential");
  const [selectedPropertyType, setSelectedPropertyType] = useState(null);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeBanner, setActiveBanner] = useState(0);
  const bannerScrollRef = useRef(null);
  const bannerIndexRef = useRef(0);

  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const footerOverlap = Platform.OS === "android" ? TAB_CORNER_RADIUS : 0;
  const footerBottomMargin = Platform.OS === "ios" ? 56 : TAB_CONTENT_HEIGHT + insets.bottom - footerOverlap;
  const unwatchedCount = useSelector(state => state.notifications?.list?.filter(n => !n.watched && !n.is_read).length || 0);
  const brokerStats = useSelector(state => state.broker?.stats);
  const brokerLoading = useSelector(state => state.broker?.loading);
  const user = useSelector(state => state.auth?.user);
  const authLoading = useSelector(state => state.auth?.loading);
  const kyc = useSelector(state => state.auth?.kyc);
  const shortlistedProperties = useSelector(state => state.property?.shortlistedProperties) ?? EMPTY_PROPERTIES;
  const shortlistedLoading = useSelector(state => state.property?.shortlistedLoading || false);

  const loadHomeData = useCallback(async (forceProfileRefresh = false) => {
    const PROFILE_REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000;
    const lastProfileFetch = await AsyncStorage.getItem("home.profile.lastFetch");
    const profileRefreshDue = forceProfileRefresh
      || !user
      || !lastProfileFetch
      || Date.now() - Number(lastProfileFetch) >= PROFILE_REFRESH_INTERVAL_MS;

    const requests = [
      dispatch(fetchBrokerStats()),
      dispatch(fetchMyProjects()),
      dispatch(fetchNotifications()),
    ];

    if (profileRefreshDue) {
      requests.push(dispatch(fetchUserProfile()));
    }

    await Promise.allSettled(requests);
    if (profileRefreshDue) {
      await AsyncStorage.setItem("home.profile.lastFetch", String(Date.now()));
    }
  }, [dispatch, user]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadHomeData(true);
    } finally {
      setRefreshing(false);
    }
  }, [loadHomeData]);

  useFocusEffect(
    useCallback(() => {
      loadHomeData();
    }, [loadHomeData])
  );

  const stats = [
    { label: "Total Clients", count: brokerStats?.total_clients },
    { label: "Total Deals", count: brokerStats?.total_deals },
    { label: "Total Site Visits", count: brokerStats?.total_site_visits },
    { label: "Pending Deals", count: brokerStats?.pending_deals },
  ];

  const currentSubTypes = useMemo(() => {
    if (!selectedCategory) return [];
    const category = propertyCategories.find(c => c.id === selectedCategory);
    return category?.subTypes || [];
  }, [selectedCategory]);

  const shortlistedCount = useMemo(() => {
    return shortlistedProperties.length;
  }, [shortlistedProperties]);

  const branchEarningSummary = useMemo(() => {
    const summary = brokerStats?.branch_channel_partner_earning_summary || brokerStats?.branchEarningSummary || {};
    const channelPartnerCount =
      summary.channel_partner_count ??
      summary.channelPartnerCount ??
      brokerStats?.branch_channel_partner_count ??
      brokerStats?.branchChannelPartnerCount ??
      brokerStats?.channel_partner_count ??
      null;
    const monthlyEarningLabel =
      summary.max_monthly_earning_label ??
      summary.maxMonthlyEarningLabel ??
      brokerStats?.branch_max_monthly_earning_label ??
      brokerStats?.branchMaxMonthlyEarningLabel ??
      formatIndianEarningAmount(
        summary.max_monthly_earning ??
        summary.maxMonthlyEarning ??
        brokerStats?.branch_max_monthly_earning ??
        brokerStats?.branchMaxMonthlyEarning
      );
    const branchName =
      summary.branch_name ??
      summary.branchName ??
      brokerStats?.branch_name ??
      brokerStats?.branchName ??
      null;

    return {
      channelPartnerCount: channelPartnerCount ?? null,
      monthlyEarningLabel: monthlyEarningLabel || null,
      branchName: branchName || null,
    };
  }, [brokerStats]);

  const handleFilterPress = useCallback((filter) => {
    if (filter === "Customer Requirement") {
      router.push("/(screens)/customer-requirement");
    }
  }, []);

  const handleCategoryPress = useCallback((categoryId) => {
    setSelectedCategory(prev => prev === categoryId ? null : categoryId);
    setSelectedPropertyType(null);
  }, []);

  const handlePropertyTypePress = useCallback((typeId) => {
    setSelectedPropertyType(typeId);

    if (selectedCategory && typeId) {
      dispatch(fetchShortlistedProperties({
        category: selectedCategory,
        property_type: typeId
      }));
    }

    router.push({ pathname: "/(screens)/property-type", params: { typeId, category: selectedCategory } });
  }, [selectedCategory, dispatch]);

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  };

  const displayName = useMemo(
    () => [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.full_name || user?.name || "",
    [user?.first_name, user?.last_name, user?.full_name, user?.name]
  );
  const displayDate = useMemo(
    () => (user?.created_at ? formatDate(user.created_at) : ""),
    [user?.created_at]
  );

  const getValidImageUrl = (...candidates) => {
    for (const url of candidates) {
      if (typeof url === "string" && (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:image"))) {
        return sanitizeS3Url(url);
      }
    }
    return null;
  };

  const avatarUrl = useMemo(
    () => getValidImageUrl(user?.profilePictureUrl, kyc?.profile_photo_url, user?.avatar_url),
    [user?.profilePictureUrl, kyc?.profile_photo_url, user?.avatar_url]
  );

  useEffect(() => {
    bannerScrollRef.current?.scrollTo({ x: bannerIndexRef.current * width, animated: false });
    const interval = setInterval(() => {
      const nextIndex = bannerIndexRef.current + 1;
      bannerIndexRef.current = nextIndex;
      bannerScrollRef.current?.scrollTo({ x: nextIndex * width, animated: true });
    }, 5000);

    return () => clearInterval(interval);
  }, [width]);

  const handleBannerMomentumEnd = useCallback((event) => {
    const pageIndex = Math.round(event.nativeEvent.contentOffset.x / width);

    if (pageIndex === marketingBanners.length) {
      setActiveBanner(0);
      bannerIndexRef.current = 0;
      requestAnimationFrame(() => {
        bannerScrollRef.current?.scrollTo({ x: 0, animated: false });
      });
      return;
    }

    bannerIndexRef.current = pageIndex;
    setActiveBanner(pageIndex);
  }, [width]);

  return (
    <View className="flex-1 bg-white">
      <ExpoStatusBar style="light" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 0 }}
        alwaysBounceVertical={true}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#4D45ED", "#362ddc"]}
            tintColor="#ffffff"
            progressViewOffset={Platform.OS === "android" ? insets.top + 10 : 0}
          />
        }
        className="bg-white"
      >

        {/* 🔵 COHESIVE NATIVE BLUE DECK BLOCK (Houses top profile element layers perfectly) */}
        <View style={{ backgroundColor: '#362ddc', position: 'relative', zIndex: 1 }}>

          {/* User Profile Info Layer */}
          <View
            style={{ paddingTop: insets.top + 14 }}
            className="px-6 pb-6"
          >
            <View className="flex-row justify-between items-center">
              <View className="flex-1 flex-row items-center gap-3 mr-2">
                <View
                  style={{ width: 56, height: 56, borderRadius: 28 }}
                  className="bg-white overflow-hidden items-center justify-center border border-white/20 shadow-sm"
                >
                  {!user || authLoading ? (
                    <SkeletonBlock style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(255,255,255,0.28)" }} />
                  ) : avatarUrl && failedAvatarUrl !== avatarUrl ? (
                    <ExpoImage
                      source={{ uri: avatarUrl }}
                      style={{ width: 56, height: 56, borderRadius: 28 }}
                      contentFit="cover"
                      cachePolicy="disk"
                      transition={0}
                      onError={() => setFailedAvatarUrl(avatarUrl)}
                    />
                  ) : (
                    <Text className="text-[#362ddc] text-[22px] font-lato-black">
                      {displayName.charAt(0).toUpperCase()}
                    </Text>
                  )}
                </View>
                <View className="flex-1">
                  {!user || authLoading ? (
                    <>
                      <SkeletonBlock style={{ width: "90%", height: 18, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.28)" }} />
                      <SkeletonBlock style={{ width: "70%", height: 10, borderRadius: 4, marginTop: 8, backgroundColor: "rgba(255,255,255,0.22)" }} />
                    </>
                  ) : (
                    <>
                      <View className="flex-row items-center gap-1">
                        <Text numberOfLines={2} className="shrink text-white text-lg font-lato-bold">{displayName}</Text>
                        <MaterialCommunityIcons name="check-circle" size={16} color="#3AFF08" />
                      </View>
                      {!!displayDate && <Text className="text-xs text-white/70 mt-0.5">{displayDate}</Text>}
                    </>
                  )}
                </View>
              </View>

              <View className="flex-row items-center gap-3">
                <Pressable accessibilityLabel="Wallet" hitSlop={6} className="p-1" onPress={() => router.push("/(screens)/wallet")}>
                  <Ionicons name="wallet" size={24} color="white" />
                </Pressable>
                <Pressable accessibilityLabel="Notifications" hitSlop={6} className="p-1 relative" onPress={() => router.push("/(screens)/notifications")}>
                  <Ionicons name="notifications" size={24} color="white" />
                  {unwatchedCount > 0 ? (
                    <View className="absolute top-0 right-0 bg-[#FF3B30] min-w-[14px] h-[14px] rounded-full items-center justify-center border border-white">
                      <Text className="text-white text-[8px] font-manrope-bold">{unwatchedCount}</Text>
                    </View>
                  ) : null}
                </Pressable>
              </View>
            </View>
          </View>

          {/* Floating broker statistics */}
          <View
            className="bg-white rounded-[24px] p-[12px] mx-[16px] shadow-xl shadow-black/10"
            style={{
              marginBottom: -40,
              zIndex: 10,
              elevation: 8
            }}
          >
            <View className="flex-row justify-between gap-2.5">
              {brokerLoading || !brokerStats ? stats.map((_, i) => (
                <View key={i} className="flex-1 bg-[#F4F7FF] rounded-xl py-3.5 items-center justify-center border border-[#EDF2F7]" style={{ height: 58 }}>
                  <SkeletonBlock style={{ width: 32, height: 16, borderRadius: 4, marginBottom: 6 }} />
                  <SkeletonBlock style={{ width: 48, height: 8, borderRadius: 4 }} />
                </View>
              )) : stats.map((s, i) => (
                <View key={i} className="flex-1 bg-[#F4F7FF] rounded-xl py-3.5 items-center justify-center border border-[#EDF2F7]">
                  <Text className="text-base text-[#1A1A1A] font-manrope-bold">{s.count}</Text>
                  <Text className="text-[9px] mt-0.5 text-gray-500 text-center font-manrope-semibold">{s.label}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={{ backgroundColor: '#3d34e5ff', paddingTop: 40, paddingBottom: 14, position: 'relative' }}>
          <View style={{ position: 'relative' }}>
            <ScrollView
              ref={bannerScrollRef}
              horizontal
              pagingEnabled
              bounces={false}
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={handleBannerMomentumEnd}
              scrollEventThrottle={16}
            >
              {loopingMarketingBanners.map((banner, index) => (
                <Image
                  key={`marketing-banner-${index}`}
                  source={banner}
                  style={{ width, height: 160 }}
                  resizeMode="cover"
                />
              ))}
            </ScrollView>
            <View
              pointerEvents="none"
              style={{ position: 'absolute', bottom: 12, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 }}
            >
              {marketingBanners.map((_, index) => (
                <View
                  key={`banner-indicator-${index}`}
                  style={{
                    width: activeBanner === index ? 18 : 6,
                    height: 6,
                    borderRadius: 999,
                    backgroundColor: activeBanner === index ? '#FFFFFF' : 'rgba(255,255,255,0.5)',
                  }}
                />
              ))}
            </View>
          </View>
        </View>

        {/* 🏛️ CLEAN LOWER MAIN WHITE CONTENT SECTION */}
        <View
          style={{
            paddingTop: 18,
            backgroundColor: '#ffffff',
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            marginTop: -18,
            zIndex: 100,
          }}
          className="px-4"
        >
          {/* Action Button Switch row */}
          {/* Action Switch Tabs row */}
          <View className="flex-row gap-3 mb-6">
            <Pressable
              onPress={() => handleFilterPress("SELL")}
              style={{ flexShrink: 0, minWidth: "36%" }}
              className="min-h-12 bg-[#4A43EC] rounded-full flex-row justify-center items-center px-5 shadow-sm"
            >
              <MaterialCommunityIcons
                name="sale"
                size={18}
                color="#FFFFFF"
              />
              <Text maxFontSizeMultiplier={1.3} className="shrink text-secondary text-white font-lato-bold ml-2" numberOfLines={1}>
                Resale
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleFilterPress(buyFilter)}
              style={{ flex: 1 }}
              className="min-h-12 bg-white rounded-full flex-row justify-center items-center border border-[#E5E7EB] shadow-xs px-3"
            >
              <Text maxFontSizeMultiplier={1.3} className="shrink text-center text-nav text-gray-700 font-lato-bold">
                Customer Requirement
              </Text>
            </Pressable>
          </View>

          {/* Branch channel partner earning summary banner layout */}
          <View className="mb-6 items-center">
            {/* Top decorative layer */}
            <View
              style={{
                height: 8.5,
                width: '82%',
                backgroundColor: '#E1E0FF',
                borderTopLeftRadius: 12,
                borderTopRightRadius: 12,
              }}
            />
            {/* Middle decorative layer */}
            <View
              style={{
                height: 8.5,
                width: '92%',
                backgroundColor: '#ADAAFF',
                borderTopLeftRadius: 14,
                borderTopRightRadius: 14,
              }}
            />
            {/* Main Card */}
            <View className="w-full overflow-hidden rounded-[20px] bg-white border border-[#E5E7EB] shadow-xs">
              <View className="flex-row items-center py-5 px-4 gap-3">
                <Image
                  source={require("../../assets/images/wallet.png")}
                  style={{ width: 44, height: 44 }}
                  resizeMode="contain"
                />
                <View className="flex-1">
                  <Text className="text-body font-lato-bold text-[#1F2937]">
                    {branchEarningSummary.channelPartnerCount} Channel Partner{Number(branchEarningSummary.channelPartnerCount) === 1 ? "" : "s"} earn upto{" "}
                    <Text className="text-[#11B980] font-lato-black">{branchEarningSummary.monthlyEarningLabel}</Text>
                  </Text>
                  <Text className="mt-0.5 text-fine font-lato-semibold text-gray-400">
                    {branchEarningSummary.branchName ? `In ${branchEarningSummary.branchName}` : "In Your Area"}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Property Type Grid Section Container */}
          <View className="mb-2">
            <View className="mb-4">
              <Text className="text-body text-gray-800 font-lato-bold tracking-wider uppercase">Property Type</Text>
            </View>

            <PropertyTypeGrid items={propertyCategories} variant="category" style={{ marginBottom: 16 }}>
              {(category, tileWidth) => {
                const isSelected = selectedCategory === category.id;
                return (
                  <Pressable
                    key={category.id}
                    onPress={() => handleCategoryPress(category.id)}
                    style={{ width: tileWidth, minHeight: 105, paddingBottom: 68, overflow: 'hidden' }}
                    className={`border-2 rounded-2xl px-3 pt-3 relative shadow-xs ${
                      isSelected
                        ? 'bg-[#F5F3FF] border-[#7C3AED]'
                        : 'bg-white border-[#E5E7EB]'
                    }`}
                  >
                    <Text {...compactLabel}
                      className={`text-button font-lato-bold ${isSelected ? 'text-[#7C3AED]' : 'text-[#1F2937]'}`}
                      style={{ marginRight: category.cloudImage ? 30 : 0 }}
                    >
                      {category.label}
                    </Text>

                    {category.cloudImage && (
                      <Image
                        source={category.cloudImage}
                        style={{ position: 'absolute', top: 8, right: 8, width: 30, height: 18 }}
                        resizeMode="contain"
                      />
                    )}

                    <Image
                      source={category.image}
                      style={{
                        position: 'absolute',
                        bottom: -8,
                        right: -4,
                        width: category.id === 'residential' ? 105 : 98,
                        height: category.id === 'residential' ? 72 : 78,
                      }}
                      resizeMode="contain"
                    />
                  </Pressable>
                );
              }}
            </PropertyTypeGrid>

            {/* Nested Sub-categories grid rendering */}
            {selectedCategory && currentSubTypes.length > 0 && (
              <PropertyTypeGrid items={currentSubTypes} style={{ marginTop: 8, marginBottom: 12 }}>
                {(subType, tileWidth) => {
                  const isSelected = selectedPropertyType === subType.id;
                  return (
                    <Pressable
                      key={subType.id}
                      onPress={() => handlePropertyTypePress(subType.id)}
                      style={{
                        width: tileWidth,
                        minHeight: 85,
                        paddingBottom: 46,
                        overflow: 'hidden',
                        position: 'relative'
                      }}
                      className={`border-2 rounded-2xl px-1 pt-2 shadow-xs ${
                        isSelected ? 'bg-[#F5F3FF] border-[#7C3AED]' : 'bg-white border-[#E5E7EB]'
                      }`}
                    >
                      <Text {...compactLabel}
                        className={`text-fine font-lato-bold ${isSelected ? 'text-[#7C3AED]' : 'text-[#1F2937]'}`}
                        style={{ width: "100%" }}
                      >
                        {subType.label}
                      </Text>

                      <Image
                        source={subType.image}
                        style={{
                          position: 'absolute',
                          bottom: -6,
                          right: -2,
                          width: "75%", maxWidth: 50,
                          height: 50,
                        }}
                        resizeMode="contain"
                      />

                      {isSelected && shortlistedCount > 0 && (
                        <View style={{ position: 'absolute', bottom: 4, left: 4 }} className="bg-[#7C3AED] px-1.5 py-0.5 rounded-full">
                          <Text className="text-white text-[8px] font-lato-bold">{shortlistedCount}</Text>
                        </View>
                      )}

                      {isSelected && shortlistedLoading && (
                        <View style={{ position: 'absolute', bottom: 4, left: 4 }}><Text className="text-[#7C3AED] text-[8px] font-lato-regular">...</Text></View>
                      )}
                    </Pressable>
                  );
                }}
              </PropertyTypeGrid>
            )}
          </View>
        </View>

        <View
          style={{
            width,
            height: Math.round(width * 0.86) + footerOverlap,
            marginTop: 110,
            marginBottom: footerBottomMargin,
            overflow: "hidden",
            backgroundColor: "#FFFFFF",
          }}
        >
          <Image
            source={brokerFooterImage}
            style={{
              width,
              height: Math.round(width * (4574 / 4096)),
              marginTop: -Math.round(width * 0.06),
            }}
            resizeMode="cover"
          />
        </View>

      </ScrollView>
    </View>
  );
}

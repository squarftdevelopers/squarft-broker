import PropertyTypeGrid from "../../components/property/PropertyTypeGrid";
import FormInput from "../../components/FormInput";
import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import {
    View,
    Text,
    ScrollView,
    Pressable,
    Image,
    StatusBar,
    ActivityIndicator,
    Modal,
    useWindowDimensions,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSelector, useDispatch } from "react-redux";
import { useRouter, useLocalSearchParams, Stack } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { propertyTypes } from "../../data/listingData";
import { upcomingProjectsData } from "../../data/properties";
import BudgetRangePicker, {
    BUDGET_MIN,
    BUDGET_MAX,
} from "../../components/BudgetRangePicker";
import PropertyCard from "../../components/property/PropertyCard";
import CategoryTile from "../../components/property/CategoryTile";
import PropertyDetailSheet from "../../components/property/PropertyDetailSheet";
import { fetchShortlistedProperties } from "../../store/slices/propertySlice";
import { fetchPropertyDetails, fetchProjectDetails } from "../../store/slices/myAddedSlice";

export default function PropertyType() {
    const { typeId, category } = useLocalSearchParams();
    const dispatch = useDispatch();
    const insets = useSafeAreaInsets();
    const { width: windowWidth, height: windowHeight } = useWindowDimensions();
    const [view, setView] = useState(typeId ? "list" : "types");
    const [selectedTypeId, setSelectedTypeId] = useState(typeId || null);
    const [searchQuery, setSearchQuery] = useState("");
    const [filterModalVisible, setFilterModalVisible] = useState(false);
    const filterSheetHeight = Math.min(windowHeight - insets.top, windowHeight * 0.85, 560 + insets.bottom);

    // Real state selectors
    const properties = useSelector(state => state.property.shortlistedProperties || []);
    const loading = useSelector(state => state.property.shortlistedLoading || false);
    const unwatchedCount = useSelector(state => {
        const list = state.notifications?.list;
        if (!list) return 0;
        let count = 0;
        for (let i = 0; i < list.length; i++) {
            if (!list[i].watched && !list[i].is_read) count++;
        }
        return count;
    });
    const router = useRouter();

    // Local frontend filter states wrapped inside an unified layout boundaries track object
    const [priceRange, setPriceRange] = useState({ min: BUDGET_MIN, max: BUDGET_MAX });
    const [tempPriceRange, setTempPriceRange] = useState({ min: BUDGET_MIN, max: BUDGET_MAX });
    const [budgetDragging, setBudgetDragging] = useState(false);

    // Fetch initial list data payload
    useEffect(() => {
        const activeCategory = category || "residential";
        if (selectedTypeId && view === "list") {
            dispatch(fetchShortlistedProperties({
                category: activeCategory,
                property_type: selectedTypeId
            }));
        }
    }, [selectedTypeId, view, category, dispatch]);

    useEffect(() => {
        if (typeId) {
            setSelectedTypeId(typeId);
            setView("list");
        }
    }, [typeId]);

    const handleOpenFilter = useCallback(() => {
        setFilterModalVisible(true);
    }, []);

    const handleCloseFilter = useCallback(() => {
        setBudgetDragging(false);
        setFilterModalVisible(false);
    }, []);

    const handleApplyFilters = useCallback(() => {
        setPriceRange(tempPriceRange);
        handleCloseFilter();
    }, [tempPriceRange, handleCloseFilter]);

    const handleResetFilters = useCallback(() => {
        setTempPriceRange({ min: BUDGET_MIN, max: BUDGET_MAX });
    }, []);

    const handleTypePress = useCallback((id) => {
        setSelectedTypeId(id);
        setView("list");
    }, []);

    const handleNotifications = useCallback(() => {
        router.push("/(screens)/notifications");
    }, [router]);

    const handleBack = useCallback(() => {
        if (typeId) {
            router.back();
        } else {
            setView("types");
            setSearchQuery("");
            setPriceRange({ min: BUDGET_MIN, max: BUDGET_MAX });
        }
    }, [typeId, router]);

    const handlePropertyPress = useCallback((item) => {
        if (!item?.id) return;

        const requestId = detailRequestRef.current + 1;
        detailRequestRef.current = requestId;
        const isProperty = item?.item_type === 'property';
        const fetchAction = isProperty ? fetchPropertyDetails : fetchProjectDetails;

        setSelectedProperty(item);
        setPropertySheetVisible(true);
        setPropertyDetailLoading(true);
        setPropertyDetailError(null);

        dispatch(fetchAction(item.id))
            .unwrap()
            .then((details) => {
                if (detailRequestRef.current !== requestId) return;
                setSelectedProperty({
                    ...item,
                    ...details,
                    item_type: details?.item_type || item.item_type,
                });
            })
            .catch((error) => {
                if (detailRequestRef.current !== requestId) return;
                const message = typeof error === 'string' ? error : error?.message || 'Failed to load property details';
                setPropertyDetailError(message);
            })
            .finally(() => {
                if (detailRequestRef.current === requestId) {
                    setPropertyDetailLoading(false);
                }
            });
    }, [dispatch]);

    const handleClosePropertySheet = useCallback(() => {
        detailRequestRef.current += 1;
        setPropertySheetVisible(false);
        setPropertyDetailLoading(false);
        setPropertyDetailError(null);
    }, []);

    const [selectedProperty, setSelectedProperty] = useState(null);
    const [propertySheetVisible, setPropertySheetVisible] = useState(false);
    const [propertyDetailLoading, setPropertyDetailLoading] = useState(false);
    const [propertyDetailError, setPropertyDetailError] = useState(null);
    const detailRequestRef = useRef(0);

    const currentTypeLabel = useMemo(() => {
        const predefined = propertyTypes.find(t => t.id === selectedTypeId);
        if (predefined) return predefined.label;
        if (!selectedTypeId) return 'Listing';
        return selectedTypeId.replace(/(\d+)([a-z]+)/i, '$1 $2').charAt(0).toUpperCase() + selectedTypeId.slice(1).replace(/(\d+)([a-z]+)/i, '$1 $2');
    }, [selectedTypeId]);

    // Local Native Frontend Filter Pipeline
    const filteredProperties = useMemo(() => {
        if (!properties || properties.length === 0) return [];

        return properties.filter(p => {
            const matchSearch = searchQuery ?
                (p.title?.toLowerCase().includes(searchQuery.toLowerCase()) || false) : true;

            const itemPrice = p.base_price || p.min_price || p.price_from || p.max_price || p.price_to || 0;

            // ✅ FIXED: Evaluates item values natively by wrapping bounds checking comprehensively inside both limits
            const matchPrice = itemPrice >= priceRange.min && itemPrice <= priceRange.max;

            return matchSearch && matchPrice;
        });
    }, [properties, searchQuery, priceRange]);

    if (view === "list") {
        return (
            <View className="flex-1 bg-white">
                <Stack.Screen options={{ headerShown: false, gestureEnabled: !budgetDragging }} />
                <StatusBar barStyle="dark-content" />

                <View className="flex-row items-center justify-between px-5 pb-3 mt-2" style={{ paddingTop: insets.top + 8 }}>
                    <Pressable onPress={handleBack} className="p-1">
                        <Ionicons name="arrow-back" size={22} color="black" />
                    </Pressable>
                    <Text className="shrink text-body-lg text-black font-lato-bold">{currentTypeLabel}</Text>
                    <Pressable
                        className="p-1 relative"
                        onPress={handleNotifications}
                    >
                        <Ionicons name="notifications" size={22} color="black" />
                        {unwatchedCount > 0 ? (
                            <View className="absolute top-0 right-0 bg-[#FF3B30] min-w-[14px] h-[14px] rounded-full items-center justify-center border border-white">
                                <Text className="text-white text-[8px] font-manrope-bold">{unwatchedCount}</Text>
                            </View>
                        ) : null}
                    </Pressable>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
                    <View className="flex-row px-5 mt-3 gap-2.5">
                        <View className="flex-1 flex-row items-center bg-[#EBF1FF] rounded-xl px-3.5 min-h-[44px]">
                            <Ionicons name="search" size={18} color="#9CA3AF" />
                            <FormInput
                                className="flex-1 text-secondary text-black ml-2 font-lato-regular"
                                placeholder="Search"
                                placeholderTextColor="#9CA3AF"
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                            />
                        </View>
                        <Pressable onPress={handleOpenFilter} className="w-[44px] h-[44px] bg-[#EBF1FF] rounded-xl items-center justify-center">
                            <MaterialCommunityIcons name="filter-variant" size={22} color="#4A43EC" />
                        </Pressable>
                    </View>

                    <View className="flex-row items-center justify-between px-5 mt-8 mb-4">
                        <Text className="shrink text-sm text-black font-lato-bold">Listing Property ({filteredProperties.length})</Text>
                    </View>

                    {loading ? (
                        <View className="items-center justify-center py-20">
                            <ActivityIndicator size="large" color="#4A43EC" />
                            <Text className="text-gray-500 mt-4 font-lato-regular">Loading properties...</Text>
                        </View>
                    ) : (
                        <View className="px-2.5">
                          <PropertyTypeGrid items={filteredProperties} variant="listing">
                            {(item, tileWidth) => (
                                <PropertyCard width={tileWidth} key={item.id} item={item} propertyTypeLabel={currentTypeLabel} onPress={handlePropertyPress} />
                            )}
                          </PropertyTypeGrid>
                            {filteredProperties.length === 0 && (
                                <View className="w-full items-center mt-20 px-8">
                                    <Text className="text-gray-400 font-lato-medium text-center text-xs">
                                        No properties found matching criteria parameters
                                    </Text>
                                </View>
                            )}
                        </View>
                    )}
                </ScrollView>

                <Modal
                    visible={filterModalVisible}
                    transparent
                    animationType="fade"
                    onRequestClose={handleCloseFilter}
                    statusBarTranslucent
                >
                    <Pressable
                        style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.48)', justifyContent: 'flex-end' }}
                        onPress={handleCloseFilter}
                    >
                        <Pressable
                            onPress={() => {}}
                            style={{
                                width: '100%',
                                height: filterSheetHeight,
                                backgroundColor: '#FFFFFF',
                                borderTopLeftRadius: 24,
                                borderTopRightRadius: 24,
                                overflow: 'hidden',
                            }}
                        >
                            <View style={{ height: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: '#EEF0F4' }}>
                                <Text style={{ flexShrink: 1, fontSize: 18, fontWeight: '700', color: '#111827' }}>Filter</Text>
                                <Pressable
                                    onPress={handleCloseFilter}
                                    hitSlop={12}
                                    accessibilityRole="button"
                                    accessibilityLabel="Close filters"
                                    style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' }}
                                >
                                    <Ionicons name="close" size={20} color="#111827" />
                                </Pressable>
                            </View>

                            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                                    <Text style={{ flexShrink: 1, fontSize: 16, fontWeight: '700', color: '#111827' }}>Price Range</Text>
                                    <Pressable onPress={handleResetFilters} hitSlop={8}>
                                        <Text style={{ fontSize: 13, fontWeight: '700', color: '#4A43EC' }}>Clear All</Text>
                                    </Pressable>
                                </View>

                                <BudgetRangePicker
                                    values={[tempPriceRange.min, tempPriceRange.max]}
                                    onChange={([min, max]) => setTempPriceRange({ min, max })}
                                    onDragStart={() => setBudgetDragging(true)}
                                    onDragEnd={() => setBudgetDragging(false)}
                                />
                            </ScrollView>

                            <View style={{ paddingHorizontal: 16, paddingTop: 9, paddingBottom: Math.max(insets.bottom, 12), flexDirection: 'row', gap: 10, borderTopWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' }}>
                                <Pressable
                                    onPress={handleCloseFilter}
                                    style={{ flex: 1, minHeight: 48, borderRadius: 10, borderWidth: 1.5, borderColor: '#4A43EC', alignItems: 'center', justifyContent: 'center' }}
                                >
                                    <Text style={{ color: '#4A43EC', fontWeight: '700' }}>Back</Text>
                                </Pressable>
                                <Pressable
                                    onPress={handleApplyFilters}
                                    style={{ flex: 1, minHeight: 48, borderRadius: 10, backgroundColor: '#4A43EC', alignItems: 'center', justifyContent: 'center' }}
                                >
                                    <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Apply</Text>
                                </Pressable>
                            </View>
                        </Pressable>
                    </Pressable>
                </Modal>

                <PropertyDetailSheet
                    visible={propertySheetVisible}
                    item={selectedProperty}
                    loading={propertyDetailLoading}
                    error={propertyDetailError}
                    onClose={handleClosePropertySheet}
                />
            </View>
        );
    }

    return (
        <View className="flex-1 bg-white">
            <StatusBar barStyle="dark-content" />

            <View
                className="flex-row items-center justify-between px-5 pb-3 mt-2"
                style={{ paddingTop: insets.top + 8 }}
            >
                <Pressable onPress={() => router.back()} className="p-1">
                    <Ionicons name="arrow-back" size={22} color="black" />
                </Pressable>
                <Text className="shrink text-body-lg text-black font-lato-bold">Property type</Text>
                <Pressable
                    className="p-1 relative"
                    onPress={handleNotifications}
                >
                    <Ionicons name="notifications" size={22} color="black" />
                    {unwatchedCount > 0 ? (
                        <View className="absolute top-0 right-0 bg-[#FF3B30] min-w-[14px] h-[14px] rounded-full items-center justify-center border border-white">
                            <Text className="text-white text-[8px] font-manrope-bold">{unwatchedCount}</Text>
                        </View>
                    ) : null}
                </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
                <View className="flex-row px-5 mt-3 gap-2.5">
                    <View className="flex-1 flex-row items-center bg-[#EBF1FF] rounded-xl px-3.5 min-h-[44px]">
                        <Ionicons name="search" size={18} color="#9CA3AF" />
                        <FormInput
                            className="flex-1 text-secondary text-black ml-2 font-lato-regular"
                            placeholder="Search"
                            placeholderTextColor="#9CA3AF"
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                        />
                    </View>
                </View>

                <View className="px-5 mt-8 mb-4">
                    <Text className="text-body-md text-black font-lato-bold tracking-wider">PROPERTY TYPES</Text>
                </View>

                <PropertyTypeGrid items={propertyTypes} variant="configuration" style={{ marginHorizontal: 20, marginBottom: 30 }}>
                    {(item, tileWidth) => (
                        <CategoryTile width={tileWidth} key={item.id} item={item} onPress={handleTypePress} />
                    )}
                </PropertyTypeGrid>

                <View className="px-5 mb-4">
                    <Text className="text-body-md text-black font-lato-bold tracking-wider">UPCOMING PROJECTS</Text>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 20, paddingRight: 10 }}>
                    {upcomingProjectsData.map((project) => (
                        <View key={project.id} style={{ width: Math.min(290, windowWidth - 40), minHeight: 130 }} className="flex-row bg-[#F4F7FF] rounded-lg overflow-hidden mr-[15px]">
                            <View style={{ width: "35%" }}>
                                <Image source={project.image} style={{ width: "100%", height: "100%", position: "absolute" }} resizeMode="cover" />
                            </View>
                            <View className="flex-1 p-2.5 justify-center border-2 border-[#4A43EC] border-l-0 rounded-r-lg">
                                <Text className="text-body-md text-black font-lato-bold mb-0.5" numberOfLines={1}>
                                    {project.title}
                                </Text>
                                <Text className="text-caption text-gray-400 font-lato-regular mb-3">
                                    {project.developer}
                                </Text>
                                <Text className="text-caption text-gray-500 font-lato-regular mb-3">
                                    {project.description}
                                </Text>
                                <Text className="text-body-md text-black font-lato-bold">
                                    {project.price}
                                </Text>
                            </View>
                        </View>
                    ))}
                </ScrollView>
            </ScrollView>
        </View>
    );
}

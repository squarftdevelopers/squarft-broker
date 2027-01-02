import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  View,
} from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLayout } from "../../utils/useLayout";
import { useDispatch, useSelector } from "react-redux";
import { fetchPropertyDetails } from "../../store/slices/myAddedSlice";
import DynamicPropertyImage from "../../components/property/DynamicPropertyImage";
import ImageLightbox from "../../components/ImageLightbox";
import { firstValue, formatReraStatus, formatTextValue } from "../../utils/propertyHelpers";

const TABS = [
  { id: "details", label: "Property Details" },
  { id: "visits", label: "View Site Visits" },
  { id: "deals", label: "View Deals" },
];

const DEAL_STAGES = [
  "Deal Created",
  "Meetings & Notes",
  "Token Amount",
  "Payment Schedule",
  "Payment History",
  "Documents",
  "Timeline",
];

const cleanValue = (value) => {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    const items = value.map(cleanValue).filter(Boolean);
    return items.length ? items.join(", ") : null;
  }
  if (typeof value === "object") return null;
  const cleaned = String(value)
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part && !/^(tbd|n\/a|na|null|undefined)$/i.test(part))
    .join(", ");
  return cleaned || null;
};

const formatCurrency = (value) => {
  const cleaned = String(value ?? "").replace(/[^\d.]/g, "");
  const amount = Number(cleaned);
  return Number.isFinite(amount) && amount > 0
    ? `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
    : null;
};

const formatDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

const getStatusStyle = (status) => {
  const value = String(status || "").toLowerCase();
  if (["completed", "closed", "paid", "approved"].includes(value)) {
    return { backgroundColor: "#ECFDF3", color: "#15803D" };
  }
  if (["cancelled", "rejected", "lost", "dropped"].includes(value)) {
    return { backgroundColor: "#FEF2F2", color: "#B42318" };
  }
  if (["confirmed", "active", "published"].includes(value)) {
    return { backgroundColor: "#EEF2FF", color: "#4A43EC" };
  }
  return { backgroundColor: "#FFF7ED", color: "#C2410C" };
};

function DetailRow({ label, value }) {
  const displayValue = cleanValue(value);
  if (!displayValue) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: "#F1F2F6" }}>
      <Text style={{ width: "38%", paddingRight: 8, color: "#7B8290", fontSize: 12, fontWeight: "600" }}>{label}</Text>
      <Text style={{ flex: 1, color: "#172033", fontSize: 13, lineHeight: 19 }}>{displayValue}</Text>
    </View>
  );
}

function Section({ title, children }) {
  return (
    <View style={{ backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#ECEEF4", borderRadius: 18, paddingHorizontal: 15, paddingVertical: 14, marginBottom: 13 }}>
      <Text style={{ color: "#4A43EC", fontSize: 12, fontWeight: "800", letterSpacing: 0.6, marginBottom: 7 }}>{title.toUpperCase()}</Text>
      {children}
    </View>
  );
}

function EmptyState({ title, message }) {
  return (
    <View style={{ backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#ECEEF4", borderRadius: 18, padding: 22, alignItems: "center", marginTop: 6 }}>
      <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: "#F1F0FF", alignItems: "center", justifyContent: "center" }}>
        <Ionicons name="file-tray-outline" size={23} color="#4A43EC" />
      </View>
      <Text style={{ color: "#172033", fontSize: 14, fontWeight: "700", marginTop: 12 }}>{title}</Text>
      <Text style={{ color: "#7B8290", fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 5 }}>{message}</Text>
    </View>
  );
}

function SiteVisitCard({ visit }) {
  const style = getStatusStyle(visit.status);
  const schedule = [formatDate(visit.slot_start), formatTime(visit.slot_start), formatTime(visit.slot_end)]
    .filter(Boolean);
  const dateAndTime = schedule.length > 2
    ? `${schedule[0]} · ${schedule[1]} - ${schedule[2]}`
    : schedule.join(" · ");

  return (
    <View style={{ backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#ECEEF4", borderRadius: 17, padding: 15, marginBottom: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
        <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: "#F1F0FF", alignItems: "center", justifyContent: "center", marginRight: 11 }}>
          <Ionicons name="location-outline" size={20} color="#4A43EC" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: "#172033", fontSize: 14, fontWeight: "700" }} numberOfLines={2}>{visit.customer_name || "Customer"}</Text>
          {!!cleanValue(visit.customer_phone) && <Text style={{ color: "#7B8290", fontSize: 12, marginTop: 3 }}>{visit.customer_phone}</Text>}
        </View>
        <View style={{ backgroundColor: style.backgroundColor, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5, marginLeft: 8 }}>
          <Text style={{ color: style.color, fontSize: 10, fontWeight: "700" }}>{formatTextValue(visit.status, "Scheduled")}</Text>
        </View>
      </View>
      {!!dateAndTime && (
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 12 }}>
          <Ionicons name="calendar-outline" size={15} color="#697386" />
          <Text style={{ flexShrink: 1, color: "#4B5563", fontSize: 12, marginLeft: 7 }}>{dateAndTime}</Text>
        </View>
      )}
      {!!cleanValue(visit.sales_officer) && (
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
          <Ionicons name="person-outline" size={15} color="#697386" />
          <Text style={{ flexShrink: 1, color: "#4B5563", fontSize: 12, marginLeft: 7 }}>Officer: {visit.sales_officer}</Text>
        </View>
      )}
      {!!visit.visitors_count && (
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
          <Ionicons name="people-outline" size={15} color="#697386" />
          <Text style={{ flexShrink: 1, color: "#4B5563", fontSize: 12, marginLeft: 7 }}>{visit.visitors_count} visitor{Number(visit.visitors_count) === 1 ? "" : "s"}</Text>
        </View>
      )}
      {!!cleanValue(visit.lead_temperature) && (
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
          <MaterialCommunityIcons name="thermometer" size={15} color="#697386" />
          <Text style={{ flexShrink: 1, color: "#4B5563", fontSize: 12, marginLeft: 7 }}>Lead: {formatTextValue(visit.lead_temperature)}</Text>
        </View>
      )}
      {!!cleanValue(visit.user_note) && <Text style={{ color: "#697386", fontSize: 12, lineHeight: 18, marginTop: 9 }}>Customer note: {visit.user_note}</Text>}
      {!!cleanValue(visit.officer_note) && <Text style={{ color: "#697386", fontSize: 12, lineHeight: 18, marginTop: 6 }}>Officer note: {visit.officer_note}</Text>}
      {!!cleanValue(visit.cancellation_reason) && <Text style={{ color: "#B42318", fontSize: 12, lineHeight: 18, marginTop: 6 }}>Cancellation reason: {visit.cancellation_reason}</Text>}
    </View>
  );
}

function DealCard({ deal }) {
  const status = deal.status || "In progress";
  const style = getStatusStyle(status);
  const stageIndex = Math.max(0, Math.min(Number(deal.current_stage_index) || 0, DEAL_STAGES.length - 1));
  const amount = formatCurrency(deal.deal_value);
  const receivedAmount = formatCurrency(deal.received_amount);
  const pendingAmount = formatCurrency(deal.pending_amount);

  return (
    <View style={{ backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#ECEEF4", borderRadius: 17, padding: 15, marginBottom: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
        <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: "#F1F0FF", alignItems: "center", justifyContent: "center", marginRight: 11 }}>
          <MaterialCommunityIcons name="handshake-outline" size={20} color="#4A43EC" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: "#172033", fontSize: 14, fontWeight: "700" }} numberOfLines={2}>{deal.customer_name || "Customer"}</Text>
          {!!cleanValue(deal.deal_reference) && <Text style={{ color: "#7B8290", fontSize: 11, marginTop: 3 }}>Deal {deal.deal_reference}</Text>}
        </View>
        <View style={{ backgroundColor: style.backgroundColor, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5, marginLeft: 8 }}>
          <Text style={{ color: style.color, fontSize: 10, fontWeight: "700" }}>{formatTextValue(status)}</Text>
        </View>
      </View>
      <View style={{ marginTop: 13, padding: 11, borderRadius: 13, backgroundColor: "#F8F8FF" }}>
        <Text style={{ color: "#4A43EC", fontSize: 10, fontWeight: "800", letterSpacing: 0.5 }}>CURRENT STAGE</Text>
        <Text style={{ color: "#172033", fontSize: 13, fontWeight: "700", marginTop: 4 }}>{DEAL_STAGES[stageIndex]}</Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 10 }}>
        {amount && <Text style={{ width: "50%", color: "#4B5563", fontSize: 12, lineHeight: 20 }}>Deal value: {amount}</Text>}
        {receivedAmount && <Text style={{ width: "50%", color: "#4B5563", fontSize: 12, lineHeight: 20 }}>Received: {receivedAmount}</Text>}
        {pendingAmount && <Text style={{ width: "50%", color: "#4B5563", fontSize: 12, lineHeight: 20 }}>Pending: {pendingAmount}</Text>}
        {formatDate(deal.booking_date) && <Text style={{ width: "50%", color: "#4B5563", fontSize: 12, lineHeight: 20 }}>Booked: {formatDate(deal.booking_date)}</Text>}
        {cleanValue(deal.next_payment_status) && <Text style={{ width: "50%", color: "#4B5563", fontSize: 12, lineHeight: 20 }}>Next payment: {formatTextValue(deal.next_payment_status)}</Text>}
      </View>
      {!!cleanValue(deal.next_event) && (
        <View style={{ flexDirection: "row", alignItems: "flex-start", marginTop: 8 }}>
          <Ionicons name="notifications-outline" size={15} color="#697386" style={{ marginTop: 1 }} />
          <Text style={{ flex: 1, color: "#697386", fontSize: 12, lineHeight: 17, marginLeft: 7 }}>{deal.next_event}</Text>
        </View>
      )}
      {!!cleanValue(deal.sales_officer) && <Text style={{ color: "#697386", fontSize: 12, marginTop: 8 }}>Sales Officer: {deal.sales_officer}</Text>}
    </View>
  );
}

export default function MyAddedPropertyDetails() {
  const { width, insets } = useLayout();
  const photoWidth = Math.min(294, width - 40);
  const dispatch = useDispatch();
  const params = useLocalSearchParams();
  const propertyId = Array.isArray(params.id) ? params.id[0] : params.id;
  const preview = useSelector((state) => state.myAdded.list.find((item) => String(item.id) === String(propertyId)));
  const [property, setProperty] = useState(preview || null);
  const [activeTab, setActiveTab] = useState("details");
  const [loading, setLoading] = useState(true);
  const [detailsLoaded, setDetailsLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [galleryVisible, setGalleryVisible] = useState(false);
  const [galleryStartIndex, setGalleryStartIndex] = useState(0);
  const propertyRequestRef = useRef(null);

  const loadProperty = useCallback(async (isRefresh = false) => {
    if (!propertyId) {
      setError("Property ID is missing.");
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    propertyRequestRef.current?.abort();
    const request = dispatch(fetchPropertyDetails(String(propertyId)));
    propertyRequestRef.current = request;
    try {
      const details = await request.unwrap();
      if (propertyRequestRef.current === request) {
        setProperty(details);
        setDetailsLoaded(true);
      }
    } catch (requestError) {
      if (propertyRequestRef.current === request) {
        setError(typeof requestError === "string" ? requestError : requestError?.message || "Unable to load property details.");
      }
    } finally {
      if (propertyRequestRef.current === request) {
        propertyRequestRef.current = null;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [dispatch, propertyId]);

  useEffect(() => {
    let active = true;
    if (!propertyId) {
      Promise.resolve().then(() => {
        if (active) {
          setError("Property ID is missing.");
          setLoading(false);
        }
      });
      return () => { active = false; };
    }

    const request = dispatch(fetchPropertyDetails(String(propertyId)));
    propertyRequestRef.current = request;
    request.unwrap()
      .then((details) => {
        if (active) {
          setProperty(details);
          setDetailsLoaded(true);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(typeof requestError === "string" ? requestError : requestError?.message || "Unable to load property details.");
        }
      })
      .finally(() => {
        if (active) {
          propertyRequestRef.current = null;
          setLoading(false);
        }
      });
    return () => {
      active = false;
      propertyRequestRef.current?.abort();
      propertyRequestRef.current = null;
    };
  }, [dispatch, propertyId]);

  const propertyImages = useMemo(() => {
    const mediaImages = (Array.isArray(property?.media) ? property.media : [])
      .filter((media) => media?.media_type === "image" && media.url)
      .sort((a, b) => Number(Boolean(b.is_cover)) - Number(Boolean(a.is_cover)) || Number(a.sort_order || 0) - Number(b.sort_order || 0))
      .map((media) => media.url);
    if (mediaImages.length) return mediaImages;
    const fallback = property?.cover_image_url || property?.image;
    return typeof fallback === "string" && fallback ? [fallback] : [];
  }, [property]);

  const amenities = useMemo(() => {
    const raw = firstValue(property, ["amenities", "world_class_amenities", "worldClassAmenities"]);
    if (Array.isArray(raw)) {
      return raw.map((item) => typeof item === "string" ? item : item?.name || item?.label || item?.title || item?.amenity_name).filter(Boolean);
    }
    if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map((item) => typeof item === "string" ? item : item?.name || item?.label || item?.title || item?.amenity_name).filter(Boolean);
      } catch {
        return raw.split(",").map((item) => item.trim()).filter(Boolean);
      }
    }
    return [];
  }, [property]);

  const propertyDetails = useMemo(() => {
    if (!property) return [];
    const rows = [
      ["Property type", firstValue(property, ["type", "category"])],
      ["Sub-type", firstValue(property, ["property_subtype", "sub_type"])],
      ["Listing type", property.listing_type],
      ["Bedrooms", property.bedrooms],
      ["Bathrooms", property.bathrooms],
      ["Floors", property.floors],
      ["Tower", property.tower_no],
      ["Flat / Unit", firstValue(property, ["flat_no", "unit_number"])],
      ["Total area", firstValue(property, ["total_area_sqft", "total_area"]) && `${firstValue(property, ["total_area_sqft", "total_area"])} ${property.area_unit || "sqft"}`],
      ["Carpet area", property.carpet_area && `${property.carpet_area} ${property.area_unit || "sqft"}`],
      ["Property age", firstValue(property, ["property_age", "age_of_property"])],
      ["Facing", property.facing],
      ["Furnishing", firstValue(property, ["furnishing_status", "furnishing"])],
      ["Parking", property.parking],
      ["Khasra number", property.khasra_no],
      ["RERA status", formatReraStatus(firstValue(property, ["rera_approval_status", "approval_status", "rera_status"]))],
      ["RERA number", firstValue(property, ["rera_number", "rera_id"])],
      ["Price per sqft", formatCurrency(property.price_per_sqft)],
      ["Negotiable", property.is_negotiable],
      ["Tax included", property.tax_included],
      ["Payment mode", property.payment_mode],
      ["Owner name", property.owner_name],
      ["Owner phone", property.contact_no],
      ["Owner email", property.contact_email],
      ["Owner address", property.owner_address],
    ];
    return rows.filter(([, value]) => cleanValue(value));
  }, [property]);

  const visits = Array.isArray(property?.property_visits) ? property.property_visits : [];
  const deals = Array.isArray(property?.follow_ups) ? property.follow_ups : [];
  const location = [property?.address, property?.area, property?.city, property?.state, property?.pincode]
    .map(cleanValue)
    .filter(Boolean)
    .join(", ");
  const areaValue = cleanValue(firstValue(property, ["total_area_sqft", "total_area"]));
  const categoryLabel = cleanValue(formatTextValue(firstValue(property, ["property_subtype", "sub_type", "type", "category"]))) || "Property";
  const priceFrom = formatCurrency(firstValue(property, ["min_price", "price_from"]));
  const priceTo = formatCurrency(firstValue(property, ["max_price", "price_to"]));
  const price = priceFrom && priceTo && priceFrom !== priceTo
    ? `${priceFrom} – ${priceTo}`
    : formatCurrency(firstValue(property, ["selling_price", "price", "base_price", "min_price", "price_from"])) || "Price on request";

  if (loading && !property) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F9FAFF", paddingTop: insets.top }}>
        <StatusBar barStyle="dark-content" />
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color="#4A43EC" />
        <Text style={{ color: "#697386", fontSize: 13, marginTop: 12 }}>Loading property details…</Text>
      </View>
    );
  }

  if (!property) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F9FAFF", paddingHorizontal: 24 }}>
        <StatusBar barStyle="dark-content" />
        <Stack.Screen options={{ headerShown: false }} />
        <Ionicons name="alert-circle-outline" size={42} color="#B42318" />
        <Text style={{ color: "#172033", fontSize: 15, fontWeight: "700", marginTop: 12 }}>Could not load property</Text>
        <Text style={{ color: "#697386", textAlign: "center", fontSize: 12, lineHeight: 18, marginTop: 6 }}>{error || "Property not found."}</Text>
        <Pressable onPress={() => loadProperty()} style={{ marginTop: 18, paddingHorizontal: 22, paddingVertical: 11, backgroundColor: "#4A43EC", borderRadius: 12 }}>
          <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "700" }}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F9FAFF" }}>
      <StatusBar barStyle="dark-content" />
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingTop: Math.max(insets.top, 10), paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: "#F1F2F6" }}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={10} style={{ width: 38, height: 38, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="arrow-back" size={21} color="#172033" />
        </Pressable>
        <Text numberOfLines={1} style={{ flex: 1, textAlign: "center", marginRight: 38, color: "#172033", fontSize: 17, fontWeight: "700" }}>Property Details</Text>
      </View>

      <View style={{ backgroundColor: "#FFFFFF", paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#ECEEF4" }}>
        <View style={{ flexDirection: "row", gap: 7 }}>
          {TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => setActiveTab(tab.id)}
                style={{ flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 12, paddingHorizontal: 4, paddingVertical: 8, backgroundColor: selected ? "#4A43EC" : "#F3F4F8" }}
              >
                <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={{ color: selected ? "#FFFFFF" : "#5D6472", fontSize: 10, fontWeight: "700", textAlign: "center" }}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        key={activeTab}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 15, paddingTop: 14, paddingBottom: 28 + insets.bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadProperty(true)} colors={["#4A43EC"]} tintColor="#4A43EC" />}
      >
        {error ? (
          <View style={{ backgroundColor: "#FFF1EF", borderWidth: 1, borderColor: "#FFD7CF", borderRadius: 13, padding: 12, marginBottom: 12, flexDirection: "row", alignItems: "center" }}>
            <Text style={{ flex: 1, color: "#B42318", fontSize: 12, lineHeight: 17 }}>{error}</Text>
            <Pressable onPress={() => loadProperty()} hitSlop={8} style={{ paddingLeft: 10 }}>
              <Text style={{ color: "#4A43EC", fontSize: 12, fontWeight: "700" }}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {activeTab === "details" && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              {propertyImages.length ? propertyImages.map((uri, index) => (
                <Pressable
                  key={`${uri}-${index}`}
                  accessibilityRole="button"
                  accessibilityLabel={`View property image ${index + 1} of ${propertyImages.length}`}
                  onPress={() => { setGalleryStartIndex(index); setGalleryVisible(true); }}
                  style={{ marginRight: 9 }}
                >
                  <DynamicPropertyImage uri={uri} style={{ width: photoWidth, aspectRatio: 294 / 218, borderRadius: 16 }} label="Property image unavailable" />
                  <View style={{ position: "absolute", right: 9, bottom: 9, backgroundColor: "rgba(15,23,42,0.72)", borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5 }}>
                    <Text style={{ color: "#FFFFFF", fontSize: 10, fontWeight: "700" }}>{index + 1} / {propertyImages.length}</Text>
                  </View>
                </Pressable>
              )) : (
                <DynamicPropertyImage uri={null} style={{ width: photoWidth, aspectRatio: 294 / 218, borderRadius: 16, marginRight: 9 }} label="No property photos uploaded" />
              )}
            </ScrollView>

            <View style={{ backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#ECEEF4", borderRadius: 18, padding: 16, marginBottom: 13 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ flexShrink: 1, color: "#4A43EC", fontSize: 11, fontWeight: "800", letterSpacing: 0.6, textTransform: "uppercase" }}>
                  {categoryLabel}
                </Text>
                <View style={{ backgroundColor: getStatusStyle(property.status || property.approval_status).backgroundColor, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 }}>
                  <Text style={{ color: getStatusStyle(property.status || property.approval_status).color, fontSize: 10, fontWeight: "700" }}>
                    {formatTextValue(property.status || property.approval_status, "Status unavailable")}
                  </Text>
                </View>
              </View>
              <Text style={{ color: "#172033", fontSize: 21, lineHeight: 28, fontWeight: "800", marginTop: 7 }}>{property.title || property.name || "Property"}</Text>
              {!!location && (
                <View style={{ flexDirection: "row", alignItems: "flex-start", marginTop: 9 }}>
                  <Ionicons name="location-outline" size={16} color="#697386" style={{ marginTop: 1 }} />
                  <Text style={{ flex: 1, color: "#697386", fontSize: 12, lineHeight: 18, marginLeft: 6 }}>{location}</Text>
                </View>
              )}
              <Text style={{ color: "#4A43EC", fontSize: 20, fontWeight: "800", marginTop: 12 }}>{price}</Text>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginBottom: 1 }}>
              {[
                { label: "AREA", value: areaValue ? `${areaValue} ${property.area_unit || "sqft"}` : "Not provided" },
                { label: "SUB-TYPE", value: cleanValue(formatTextValue(firstValue(property, ["property_subtype", "sub_type"]))) || "Not provided" },
                { label: "RERA STATUS", value: cleanValue(formatReraStatus(firstValue(property, ["rera_approval_status", "approval_status", "rera_status"]))) || "Not provided" },
                { label: "VIEWS", value: String(firstValue(property, ["views", "view_count"]) ?? 0) },
              ].map((stat) => (
                <View key={stat.label} style={{ width: "48.5%", minHeight: 83, backgroundColor: "#F1F3FF", borderWidth: 1, borderColor: "#E0E8FF", borderRadius: 16, paddingHorizontal: 13, paddingVertical: 12, marginBottom: 10 }}>
                  <Text style={{ color: "#8B92A0", fontSize: 9, fontWeight: "800", letterSpacing: 0.8 }}>{stat.label}</Text>
                  <Text style={{ color: "#172033", fontSize: 14, fontWeight: "700", marginTop: 6 }} numberOfLines={2}>{stat.value}</Text>
                </View>
              ))}
            </View>

            {cleanValue(property.description) ? <Section title="Description"><Text style={{ color: "#4B5563", fontSize: 13, lineHeight: 20 }}>{cleanValue(property.description)}</Text></Section> : null}

            <Section title="Property information">
              {propertyDetails.map(([label, value]) => <DetailRow key={label} label={label} value={value} />)}
            </Section>

            <Section title="Address">
              <DetailRow label="Address" value={property.address} />
              <DetailRow label="Area / Locality" value={property.area} />
              <DetailRow label="City" value={property.city} />
              <DetailRow label="State" value={property.state} />
              <DetailRow label="Pincode" value={property.pincode} />
            </Section>

            {amenities.length > 0 && (
              <Section title="Amenities">
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 5 }}>
                  {amenities.map((amenity, index) => (
                    <View key={`${amenity}-${index}`} style={{ backgroundColor: "#F1F3FF", borderRadius: 18, paddingHorizontal: 11, paddingVertical: 7, maxWidth: "100%" }}>
                      <Text style={{ color: "#344054", fontSize: 11, fontWeight: "600" }}>{amenity}</Text>
                    </View>
                  ))}
                </View>
              </Section>
            )}
          </>
        )}

        {activeTab === "visits" && (
          <>
            <Text style={{ color: "#172033", fontSize: 15, fontWeight: "800", marginBottom: 11 }}>Site visits for this property ({visits.length})</Text>
            {loading ? <ActivityIndicator color="#4A43EC" style={{ marginTop: 24 }} /> : !detailsLoaded ? null : visits.length ? visits.map((visit) => <SiteVisitCard key={visit.id} visit={visit} />) : (
              <EmptyState title="No site visits yet" message="Site visits booked for this property will appear here." />
            )}
          </>
        )}

        {activeTab === "deals" && (
          <>
            <Text style={{ color: "#172033", fontSize: 15, fontWeight: "800", marginBottom: 11 }}>Deals for this property ({deals.length})</Text>
            {loading ? <ActivityIndicator color="#4A43EC" style={{ marginTop: 24 }} /> : !detailsLoaded ? null : deals.length ? deals.map((deal) => <DealCard key={deal.id} deal={deal} />) : (
              <EmptyState title="No deals yet" message="Deals created for this property will appear here." />
            )}
          </>
        )}
      </ScrollView>

      <ImageLightbox
        visible={galleryVisible}
        images={propertyImages}
        startIndex={galleryStartIndex}
        onClose={() => setGalleryVisible(false)}
      />
    </View>
  );
}

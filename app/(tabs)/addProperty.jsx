import PropertyTypeGrid, { compactLabel } from "../../components/property/PropertyTypeGrid";
import FormViewport from "../../components/FormViewport";
import FormInput from "../../components/FormInput";
import { pickUpload } from "../../utils/pickUpload";
import React, { useEffect, useRef, useState, useMemo } from "react";
import { ActivityIndicator, Alert, Image, Keyboard, Modal, Platform, Pressable, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { brokerPropertyApi } from "../../services/projectApi";
import LocationMapPicker from "../../components/LocationMapPicker";
import SuccessNotice from "../../components/SuccessNotice";

const PURPLE = "#4B42F5";
const mainTypes = [
  { id: "residential", label: "Residential", image: require("../../assets/icons/property-types/House2.png") },
  { id: "commercial", label: "Commercial", image: require("../../assets/icons/property-types/commercial.png") },
];
const subTypes = {
  residential: [
    { id: "plot", label: "Plot", image: require("../../assets/icons/property-types/plot.png") },
    { id: "villa", label: "Villa", image: require("../../assets/icons/property-types/villa.png") },
    { id: "apartment", label: "Apartment", image: require("../../assets/icons/property-types/apartment.png") },
    { id: "rowhouse", label: "Rowhouse", image: require("../../assets/icons/property-types/rowhouse.png") },
  ],
  commercial: [
    { id: "shop", label: "Shop", image: require("../../assets/icons/property-types/Shop.png") },
    { id: "showroom", label: "Showroom", image: require("../../assets/icons/property-types/showroom.png") },
    { id: "office", label: "Office", image: require("../../assets/icons/property-types/office.png") },
  ],
};
const kindOptions = {
  apartment: ["1 BHK", "2 BHK", "3 BHK", "4 BHK", "5 BHK", "5+ BHK"],
  villa: ["1 BHK", "2 BHK", "3 BHK", "4 BHK", "5 BHK", "5+ BHK"],
  rowhouse: ["1 BHK", "2 BHK", "3 BHK", "4 BHK", "5 BHK", "5+ BHK"],
  office: ["Ready To Move", "Bare Shell", "Co-Working"],
  shop: ["Ready To Move", "Bare Shell"],
  showroom: ["Ready To Move", "Bare Shell"],
  plot: ["Residential Plot", "Commercial Plot", "Agricultural Plot"],
};
const areaUnits = ["Square Feet (sq ft)", "Square Meter (sq m)", "Acre", "Hectare", "Square Yard (gaj)", "Bigha", "Biswa", "Katha / Kattha", "Guntha", "Cent", "Kanal", "Marla", "Ankanam", "Decimal"];
const AREA_UNIT_ITEMS = areaUnits.map(x => ({ id: x, name: x }));
const steps = ["Basic Details", "Owner Detail", "Property Detail", "Image & Price"];

const Field = ({ label, value, onChangeText, placeholder, keyboardType, left, right, style, editable = true, onPressIn }) => <View style={[{ marginBottom: 24 }, style]}>
  {!!label && <Text style={{ fontSize: 14, color: "#111", marginBottom: 10 }}>{label}</Text>}
  <View style={{ minHeight: 47, borderWidth: 1, borderColor: "#C9C9CE", borderRadius: 7, flexDirection: "row", alignItems: "center", paddingHorizontal: 14, backgroundColor: "#fff" }}>
    {left}
    <FormInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#8E8E96" keyboardType={keyboardType} editable={editable} onPressIn={onPressIn} style={{ flex: 1, fontSize: 12, color: "#17171B", paddingVertical: 12 }} />
    {right}
  </View>
</View>;

const Choice = ({ selected, onPress, children, style }) => <Pressable onPress={onPress} style={[{ minHeight: 44, borderRadius: 7, borderWidth: selected ? 1 : 0, borderColor: PURPLE, backgroundColor: selected ? "#fff" : "#F7F7F8", alignItems: "center", justifyContent: "center", paddingHorizontal: 9 }, style]}>{children}</Pressable>;

export default function AddProperty() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const { itemId, mode, fresh } = useLocalSearchParams();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [category, setCategory] = useState("residential");
  const [subType, setSubType] = useState("villa");
  const [kind, setKind] = useState("1 BHK");
  const [owner, setOwner] = useState({ name: "", phone: "", email: "", otp: "", address: "" });
  const [ownerOtp, setOwnerOtp] = useState({ token: "", verifiedToken: "", sending: false, verifying: false });
  const [details, setDetails] = useState({ name: "", tower: "", flat: "", location: "", city: "", state: "", pincode: "", latitude: null, longitude: null, projectId: "", totalArea: "", carpetArea: "", areaUnit: "Square Feet (sq ft)", khasra: "", age: "" });
  const [pricing, setPricing] = useState({ price: "", negotiable: false, excludeTax: false, paymentMode: "Full Payment", confirmed: false });
  const [images, setImages] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [picker, setPicker] = useState(null);
  const [ownerMapVisible, setOwnerMapVisible] = useState(false);
  const [propertyMapVisible, setPropertyMapVisible] = useState(false);
  const scrollRef = useRef(null);

  const resetForm = () => {
    setStep(1);
    setCategory("residential");
    setSubType("villa");
    setKind("1 BHK");
    setOwner({ name: "", phone: "", email: "", otp: "", address: "" });
    setOwnerOtp({ token: "", verifiedToken: "", sending: false, verifying: false });
    setDetails({ name: "", tower: "", flat: "", location: "", city: "", state: "", pincode: "", latitude: null, longitude: null, projectId: "", totalArea: "", carpetArea: "", areaUnit: "Square Feet (sq ft)", khasra: "", age: "" });
    setPricing({ price: "", negotiable: false, excludeTax: false, paymentMode: "Full Payment", confirmed: false });
    setImages([]);
    setDocuments([]);
  };

  const [loadingProjects, setLoadingProjects] = useState(false);

  const loadProjects = () => {
    setLoadingProjects(true);
    brokerPropertyApi.getLiveProjects()
      .then(r => setProjects(r.data?.data || []))
      .catch((err) => {
        console.warn("Could not load projects:", err?.response?.data || err?.message);
        setProjects([]);
      })
      .finally(() => setLoadingProjects(false));
  };

  useEffect(() => { loadProjects(); }, []);
  useEffect(() => {
    if (mode !== "edit") {
      resetForm();
    }
    loadProjects();
  }, [fresh, mode]);
  useEffect(() => {
    if (mode !== "edit" || !itemId) return;
    setBusy(true);
    brokerPropertyApi.getProperty(itemId).then(({ data }) => {
      const p = data?.data || {};
      setCategory(p.type || "residential");
      setSubType(p.property_subtype || p.sub_type || "villa");
      setKind(p.kind_of_property || p.description || "1 BHK");
      setOwner({ name: p.owner_name || "", phone: String(p.contact_no || "").replace(/\D/g, "").slice(-10), email: p.contact_email || "", otp: "", address: p.owner_address || "" });
      setDetails({ name: p.title || "", tower: p.tower_no || "", flat: p.flat_no || "", location: p.address || "", city: p.city || "", state: p.state || "", pincode: p.pincode || "", latitude: p.latitude || null, longitude: p.longitude || null, projectId: p.project_id || "", totalArea: String(p.total_area_sqft || ""), carpetArea: String(p.carpet_area || ""), areaUnit: p.area_unit || "Square Feet (sq ft)", khasra: p.khasra_no || "", age: String(p.property_age || "") });
      setPricing({ price: String(p.base_price || ""), negotiable: !!p.is_negotiable, excludeTax: p.tax_included === false, paymentMode: p.payment_mode || "Full Payment", confirmed: false });
      setImages((p.media || []).filter(x => x.media_type === "image"));
      setDocuments((p.media || []).filter(x => x.media_type === "document"));
    }).catch(e => Alert.alert("Could not load property", e.response?.data?.message || e.message)).finally(() => setBusy(false));
  }, [itemId, mode]);
  useEffect(() => { setSubType(current => subTypes[category].some(x => x.id === current) ? current : subTypes[category][0].id); }, [category]);
  useEffect(() => { setKind(current => (kindOptions[subType] || []).includes(current) ? current : (kindOptions[subType] || [""])[0]); }, [subType]);
  useEffect(() => { scrollRef.current?.scrollTo?.({ y: 0, animated: false }); }, [step]);

  const selectedProject = useMemo(() => projects.find(p => p.id === details.projectId), [projects, details.projectId]);
  const selectedUnitLabel = useMemo(() => details.areaUnit.split(" (")[0], [details.areaUnit]);
  const hasValidCoordinates = details.latitude !== null && details.latitude !== "" && details.longitude !== null && details.longitude !== ""
    && Number.isFinite(Number(details.latitude)) && Number.isFinite(Number(details.longitude))
    && Math.abs(Number(details.latitude)) <= 90 && Math.abs(Number(details.longitude)) <= 180;
  const validate = () => {
    if (step === 1) {
      if (!category || !subType || !kind) return "Select the property category, type and subtype.";
    }
    if (step === 2) {
      const ownerName = owner.name.trim();
      const ownerPhone = owner.phone.trim();
      const ownerEmail = owner.email.trim();
      if (!ownerName || !ownerPhone || !owner.address.trim()) return "Enter owner name, a valid contact number and address.";
      if (ownerName.length < 3 || ownerName.length > 60) return "Owner name must be between 3 and 60 characters.";
      if (!/^[6-9]\d{9}$/.test(ownerPhone)) return "Enter a valid 10-digit Indian mobile number.";
      if (ownerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ownerEmail)) return "Enter a valid owner email address.";
      if (!ownerOtp.verifiedToken) return "Verify the owner contact number with OTP.";
    }
    if (step === 3) {
      if (!details.name.trim()) return "Enter the property name.";
      if (details.name.trim().length < 3 || details.name.trim().length > 100) return "Property name must be between 3 and 100 characters.";
      if (!details.location.trim() || !hasValidCoordinates) return "Select the property location from the map so its coordinates are saved.";
      if (!details.projectId) return "Select the parent project.";
      if (!details.city.trim() || !details.state.trim()) return "Enter the property city and state.";
      if (!/^\d{6}$/.test(details.pincode.trim())) return "Enter a valid 6-digit pincode.";
      const totalArea = Number(details.totalArea);
      const carpetArea = details.carpetArea.trim() ? Number(details.carpetArea) : null;
      if (!details.totalArea.trim() || !Number.isFinite(totalArea) || totalArea <= 0) return "Enter a valid total area greater than zero.";
      if (carpetArea !== null && (!Number.isFinite(carpetArea) || carpetArea <= 0)) return "Enter a valid carpet area greater than zero.";
      if (carpetArea !== null && carpetArea > totalArea) return "Carpet area cannot be greater than total area.";
    }
    if (step === 4) {
      if (images.length < 5) return "Upload at least 5 photos.";
      const price = Number(pricing.price);
      if (!pricing.price.trim() || !Number.isFinite(price) || price <= 0) return "Enter a valid selling price greater than zero.";
      if (!pricing.confirmed) return "Confirm the declaration before submitting.";
    }
    return null;
  };
  const next = () => { const error = validate(); if (error) return Alert.alert("Details required", error); setStep(s => Math.min(4, s + 1)); };
  const pickImages = async () => {
    const result = await pickUpload({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: 8, quality: 0.85 });
    if (!result.canceled) setImages(prev => [...prev, ...result.assets].slice(0, 8));
  };
  const pickDocuments = async () => { const result = await pickUpload({ multiple: true, copyToCacheDirectory: true }, true); if (!result.canceled) setDocuments(result.assets.slice(0, 7)); };
  const sendOwnerOtp = async () => {
    const phone = owner.phone.replace(/\D/g, "");
    if (phone.length !== 10) return Alert.alert("Invalid number", "Enter a valid 10-digit owner contact number.");
    setOwnerOtp(x => ({ ...x, sending: true, verifiedToken: "" }));
    try {
      const response = await brokerPropertyApi.sendOwnerOtp(`+91${phone}`);
      setOwnerOtp({ token: response.data?.otp_token || "", verifiedToken: "", sending: false, verifying: false });
    } catch (e) {
      setOwnerOtp(x => ({ ...x, sending: false }));
      Alert.alert("Could not send OTP", e.response?.data?.message || e.message || "Please try again.");
    }
  };
  const verifyOwnerOtp = async () => {
    if (!ownerOtp.token) return Alert.alert("Send OTP first", "Request an OTP for the owner number.");
    if (owner.otp.length !== 6) return Alert.alert("Invalid OTP", "Enter the 6-digit OTP.");
    setOwnerOtp(x => ({ ...x, verifying: true }));
    try {
      const response = await brokerPropertyApi.verifyOwnerOtp(ownerOtp.token, owner.otp);
      setOwnerOtp(x => ({ ...x, verifiedToken: response.data?.verified_token || "", verifying: false }));
    } catch (e) {
      setOwnerOtp(x => ({ ...x, verifying: false, verifiedToken: "" }));
      Alert.alert("Verification failed", e.response?.data?.message || e.message || "Please check the OTP.");
    }
  };
  const submit = async () => {
    const error = validate(); if (error) return Alert.alert("Details required", error);
    setBusy(true);
    try {
      let id = itemId;
      if (mode === "edit" && itemId) {
        await brokerPropertyApi.updateProperty(itemId, { type: category, sub_type: subType, kind_of_property: kind, project_id: details.projectId });
      } else {
        const created = await brokerPropertyApi.createBasicDetails({ property_type: category, property_subtype: subType, listing_type: "buy", kind_of_property: kind, project_id: details.projectId, upload_source: "broker_app" });
        id = created.data?.data?.id;
      }
      await brokerPropertyApi.updateOwnerDetails(id, { title: details.name.trim() || `${kind} ${subTypes[category].find(x => x.id === subType)?.label || "Property"}`, owner_name: owner.name, owner_address: owner.address, contact_no: `+91${owner.phone}`, contact_email: owner.email || null, owner_verified_token: ownerOtp.verifiedToken });
      await brokerPropertyApi.updatePropertyDetails(id, { city: details.city, state: details.state, pincode: details.pincode, address: details.location, latitude: details.latitude, longitude: details.longitude, tower_no: details.tower, flat_no: details.flat, khasra_no: details.khasra, property_age: details.age || null, carpet_area: details.carpetArea || null, area_unit: details.areaUnit, project_id: details.projectId });
      await brokerPropertyApi.updateAreaDetails(id, { total_area_sqft: details.totalArea, total_area: details.totalArea, area_unit: details.areaUnit });
      const newImages = images.filter(x => x.uri);
      const newDocuments = documents.filter(x => x.uri);
      if (newImages.length || newDocuments.length) {
        const form = new FormData();
        newImages.forEach((f, i) => form.append("images", { uri: f.uri, name: f.fileName || `property-${i + 1}.jpg`, type: f.mimeType || "image/jpeg" }));
        newDocuments.forEach((f, i) => form.append("documents", { uri: f.uri, name: f.name || `document-${i + 1}`, type: f.mimeType || "application/octet-stream" }));
        await brokerPropertyApi.uploadMedia(id, form);
      }
      await brokerPropertyApi.updatePricingDetails(id, { selling_price: pricing.price, is_negotiable: pricing.negotiable, tax_included: !pricing.excludeTax, payment_mode: pricing.paymentMode, submit: true });
      resetForm();
      setSuccessMessage("Property submitted for review");
      setTimeout(() => navigation.navigate("favourite"), 1400);
    } catch (e) { Alert.alert("Could not submit", e.response?.data?.message || e.message || "Please try again."); } finally { setBusy(false); }
  };

  const renderStep1 = () => <>
    <Text style={{ fontSize: 14, marginBottom: 16 }}>Property Type</Text>
    <PropertyTypeGrid items={mainTypes} variant="category" style={{ marginBottom: 28 }}>
      {(x, tileWidth) => (
        <Choice key={x.id} selected={category === x.id} onPress={() => setCategory(x.id)}
          style={{ width: tileWidth, minHeight: 95, paddingTop: 10, alignItems: "stretch" }}>
          <Text {...compactLabel} style={{ fontSize: 12, lineHeight: 17 }}>{x.label}</Text>
          <Image source={x.image} resizeMode="contain" style={{ width: "72%", height: 68, alignSelf: "flex-end" }} />
        </Choice>
      )}
    </PropertyTypeGrid>
    <Text style={{ fontSize: 14, marginBottom: 16 }}>Property Type</Text>
    <PropertyTypeGrid items={subTypes[category]} style={{ marginBottom: 36 }}>
      {(x, tileWidth) => (
        <Choice key={x.id} selected={subType === x.id} onPress={() => setSubType(x.id)}
          style={{ width: tileWidth, minHeight: 85, paddingHorizontal: 3, paddingTop: 8 }}>
          <Text {...compactLabel} style={{ width: "100%", fontSize: 11, lineHeight: 16, textAlign: "center" }}>{x.label}</Text>
          <Image source={x.image} resizeMode="contain" style={{ width: "100%", maxWidth: 64, height: 56, marginTop: 3 }} />
        </Choice>
      )}
    </PropertyTypeGrid>
    <Text style={{ fontSize: 14, marginBottom: 18 }}>what kind of property?</Text>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>{(kindOptions[subType] || []).map(x => <Choice key={x} selected={kind === x} onPress={() => setKind(x)} style={{ width: "30.5%" }}><Text style={{ color: "#595960", fontSize: 12, textAlign: "center" }}>{x}</Text></Choice>)}</View>
    <Field label="Owner Email Address (Optional)" value={owner.email} onChangeText={v => setOwner(o => ({ ...o, email: v }))} placeholder="eg. squarft@gmail.com" style={{ marginTop: 34 }} />
  </>;
  const renderStep2 = () => <>
    <Field label="Owner Name" value={owner.name} onChangeText={v => setOwner(o => ({ ...o, name: v }))} placeholder="Enter Owner Name" />
    <Field label="Owner Contact No." value={owner.phone} onChangeText={v => { setOwner(o => ({ ...o, phone: v.replace(/\D/g, "").slice(0, 10) })); setOwnerOtp({ token: "", verifiedToken: "", sending: false, verifying: false }); }} placeholder="eg. 7867986757" keyboardType="phone-pad" left={<Text style={{ color: "#17171B", fontSize: 13, marginRight: 7 }}>+91</Text>} right={<Pressable disabled={ownerOtp.sending} onPress={sendOwnerOtp}><Text style={{ color: PURPLE, fontSize: 14 }}>{ownerOtp.sending ? "Sending..." : ownerOtp.token ? "Resend OTP" : "Send OTP"}</Text></Pressable>} />
    <Field label="Enter OTP" value={owner.otp} onChangeText={v => setOwner(o => ({ ...o, otp: v.replace(/\D/g, "").slice(0, 6) }))} placeholder="Enter 6-digit OTP" keyboardType="number-pad" right={ownerOtp.verifiedToken ? <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Ionicons name="checkmark-circle" size={19} color="#16A34A" /><Text style={{ flexShrink: 1, color: "#16A34A", fontSize: 12 }}>Verified</Text></View> : <Pressable disabled={ownerOtp.verifying} onPress={verifyOwnerOtp}><Text style={{ color: PURPLE, fontSize: 13 }}>{ownerOtp.verifying ? "Verifying..." : "Verify OTP"}</Text></Pressable>} />
    <Field label="Owner Address" value={owner.address} onChangeText={v => setOwner(o => ({ ...o, address: v }))} placeholder="Select Address" right={<Pressable onPress={() => { Keyboard.dismiss(); setOwnerMapVisible(true); }} hitSlop={12} style={{ width: 30, height: 30, borderRadius: 7, backgroundColor: "#EBEAFF", alignItems: "center", justifyContent: "center" }}><Ionicons name="map-outline" size={18} color={PURPLE} /></Pressable>} />
  </>;
  const renderStep3 = () => <>
    <Field label="Property Name (if applicable) :" value={details.name} onChangeText={v => setDetails(d => ({ ...d, name: v }))} placeholder="Enter Property name" />
    <Text style={{ fontSize: 14, marginBottom: 10 }}>Plot / Flat / Villa, shop, office, showroom  House no.</Text>
    <View style={{ flexDirection: "row", gap: 10 }}><Field value={details.tower} onChangeText={v => setDetails(d => ({ ...d, tower: v }))} placeholder="Tower no." style={{ flex: 1 }} /><Field value={details.flat} onChangeText={v => setDetails(d => ({ ...d, flat: v }))} placeholder="Flat no." style={{ flex: 1 }} /></View>
    <Field label="Location" value={details.location} editable={false} onPressIn={() => { Keyboard.dismiss(); setPropertyMapVisible(true); }} placeholder="Select location on map" right={<Pressable onPress={() => { Keyboard.dismiss(); setPropertyMapVisible(true); }} hitSlop={12} style={{ width: 30, height: 30, borderRadius: 7, backgroundColor: "#EBEAFF", alignItems: "center", justifyContent: "center" }}><Ionicons name="map-outline" size={18} color={PURPLE} /></Pressable>} />
    <View style={{ flexDirection: "row", gap: 10 }}><Field label="City" value={details.city} onChangeText={v => setDetails(d => ({ ...d, city: v }))} placeholder="city" style={{ flex: 1 }} /><Field label="State" value={details.state} onChangeText={v => setDetails(d => ({ ...d, state: v }))} placeholder="state" style={{ flex: 1 }} /><Field label="Pincode" value={details.pincode} onChangeText={v => setDetails(d => ({ ...d, pincode: v }))} placeholder="pincode" keyboardType="number-pad" style={{ flex: 1 }} /></View>
    <Text style={{ fontSize: 14, marginBottom: 10 }}>Select Project</Text><Pressable onPress={() => { if (!projects.length) loadProjects(); setPicker("project"); }} style={{ height: 47, borderWidth: 1, borderColor: "#C9C9CE", borderRadius: 7, paddingHorizontal: 14, alignItems: "center", flexDirection: "row", marginBottom: 24 }}><Text maxFontSizeMultiplier={1.3} style={{ flex: 1, color: selectedProject ? "#17171B" : "#8E8E96", fontSize: 12 }}>{selectedProject?.name || "Select Live Project Near You"}</Text><Ionicons name="chevron-down-circle-outline" size={18} color="#BFC0C7" /></Pressable>
    <View style={{ flexDirection: "row", gap: 24 }}><Field label="Total Area" value={details.totalArea} onChangeText={v => setDetails(d => ({ ...d, totalArea: v }))} placeholder="eg 1000" keyboardType="decimal-pad" right={<Pressable onPress={() => setPicker("unit")}><Text style={{ fontSize: 11 }}>{selectedUnitLabel}</Text></Pressable>} style={{ flex: 1 }} /><Field label="Carpet Area" value={details.carpetArea} onChangeText={v => setDetails(d => ({ ...d, carpetArea: v }))} placeholder="eg 200" keyboardType="decimal-pad" right={<Pressable onPress={() => setPicker("unit")}><Text style={{ fontSize: 11 }}>{selectedUnitLabel}</Text></Pressable>} style={{ flex: 1 }} /></View>
    <Field label="Khasra number" value={details.khasra} onChangeText={v => setDetails(d => ({ ...d, khasra: v }))} placeholder="Enter khasra number" />
    <Field label="Property Age" value={details.age} onChangeText={v => setDetails(d => ({ ...d, age: v }))} placeholder="Enter Property age" keyboardType="number-pad" />
  </>;
  const UploadBox = ({ title, subtitle, onPress, count }) => <Pressable onPress={onPress} style={{ minHeight: 154, borderRadius: 8, backgroundColor: "#ECF1FF", alignItems: "center", justifyContent: "center", marginBottom: 31 }}><MaterialCommunityIcons name="image-plus" size={35} color="#756CF8" /><Text style={{ color: "#756CF8", fontSize: 17, fontWeight: "700", marginTop: 9 }}>{count ? `${count} selected` : title}</Text><Text style={{ color: "#B9BBC4", fontSize: 11, marginTop: 5 }}>{subtitle}</Text></Pressable>;
  const renderStep4 = () => <>
    <Text style={{ fontSize: 14, marginBottom: 42 }}>Upload Property Images & Documents</Text><Text style={{ fontSize: 12, marginBottom: 14 }}>Upload Images</Text><UploadBox title="Add atleast 5 Photos" count={images.length} subtitle="click from camera or browse to upload" onPress={pickImages} />
    <Text style={{ fontSize: 12, marginBottom: 14 }}>Upload Property Documents <Text style={{ color: "#8D8D94" }}>(Optional)</Text></Text><UploadBox title="Upload Documents" count={documents.length} subtitle="click from camera or browse to upload" onPress={pickDocuments} />
    <Field label="Selling Price" value={pricing.price} onChangeText={v => setPricing(p => ({ ...p, price: v }))} placeholder="₹" keyboardType="decimal-pad" />
    {[['negotiable','Price Negotiable'], ['excludeTax','Tax and Govt. charges exclude']].map(([key,label]) => <Pressable key={key} onPress={() => setPricing(p => ({ ...p, [key]: !p[key] }))} style={{ flexDirection: "row", alignItems: "center", marginBottom: 18 }}><Ionicons name={pricing[key] ? "checkbox" : "square-outline"} size={20} color={pricing[key] ? PURPLE : "#999"} /><Text style={{ flexShrink: 1, marginLeft: 9, fontSize: 12 }}>{label}</Text></Pressable>)}
    <Text style={{ fontSize: 14, marginTop: 18, marginBottom: 14 }}>Preferred Payment Mode</Text><View style={{ flexDirection: "row", gap: 12, marginBottom: 34 }}>{["Full Payment", "EMI/ Loan Option Available"].map(x => <Choice key={x} selected={pricing.paymentMode === x} onPress={() => setPricing(p => ({ ...p, paymentMode: x }))}><Text style={{ color: pricing.paymentMode === x ? "#7067F5" : "#555", fontSize: 11 }}>{x}</Text></Choice>)}</View>
    <Text style={{ fontSize: 14, marginBottom: 14 }}>Agreement & Submission</Text><Pressable onPress={() => setPricing(p => ({ ...p, confirmed: !p.confirmed }))} style={{ flexDirection: "row", alignItems: "flex-start" }}><Ionicons name={pricing.confirmed ? "checkbox" : "square-outline"} size={20} color={pricing.confirmed ? PURPLE : "#999"} /><Text style={{ flex: 1, marginLeft: 10, fontSize: 12, lineHeight: 17 }}>I confirm that the provided details are accurate and that I am the legal owner or have the right to list this property for sale.</Text></Pressable>
  </>;

  const pickerItems = picker === "project" ? projects : AREA_UNIT_ITEMS;
  return <FormViewport><SafeAreaView style={{ flex: 1, backgroundColor: PURPLE }} edges={["top"]}><ExpoStatusBar style="light" />
    <SuccessNotice message={successMessage} onHide={() => setSuccessMessage("")} />
    <View style={{ minHeight: keyboardOpen ? 0 : 176, paddingBottom: 12, paddingHorizontal: 22, paddingTop: 16 }}><View style={{ flexDirection: "row", alignItems: "center" }}>{step > 1 ? <Pressable onPress={() => setStep(step - 1)} hitSlop={15}><Ionicons name="arrow-back" color="#fff" size={24} /></Pressable> : <View style={{ width: 24 }} />}<Text style={{ flex: 1, textAlign: "center", color: "#fff", fontSize: 17, fontWeight: "700" }}>Add Property</Text><View style={{ width: 24 }} /></View><View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: keyboardOpen ? 8 : 36 }}>{steps.map((x, i) => { const stepNum = i + 1; const isCurrent = step === stepNum; const isPrevious = stepNum < step; return <Pressable key={x} onPress={() => { if (isPrevious) setStep(stepNum); }} disabled={!isPrevious} hitSlop={{ top: 12, bottom: 12, left: 6, right: 6 }} style={{ width: "24%", alignItems: "center" }}><View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: "#fff", backgroundColor: isCurrent ? "#fff" : "transparent", alignItems: "center", justifyContent: "center", opacity: isCurrent || isPrevious ? 1 : 0.6 }}><Text maxFontSizeMultiplier={1.3} style={{ color: isCurrent ? PURPLE : "#fff", fontSize: 11, fontWeight: isCurrent ? "700" : "500" }}>{stepNum}</Text></View><Text maxFontSizeMultiplier={1.3} style={{ textAlign: "center", lineHeight: 14, color: "#fff", opacity: isCurrent ? 1 : isPrevious ? 0.9 : 0.6, fontSize: 10, marginTop: 9, fontWeight: isCurrent ? "600" : "400" }}>{x}</Text></Pressable>; })}</View></View>
    <View style={{ flex: 1, backgroundColor: "#fff", borderTopLeftRadius: 23, borderTopRightRadius: 23, overflow: "hidden" }}><ScrollView automaticallyAdjustKeyboardInsets ref={scrollRef} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 21, paddingTop: 22, paddingBottom: 20 }}>{step === 1 ? renderStep1() : step === 2 ? renderStep2() : step === 3 ? renderStep3() : renderStep4()}</ScrollView>
      <View style={{ backgroundColor: "#fff", paddingTop: 8, paddingHorizontal: 19, paddingBottom: keyboardOpen && Platform.OS === "android" ? 8 : Platform.OS === "ios" ? 18 + insets.bottom : 66 + insets.bottom + 14 }}><TouchableOpacity hitSlop={{ top: 2, bottom: 2 }} disabled={busy} onPress={step === 4 ? submit : next} style={{ minHeight: 46, borderRadius: 9, backgroundColor: PURPLE, alignItems: "center", justifyContent: "center", shadowColor: PURPLE, shadowOpacity: .25, shadowRadius: 9, elevation: 5 }}>{busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: "#fff", fontSize: 15 }}>{step === 4 ? "Submit" : "Next"}</Text>}</TouchableOpacity></View></View>
    {picker && <Modal visible transparent animationType="slide" onRequestClose={() => setPicker(null)}><Pressable onPress={() => setPicker(null)} style={{ flex: 1, backgroundColor: "rgba(15,23,42,.42)", justifyContent: "flex-end" }}><Pressable onPress={() => {}} style={{ backgroundColor: "white", borderTopLeftRadius: 32, borderTopRightRadius: 32, maxHeight: "76%", padding: 22, paddingBottom: Math.max(28, insets.bottom) }}><View style={{ alignSelf: "center", height: 5, width: 42, borderRadius: 3, backgroundColor: "#D0D5DD", marginBottom: 19 }} /><View style={{ flexDirection: "row", alignItems: "center", marginBottom: 18 }}><View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: "#EEEDFF", alignItems: "center", justifyContent: "center", marginRight: 12 }}><Ionicons name={picker === "project" ? "business-outline" : "resize-outline"} size={21} color={PURPLE} /></View><View style={{ flex: 1 }}><Text style={{ fontSize: 18, fontWeight: "700", color: "#171B31" }}>{picker === "project" ? "Choose a live project" : "Choose area unit"}</Text><Text style={{ fontSize: 12, color: "#667085", marginTop: 2 }}>{picker === "project" ? "Your property will be added to this project." : "Used for both total and carpet area."}</Text></View></View><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>{loadingProjects && picker === "project" ? (<View style={{ paddingVertical: 32, alignItems: "center" }}><ActivityIndicator size="small" color={PURPLE} /><Text style={{ fontSize: 12, color: "#667085", marginTop: 8 }}>Loading projects...</Text></View>) : (<View style={picker === "unit" ? { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" } : {}}>{pickerItems.map(item => { const selected = picker === "project" ? details.projectId === item.id : details.areaUnit === item.name; return <Pressable key={item.id} onPress={() => { if (picker === "project") setDetails(d => ({ ...d, projectId: item.id })); else setDetails(d => ({ ...d, areaUnit: item.name })); setPicker(null); }} style={picker === "unit" ? { width: "48.5%", minHeight: 58, borderWidth: 1, borderColor: selected ? PURPLE : "#EAECF0", backgroundColor: selected ? "#F4F3FF" : "white", borderRadius: 14, paddingHorizontal: 14, marginBottom: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" } : { borderWidth: 1, borderColor: selected ? PURPLE : "#EAECF0", backgroundColor: selected ? "#F7F6FF" : "white", borderRadius: 16, padding: 15, marginBottom: 10, flexDirection: "row", alignItems: "center" }}><View style={picker === "project" ? { width: 36, height: 36, borderRadius: 12, backgroundColor: "#EEEDFF", alignItems: "center", justifyContent: "center", marginRight: 12 } : null}>{picker === "project" && <Ionicons name="business-outline" size={18} color={PURPLE} />}</View><View style={{ flex: 1 }}><Text numberOfLines={1} style={{ fontSize: 14, fontWeight: selected ? "700" : "600", color: "#171B31" }}>{item.name}</Text>{picker === "project" && <Text numberOfLines={1} style={{ fontSize: 11, color: "#667085", marginTop: 3 }}>{[item.city, item.state].filter(Boolean).join(", ") || "Live project"}</Text>}</View>{selected && <Ionicons name="checkmark-circle" size={20} color={PURPLE} />}</Pressable>; })}</View>)}{picker === "project" && !loadingProjects && pickerItems.length === 0 && (<View style={{ alignItems: "center", paddingVertical: 28 }}><Text style={{ textAlign: "center", color: "#667085", fontSize: 13, marginBottom: 12 }}>No live projects are available right now.</Text><TouchableOpacity onPress={loadProjects} style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: "#EEEDFF" }}><Text style={{ color: PURPLE, fontSize: 12, fontWeight: "600" }}>Retry</Text></TouchableOpacity></View>)}</ScrollView></Pressable></Pressable></Modal>}
    <LocationMapPicker visible={ownerMapVisible} initialAddress={{ location: owner.address }} onClose={() => setOwnerMapVisible(false)} onConfirm={(address) => { setOwner(o => ({ ...o, address: address.location || o.address })); setOwnerMapVisible(false); }} confirmLabel="Select Location" />
    <LocationMapPicker visible={propertyMapVisible} initialAddress={details} onClose={() => setPropertyMapVisible(false)} onConfirm={(address) => { setDetails(d => ({ ...d, location: address.location || d.location, city: address.city || d.city, state: address.state || d.state, pincode: address.pincode || d.pincode, latitude: address.latitude, longitude: address.longitude })); setPropertyMapVisible(false); }} confirmLabel="Select Location" />
  </SafeAreaView></FormViewport>;
}

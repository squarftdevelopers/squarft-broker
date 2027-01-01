import { useLayout } from "../../utils/useLayout";
import { pickUpload } from "../../utils/pickUpload";
import {
  Image,
  Text,
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { logout, deleteAccount, fetchUserProfile, fetchKyc, updateProfilePicture } from "../../store/slices/authSlice";
import { useEffect, useState, useMemo, useCallback } from "react";
import { sanitizeS3Url } from "../../utils/s3ImageUrl";
import SuccessNotice from "../../components/SuccessNotice";


const MENU_ITEMS = [
  { id: 1, label: "Home", icon: "home-outline", type: "ionicons" },
  { id: 2, label: "My added", icon: "plus-box-outline", type: "material-community" },
  {
    id: 3,
    label: "Term and conditions",
    icon: "file-document-outline",
    type: "material-community",
  },
  { id: 4, label: "Privacy Policy", icon: "shield-outline", type: "ionicons" },
  { id: 5, label: "Contact Us", icon: "call-outline", type: "ionicons" },
  { id: 7, label: "FAQs", icon: "help-circle-outline", type: "ionicons" },
];

export default function Settings() {
  const { width, height, fontScale, insets } = useLayout();
  const stackActions = width < 320 || width < 210 * fontScale + 96;
  const router = useRouter();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth?.user);
  const loading = useSelector((state) => state.auth?.loading);
  const kyc = useSelector((state) => state.auth?.kyc);
  const [changingPhoto, setChangingPhoto] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    dispatch(fetchUserProfile());
    dispatch(fetchKyc());
  }, [dispatch]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([
        dispatch(fetchUserProfile()),
        dispatch(fetchKyc()),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [dispatch]);

  const handleLogout = useCallback(() => {
    dispatch(logout());
    router.replace("/");
  }, [dispatch, router]);

  const handleDeleteAccount = useCallback(() => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete your account? This action is permanent and cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeletingAccount(true);
            try {
              await dispatch(deleteAccount()).unwrap();
              router.replace("/");
            } catch (err) {
              Alert.alert("Delete failed", err || "Unable to delete account. Please try again.");
            } finally {
              setDeletingAccount(false);
            }
          },
        },
      ]
    );
  }, [dispatch, router]);

  const handleChangePhoto = useCallback(async () => {
    if (changingPhoto || loading) return;

    const result = await pickUpload({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (result.canceled || !result.assets?.[0]) return;
    setChangingPhoto(true);
    try { await dispatch(updateProfilePicture(result.assets[0])).unwrap(); setSuccessMessage('Profile image updated'); }
    catch (error) { Alert.alert('Upload failed', error || 'Unable to update your profile image.'); }
    finally { setChangingPhoto(false); }
  }, [changingPhoto, loading, dispatch]);

  const displayName = useMemo(
    () => [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.full_name || user?.name || "User",
    [user?.first_name, user?.last_name, user?.full_name, user?.name]
  );
  const displayPhone = user?.phone || "N/A";
  const displayEmail = user?.email || "No email";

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
    setAvatarLoadError(false);
  }, [avatarUrl]);

  return (
    <View className="flex-1 bg-white">
      <SuccessNotice message={successMessage} onHide={() => setSuccessMessage("")} />
      <ExpoStatusBar style="light" />

      <View
        className="bg-[#4D45ED] h-[200px] w-full absolute top-0"
        style={{
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32
        }}
      >
        <View
          className="flex-row items-center justify-center w-full px-6"
          style={{ paddingTop: insets.top + 14 }}
        >
          <Text className="shrink text-white text-section font-lato-bold">Profile</Text>
        </View>
      </View>

      <View
        style={{
          position: 'absolute',
          left: -width * 0.38,
          top: height * 0.43,
          width: width * 0.85,
          height: width * 0.85,
          borderRadius: (width * 0.85) / 2,
          backgroundColor: 'rgba(180, 176, 240, 0.18)',
          zIndex: 0,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: width * 0.045 - width * 0.315,
          top: height * 0.43 + width * 0.425 - width * 0.315,
          width: width * 0.63,
          height: width * 0.63,
          borderRadius: (width * 0.63) / 2,
          backgroundColor: 'rgba(155, 149, 226, 0.19)',
          zIndex: 0,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: width * 0.045 - width * 0.15,
          top: height * 0.43 + width * 0.425 - width * 0.15,
          width: width * 0.30,
          height: width * 0.30,
          borderRadius: (width * 0.30) / 2,
          backgroundColor: 'rgba(120, 112, 210, 0.20)',
          zIndex: 0,
        }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#4A43EC"]}
            tintColor="#4A43EC"
          />
        }
        style={{ marginTop: insets.top + 62 }}
        contentContainerStyle={{ paddingTop: 20, paddingHorizontal: 20, paddingBottom: 96 + insets.bottom }}
      >
        <View
          className="bg-white rounded-[22px] p-4 mb-4"
          style={{
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 6,
            elevation: 5,
          }}
        >
          {loading ? (
            <View className="py-8 items-center">
              <ActivityIndicator size="large" color="#4D45ED" />
            </View>
          ) : (
            <>
              <View className="flex-row items-center mb-4">
                <Pressable onPress={handleChangePhoto} className="w-[55px] h-[55px] rounded-full bg-[#F0F0FF] items-center justify-center">
                  <View className="w-full h-full rounded-full overflow-hidden items-center justify-center">
                    {avatarUrl && !avatarLoadError ? (
                      <Image
                        source={{ uri: avatarUrl }}
                        className="w-full h-full rounded-full"
                        resizeMode="cover"
                        onError={() => setAvatarLoadError(true)}
                      />
                    ) : (
                      <Text className="text-[#4D45ED] font-bold text-xl">
                        {displayName.charAt(0).toUpperCase()}
                      </Text>
                    )}
                  </View>
                  <View className="absolute -right-1 -bottom-1 bg-[#4D45ED] rounded-full p-1"><Ionicons name="camera" size={12} color="white" /></View>
                </Pressable>
                <View className="ml-6 flex-1">
                  <Text className="text-body-lg text-[#272727] font-manrope-extrabold tracking-tight">
                    {displayName.toUpperCase()}
                  </Text>
                  <Text className="text-caption text-gray-400 mt-0.5 font-manrope">
                    {displayPhone}
                  </Text>
                  {displayEmail !== "No email" && displayEmail !== "No email provided" && (
                    <Text className="text-fine text-gray-400 mt-0.5 font-manrope">
                      {displayEmail}
                    </Text>
                  )}
                </View>
              </View>

              <View style={{ flexDirection: stackActions ? "column" : "row", gap: 16 }}>
                <Pressable
                  onPress={() => router.push("/(screens)/wallet")}
                  className="bg-[#E1E0FF] rounded-[14px] p-3 flex-row items-center justify-between min-h-[65px]"
                  style={stackActions ? undefined : { flex: 1 }}
                >
                  <Text className="shrink text-body text-[#1E1E1E] font-lato-bold">Wallet</Text>
                  <View className="bg-[#1C1C1C] p-1.5 rounded-[10px] items-center justify-center">
                    <MaterialCommunityIcons name="wallet" size={16} color="white" />
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => router.push("/(screens)/kyc")}
                  className="bg-[#E1E0FF] rounded-[14px] p-3 flex-row items-center justify-between min-h-[65px]"
                  style={stackActions ? undefined : { flex: 1 }}
                >
                  <Text className="shrink text-body text-[#1E1E1E] font-lato-bold">Document</Text>
                  <View className="bg-[#1C1C1C] p-1.5 rounded-[10px] items-center justify-center">
                    <MaterialCommunityIcons name="file-document" size={16} color="white" />
                  </View>
                </Pressable>
              </View>
            </>
          )}
        </View>

        <View
          className="rounded-[24px] p-1 mb-3 border border-gray-200"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.6)',
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.04,
            shadowRadius: 10,
          }}
        >
          {MENU_ITEMS.map((item) => (
            <Pressable
              key={item.id}
              className="py-2.5 px-5 flex-row items-center"
              onPress={() => {
                if (item.id === 1) router.push("/home");
                if (item.id === 2) router.push("/favourite");
                if (item.id === 3) router.push("/(screens)/terms-and-conditions");
                if (item.id === 4) router.push("/(screens)/privacy-policy");
                if (item.id === 5) router.push("/(screens)/contact-us");
                if (item.id === 7) router.push("/(screens)/faqs");
              }}
            >
              <View className="w-8 items-center mr-4">
                {item.type === "ionicons" ? (
                  <Ionicons name={item.icon} size={20} color="#374151" />
                ) : item.type === "material" ? (
                  <MaterialIcons name={item.icon} size={20} color="#374151" />
                ) : (
                  <MaterialCommunityIcons name={item.icon} size={20} color="#374151" />
                )}
              </View>
              <Text className="shrink text-body text-[#333] font-lato-medium">{item.label}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={handleLogout}
          disabled={deletingAccount}
          className="rounded-[24px] py-2.5 items-center flex-row justify-center border border-gray-200 mb-2"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.6)',
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.04,
            shadowRadius: 10,
          }}
        >
          <MaterialCommunityIcons name="logout" size={20} color="#FF3B30" style={{ marginRight: 10 }} />
          <Text maxFontSizeMultiplier={1.3} className="shrink text-button text-[#4D45ED] font-lato-bold">Logout</Text>
        </Pressable>

        <Pressable
          onPress={handleDeleteAccount}
          disabled={deletingAccount}
          className="rounded-[24px] py-2.5 items-center flex-row justify-center border border-red-200"
          style={{
            backgroundColor: '#FEF2F2',
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.04,
            shadowRadius: 10,
          }}
        >
          {deletingAccount ? (
            <ActivityIndicator size="small" color="#DC2626" />
          ) : (
            <>
              <Ionicons name="trash-outline" size={19} color="#DC2626" style={{ marginRight: 8 }} />
              <Text maxFontSizeMultiplier={1.3} className="shrink text-button text-[#DC2626] font-lato-bold">Delete Account</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </View>
  );
}

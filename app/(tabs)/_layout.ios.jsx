import { Redirect, useRouter } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { DynamicColorIOS } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import { clearCurrentItem } from "../../store/slices/myAddedSlice";
import KycModal from "../../components/KycModal";

const TAB_COLOR = "#4A43EC";

export default function TabsLayout() {
    const router = useRouter();
    const dispatch = useDispatch();
    const { isLoggedIn, authChecked } = useSelector((state) => state.auth);
    const insets = useSafeAreaInsets();
    const openFreshAddProperty = () => {
        dispatch(clearCurrentItem());
        router.replace(`/(tabs)/addProperty?fresh=${Date.now()}`);
    };

    if (authChecked && !isLoggedIn) {
        return <Redirect href="/(auth)/login" />;
    }

    return (
        <>
            <NativeTabs
                backBehavior="history"
                tintColor={DynamicColorIOS({ light: TAB_COLOR, dark: "#D0CCFF" })}
            >
                <NativeTabs.Trigger name="home">
                    <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
                    <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} />
                </NativeTabs.Trigger>
                <NativeTabs.Trigger name="favourite">
                    <NativeTabs.Trigger.Label>My Added</NativeTabs.Trigger.Label>
                    <NativeTabs.Trigger.Icon sf={{ default: "bookmark", selected: "bookmark.fill" }} />
                </NativeTabs.Trigger>
                {/* Handle taps ourselves while still allowing direct navigation to the form. */}
                <NativeTabs.Trigger
                    name="addProperty"
                    disabled
                    listeners={{ tabPress: openFreshAddProperty }}
                >
                    <NativeTabs.Trigger.Label>Add</NativeTabs.Trigger.Label>
                    <NativeTabs.Trigger.Icon sf={{ default: "plus.circle", selected: "plus.circle.fill" }} />
                </NativeTabs.Trigger>
                <NativeTabs.Trigger name="discount">
                    <NativeTabs.Trigger.Label>Commission</NativeTabs.Trigger.Label>
                    <NativeTabs.Trigger.Icon sf={{ default: "tag", selected: "tag.fill" }} />
                </NativeTabs.Trigger>
                <NativeTabs.Trigger name="settings">
                    <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
                    <NativeTabs.Trigger.Icon sf={{ default: "gearshape", selected: "gearshape.fill" }} />
                </NativeTabs.Trigger>
            </NativeTabs>
            <KycModal insets={insets} />
        </>
    );
}

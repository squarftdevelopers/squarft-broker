import { Platform, TextInput } from "react-native";

const centered = { textAlignVertical: "center", includeFontPadding: false };
const topAligned = { textAlignVertical: "top" };

// React 19 forwards the ref in props, including OTP focus and selection methods.
export default function FormInput({ multiline, style, ...props }) {
  const alignment = multiline ? topAligned : centered;
  return (
    <TextInput
      multiline={multiline}
      maxFontSizeMultiplier={multiline ? undefined : 1.5}
      {...props}
      style={Platform.OS === "android" ? [alignment, style] : style}
    />
  );
}

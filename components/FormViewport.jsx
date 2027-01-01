import { KeyboardAvoidingView, Platform } from "react-native";

// Edge-to-edge Android windows can remain full height with adjustResize.
// Measure overlap at the screen root. iOS uses native ScrollView keyboard insets.
export default function FormViewport({ children }) {
  if (Platform.OS !== "android") return children;
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      {children}
    </KeyboardAvoidingView>
  );
}

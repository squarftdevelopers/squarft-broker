import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function useLayout() {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const availableHeight = Math.max(0, window.height - insets.top - insets.bottom);
  const compact = window.width < 375 || availableHeight < 650;
  const gutter = compact ? 16 : 24;
  return {
    ...window,
    insets,
    availableHeight,
    compact,
    gutter,
    dialogHeight: Math.max(0, availableHeight - 2 * gutter),
  };
}

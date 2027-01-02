import { View } from "react-native";

// Preserve the original rows even before the first layout pass.
const widths = { category: "48.5%", subtype: "23.5%", configuration: "30%", listing: "48.5%" };

export const compactLabel = {
  numberOfLines: 1,
  adjustsFontSizeToFit: true,
  minimumFontScale: 0.8,
  maxFontSizeMultiplier: 1.2,
};

export default function PropertyTypeGrid({ items, children, style, variant = "subtype" }) {
  const subtype = variant === "subtype";
  return (
    <View style={[{
      flexDirection: "row",
      flexWrap: subtype ? "nowrap" : "wrap",
      justifyContent: subtype ? "flex-start" : "space-between",
      columnGap: subtype ? "2%" : 0,
      rowGap: 8,
    }, style]}>
      {items.map(item => children(item, widths[variant]))}
    </View>
  );
}

import { useState } from "react";
import { useWindowDimensions, View } from "react-native";

const GAP = 8;

// Each layout reserves space for the longest label plus borders and padding.
const layouts = {
  subtype: { columns: 4, label: 66, padding: 18 },
  category: { columns: 2, label: 94, padding: 26 },
  configuration: { columns: 3, label: 58, padding: 16 },
  listing: { columns: 2, label: 106, padding: 38 },
};

export default function PropertyTypeGrid({ items, children, style, variant = "subtype" }) {
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const layout = layouts[variant];
  const minimum = layout.label * Math.max(1, fontScale) + layout.padding;
  const capacity = Math.floor((width + GAP) / (minimum + GAP));
  // Keep the four residential choices balanced when they need two rows.
  const limit = variant === "subtype" ? Math.min(items.length, layout.columns) : layout.columns;
  const columns = Math.max(1, Math.min(limit, capacity === 3 && limit === 4 ? 2 : capacity));
  const tileWidth = width
    ? Math.floor((width - GAP * (columns - 1)) / columns)
    : "100%";

  return (
    <View
      style={[{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: GAP }, style]}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
    >
      {items.map(item => children(item, tileWidth))}
    </View>
  );
}

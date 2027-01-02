import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { SvgXml } from "react-native-svg";

const CategoryTile = ({ item, onPress, width }) => {
    return (
        <Pressable
            onPress={() => onPress(item.id)}
            style={{ width, minHeight: 96, paddingVertical: 12, paddingHorizontal: 6 }}
            className="bg-[#F4F7FF] rounded-[18px] items-center justify-center active:bg-[#4A43EC]"
        >
            {({ pressed }) => (
                <View className="items-center justify-center">
                    <View className="justify-center items-center mb-3">
                        <SvgXml
                            xml={item.iconXml}
                            width={28}
                            height={28}
                            color={pressed ? "#fff" : "#000"}
                        />
                    </View>
                    <Text
                        className={`text-center text-caption font-lato-bold tracking-[0.5px] uppercase ${pressed ? "text-white" : "text-gray-700"}`}
                    >
                        {item.label}
                    </Text>
                </View>
            )}
        </Pressable>
    );
};

export default CategoryTile;

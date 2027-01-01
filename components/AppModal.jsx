import { useLayout } from "../utils/useLayout";
import React, { useEffect, useState } from "react";
import { ScrollView, Alert, Modal, Pressable, StyleSheet, Text, View } from "react-native";

let alertHandler = null;
let originalAlert = null;

const installAlertOverride = () => {
    if (originalAlert) return;
    originalAlert = Alert.alert;
    Alert.alert = (title, message, buttons, options) => {
        if (alertHandler) {
            alertHandler({ title, message, buttons, options });
            return;
        }
        originalAlert(title, message, buttons, options);
    };
};

installAlertOverride();

export const setAppAlertHandler = (handler) => {
    alertHandler = handler;
};

export function AppModalProvider({ children }) {
    const { dialogHeight } = useLayout();
    const [alertConfig, setAlertConfig] = useState(null);

    useEffect(() => {
        setAppAlertHandler(setAlertConfig);
        return () => setAppAlertHandler(null);
    }, []);

    const dismiss = () => {
        if (alertConfig?.options?.cancelable === false) return;
        setAlertConfig(null);
        alertConfig?.options?.onDismiss?.();
    };

    const pressButton = (button) => {
        setAlertConfig(null);
        button?.onPress?.();
    };

    const buttons = alertConfig?.buttons?.length ? alertConfig.buttons : [{ text: "OK" }];
    const hasOptions = buttons.length >= 2;

    return (
        <>
            {children}
            <Modal
                visible={!!alertConfig}
                transparent
                animationType="fade"
                onRequestClose={dismiss}
                statusBarTranslucent
            >
                <Pressable style={styles.backdrop} onPress={dismiss}>
                    <Pressable style={[styles.card, { maxHeight: dialogHeight }]} onPress={(event) => event.stopPropagation()}>
                        <ScrollView style={{ flexGrow: 0 }}>
                            {alertConfig?.title ? <Text style={styles.title}>{alertConfig.title}</Text> : null}
                            {alertConfig?.message ? <Text style={styles.message}>{alertConfig.message}</Text> : null}

                            {hasOptions ? (
                                <View style={styles.optionList}>
                                    {buttons.map((button, index) => {
                                        const cancel = button.style === "cancel";
                                        const destructive = button.style === "destructive";
                                        return (
                                            <Pressable
                                                key={`${button.text || "option"}-${index}`}
                                                onPress={() => pressButton(button)}
                                                style={({ pressed }) => [
                                                    styles.optionButton,
                                                    cancel && styles.optionCancel,
                                                    destructive && styles.optionDestructive,
                                                    pressed && styles.pressed,
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.optionText,
                                                        (cancel || destructive) && styles.optionSpecialText,
                                                    ]}
                                                >
                                                    {button.text || "OK"}
                                                </Text>
                                            </Pressable>
                                        );
                                    })}
                                </View>
                            ) : (
                                <View style={[styles.actions, buttons.length === 1 && styles.singleAction]}>
                                    {buttons.map((button, index) => {
                                        const cancel = button.style === "cancel";
                                        const destructive = button.style === "destructive";
                                        return (
                                            <Pressable
                                                key={`${button.text || "button"}-${index}`}
                                                onPress={() => pressButton(button)}
                                                style={({ pressed }) => [
                                                    styles.button,
                                                    cancel && styles.cancelButton,
                                                    destructive && styles.destructiveButton,
                                                    buttons.length > 1 && styles.multiButton,
                                                    buttons.length === 1 && styles.singleButton,
                                                    pressed && styles.pressed,
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.buttonText,
                                                        cancel && styles.cancelText,
                                                        destructive && styles.destructiveText,
                                                        buttons.length === 1 && !cancel && !destructive && styles.singleButtonText,
                                                    ]}
                                                >
                                                    {button.text || "OK"}
                                                </Text>
                                            </Pressable>
                                        );
                                    })}
                                </View>
                            )}
                        </ScrollView>
                    </Pressable>
                </Pressable>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(17, 24, 39, 0.48)",
        paddingHorizontal: 24,
    },
    card: {
        width: "100%",
        maxWidth: 380,
        borderRadius: 22,
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 20,
        paddingTop: 24,
        paddingBottom: 18,
        elevation: 12,
    },
    title: {
        color: "#111827",
        fontSize: 18,
        lineHeight: 24,
        fontFamily: "Manrope-Bold",
        textAlign: "center",
        marginBottom: 8,
    },
    message: {
        color: "#4B5563",
        fontSize: 14,
        lineHeight: 21,
        fontFamily: "Manrope-Regular",
        textAlign: "center",
    },
    optionList: {
        marginTop: 22,
        gap: 10,
    },
    optionButton: {
        minHeight: 52,
        width: "100%",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 14,
    },
    optionText: {
        color: "#4A43EC",
        fontSize: 15,
        lineHeight: 20,
        fontFamily: "Manrope-SemiBold",
        textAlign: "center",
        width: "100%",
    },
    optionSpecialText: {
        color: "#4A43EC",
    },
    optionCancel: {
        backgroundColor: "#F3F4F6",
        borderColor: "#F3F4F6",
        marginTop: 2,
    },
    optionCancelText: { color: "#374151" },
    optionDestructive: { backgroundColor: "#FEF2F2", borderColor: "#FECACA" },
    optionDestructiveText: { color: "#DC2626" },
    actions: {
        flexDirection: "row",
        gap: 10,
        marginTop: 22,
    },
    singleAction: { flexDirection: "column" },
    singleButton: { backgroundColor: "#4A43EC", borderColor: "#4A43EC" },
    singleButtonText: { color: "#FFFFFF" },
    button: {
        minHeight: 48,
        borderRadius: 12,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 18,
    },
    multiButton: { flex: 1 },
    buttonText: {
        color: "#4A43EC",
        fontSize: 14,
        fontFamily: "Manrope-SemiBold",
    },
    cancelButton: { backgroundColor: "#F3F4F6", borderColor: "#F3F4F6" },
    cancelText: { color: "#374151" },
    destructiveButton: { backgroundColor: "#FEF2F2", borderWidth: 1, borderColor: "#FECACA" },
    destructiveText: { color: "#DC2626" },
    pressed: { opacity: 0.75 },
});

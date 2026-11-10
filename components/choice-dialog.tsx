import { ThemedText } from '@/components/themed-text';
import { Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';

export interface DialogButton {
    label: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'cancel';
    disabled?: boolean;
}

interface ChoiceDialogProps {
    visible: boolean;
    title: string;
    message: string;
    buttons: DialogButton[];
    onDismiss?: () => void;
}

// An overlay rather than a second native Modal: stacking modals is unreliable on iOS,
// and Alert.alert does nothing on web. Render it inside a full-screen parent.
export function ChoiceDialog({ visible, title, message, buttons, onDismiss }: ChoiceDialogProps) {
    if (!visible) return null;

    return (
        <View style={styles.overlay}>
            <Pressable
                style={StyleSheet.absoluteFill}
                onPress={onDismiss}
                accessible={false}
            />
            <View style={styles.dialog}>
                <ThemedText style={styles.title} lightColor="#000" darkColor="#000">
                    {title}
                </ThemedText>
                <ThemedText style={styles.message} lightColor="#444" darkColor="#444">
                    {message}
                </ThemedText>

                <View style={styles.buttons}>
                    {buttons.map((button) => {
                        const variant = button.variant ?? 'secondary';
                        return (
                            <TouchableOpacity
                                key={button.label}
                                style={[
                                    styles.button,
                                    styles[`${variant}Button`],
                                    button.disabled && styles.disabledButton,
                                ]}
                                onPress={button.onPress}
                                disabled={button.disabled}
                                accessibilityRole="button"
                                accessibilityState={{ disabled: !!button.disabled }}
                            >
                                <ThemedText
                                    style={[
                                        styles.buttonText,
                                        styles[`${variant}Text`],
                                        button.disabled && styles.disabledText,
                                    ]}
                                >
                                    {button.label}
                                </ThemedText>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        zIndex: 100,
    },
    dialog: {
        width: '100%',
        maxWidth: 400,
        borderRadius: 20,
        padding: 24,
        backgroundColor: '#fff',
        gap: 10,
    },
    title: {
        fontSize: 18,
        lineHeight: 24,
        fontWeight: 'bold',
    },
    message: {
        fontSize: 15,
        lineHeight: 21,
    },
    buttons: {
        marginTop: 10,
        gap: 10,
    },
    button: {
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    primaryButton: {
        backgroundColor: '#177BDE',
    },
    secondaryButton: {
        backgroundColor: '#EEF0F2',
    },
    cancelButton: {
        backgroundColor: 'transparent',
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
        lineHeight: 20,
    },
    primaryText: {
        color: '#fff',
    },
    secondaryText: {
        color: '#000',
    },
    cancelText: {
        color: '#777',
    },
    disabledButton: {
        backgroundColor: '#E4E6E8',
    },
    disabledText: {
        color: '#A9ADB1',
    },
});

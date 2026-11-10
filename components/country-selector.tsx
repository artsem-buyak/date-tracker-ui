import { ChoiceDialog, DialogButton } from '@/components/choice-dialog';
import { CountryList } from '@/components/country-list';
import { FlagCircle } from '@/components/flag-circle';
import { ThemedText } from '@/components/themed-text';
import { formatCountryNames, getCountryName, MAX_COUNTRIES_PER_DAY } from '@/utils/day-countries';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';

interface CountrySelectorProps {
    visible: boolean;
    selectedDate: Date | null;
    dayCountries: string[];
    onSetCountry: (code: string) => void;
    onAddCountry: (code: string) => void;
    onReplaceCountryAt: (index: number, code: string) => void;
    onRemoveCountry: (code: string) => void;
    onClose: () => void;
}

export function CountrySelector({
    visible,
    selectedDate,
    dayCountries,
    onSetCountry,
    onAddCountry,
    onReplaceCountryAt,
    onRemoveCountry,
    onClose,
}: CountrySelectorProps) {
    const [pendingCode, setPendingCode] = useState<string | null>(null);

    useEffect(() => {
        if (!visible) setPendingCode(null);
    }, [visible]);

    const dateLabel = selectedDate
        ? selectedDate.toLocaleDateString('en-US', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
          })
        : '';

    const handleSelectCountry = (code: string) => {
        if (dayCountries.includes(code)) {
            onClose();
            return;
        }

        if (dayCountries.length === 0) {
            onSetCountry(code);
            onClose();
            return;
        }

        setPendingCode(code);
    };

    const resolve = (action: () => void) => {
        action();
        setPendingCode(null);
        onClose();
    };

    const buildDialogButtons = (code: string): DialogButton[] => {
        const isFull = dayCountries.length >= MAX_COUNTRIES_PER_DAY;

        if (!isFull) {
            return [
                { label: 'Add', variant: 'primary', onPress: () => resolve(() => onAddCountry(code)) },
                { label: 'Replace', variant: 'secondary', onPress: () => resolve(() => onSetCountry(code)) },
                { label: 'Cancel', variant: 'cancel', onPress: () => setPendingCode(null) },
            ];
        }

        return [
            { label: 'Add', variant: 'primary', disabled: true, onPress: () => {} },
            ...dayCountries.map(
                (existing, index): DialogButton => ({
                    label: `Replace ${getCountryName(existing)}`,
                    variant: 'primary',
                    onPress: () => resolve(() => onReplaceCountryAt(index, code)),
                })
            ),
            { label: 'Cancel', variant: 'cancel', onPress: () => setPendingCode(null) },
        ];
    };

    const dialogMessage = (code: string) =>
        dayCountries.length < MAX_COUNTRIES_PER_DAY
            ? `This day already has country - ${getCountryName(dayCountries[0])}. Add ${getCountryName(
                  code
              )} or replace?`
            : `This day already has ${MAX_COUNTRIES_PER_DAY} countries - ${formatCountryNames(
                  dayCountries
              )}. A day can hold up to ${MAX_COUNTRIES_PER_DAY} countries, so ${getCountryName(
                  code
              )} can only replace one of them.`;

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <Pressable style={styles.overlayTouchable} onPress={onClose} />
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <ThemedText type="subtitle" style={styles.modalTitle}>
                            Select Country
                        </ThemedText>
                        {!!dateLabel && <ThemedText style={styles.modalSubtitle}>{dateLabel}</ThemedText>}
                        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                            <ThemedText style={styles.closeButtonText}>✕</ThemedText>
                        </TouchableOpacity>
                    </View>

                    {dayCountries.length > 0 && (
                        <View style={styles.currentSection}>
                            <ThemedText style={styles.currentLabel} lightColor="#777" darkColor="#777">
                                On this day
                            </ThemedText>
                            <View style={styles.chips}>
                                {dayCountries.map((code) => (
                                    <View key={code} style={styles.chip}>
                                        <FlagCircle codes={[code]} size={24} />
                                        <ThemedText
                                            style={styles.chipText}
                                            lightColor="#000"
                                            darkColor="#000"
                                        >
                                            {getCountryName(code)}
                                        </ThemedText>
                                        <TouchableOpacity
                                            style={styles.chipRemove}
                                            onPress={() => onRemoveCountry(code)}
                                            accessibilityLabel={`Remove ${getCountryName(code)}`}
                                        >
                                            <ThemedText style={styles.chipRemoveText}>✕</ThemedText>
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}

                    <CountryList onSelectCountry={handleSelectCountry} selectedCodes={dayCountries} />
                </View>

                <ChoiceDialog
                    visible={pendingCode !== null}
                    title={dateLabel}
                    message={pendingCode ? dialogMessage(pendingCode) : ''}
                    buttons={pendingCode ? buildDialogButtons(pendingCode) : []}
                    onDismiss={() => setPendingCode(null)}
                />
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    overlayTouchable: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        height: '80%',
        paddingBottom: 40,
        backgroundColor: '#fff',
    },
    modalHeader: {
        padding: 20,
        paddingBottom: 15,
        backgroundColor: '#177BDE',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
    },
    modalSubtitle: {
        marginTop: 2,
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.85)',
    },
    currentSection: {
        paddingHorizontal: 16,
        paddingTop: 14,
        gap: 8,
        backgroundColor: '#fff',
    },
    currentLabel: {
        fontSize: 13,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    chips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 6,
        paddingLeft: 6,
        paddingRight: 4,
        borderRadius: 20,
        backgroundColor: '#EEF0F2',
    },
    chipText: {
        fontSize: 15,
    },
    chipRemove: {
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    chipRemoveText: {
        fontSize: 14,
        lineHeight: 18,
        color: '#777',
    },
    closeButton: {
        position: 'absolute',
        right: 20,
        top: 20,
        width: 30,
        height: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButtonText: {
        fontSize: 24,
        color: '#fff',
    },
});

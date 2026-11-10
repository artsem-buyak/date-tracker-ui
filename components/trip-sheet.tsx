import { ChoiceDialog, DialogButton } from '@/components/choice-dialog';
import { CountryList } from '@/components/country-list';
import { FlagCircle } from '@/components/flag-circle';
import { RangeCalendar } from '@/components/range-calendar';
import { ThemedText } from '@/components/themed-text';
import {
    DayCountries,
    dateRangeKeys,
    findTripConflicts,
    formatCountryNames,
    formatDateLabel,
    getCountryName,
    MAX_COUNTRIES_PER_DAY,
    TripMode,
} from '@/utils/day-countries';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

interface TripSheetProps {
    visible: boolean;
    dayCountries: DayCountries;
    initialMonth?: Date;
    initialStart?: Date | null;
    onApplyTrip: (code: string, dateKeys: string[], mode: TripMode) => void;
    onClose: () => void;
}

export function TripSheet({
    visible,
    dayCountries,
    initialMonth,
    initialStart,
    onApplyTrip,
    onClose,
}: TripSheetProps) {
    const [code, setCode] = useState<string | null>(null);
    const [start, setStart] = useState<Date | null>(null);
    const [end, setEnd] = useState<Date | null>(null);
    const [month, setMonth] = useState(() => initialMonth ?? new Date());
    const [pickingCountry, setPickingCountry] = useState(false);
    const [conflictsVisible, setConflictsVisible] = useState(false);

    useEffect(() => {
        if (!visible) return;
        setCode(null);
        setStart(initialStart ?? null);
        setEnd(null);
        setMonth(initialStart ?? initialMonth ?? new Date());
        setPickingCountry(false);
        setConflictsVisible(false);
    }, [visible, initialMonth, initialStart]);

    const handleSelectDate = (date: Date) => {
        if (!start || end) {
            setStart(date);
            setEnd(null);
            return;
        }

        if (date < start) {
            setEnd(start);
            setStart(date);
        } else {
            setEnd(date);
        }
    };

    const dateKeys = start ? dateRangeKeys(start, end ?? start) : [];
    const conflicts = code ? findTripConflicts(dayCountries, dateKeys, code) : null;
    const canSave = !!code && !!start;

    const apply = (mode: TripMode) => {
        if (!code || dateKeys.length === 0) return;
        onApplyTrip(code, dateKeys, mode);
        setConflictsVisible(false);
        onClose();
    };

    const handleSave = () => {
        if (!canSave || !conflicts) return;
        if (conflicts.conflictKeys.length === 0) {
            apply('add');
            return;
        }
        setConflictsVisible(true);
    };

    const canAdd = !!conflicts && conflicts.addableKeys.length > 0;

    const conflictMessage = () => {
        if (!conflicts || !code) return '';
        const { conflictKeys, allKeys, conflictCodes, fullKeys } = conflicts;
        const name = getCountryName(code);
        const dayWord = conflictKeys.length === 1 ? 'day' : 'days';
        let message = `${conflictKeys.length} of ${allKeys.length} ${dayWord} already ${
            conflictKeys.length === 1 ? 'has' : 'have'
        } a country (${formatCountryNames(conflictCodes)}). ${
            canAdd ? `Add ${name} or replace?` : `Replace them with ${name}?`
        }`;

        if (!canAdd) {
            message += `\n\nAdd is not available: every day of this trip already has ${MAX_COUNTRIES_PER_DAY} countries or ${name}.`;
        } else if (fullKeys.length > 0) {
            message += `\n\nAdd: ${fullKeys.length} ${
                fullKeys.length === 1 ? 'day' : 'days'
            } already with ${MAX_COUNTRIES_PER_DAY} countries will be kept as ${
                fullKeys.length === 1 ? 'it is' : 'they are'
            }.`;
        }
        return message;
    };

    const conflictButtons: DialogButton[] = [
        { label: 'Add', variant: 'primary', disabled: !canAdd, onPress: () => apply('add') },
        { label: 'Replace', variant: canAdd ? 'secondary' : 'primary', onPress: () => apply('replace') },
        { label: 'Cancel', variant: 'cancel', onPress: () => setConflictsVisible(false) },
    ];

    const rangeLabel = () => {
        if (!start) return 'Pick the first day';
        if (!end) return `${formatDateLabel(start)} — pick the last day`;
        return `${formatDateLabel(start)} → ${formatDateLabel(end)} · ${dateKeys.length} ${
            dateKeys.length === 1 ? 'day' : 'days'
        }`;
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <Pressable style={styles.overlayTouchable} onPress={onClose} />
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <ThemedText type="subtitle" style={styles.modalTitle}>
                            {pickingCountry ? 'Select Country' : 'Add Trip'}
                        </ThemedText>
                        <TouchableOpacity
                            style={styles.closeButton}
                            onPress={() => (pickingCountry ? setPickingCountry(false) : onClose())}
                        >
                            <ThemedText style={styles.closeButtonText}>
                                {pickingCountry ? '‹' : '✕'}
                            </ThemedText>
                        </TouchableOpacity>
                    </View>

                    {pickingCountry ? (
                        <CountryList
                            onSelectCountry={(selected) => {
                                setCode(selected);
                                setPickingCountry(false);
                            }}
                            selectedCodes={code ? [code] : []}
                        />
                    ) : (
                        <>
                            <ScrollView
                                style={styles.body}
                                contentContainerStyle={styles.bodyContent}
                                keyboardShouldPersistTaps="handled"
                            >
                                <ThemedText style={styles.label} lightColor="#777" darkColor="#777">
                                    Country
                                </ThemedText>
                                <TouchableOpacity
                                    style={styles.countryButton}
                                    onPress={() => setPickingCountry(true)}
                                >
                                    {code ? (
                                        <>
                                            <FlagCircle codes={[code]} size={32} />
                                            <ThemedText
                                                style={styles.countryButtonText}
                                                lightColor="#000"
                                                darkColor="#000"
                                            >
                                                {getCountryName(code)}
                                            </ThemedText>
                                        </>
                                    ) : (
                                        <ThemedText
                                            style={styles.countryButtonText}
                                            lightColor="#999"
                                            darkColor="#999"
                                        >
                                            Choose a country
                                        </ThemedText>
                                    )}
                                    <ThemedText style={styles.chevron}>›</ThemedText>
                                </TouchableOpacity>

                                <ThemedText style={styles.label} lightColor="#777" darkColor="#777">
                                    Dates
                                </ThemedText>
                                <RangeCalendar
                                    month={month}
                                    onMonthChange={setMonth}
                                    start={start}
                                    end={end}
                                    onSelectDate={handleSelectDate}
                                />
                                <ThemedText style={styles.rangeLabel} lightColor="#444" darkColor="#444">
                                    {rangeLabel()}
                                </ThemedText>
                            </ScrollView>

                            <TouchableOpacity
                                style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}
                                onPress={handleSave}
                                disabled={!canSave}
                            >
                                <ThemedText style={styles.saveButtonText}>Add Trip</ThemedText>
                            </TouchableOpacity>
                        </>
                    )}
                </View>

                <ChoiceDialog
                    visible={conflictsVisible}
                    title="Days already taken"
                    message={conflictMessage()}
                    buttons={conflictButtons}
                    onDismiss={() => setConflictsVisible(false)}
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
        paddingBottom: 20,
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
        lineHeight: 28,
        color: '#fff',
    },
    body: {
        flex: 1,
        backgroundColor: '#fff',
    },
    bodyContent: {
        padding: 20,
        gap: 8,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginTop: 8,
    },
    countryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: 16,
        backgroundColor: '#EEF0F2',
        marginBottom: 8,
    },
    countryButtonText: {
        flex: 1,
        fontSize: 16,
    },
    chevron: {
        fontSize: 22,
        color: '#999',
    },
    rangeLabel: {
        fontSize: 15,
        marginTop: 10,
        textAlign: 'center',
    },
    saveButton: {
        margin: 20,
        marginTop: 10,
        padding: 16,
        backgroundColor: '#177BDE',
        borderRadius: 12,
        alignItems: 'center',
    },
    saveButtonDisabled: {
        opacity: 0.4,
    },
    saveButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});

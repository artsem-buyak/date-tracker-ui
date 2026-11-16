import { Calendar } from '@/components/calendar';
import { CountrySelector } from '@/components/country-selector';
import { FlagCircle } from '@/components/flag-circle';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TripSheet } from '@/components/trip-sheet';
import { useSavedDayCountries } from '@/hooks/use-saved-day-countries';
import {
    addCountryToDay,
    applyTrip,
    countCountryDays,
    DayCountries,
    getDayCountries,
    removeCountryFromDay,
    replaceCountryAt,
    setDayCountry,
    toDateKey,
    TripMode,
} from '@/utils/day-countries';
import * as SplashScreen from 'expo-splash-screen';
import { Dispatch, SetStateAction, useEffect, useMemo, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

const travelIcon = require('@/assets/images/travel-icon.png');

export default function HomeScreen() {
    const { loaded, dayCountries, setDayCountries } = useSavedDayCountries();

    useEffect(() => {
        // Kept up since app/_layout.tsx; no-op on web.
        if (loaded) SplashScreen.hideAsync().catch(() => {});
    }, [loaded]);

    // Until the saved days are read: only the background, nothing to see or tap.
    if (!loaded) return <ThemedView style={styles.container} />;

    return <Home dayCountries={dayCountries} setDayCountries={setDayCountries} />;
}

interface HomeProps {
    dayCountries: DayCountries;
    setDayCountries: Dispatch<SetStateAction<DayCountries>>;
}

function Home({ dayCountries, setDayCountries }: HomeProps) {
    const [showCountrySelector, setShowCountrySelector] = useState(false);
    const [showTripSheet, setShowTripSheet] = useState(false);
    const [currentSelectedDate, setCurrentSelectedDate] = useState<Date | null>(null);
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const monthScrollViewRef = useRef<ScrollView>(null);

    // Scroll to current month on mount and when month changes
    useEffect(() => {
        const monthIndex = currentMonth.getMonth();
        const buttonWidth = 72; // 60px width + 12px gap
        const scrollPosition = monthIndex * buttonWidth - 150; // Center the selected month

        setTimeout(() => {
            monthScrollViewRef.current?.scrollTo({
                x: Math.max(0, scrollPosition),
                animated: true,
            });
        }, 100);
    }, [currentMonth]);

    // Calculate country counts dynamically
    const countryCounts = useMemo(() => countCountryDays(dayCountries), [dayCountries]);

    const selectedDateKey = currentSelectedDate ? toDateKey(currentSelectedDate) : null;
    const selectedDayCountries = selectedDateKey ? getDayCountries(dayCountries, selectedDateKey) : [];

    const handleDatePress = (date: Date) => {
        setCurrentSelectedDate(date);
        setShowCountrySelector(true);
    };

    const handleSetCountry = (code: string) => {
        if (!selectedDateKey) return;
        setDayCountries((days) => setDayCountry(days, selectedDateKey, code));
    };

    const handleAddCountry = (code: string) => {
        if (!selectedDateKey) return;
        setDayCountries((days) => addCountryToDay(days, selectedDateKey, code));
    };

    const handleReplaceCountryAt = (index: number, code: string) => {
        if (!selectedDateKey) return;
        setDayCountries((days) => replaceCountryAt(days, selectedDateKey, index, code));
    };

    const handleRemoveCountry = (code: string) => {
        if (!selectedDateKey) return;
        setDayCountries((days) => removeCountryFromDay(days, selectedDateKey, code));
    };

    const handleApplyTrip = (code: string, dateKeys: string[], mode: TripMode) => {
        setDayCountries((days) => applyTrip(days, dateKeys, code, mode));
    };

    return (
        <ThemedView style={styles.container}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollViewContent}
            >
                <View style={styles.blueHeader}>
                    <View style={styles.headerTopRow}>
                        <ThemedText type="title" style={styles.headerTitle}>
                            Days{'\n'}Tracker
                        </ThemedText>

                        <View style={styles.headerButtons}>
                            <TouchableOpacity
                                style={styles.iconButton}
                                onPress={() => setShowTripSheet(true)}
                                accessibilityLabel="Add trip"
                            >
                                <View style={styles.iconContent}>
                                    <ThemedText style={styles.plusIcon}>+</ThemedText>
                                    <Image
                                        source={travelIcon}
                                        style={styles.travelIcon}
                                        resizeMode="contain"
                                    />
                                </View>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <ScrollView
                        ref={monthScrollViewRef}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.monthSelector}
                        contentContainerStyle={styles.monthSelectorContent}
                    >
                        {Array.from({ length: 12 }, (_, i) => {
                            const date = new Date(currentMonth.getFullYear(), i, 1);
                            const monthName = date.toLocaleString('en-US', { month: 'short' });
                            const isSelected = i === currentMonth.getMonth();

                            return (
                                <TouchableOpacity
                                    key={i}
                                    style={[styles.monthButton, isSelected && styles.monthButtonSelected]}
                                    onPress={() => setCurrentMonth(new Date(currentMonth.getFullYear(), i, 1))}
                                >
                                    <ThemedText style={styles.monthButtonText}>{monthName}</ThemedText>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>

                <ThemedView style={styles.content}>
                    <Calendar
                        dayCountries={dayCountries}
                        onDatePress={handleDatePress}
                        currentMonth={currentMonth}
                        onMonthChange={setCurrentMonth}
                    />

                    {countryCounts.length > 0 && (
                        <>
                            <ThemedText style={styles.statsTitle}>Top Countries</ThemedText>
                            <ThemedView style={styles.statsSection}>
                                {countryCounts.slice(0, 3).map(({ code, count, name }, index) => {
                                    return (
                                        <ThemedView
                                            key={code}
                                            style={[
                                                styles.countryRow,
                                                index === Math.min(countryCounts.length, 3) - 1 && styles.countryRowLast
                                            ]}
                                        >
                                            <View style={styles.countryInfo}>
                                                <FlagCircle codes={[code]} size={28} style={styles.flagCircleSmall} />
                                                <ThemedText style={styles.countryName}>{name}</ThemedText>
                                            </View>
                                            <ThemedText style={styles.countryDays}>{count}</ThemedText>
                                        </ThemedView>
                                    );
                                })}
                            </ThemedView>
                        </>
                    )}
                </ThemedView>
            </ScrollView>

            <CountrySelector
                visible={showCountrySelector}
                selectedDate={currentSelectedDate}
                dayCountries={selectedDayCountries}
                onSetCountry={handleSetCountry}
                onAddCountry={handleAddCountry}
                onReplaceCountryAt={handleReplaceCountryAt}
                onRemoveCountry={handleRemoveCountry}
                onClose={() => setShowCountrySelector(false)}
            />

            <TripSheet
                visible={showTripSheet}
                dayCountries={dayCountries}
                initialMonth={currentMonth}
                initialStart={currentSelectedDate}
                onApplyTrip={handleApplyTrip}
                onClose={() => setShowTripSheet(false)}
            />
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#177BDE',
    },
    scrollView: {
        flex: 1,
    },
    scrollViewContent: {
        flexGrow: 1,
    },
    blueHeader: {
        backgroundColor: '#177BDE',
        paddingTop: 90,
        paddingHorizontal: 20,
        paddingBottom: 50,
    },
    headerTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    headerButtons: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 0,
    },
    iconButton: {
        width: 90,
        height: 56,
        borderRadius: 16,
        backgroundColor: 'rgba(0, 0, 0, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    travelIcon: {
        width: 28,
        height: 28,
        tintColor: '#fff',
    },
    plusIcon: {
        fontSize: 24,
        color: '#fff',
        fontWeight: '300',
        marginTop: -2,
    },
    headerTitle: {
        textAlign: 'left',
        fontSize: 32,
        fontWeight: '900',
        color: '#fff',
        letterSpacing: -0.5,
        marginBottom: 10,
    },
    monthSelector: {
        marginTop: 20,
    },
    monthSelectorContent: {
        paddingRight: 20,
        gap: 12,
    },
    monthButton: {
        width: 60,
        height: 60,
        borderRadius: 16,
        backgroundColor: 'rgba(0, 0, 0, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    monthButtonSelected: {
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderColor: '#fff',
    },
    monthButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    content: {
        padding: 20,
        backgroundColor: '#fff',
        borderRadius: 24,
        marginTop: -20,
        minHeight: 600,
        flex: 1,
    },
    statsSection: {
        borderRadius: 25,
        backgroundColor: '#EEF0F2',
        overflow: 'hidden',
        padding: 16,
    },
    statsTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        marginTop: 20,
        marginBottom: 8,
        color: '#000',
    },
    countryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(128, 128, 128, 0.2)',
        backgroundColor: 'transparent',
    },
    countryRowLast: {
        borderBottomWidth: 0,
    },
    countryInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    flagCircleSmall: {
        width: 28,
        height: 28,
        borderRadius: 14,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(128, 128, 128, 0.1)',
    },
    countryName: {
        fontSize: 16,
        color: '#000',
    },
    countryDays: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#000',
    },
    mapTitle: {
        fontSize: 14,
        marginTop: 20,
        opacity: 0.8,
    },
});


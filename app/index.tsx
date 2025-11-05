import { Calendar, DateCountry } from '@/components/calendar';
import { CountrySelector } from '@/components/country-selector';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getFlagSVG } from '@/constants/flags';
import { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

// Country code to name mapping
const COUNTRY_NAMES: { [key: string]: string } = {
    CA: 'Canada',
    US: 'United States',
    GB: 'United Kingdom',
    FR: 'France',
    DE: 'Germany',
    ES: 'Spain',
    IT: 'Italy',
    JP: 'Japan',
    CN: 'China',
    AU: 'Australia',
    BR: 'Brazil',
    MX: 'Mexico',
    IN: 'India',
    RU: 'Russia',
    KR: 'South Korea',
    NL: 'Netherlands',
    CH: 'Switzerland',
    SE: 'Sweden',
    NO: 'Norway',
    DK: 'Denmark',
    PL: 'Poland',
    PT: 'Portugal',
    GR: 'Greece',
    TR: 'Turkey',
    TH: 'Thailand',
    SG: 'Singapore',
    AE: 'UAE',
    AR: 'Argentina',
    CL: 'Chile',
    ZA: 'South Africa',
};

export default function HomeScreen() {
    const [selectedDates, setSelectedDates] = useState<Set<string>>(new Set());
    const [dateCountries, setDateCountries] = useState<DateCountry>({});
    const [showCountrySelector, setShowCountrySelector] = useState(false);
    const [currentSelectedDate, setCurrentSelectedDate] = useState<Date | null>(null);

    // Calculate country counts dynamically
    const getCountryCounts = () => {
        const counts: { [code: string]: { count: number; name: string } } = {};

        Object.values(dateCountries).forEach((code) => {
            if (!counts[code]) {
                counts[code] = { count: 0, name: COUNTRY_NAMES[code] || code };
            }
            counts[code].count++;
        });

        return Object.entries(counts)
            .map(([code, data]) => ({ code, count: data.count, name: data.name }))
            .sort((a, b) => b.count - a.count);
    };

    const countryCounts = getCountryCounts();

    const handleDatePress = (date: Date) => {
        console.log('Date pressed:', date);
        setCurrentSelectedDate(date);
        setShowCountrySelector(true);
        console.log('Modal should show now');
    };

    const handleSelectCountry = (flag: string) => {
        if (!currentSelectedDate) return;

        const dateKey = `${currentSelectedDate.getFullYear()}-${String(currentSelectedDate.getMonth() + 1).padStart(2, '0')}-${String(currentSelectedDate.getDate()).padStart(2, '0')}`;

        const newDateCountries = { ...dateCountries };
        newDateCountries[dateKey] = flag;
        setDateCountries(newDateCountries);

        const newSelectedDates = new Set(selectedDates);
        newSelectedDates.add(dateKey);
        setSelectedDates(newSelectedDates);
    };

    const handleRemoveCountry = () => {
        if (!currentSelectedDate) return;

        const dateKey = `${currentSelectedDate.getFullYear()}-${String(currentSelectedDate.getMonth() + 1).padStart(2, '0')}-${String(currentSelectedDate.getDate()).padStart(2, '0')}`;

        const newDateCountries = { ...dateCountries };
        delete newDateCountries[dateKey];
        setDateCountries(newDateCountries);

        const newSelectedDates = new Set(selectedDates);
        newSelectedDates.delete(dateKey);
        setSelectedDates(newSelectedDates);
    };

    return (
        <ThemedView style={styles.container}>
            <ScrollView style={styles.scrollView}>
                <ThemedView style={styles.header}>
                    <ThemedText type="title" style={styles.title}>
                        Country Days Tracker
                    </ThemedText>
                </ThemedView>

                <ThemedView style={styles.content}>
                    <TouchableOpacity style={styles.addButton}>
                        <ThemedText style={styles.addButtonText}>
                            + Add Widget
                        </ThemedText>
                    </TouchableOpacity>

                    {countryCounts.length > 0 && (
                        <ThemedView style={styles.statsSection}>
                            {countryCounts.map(({ code, count, name }, index) => {
                                const FlagSVG = getFlagSVG(code);
                                return (
                                    <ThemedView
                                        key={code}
                                        style={[
                                            styles.countryRow,
                                            index === countryCounts.length - 1 && styles.countryRowLast
                                        ]}
                                    >
                                        <View style={styles.countryInfo}>
                                            <View style={styles.flagCircleSmall}>
                                                {FlagSVG && (
                                                    <FlagSVG
                                                        width="100%"
                                                        height="100%"
                                                        viewBox="0 0 512 512"
                                                    />
                                                )}
                                            </View>
                                            <ThemedText style={styles.countryName}>{name}</ThemedText>
                                        </View>
                                        <ThemedText style={styles.countryDays}>{count}</ThemedText>
                                    </ThemedView>
                                );
                            })}
                        </ThemedView>
                    )}

                    <Calendar
                        selectedDates={selectedDates}
                        dateCountries={dateCountries}
                        onDatePress={handleDatePress}
                    />
                </ThemedView>
            </ScrollView>

            <CountrySelector
                visible={showCountrySelector}
                selectedDate={currentSelectedDate}
                onSelectCountry={handleSelectCountry}
                onClose={() => setShowCountrySelector(false)}
                onRemove={
                    currentSelectedDate && dateCountries[
                        `${currentSelectedDate.getFullYear()}-${String(currentSelectedDate.getMonth() + 1).padStart(2, '0')}-${String(currentSelectedDate.getDate()).padStart(2, '0')}`
                    ]
                        ? handleRemoveCountry
                        : undefined
                }
            />
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    header: {
        paddingTop: 60,
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    title: {
        textAlign: 'center',
        fontSize: 20,
    },
    content: {
        padding: 20,
    },
    addButton: {
        backgroundColor: '#FF6B35',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 20,
    },
    addButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    statsSection: {
        marginBottom: 20,
        borderRadius: 12,
        backgroundColor: 'rgba(128, 128, 128, 0.1)',
        overflow: 'hidden',
    },
    statsTitle: {
        fontSize: 14,
        marginBottom: 12,
        opacity: 0.8,
    },
    countryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(128, 128, 128, 0.2)',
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
    flagEmojiSmall: {
        fontSize: 18,
    },
    countryName: {
        fontSize: 16,
    },
    countryDays: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    mapTitle: {
        fontSize: 14,
        marginTop: 20,
        opacity: 0.8,
    },
});


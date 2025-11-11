import { Calendar, DateCountry } from '@/components/calendar';
import { CountrySelector } from '@/components/country-selector';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { COUNTRY_NAMES } from '@/constants/countries';
import { getFlagSVG } from '@/constants/flags';
import { useEffect, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

const travelIcon = require('@/assets/images/travel-icon.png');

export default function HomeScreen() {
    const [selectedDates, setSelectedDates] = useState<Set<string>>(new Set());
    const [dateCountries, setDateCountries] = useState<DateCountry>({});
    const [showCountrySelector, setShowCountrySelector] = useState(false);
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
                            <TouchableOpacity style={styles.iconButton}>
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
                        selectedDates={selectedDates}
                        dateCountries={dateCountries}
                        onDatePress={handleDatePress}
                        currentMonth={currentMonth}
                        onMonthChange={setCurrentMonth}
                    />

                    {countryCounts.length > 0 && (
                        <>
                            <ThemedText style={styles.statsTitle}>Top Countries</ThemedText>
                            <ThemedView style={styles.statsSection}>
                                {countryCounts.slice(0, 3).map(({ code, count, name }, index) => {
                                    const FlagSVG = getFlagSVG(code);
                                    return (
                                        <ThemedView
                                            key={code}
                                            style={[
                                                styles.countryRow,
                                                index === Math.min(countryCounts.length, 3) - 1 && styles.countryRowLast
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
                        </>
                    )}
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
    flagEmojiSmall: {
        fontSize: 18,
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


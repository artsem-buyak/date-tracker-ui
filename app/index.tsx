import { Calendar, DateCountry } from '@/components/calendar';
import { CountrySelector } from '@/components/country-selector';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getFlagSVG } from '@/constants/flags';
import { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

// Country code to name mapping
const COUNTRY_NAMES: { [key: string]: string } = {
    AD: 'Andorra',
    AE: 'United Arab Emirates',
    AF: 'Afghanistan',
    AL: 'Albania',
    AM: 'Armenia',
    AO: 'Angola',
    AR: 'Argentina',
    AT: 'Austria',
    AU: 'Australia',
    AZ: 'Azerbaijan',
    BA: 'Bosnia and Herzegovina',
    BB: 'Barbados',
    BD: 'Bangladesh',
    BE: 'Belgium',
    BF: 'Burkina Faso',
    BG: 'Bulgaria',
    BH: 'Bahrain',
    BI: 'Burundi',
    BJ: 'Benin',
    BN: 'Brunei',
    BO: 'Bolivia',
    BR: 'Brazil',
    BS: 'Bahamas',
    BT: 'Bhutan',
    BW: 'Botswana',
    BY: 'Belarus',
    BZ: 'Belize',
    CA: 'Canada',
    CD: 'DR Congo',
    CF: 'Central African Republic',
    CG: 'Republic of the Congo',
    CH: 'Switzerland',
    CI: 'Côte d\'Ivoire',
    CL: 'Chile',
    CM: 'Cameroon',
    CN: 'China',
    CO: 'Colombia',
    CR: 'Costa Rica',
    CU: 'Cuba',
    CV: 'Cape Verde',
    CY: 'Cyprus',
    CZ: 'Czech Republic',
    DE: 'Germany',
    DJ: 'Djibouti',
    DK: 'Denmark',
    DM: 'Dominica',
    DO: 'Dominican Republic',
    DZ: 'Algeria',
    EC: 'Ecuador',
    EE: 'Estonia',
    EG: 'Egypt',
    ER: 'Eritrea',
    ES: 'Spain',
    ET: 'Ethiopia',
    FI: 'Finland',
    FJ: 'Fiji',
    FR: 'France',
    GA: 'Gabon',
    GB: 'United Kingdom',
    GD: 'Grenada',
    GE: 'Georgia',
    GH: 'Ghana',
    GM: 'Gambia',
    GN: 'Guinea',
    GQ: 'Equatorial Guinea',
    GR: 'Greece',
    GT: 'Guatemala',
    GW: 'Guinea-Bissau',
    GY: 'Guyana',
    HK: 'Hong Kong',
    HN: 'Honduras',
    HR: 'Croatia',
    HT: 'Haiti',
    HU: 'Hungary',
    ID: 'Indonesia',
    IE: 'Ireland',
    IL: 'Israel',
    IN: 'India',
    IQ: 'Iraq',
    IR: 'Iran',
    IS: 'Iceland',
    IT: 'Italy',
    JM: 'Jamaica',
    JO: 'Jordan',
    JP: 'Japan',
    KE: 'Kenya',
    KG: 'Kyrgyzstan',
    KH: 'Cambodia',
    KM: 'Comoros',
    KP: 'North Korea',
    KR: 'South Korea',
    KW: 'Kuwait',
    KZ: 'Kazakhstan',
    LA: 'Laos',
    LB: 'Lebanon',
    LI: 'Liechtenstein',
    LK: 'Sri Lanka',
    LR: 'Liberia',
    LS: 'Lesotho',
    LT: 'Lithuania',
    LU: 'Luxembourg',
    LV: 'Latvia',
    LY: 'Libya',
    MA: 'Morocco',
    MC: 'Monaco',
    MD: 'Moldova',
    ME: 'Montenegro',
    MG: 'Madagascar',
    MK: 'North Macedonia',
    ML: 'Mali',
    MM: 'Myanmar',
    MN: 'Mongolia',
    MR: 'Mauritania',
    MT: 'Malta',
    MU: 'Mauritius',
    MV: 'Maldives',
    MW: 'Malawi',
    MX: 'Mexico',
    MY: 'Malaysia',
    MZ: 'Mozambique',
    NA: 'Namibia',
    NE: 'Niger',
    NG: 'Nigeria',
    NI: 'Nicaragua',
    NL: 'Netherlands',
    NO: 'Norway',
    NP: 'Nepal',
    NZ: 'New Zealand',
    OM: 'Oman',
    PA: 'Panama',
    PE: 'Peru',
    PG: 'Papua New Guinea',
    PH: 'Philippines',
    PK: 'Pakistan',
    PL: 'Poland',
    PS: 'Palestine',
    PT: 'Portugal',
    PY: 'Paraguay',
    QA: 'Qatar',
    RO: 'Romania',
    RS: 'Serbia',
    RU: 'Russia',
    RW: 'Rwanda',
    SA: 'Saudi Arabia',
    SC: 'Seychelles',
    SD: 'Sudan',
    SE: 'Sweden',
    SG: 'Singapore',
    SI: 'Slovenia',
    SK: 'Slovakia',
    SL: 'Sierra Leone',
    SN: 'Senegal',
    SO: 'Somalia',
    SR: 'Suriname',
    SS: 'South Sudan',
    SV: 'El Salvador',
    SY: 'Syria',
    TD: 'Chad',
    TG: 'Togo',
    TH: 'Thailand',
    TJ: 'Tajikistan',
    TM: 'Turkmenistan',
    TN: 'Tunisia',
    TR: 'Turkey',
    TT: 'Trinidad and Tobago',
    TW: 'Taiwan',
    TZ: 'Tanzania',
    UA: 'Ukraine',
    UG: 'Uganda',
    US: 'United States',
    UY: 'Uruguay',
    UZ: 'Uzbekistan',
    VA: 'Vatican City',
    VE: 'Venezuela',
    VN: 'Vietnam',
    YE: 'Yemen',
    ZA: 'South Africa',
    ZM: 'Zambia',
    ZW: 'Zimbabwe',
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
        borderRadius: 25,
        backgroundColor: '#EEF0F2',
        overflow: 'hidden',
        padding: 16,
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


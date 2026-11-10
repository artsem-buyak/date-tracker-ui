import { FlagCircle } from '@/components/flag-circle';
import { ThemedText } from '@/components/themed-text';
import { COUNTRIES } from '@/constants/countries';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface CountryListProps {
    onSelectCountry: (code: string) => void;
    selectedCodes?: string[];
    autoFocus?: boolean;
}

export function CountryList({ onSelectCountry, selectedCodes = [], autoFocus }: CountryListProps) {
    const [searchQuery, setSearchQuery] = useState('');

    const filteredCountries = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return COUNTRIES;
        return COUNTRIES.filter((country) => country.name.toLowerCase().includes(query));
    }, [searchQuery]);

    return (
        <>
            <View style={styles.searchContainer}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search country..."
                    placeholderTextColor="#999"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    autoCorrect={false}
                    autoFocus={autoFocus}
                />
            </View>

            <ScrollView style={styles.countriesList} showsVerticalScrollIndicator>
                {filteredCountries.map((country) => (
                    <TouchableOpacity
                        key={country.code}
                        style={styles.countryItem}
                        onPress={() => onSelectCountry(country.code)}
                    >
                        <FlagCircle codes={[country.code]} size={44} style={styles.flagCircle} />
                        <ThemedText style={styles.countryName} lightColor="#000" darkColor="#000">
                            {country.name}
                        </ThemedText>
                        {selectedCodes.includes(country.code) && (
                            <ThemedText style={styles.check}>✓</ThemedText>
                        )}
                    </TouchableOpacity>
                ))}

                {filteredCountries.length === 0 && (
                    <ThemedText style={styles.empty} lightColor="#999" darkColor="#999">
                        No countries found
                    </ThemedText>
                )}
            </ScrollView>
        </>
    );
}

const styles = StyleSheet.create({
    searchContainer: {
        padding: 16,
        paddingTop: 12,
        paddingBottom: 12,
        backgroundColor: '#fff',
    },
    searchInput: {
        height: 44,
        borderWidth: 0,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 16,
        backgroundColor: '#EEF0F2',
        color: '#000',
    },
    countriesList: {
        flex: 1,
        minHeight: 200,
        backgroundColor: '#fff',
    },
    countryItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#EEF0F2',
        backgroundColor: '#fff',
    },
    flagCircle: {
        marginRight: 16,
        backgroundColor: '#EEF0F2',
    },
    countryName: {
        flex: 1,
        fontSize: 16,
        color: '#000',
    },
    check: {
        fontSize: 18,
        color: '#177BDE',
        fontWeight: 'bold',
    },
    empty: {
        padding: 24,
        textAlign: 'center',
        fontSize: 15,
    },
});

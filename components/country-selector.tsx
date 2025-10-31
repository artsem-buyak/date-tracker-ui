import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Modal, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

interface Country {
    name: string;
    flag: string;
    code: string;
}

const COUNTRIES: Country[] = [
    { name: 'Canada', flag: '🇨🇦', code: 'CA' },
    { name: 'United States', flag: '🇺🇸', code: 'US' },
    { name: 'United Kingdom', flag: '🇬🇧', code: 'GB' },
    { name: 'France', flag: '🇫🇷', code: 'FR' },
    { name: 'Germany', flag: '🇩🇪', code: 'DE' },
    { name: 'Spain', flag: '🇪🇸', code: 'ES' },
    { name: 'Italy', flag: '🇮🇹', code: 'IT' },
    { name: 'Japan', flag: '🇯🇵', code: 'JP' },
    { name: 'China', flag: '🇨🇳', code: 'CN' },
    { name: 'Australia', flag: '🇦🇺', code: 'AU' },
    { name: 'Brazil', flag: '🇧🇷', code: 'BR' },
    { name: 'Mexico', flag: '🇲🇽', code: 'MX' },
    { name: 'India', flag: '🇮🇳', code: 'IN' },
    { name: 'Russia', flag: '🇷🇺', code: 'RU' },
    { name: 'South Korea', flag: '🇰🇷', code: 'KR' },
    { name: 'Netherlands', flag: '🇳🇱', code: 'NL' },
    { name: 'Switzerland', flag: '🇨🇭', code: 'CH' },
    { name: 'Sweden', flag: '🇸🇪', code: 'SE' },
    { name: 'Norway', flag: '🇳🇴', code: 'NO' },
    { name: 'Denmark', flag: '🇩🇰', code: 'DK' },
    { name: 'Poland', flag: '🇵🇱', code: 'PL' },
    { name: 'Portugal', flag: '🇵🇹', code: 'PT' },
    { name: 'Greece', flag: '🇬🇷', code: 'GR' },
    { name: 'Turkey', flag: '🇹🇷', code: 'TR' },
    { name: 'Thailand', flag: '🇹🇭', code: 'TH' },
    { name: 'Singapore', flag: '🇸🇬', code: 'SG' },
    { name: 'UAE', flag: '🇦🇪', code: 'AE' },
    { name: 'Argentina', flag: '🇦🇷', code: 'AR' },
    { name: 'Chile', flag: '🇨🇱', code: 'CL' },
    { name: 'South Africa', flag: '🇿🇦', code: 'ZA' },
];

interface CountrySelectorProps {
    visible: boolean;
    selectedDate: Date | null;
    onSelectCountry: (flag: string) => void;
    onClose: () => void;
    onRemove?: () => void;
}

export function CountrySelector({
    visible,
    selectedDate,
    onSelectCountry,
    onClose,
    onRemove
}: CountrySelectorProps) {
    const colorScheme = useColorScheme();

    const formatDate = (date: Date | null) => {
        if (!date) return '';
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <Pressable
                    style={styles.overlayTouchable}
                    onPress={onClose}
                />
                <ThemedView style={styles.modalContent}>
                    <ThemedView style={styles.modalHeader}>
                        <ThemedText type="subtitle" style={styles.modalTitle}>
                            Select Country
                        </ThemedText>
                        <ThemedText style={styles.dateText}>
                            {formatDate(selectedDate)}
                        </ThemedText>
                        <TouchableOpacity
                            style={styles.closeButton}
                            onPress={onClose}
                        >
                            <ThemedText style={styles.closeButtonText}>✕</ThemedText>
                        </TouchableOpacity>
                    </ThemedView>

                    <ScrollView
                        style={styles.countriesList}
                        showsVerticalScrollIndicator={true}
                    >
                        {COUNTRIES.map((country) => (
                            <TouchableOpacity
                                key={country.code}
                                style={styles.countryItem}
                                onPress={() => {
                                    console.log('Selected country:', country.name, country.flag);
                                    onSelectCountry(country.flag);
                                    onClose();
                                }}
                            >
                                <ThemedText style={styles.countryFlag}>
                                    {country.flag}
                                </ThemedText>
                                <ThemedText style={styles.countryName}>
                                    {country.name}
                                </ThemedText>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    {onRemove && (
                        <TouchableOpacity
                            style={styles.removeButton}
                            onPress={() => {
                                onRemove();
                                onClose();
                            }}
                        >
                            <ThemedText style={styles.removeButtonText}>
                                Remove Country
                            </ThemedText>
                        </TouchableOpacity>
                    )}
                </ThemedView>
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
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        height: '80%',
        paddingBottom: 40,
    },
    modalHeader: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(128, 128, 128, 0.2)',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    dateText: {
        fontSize: 14,
        opacity: 0.7,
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
    },
    countriesList: {
        flex: 1,
        minHeight: 200,
    },
    countryItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(128, 128, 128, 0.1)',
    },
    countryFlag: {
        fontSize: 28,
        marginRight: 16,
    },
    countryName: {
        fontSize: 16,
    },
    removeButton: {
        margin: 20,
        marginTop: 10,
        padding: 16,
        backgroundColor: '#FF6B6B',
        borderRadius: 8,
        alignItems: 'center',
    },
    removeButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});


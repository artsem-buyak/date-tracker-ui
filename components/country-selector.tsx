import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getFlagSVG } from '@/constants/flags';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Modal, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

interface Country {
    name: string;
    code: string;
}

const COUNTRIES: Country[] = [
    { name: 'Canada', code: 'CA' },
    { name: 'United States', code: 'US' },
    { name: 'United Kingdom', code: 'GB' },
    { name: 'France', code: 'FR' },
    { name: 'Germany', code: 'DE' },
    { name: 'Spain', code: 'ES' },
    { name: 'Italy', code: 'IT' },
    { name: 'Japan', code: 'JP' },
    { name: 'China', code: 'CN' },
    { name: 'Australia', code: 'AU' },
    { name: 'Brazil', code: 'BR' },
    { name: 'Mexico', code: 'MX' },
    { name: 'India', code: 'IN' },
    { name: 'Russia', code: 'RU' },
    { name: 'South Korea', code: 'KR' },
    { name: 'Netherlands', code: 'NL' },
    { name: 'Switzerland', code: 'CH' },
    { name: 'Sweden', code: 'SE' },
    { name: 'Norway', code: 'NO' },
    { name: 'Denmark', code: 'DK' },
    { name: 'Poland', code: 'PL' },
    { name: 'Portugal', code: 'PT' },
    { name: 'Greece', code: 'GR' },
    { name: 'Turkey', code: 'TR' },
    { name: 'Thailand', code: 'TH' },
    { name: 'Singapore', code: 'SG' },
    { name: 'UAE', code: 'AE' },
    { name: 'Argentina', code: 'AR' },
    { name: 'Chile', code: 'CL' },
    { name: 'South Africa', code: 'ZA' },
];

interface CountrySelectorProps {
    visible: boolean;
    selectedDate: Date | null;
    onSelectCountry: (countryCode: string) => void;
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
                        {COUNTRIES.map((country) => {
                            const FlagSVG = getFlagSVG(country.code);
                            return (
                                <TouchableOpacity
                                    key={country.code}
                                    style={styles.countryItem}
                                    onPress={() => {
                                        console.log('Selected country:', country.name, country.code);
                                        onSelectCountry(country.code);
                                        onClose();
                                    }}
                                >
                                    <View style={styles.flagCircle}>
                                        {FlagSVG && (
                                            <FlagSVG
                                                width="100%"
                                                height="100%"
                                                viewBox="0 0 512 512"
                                            />
                                        )}
                                    </View>
                                    <ThemedText style={styles.countryName}>
                                        {country.name}
                                    </ThemedText>
                                </TouchableOpacity>
                            );
                        })}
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
    flagCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        overflow: 'hidden',
        marginRight: 16,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(128, 128, 128, 0.1)',
    },
    flagEmoji: {
        fontSize: 28,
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


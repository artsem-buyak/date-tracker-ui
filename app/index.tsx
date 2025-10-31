import { Calendar } from '@/components/calendar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity } from 'react-native';

export default function HomeScreen() {
    const [selectedDates, setSelectedDates] = useState<Set<string>>(new Set());

    const handleDatePress = (date: Date) => {
        const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const newSelectedDates = new Set(selectedDates);

        if (newSelectedDates.has(dateKey)) {
            newSelectedDates.delete(dateKey);
        } else {
            newSelectedDates.add(dateKey);
        }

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

                    <ThemedView style={styles.statsSection}>
                        <ThemedView style={styles.countryRow}>
                            <ThemedText style={styles.countryName}>🇨🇦 Canada</ThemedText>
                            <ThemedText style={styles.countryDays}>2</ThemedText>
                        </ThemedView>
                    </ThemedView>

                    <Calendar
                        selectedDates={selectedDates}
                        onDatePress={handleDatePress}
                    />
                </ThemedView>
            </ScrollView>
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
        borderRadius: 12,
        backgroundColor: 'rgba(128, 128, 128, 0.1)',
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


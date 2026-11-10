import { ThemedText } from '@/components/themed-text';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface RangeCalendarProps {
    month: Date;
    onMonthChange: (month: Date) => void;
    start: Date | null;
    end: Date | null;
    onSelectDate: (date: Date) => void;
}

const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

const DAY_NAMES = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export function RangeCalendar({ month, onMonthChange, start, end, onSelectDate }: RangeCalendarProps) {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const firstWeekday = (new Date(year, monthIndex, 1).getDay() + 6) % 7; // Monday first

    const startTime = start ? startOfDay(start) : null;
    const endTime = end ? startOfDay(end) : null;

    const cells: (Date | null)[] = [
        ...Array.from({ length: firstWeekday }, () => null),
        ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, monthIndex, i + 1)),
    ];

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.navButton}
                    onPress={() => onMonthChange(new Date(year, monthIndex - 1, 1))}
                    accessibilityLabel="Previous month"
                >
                    <ThemedText style={styles.navText}>‹</ThemedText>
                </TouchableOpacity>
                <ThemedText style={styles.monthText} lightColor="#000" darkColor="#000">
                    {MONTH_NAMES[monthIndex]} {year}
                </ThemedText>
                <TouchableOpacity
                    style={styles.navButton}
                    onPress={() => onMonthChange(new Date(year, monthIndex + 1, 1))}
                    accessibilityLabel="Next month"
                >
                    <ThemedText style={styles.navText}>›</ThemedText>
                </TouchableOpacity>
            </View>

            <View style={styles.row}>
                {DAY_NAMES.map((name, index) => (
                    <View key={`${name}-${index}`} style={styles.cell}>
                        <ThemedText style={styles.dayNameText} lightColor="#888" darkColor="#888">
                            {name}
                        </ThemedText>
                    </View>
                ))}
            </View>

            <View style={styles.grid}>
                {cells.map((date, index) => {
                    if (!date) return <View key={`empty-${index}`} style={styles.cell} />;

                    const time = startOfDay(date);
                    const isStart = startTime === time;
                    const isEnd = endTime === time;
                    const isBetween =
                        startTime !== null && endTime !== null && time > startTime && time < endTime;

                    return (
                        <TouchableOpacity
                            key={date.toISOString()}
                            style={[styles.cell, isBetween && styles.betweenCell]}
                            onPress={() => onSelectDate(date)}
                        >
                            <View style={[styles.dayCircle, (isStart || isEnd) && styles.edgeCircle]}>
                                <ThemedText
                                    style={[styles.dayText, (isStart || isEnd) && styles.edgeText]}
                                    lightColor="#000"
                                    darkColor="#000"
                                >
                                    {date.getDate()}
                                </ThemedText>
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#EEF0F2',
        borderRadius: 16,
        padding: 8,
        paddingBottom: 12,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 8,
        paddingVertical: 6,
    },
    navButton: {
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
    },
    navText: {
        fontSize: 26,
        lineHeight: 30,
        fontWeight: 'bold',
        color: '#177BDE',
    },
    monthText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    row: {
        flexDirection: 'row',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    cell: {
        width: `${100 / 7}%`,
        height: 38,
        alignItems: 'center',
        justifyContent: 'center',
    },
    betweenCell: {
        backgroundColor: 'rgba(23, 123, 222, 0.15)',
    },
    dayNameText: {
        fontSize: 12,
        fontWeight: '600',
    },
    dayCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    edgeCircle: {
        backgroundColor: '#177BDE',
    },
    dayText: {
        fontSize: 14,
    },
    edgeText: {
        color: '#fff',
        fontWeight: 'bold',
    },
});

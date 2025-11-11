import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getFlagSVG } from '@/constants/flags';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useState } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

export interface DateCountry {
    [dateKey: string]: string; // dateKey -> country code
}

interface CalendarProps {
    selectedDates?: Set<string>;
    dateCountries?: DateCountry;
    onDatePress?: (date: Date) => void;
    currentMonth?: Date;
    onMonthChange?: (date: Date) => void;
}

export function Calendar({ selectedDates = new Set(), dateCountries = {}, onDatePress, currentMonth, onMonthChange }: CalendarProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const [internalDate, setInternalDate] = useState(new Date());
    const currentDate = currentMonth || internalDate;

    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const dayNames = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        return new Date(year, month + 1, 0).getDate();
    };

    const getFirstDayOfMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const day = new Date(year, month, 1).getDay();
        // Adjust so Monday is 0 instead of Sunday
        return day === 0 ? 6 : day - 1;
    };

    const previousMonth = () => {
        const newDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        if (onMonthChange) {
            onMonthChange(newDate);
        } else {
            setInternalDate(newDate);
        }
    };

    const nextMonth = () => {
        const newDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
        if (onMonthChange) {
            onMonthChange(newDate);
        } else {
            setInternalDate(newDate);
        }
    };

    const formatDateKey = (date: Date) => {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    };

    const renderCalendar = () => {
        const daysInMonth = getDaysInMonth(currentDate);
        const firstDay = getFirstDayOfMonth(currentDate);
        const days = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Get previous month's last days
        const prevMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);
        const daysInPrevMonth = prevMonth.getDate();

        // Previous month days
        for (let i = firstDay - 1; i >= 0; i--) {
            const day = daysInPrevMonth - i;
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, day);
            const dateKey = formatDateKey(date);
            const isToday = date.getTime() === today.getTime();
            const countryCode = dateCountries[dateKey];
            const FlagSVG = countryCode ? getFlagSVG(countryCode) : null;
            const dayOfWeek = date.getDay();
            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

            days.push(
                <TouchableOpacity
                    key={`prev-${day}`}
                    style={styles.dayCell}
                    onPress={() => onDatePress?.(date)}
                >
                    <ThemedView style={styles.dayContent}>
                        {FlagSVG ? (
                            <ThemedView style={styles.flagContainer}>
                                <ThemedView style={[
                                    styles.flagCircle,
                                    isToday && styles.todayCircle,
                                ]}>
                                    <FlagSVG
                                        width="100%"
                                        height="100%"
                                        viewBox="0 0 512 512"
                                    />
                                </ThemedView>
                                <ThemedText style={[
                                    styles.dayTextBelowFlag,
                                    styles.otherMonthText,
                                    isToday && styles.todayText,
                                    isWeekend && styles.weekendDayText,
                                ]}>
                                    {day}
                                </ThemedText>
                            </ThemedView>
                        ) : (
                            <ThemedView style={[
                                styles.dayTextContainer,
                                isToday && styles.todayCircle,
                            ]}>
                                <ThemedText style={[
                                    styles.dayText,
                                    styles.otherMonthText,
                                    isToday && styles.todayText,
                                    isWeekend && styles.weekendDayText,
                                ]}>
                                    {day}
                                </ThemedText>
                            </ThemedView>
                        )}
                    </ThemedView>
                </TouchableOpacity>
            );
        }

        // Current month days
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
            const dateKey = formatDateKey(date);
            const isSelected = selectedDates.has(dateKey);
            const isToday = date.getTime() === today.getTime();
            const countryCode = dateCountries[dateKey];
            const FlagSVG = countryCode ? getFlagSVG(countryCode) : null;
            const dayOfWeek = date.getDay();
            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

            days.push(
                <TouchableOpacity
                    key={day}
                    style={styles.dayCell}
                    onPress={() => onDatePress?.(date)}
                >
                    <ThemedView style={styles.dayContent}>
                        {FlagSVG ? (
                            <ThemedView style={styles.flagContainer}>
                                <ThemedView style={[
                                    styles.flagCircle,
                                    isToday && styles.todayCircle,
                                ]}>
                                    <FlagSVG
                                        width="100%"
                                        height="100%"
                                        viewBox="0 0 512 512"
                                    />
                                </ThemedView>
                                <ThemedText style={[
                                    styles.dayTextBelowFlag,
                                    isToday && styles.todayText,
                                    isWeekend && styles.weekendDayText,
                                ]}>
                                    {day}
                                </ThemedText>
                            </ThemedView>
                        ) : (
                            <ThemedView style={[
                                styles.dayTextContainer,
                                isToday && styles.todayCircle,
                            ]}>
                                <ThemedText style={[
                                    styles.dayText,
                                    isToday && styles.todayText,
                                    isWeekend && styles.weekendDayText,
                                ]}>
                                    {day}
                                </ThemedText>
                            </ThemedView>
                        )}
                    </ThemedView>
                </TouchableOpacity>
            );
        }

        // Next month days to complete the grid
        const totalCells = days.length;
        const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);

        for (let day = 1; day <= remainingCells; day++) {
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, day);
            const dateKey = formatDateKey(date);
            const isToday = date.getTime() === today.getTime();
            const countryCode = dateCountries[dateKey];
            const FlagSVG = countryCode ? getFlagSVG(countryCode) : null;
            const dayOfWeek = date.getDay();
            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

            days.push(
                <TouchableOpacity
                    key={`next-${day}`}
                    style={styles.dayCell}
                    onPress={() => onDatePress?.(date)}
                >
                    <ThemedView style={styles.dayContent}>
                        {FlagSVG ? (
                            <ThemedView style={styles.flagContainer}>
                                <ThemedView style={[
                                    styles.flagCircle,
                                    isToday && styles.todayCircle,
                                ]}>
                                    <FlagSVG
                                        width="100%"
                                        height="100%"
                                        viewBox="0 0 512 512"
                                    />
                                </ThemedView>
                                <ThemedText style={[
                                    styles.dayTextBelowFlag,
                                    styles.otherMonthText,
                                    isToday && styles.todayText,
                                    isWeekend && styles.weekendDayText,
                                ]}>
                                    {day}
                                </ThemedText>
                            </ThemedView>
                        ) : (
                            <ThemedView style={[
                                styles.dayTextContainer,
                                isToday && styles.todayCircle,
                            ]}>
                                <ThemedText style={[
                                    styles.dayText,
                                    styles.otherMonthText,
                                    isToday && styles.todayText,
                                    isWeekend && styles.weekendDayText,
                                ]}>
                                    {day}
                                </ThemedText>
                            </ThemedView>
                        )}
                    </ThemedView>
                </TouchableOpacity>
            );
        }

        return days;
    };

    return (
        <ThemedView style={styles.container}>
            {/* Year switcher */}
            <ThemedView style={styles.yearSwitcher}>
                <TouchableOpacity
                    onPress={() => {
                        const newDate = new Date(currentDate.getFullYear() - 1, currentDate.getMonth(), 1);
                        if (onMonthChange) {
                            onMonthChange(newDate);
                        } else {
                            setInternalDate(newDate);
                        }
                    }}
                    style={styles.yearButton}
                >
                    <ThemedText style={styles.yearNavText}>‹</ThemedText>
                </TouchableOpacity>

                <ThemedText style={styles.yearText}>
                    {currentDate.getFullYear()}
                </ThemedText>

                <TouchableOpacity
                    onPress={() => {
                        const newDate = new Date(currentDate.getFullYear() + 1, currentDate.getMonth(), 1);
                        if (onMonthChange) {
                            onMonthChange(newDate);
                        } else {
                            setInternalDate(newDate);
                        }
                    }}
                    style={styles.yearButton}
                >
                    <ThemedText style={styles.yearNavText}>›</ThemedText>
                </TouchableOpacity>
            </ThemedView>

            {/* Day names */}
            <ThemedView style={styles.dayNamesRow}>
                {dayNames.map((day, index) => (
                    <ThemedView key={day} style={styles.dayNameCell}>
                        <ThemedText style={[
                            styles.dayNameText,
                            (index === 5 || index === 6) && styles.weekendText
                        ]}>
                            {day}
                        </ThemedText>
                    </ThemedView>
                ))}
            </ThemedView>

            {/* Calendar grid */}
            <ThemedView style={styles.calendarGrid}>
                {renderCalendar()}
            </ThemedView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
        borderRadius: 25,
        marginVertical: 10,
        backgroundColor: '#EEF0F2',
    },
    yearSwitcher: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
        backgroundColor: 'transparent',
    },
    yearButton: {
        padding: 8,
        width: 40,
        alignItems: 'center',
    },
    yearNavText: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#999',
    },
    yearText: {
        fontSize: 18,
        fontWeight: 'bold',
        marginHorizontal: 20,
        color: '#999',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        backgroundColor: 'transparent',
    },
    monthYear: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    navButton: {
        padding: 8,
        width: 40,
        alignItems: 'center',
    },
    navText: {
        fontSize: 28,
        fontWeight: 'bold',
    },
    dayNamesRow: {
        flexDirection: 'row',
        marginBottom: 10,
        backgroundColor: 'transparent',
        width: '100%',
    },
    dayNameCell: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 8,
        backgroundColor: 'transparent',
    },
    dayNameText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#000',
        opacity: 0.6,
    },
    weekendText: {
        color: '#e74c3c',
        opacity: 1,
    },
    calendarGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        backgroundColor: 'transparent',
        width: '100%',
    },
    dayCell: {
        width: '14.28%', // 100% / 7 days
        aspectRatio: 0.75,
        padding: 2,
        backgroundColor: 'transparent',
    },
    dayContent: {
        flex: 1,
        justifyContent: 'flex-start',
        alignItems: 'center',
        borderRadius: 8,
        paddingTop: 4,
        backgroundColor: 'transparent',
    },
    dayTextContainer: {
        width: 32,
        height: 32,
        borderRadius: 16,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'transparent',
    },
    todayCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderColor: '#5DADE2',
        backgroundColor: 'rgba(93, 173, 226, 0.1)',
        top: '50%',
        left: '50%',
        transform: [{ translateX: -20 }, { translateY: -30 }],
    },
    dayText: {
        fontSize: 16,
        color: '#000',
    },
    todayText: {
        fontWeight: 'bold',
    },
    weekendDayText: {
        color: '#e74c3c',
    },
    otherMonthText: {
        opacity: 0.3,
    },
    flagContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        backgroundColor: 'transparent',
    },
    flagCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'transparent',
    },
    flagEmoji: {
        fontSize: 24,
    },
    dayTextBelowFlag: {
        fontSize: 12,
        fontWeight: '600',
        color: '#888',
    },
});


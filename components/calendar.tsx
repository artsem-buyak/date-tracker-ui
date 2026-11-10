import { FlagCircle } from '@/components/flag-circle';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DayCountries, toDateKey } from '@/utils/day-countries';
import { useState } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

export type { DayCountries };

interface CalendarProps {
    dayCountries?: DayCountries;
    onDatePress?: (date: Date) => void;
    currentMonth?: Date;
    onMonthChange?: (date: Date) => void;
}

interface DayCellProps {
    date: Date;
    codes: string[];
    isToday: boolean;
    isOtherMonth: boolean;
    onPress?: (date: Date) => void;
}

const FLAG_SIZE = 32;

function DayCell({ date, codes, isToday, isOtherMonth, onPress }: DayCellProps) {
    const day = date.getDate();
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const hasFlag = codes.length > 0;

    return (
        <TouchableOpacity style={styles.dayCell} onPress={() => onPress?.(date)}>
            <ThemedView style={styles.dayContent}>
                {hasFlag ? (
                    <ThemedView style={styles.flagContainer}>
                        {isToday ? (
                            <ThemedView style={styles.todayCircle}>
                                <FlagCircle codes={codes} size={FLAG_SIZE} />
                            </ThemedView>
                        ) : (
                            <FlagCircle codes={codes} size={FLAG_SIZE} />
                        )}
                        <ThemedText
                            style={[
                                styles.dayTextBelowFlag,
                                isOtherMonth && styles.otherMonthText,
                                isToday && styles.todayText,
                                isWeekend && styles.weekendDayText,
                            ]}
                        >
                            {day}
                        </ThemedText>
                    </ThemedView>
                ) : (
                    <ThemedView style={[styles.dayTextContainer, isToday && styles.todayCircle]}>
                        <ThemedText
                            style={[
                                styles.dayText,
                                isOtherMonth && styles.otherMonthText,
                                isToday && styles.todayText,
                                isWeekend && styles.weekendDayText,
                            ]}
                        >
                            {day}
                        </ThemedText>
                    </ThemedView>
                )}
            </ThemedView>
        </TouchableOpacity>
    );
}

export function Calendar({ dayCountries = {}, onDatePress, currentMonth, onMonthChange }: CalendarProps) {
    const [internalDate, setInternalDate] = useState(new Date());
    const currentDate = currentMonth || internalDate;

    const dayNames = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

    const getDaysInMonth = (date: Date) => {
        return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    };

    const getFirstDayOfMonth = (date: Date) => {
        const day = new Date(date.getFullYear(), date.getMonth(), 1).getDay();
        // Adjust so Monday is 0 instead of Sunday
        return day === 0 ? 6 : day - 1;
    };

    const changeYear = (delta: number) => {
        const newDate = new Date(currentDate.getFullYear() + delta, currentDate.getMonth(), 1);
        if (onMonthChange) {
            onMonthChange(newDate);
        } else {
            setInternalDate(newDate);
        }
    };

    const renderCalendar = () => {
        const daysInMonth = getDaysInMonth(currentDate);
        const firstDay = getFirstDayOfMonth(currentDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const cells: { key: string; date: Date; isOtherMonth: boolean }[] = [];

        // Get previous month's last days
        const daysInPrevMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0).getDate();

        // Previous month days
        for (let i = firstDay - 1; i >= 0; i--) {
            const day = daysInPrevMonth - i;
            cells.push({
                key: `prev-${day}`,
                date: new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, day),
                isOtherMonth: true,
            });
        }

        // Current month days
        for (let day = 1; day <= daysInMonth; day++) {
            cells.push({
                key: `current-${day}`,
                date: new Date(currentDate.getFullYear(), currentDate.getMonth(), day),
                isOtherMonth: false,
            });
        }

        // Next month days to complete the grid
        const remainingCells = cells.length % 7 === 0 ? 0 : 7 - (cells.length % 7);
        for (let day = 1; day <= remainingCells; day++) {
            cells.push({
                key: `next-${day}`,
                date: new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, day),
                isOtherMonth: true,
            });
        }

        return cells.map(({ key, date, isOtherMonth }) => (
            <DayCell
                key={key}
                date={date}
                codes={dayCountries[toDateKey(date)] ?? []}
                isToday={date.getTime() === today.getTime()}
                isOtherMonth={isOtherMonth}
                onPress={onDatePress}
            />
        ));
    };

    return (
        <ThemedView style={styles.container}>
            {/* Year switcher */}
            <ThemedView style={styles.yearSwitcher}>
                <TouchableOpacity onPress={() => changeYear(-1)} style={styles.yearButton}>
                    <ThemedText style={styles.yearNavText}>‹</ThemedText>
                </TouchableOpacity>

                <ThemedText style={styles.yearText}>{currentDate.getFullYear()}</ThemedText>

                <TouchableOpacity onPress={() => changeYear(1)} style={styles.yearButton}>
                    <ThemedText style={styles.yearNavText}>›</ThemedText>
                </TouchableOpacity>
            </ThemedView>

            {/* Day names */}
            <ThemedView style={styles.dayNamesRow}>
                {dayNames.map((day, index) => (
                    <ThemedView key={day} style={styles.dayNameCell}>
                        <ThemedText
                            style={[styles.dayNameText, (index === 5 || index === 6) && styles.weekendText]}
                        >
                            {day}
                        </ThemedText>
                    </ThemedView>
                ))}
            </ThemedView>

            {/* Calendar grid */}
            <ThemedView style={styles.calendarGrid}>{renderCalendar()}</ThemedView>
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
    dayTextBelowFlag: {
        fontSize: 12,
        fontWeight: '600',
        color: '#888',
    },
});

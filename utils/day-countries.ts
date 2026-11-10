import { COUNTRY_NAMES } from '@/constants/countries';

export const MAX_COUNTRIES_PER_DAY = 2;

export interface DayCountries {
    // dateKey -> country codes. Order matters: [0] is the left half of the flag circle, [1] the right.
    [dateKey: string]: string[];
}

// Local time on purpose: toISOString() is UTC and would shift the day in other timezones.
export function toDateKey(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate()
    ).padStart(2, '0')}`;
}

export function fromDateKey(dateKey: string): Date {
    const [year, month, day] = dateKey.split('-').map(Number);
    return new Date(year, month - 1, day);
}

export function getCountryName(code: string): string {
    return COUNTRY_NAMES[code] || code;
}

export function getDayCountries(days: DayCountries, dateKey: string): string[] {
    return days[dateKey] ?? [];
}

function withDay(days: DayCountries, dateKey: string, codes: string[]): DayCountries {
    const next = { ...days };
    if (codes.length === 0) {
        delete next[dateKey];
    } else {
        next[dateKey] = codes;
    }
    return next;
}

export function setDayCountry(days: DayCountries, dateKey: string, code: string): DayCountries {
    return withDay(days, dateKey, [code]);
}

export function addCountryToDay(days: DayCountries, dateKey: string, code: string): DayCountries {
    const current = getDayCountries(days, dateKey);
    if (current.includes(code) || current.length >= MAX_COUNTRIES_PER_DAY) return days;
    return withDay(days, dateKey, [...current, code]);
}

export function replaceCountryAt(
    days: DayCountries,
    dateKey: string,
    index: number,
    code: string
): DayCountries {
    const current = getDayCountries(days, dateKey);
    if (index < 0 || index >= current.length) return days;
    const next = [...current];
    next[index] = code;
    // Replacing with the country already in the other slot would duplicate it.
    return withDay(days, dateKey, next.filter((item, i) => next.indexOf(item) === i));
}

export function removeCountryFromDay(
    days: DayCountries,
    dateKey: string,
    code: string
): DayCountries {
    const current = getDayCountries(days, dateKey);
    if (!current.includes(code)) return days;
    return withDay(days, dateKey, current.filter((item) => item !== code));
}

export function clearDay(days: DayCountries, dateKey: string): DayCountries {
    return withDay(days, dateKey, []);
}

export function dateRangeKeys(start: Date, end: Date): string[] {
    const from = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const to = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    if (from > to) return dateRangeKeys(end, start);

    const keys: string[] = [];
    const cursor = from;
    while (cursor <= to) {
        keys.push(toDateKey(cursor));
        cursor.setDate(cursor.getDate() + 1);
    }
    return keys;
}

export interface TripConflicts {
    allKeys: string[];
    // A day holding only the trip's country is not a conflict.
    conflictKeys: string[];
    // Full days without the trip's country: "add" has to skip them.
    fullKeys: string[];
    conflictCodes: string[];
    addableKeys: string[];
}

export function findTripConflicts(
    days: DayCountries,
    keys: string[],
    code: string
): TripConflicts {
    const conflictKeys: string[] = [];
    const fullKeys: string[] = [];
    const addableKeys: string[] = [];
    const counts = new Map<string, number>();

    keys.forEach((key) => {
        const current = getDayCountries(days, key);
        if (!current.includes(code) && current.length < MAX_COUNTRIES_PER_DAY) {
            addableKeys.push(key);
        }

        const others = current.filter((item) => item !== code);
        if (others.length === 0) return;

        conflictKeys.push(key);
        if (!current.includes(code) && current.length >= MAX_COUNTRIES_PER_DAY) {
            fullKeys.push(key);
        }
        others.forEach((item) => counts.set(item, (counts.get(item) ?? 0) + 1));
    });

    const conflictCodes = [...counts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([item]) => item);

    return { allKeys: keys, conflictKeys, fullKeys, conflictCodes, addableKeys };
}

export type TripMode = 'add' | 'replace';

export function applyTrip(
    days: DayCountries,
    keys: string[],
    code: string,
    mode: TripMode
): DayCountries {
    const next = { ...days };

    keys.forEach((key) => {
        if (mode === 'replace') {
            next[key] = [code];
            return;
        }

        const current = next[key] ?? [];
        if (current.includes(code) || current.length >= MAX_COUNTRIES_PER_DAY) return;
        next[key] = [...current, code];
    });

    return next;
}

export interface CountryCount {
    code: string;
    name: string;
    count: number;
}

export function countCountryDays(days: DayCountries): CountryCount[] {
    const counts = new Map<string, number>();

    Object.values(days).forEach((codes) => {
        new Set(codes).forEach((code) => counts.set(code, (counts.get(code) ?? 0) + 1));
    });

    return [...counts.entries()]
        .map(([code, count]) => ({ code, count, name: getCountryName(code) }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function formatCountryNames(codes: string[]): string {
    const names = codes.map(getCountryName);
    if (names.length <= 1) return names.join('');
    return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export function formatDateLabel(date: Date): string {
    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

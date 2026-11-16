// Saving and loading the marked days. Pure logic: the key-value storage is passed in
// (AsyncStorage in the app, an in-memory fake in tests), so this file never imports React Native.
import { COUNTRY_NAMES } from '@/constants/countries';
import { DayCountries, MAX_COUNTRIES_PER_DAY } from '@/utils/day-countries';

export const STORAGE_KEY = 'days-tracker/day-countries';
// A broken or partly invalid saved value is copied to `${BACKUP_KEY_PREFIX}<ISO time>` before it is replaced.
export const BACKUP_KEY_PREFIX = `${STORAGE_KEY}/backup/`;

/**
 * Stored as `{ "version": 1, "days": { "2025-06-12": ["FR", "IT"] } }`.
 *
 * To change the format: bump CURRENT_VERSION and add MIGRATIONS[old version], which takes the
 * stored object of that version and returns the object of the next one. Loading runs every step
 * from the saved version up to CURRENT_VERSION, then validates the days.
 */
export const CURRENT_VERSION = 1;

export type Migration = (stored: Record<string, unknown>) => Record<string, unknown>;

export const MIGRATIONS: Record<number, Migration> = {};

export interface StorageFormat {
    version: number;
    migrations: Record<number, Migration>;
}

const CURRENT_FORMAT: StorageFormat = { version: CURRENT_VERSION, migrations: MIGRATIONS };

/** The part of AsyncStorage used here. */
export interface KeyValueStorage {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
}

// Parsing

export type ParseResult =
    | { status: 'empty' }
    | { status: 'ok'; days: DayCountries; droppedKeys: string[] }
    | { status: 'unreadable'; reason: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOwn(object: object, key: string): boolean {
    return Object.prototype.hasOwnProperty.call(object, key);
}

function daysInMonth(year: number, month: number): number {
    if (month === 2) {
        const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
        return leap ? 29 : 28;
    }
    return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** A real calendar date written as toDateKey() writes it. No Date object, so no time zone involved. */
export function isValidDateKey(key: string): boolean {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!match) return false;
    const [year, month, day] = match.slice(1).map(Number);
    // toDateKey() doesn't pad the year, so a key below 1000 could never match a calendar day.
    return year >= 1000 && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

/** 1 to MAX_COUNTRIES_PER_DAY known country codes, no duplicates. */
export function isValidDayCountries(codes: unknown): codes is string[] {
    return (
        Array.isArray(codes) &&
        codes.length >= 1 &&
        codes.length <= MAX_COUNTRIES_PER_DAY &&
        codes.every((code) => typeof code === 'string' && hasOwn(COUNTRY_NAMES, code)) &&
        new Set(codes).size === codes.length
    );
}

/**
 * Reads a saved value. A day that fails validation is dropped as a whole and listed in
 * droppedKeys; anything that can't be read as a set of days at all is 'unreadable'.
 */
export function parseStoredDays(raw: unknown, format: StorageFormat = CURRENT_FORMAT): ParseResult {
    if (raw === null || raw === undefined) return { status: 'empty' };
    if (typeof raw !== 'string') return { status: 'unreadable', reason: `not a string (${typeof raw})` };

    let stored: unknown;
    try {
        stored = JSON.parse(raw);
    } catch {
        return { status: 'unreadable', reason: 'not valid JSON' };
    }
    if (!isPlainObject(stored)) return { status: 'unreadable', reason: 'not an object' };

    const version = stored.version;
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
        return { status: 'unreadable', reason: `missing or invalid version (${JSON.stringify(version)})` };
    }
    if (version > format.version) {
        return {
            status: 'unreadable',
            reason: `saved by a newer version of the app (format v${version}, this app reads up to v${format.version})`,
        };
    }

    let current: Record<string, unknown> = stored;
    for (let v = version; v < format.version; v++) {
        const migrate = format.migrations[v];
        if (!migrate) return { status: 'unreadable', reason: `no migration from format v${v}` };
        try {
            const next = migrate(current);
            if (!isPlainObject(next)) return { status: 'unreadable', reason: `migration from v${v} gave no object` };
            current = next;
        } catch (error) {
            return { status: 'unreadable', reason: `migration from v${v} failed: ${String(error)}` };
        }
    }

    const storedDays = current.days;
    if (!isPlainObject(storedDays)) return { status: 'unreadable', reason: '"days" is not an object' };

    const days: DayCountries = {};
    const droppedKeys: string[] = [];
    Object.keys(storedDays).forEach((key) => {
        const codes = storedDays[key];
        if (isValidDateKey(key) && isValidDayCountries(codes)) {
            days[key] = [...codes];
        } else {
            droppedKeys.push(key);
        }
    });
    return { status: 'ok', days, droppedKeys };
}

export function serializeDays(days: DayCountries): string {
    return JSON.stringify({ version: CURRENT_VERSION, days });
}

// Loading and saving

export type LoadResult =
    /** Nothing saved yet. */
    | { status: 'empty'; days: DayCountries }
    /** droppedKeys: invalid days left out (the original value was backed up first). */
    | { status: 'loaded'; days: DayCountries; droppedKeys: string[]; backupKey: string | null }
    /** Could not be read as days: the app starts empty, the original value is in backupKey. */
    | { status: 'unreadable'; days: DayCountries; reason: string; backupKey: string | null }
    /** The storage itself failed to read. Nothing is written this session. */
    | { status: 'read-failed'; days: DayCountries; error: unknown };

export interface DayStorage {
    /** Reads the saved days. Called once; later calls return the same result. */
    load(): Promise<LoadResult>;
    /**
     * Saves a snapshot of all days. Starts writing right away; while a write is in progress only the
     * newest snapshot waits, so the last change is always the last one written. Does nothing before
     * load() has finished or when saving is disabled. Resolves once the snapshot (or a newer one) is
     * written or has failed; failures are reported through `warn`, never thrown.
     */
    save(days: DayCountries): Promise<void>;
    /** Resolves when no write is in progress or waiting. */
    flush(): Promise<void>;
    /** False until load() finishes, and for good if the saved value could not be read or backed up. */
    canSave(): boolean;
}

export interface DayStorageOptions {
    warn?: (message: string, ...details: unknown[]) => void;
    now?: () => Date;
}

export function createDayStorage(storage: KeyValueStorage, options: DayStorageOptions = {}): DayStorage {
    const warn = options.warn ?? ((message: string, ...details: unknown[]) => console.warn(message, ...details));
    const now = options.now ?? (() => new Date());

    let loading: Promise<LoadResult> | null = null;
    let savingEnabled = false;
    let pending: string | null = null;
    let writing: Promise<void> | null = null;

    async function writeAll(): Promise<void> {
        while (pending !== null) {
            const value = pending;
            pending = null;
            try {
                await storage.setItem(STORAGE_KEY, value);
            } catch (error) {
                // The next change writes the whole snapshot again.
                warn('Days Tracker: could not save the marked days.', error);
            }
        }
        writing = null;
    }

    function save(days: DayCountries): Promise<void> {
        if (!savingEnabled) return Promise.resolve();
        pending = serializeDays(days);
        // The first setItem call happens synchronously, inside this call.
        if (!writing) writing = writeAll();
        return writing;
    }

    // Copies the original value aside, then replaces it with the days that could be read, so the
    // next start doesn't find (and back up) the same broken value again.
    async function backUpAndRepair(raw: string, days: DayCountries, problem: string): Promise<string | null> {
        const backupKey = `${BACKUP_KEY_PREFIX}${now().toISOString()}`;
        try {
            await storage.setItem(backupKey, raw);
        } catch (error) {
            warn(`Days Tracker: saved days ${problem}, and backing them up failed. Saving is off until the next start.`, error);
            return null;
        }
        warn(`Days Tracker: saved days ${problem}. The original value was copied to "${backupKey}".`);
        savingEnabled = true;
        await save(days);
        return backupKey;
    }

    async function read(): Promise<LoadResult> {
        let raw: string | null;
        try {
            raw = await storage.getItem(STORAGE_KEY);
        } catch (error) {
            warn('Days Tracker: could not read the saved days. Nothing will be saved until the next start.', error);
            return { status: 'read-failed', days: {}, error };
        }

        const parsed = parseStoredDays(raw);
        const original = String(raw);

        if (parsed.status === 'empty') {
            savingEnabled = true;
            return { status: 'empty', days: {} };
        }

        if (parsed.status === 'unreadable') {
            const backupKey = await backUpAndRepair(original, {}, `could not be read (${parsed.reason})`);
            return { status: 'unreadable', days: {}, reason: parsed.reason, backupKey };
        }

        if (parsed.droppedKeys.length > 0) {
            const shown = parsed.droppedKeys.slice(0, 10).join(', ');
            const more = parsed.droppedKeys.length > 10 ? ', ...' : '';
            const backupKey = await backUpAndRepair(
                original,
                parsed.days,
                `had ${parsed.droppedKeys.length} invalid day(s) that were left out (${shown}${more})`
            );
            return { status: 'loaded', days: parsed.days, droppedKeys: parsed.droppedKeys, backupKey };
        }

        savingEnabled = true;
        return { status: 'loaded', days: parsed.days, droppedKeys: [], backupKey: null };
    }

    return {
        load: () => (loading ??= read()),
        save,
        flush: () => writing ?? Promise.resolve(),
        canSave: () => savingEnabled,
    };
}

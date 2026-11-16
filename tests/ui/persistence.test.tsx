// Saving the marked days on the device. AsyncStorage is the library's in-memory mock (jest/setup.ts),
// cleared before each test; a "restart" unmounts the screen and renders it again on the same storage.
import HomeScreen from '@/app/index';
import { BACKUP_KEY_PREFIX, CURRENT_VERSION, STORAGE_KEY } from '@/utils/day-storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';

import {
    dayChips,
    dayFlags,
    isDialogOpen,
    isPickerOpen,
    isTopCountriesShown,
    readDialog,
    renderHomeScreen,
    topCountries,
    tripDates,
    tripMonth,
} from './helpers/home-screen';

jest.mock('expo-splash-screen', () => ({
    preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
    hideAsync: jest.fn(() => Promise.resolve()),
}));

// Today is 15 June 2025 (jest.config.js).
const JUNE = (day: number) => `2025-06-${String(day).padStart(2, '0')}`;

const setItem = jest.mocked(AsyncStorage.setItem);
const getItem = jest.mocked(AsyncStorage.getItem);
let warn: jest.SpyInstance;

beforeEach(() => {
    jest.clearAllMocks();
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
    warn.mockRestore();
});

/** Puts a value in storage as if an earlier run saved it. */
async function seed(raw: string) {
    await AsyncStorage.setItem(STORAGE_KEY, raw);
    setItem.mockClear();
}

const saved = (days: Record<string, string[]>, version = CURRENT_VERSION) => JSON.stringify({ version, days });

async function storedValue(): Promise<unknown> {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw === null ? null : JSON.parse(raw);
}

async function storedDays(): Promise<unknown> {
    return ((await storedValue()) as { days?: unknown } | null)?.days;
}

async function backups(): Promise<Record<string, string | null>> {
    const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(BACKUP_KEY_PREFIX));
    return Object.fromEntries(await Promise.all(keys.map(async (key) => [key, await AsyncStorage.getItem(key)])));
}

/** Closes the app and opens it again. */
async function restart() {
    screen.unmount();
    return renderHomeScreen();
}

describe('Saved days', () => {
    test('marked days come back after a restart: flags, chips and Top Countries', async () => {
        const app = await renderHomeScreen();
        await app.setDay(12, 'France', 'Italy');
        await app.setDay(13, 'Spain');

        const reopened = await restart();

        expect(dayFlags(12)).toEqual(['FR', 'IT']);
        expect(dayFlags(13)).toEqual(['ES']);
        expect(dayFlags(14)).toEqual([]);
        expect(topCountries()).toEqual([
            ['France', 1],
            ['Italy', 1],
            ['Spain', 1],
        ]);
        await reopened.tapDay(12);
        expect(dayChips()).toEqual(['France', 'Italy']);
        expect(warn).not.toHaveBeenCalled();
    });

    test('days in other months and years come back on the right date', async () => {
        const app = await renderHomeScreen();
        await app.showMonth(2024, 1);
        await app.setDay(29, 'Japan');
        await app.showMonth(2026, 0);
        await app.setDay(1, 'Germany');

        const reopened = await restart();

        expect(await storedDays()).toEqual({ '2024-02-29': ['JP'], '2026-01-01': ['DE'] });
        await reopened.showMonth(2024, 1);
        expect(dayFlags(29)).toEqual(['JP']);
        expect(dayFlags(28)).toEqual([]);
        await reopened.showMonth(2026, 0);
        expect(dayFlags(1)).toEqual(['DE']);
    });

    test('the stored value is { version, days } and holds nothing else', async () => {
        const app = await renderHomeScreen();
        await app.setDay(12, 'France');

        expect(await storedValue()).toEqual({ version: CURRENT_VERSION, days: { [JUNE(12)]: ['FR'] } });
        expect(await AsyncStorage.getAllKeys()).toEqual([STORAGE_KEY]);
    });

    test('the tapped day and the shown month are not saved or restored', async () => {
        const app = await renderHomeScreen();
        await app.setDay(12, 'France');
        setItem.mockClear();

        await app.tapDay(20);
        await app.closePicker();
        await app.showMonth(2025, 8);
        await app.openTripSheet();
        await app.closeTripSheet();
        expect(setItem).not.toHaveBeenCalled();

        const reopened = await restart();

        expect(isPickerOpen()).toBe(false);
        await reopened.openTripSheet();
        expect(tripMonth()).toBe('June 2025');
        expect(tripDates()).toBe('Pick the first day');
    });

    test('opening the app with saved days writes nothing', async () => {
        await seed(saved({ [JUNE(12)]: ['FR'] }));

        await renderHomeScreen();

        expect(dayFlags(12)).toEqual(['FR']);
        expect(setItem).not.toHaveBeenCalled();
    });
});

describe('Every change is saved', () => {
    type App = Awaited<ReturnType<typeof renderHomeScreen>>;

    async function trip(app: App, country: string, from: number, to: number, answer: string) {
        await app.openTripSheet();
        await app.chooseTripCountry(country);
        await app.selectTripDates(from, to);
        await app.saveTrip();
        expect(isDialogOpen()).toBe(true);
        await app.answer(answer);
    }

    const cases: {
        name: string;
        before: (app: App) => Promise<void>;
        change: (app: App) => Promise<void>;
        days: Record<string, string[]>;
    }[] = [
        {
            name: 'a country on an empty day',
            before: async () => {},
            change: (app) => app.setDay(12, 'France'),
            days: { [JUNE(12)]: ['FR'] },
        },
        {
            name: '"Add" a second country',
            before: (app) => app.setDay(12, 'France'),
            change: async (app) => {
                await app.tapDay(12);
                await app.pickCountry('Italy');
                await app.answer('Add');
            },
            days: { [JUNE(12)]: ['FR', 'IT'] },
        },
        {
            name: '"Replace" the only country',
            before: (app) => app.setDay(12, 'France'),
            change: async (app) => {
                await app.tapDay(12);
                await app.pickCountry('Italy');
                await app.answer('Replace');
            },
            days: { [JUNE(12)]: ['IT'] },
        },
        {
            name: '"Replace France" on a full day',
            before: (app) => app.setDay(12, 'France', 'Italy'),
            change: async (app) => {
                await app.tapDay(12);
                await app.pickCountry('Spain');
                await app.answer('Replace France');
            },
            days: { [JUNE(12)]: ['ES', 'IT'] },
        },
        {
            name: 'removing one of two countries with its chip',
            before: (app) => app.setDay(12, 'France', 'Italy'),
            change: async (app) => {
                await app.tapDay(12);
                await app.removeChip('France');
            },
            days: { [JUNE(12)]: ['IT'] },
        },
        {
            name: 'removing the last country with its chip',
            before: async (app) => {
                await app.setDay(12, 'France');
                await app.setDay(13, 'Italy');
            },
            change: async (app) => {
                await app.tapDay(12);
                await app.removeChip('France');
            },
            days: { [JUNE(13)]: ['IT'] },
        },
        {
            name: 'a trip over empty days',
            before: async () => {},
            change: (app) => app.addTrip('Portugal', 10, 12),
            days: { [JUNE(10)]: ['PT'], [JUNE(11)]: ['PT'], [JUNE(12)]: ['PT'] },
        },
        {
            name: 'a trip with conflicts, "Add"',
            before: (app) => app.setDay(11, 'France'),
            change: (app) => trip(app, 'Portugal', 10, 12, 'Add'),
            days: { [JUNE(10)]: ['PT'], [JUNE(11)]: ['FR', 'PT'], [JUNE(12)]: ['PT'] },
        },
        {
            name: 'a trip with conflicts, "Replace"',
            before: (app) => app.setDay(11, 'France', 'Italy'),
            change: (app) => trip(app, 'Portugal', 10, 12, 'Replace'),
            days: { [JUNE(10)]: ['PT'], [JUNE(11)]: ['PT'], [JUNE(12)]: ['PT'] },
        },
    ];

    test.each(cases)('$name', async ({ before, change, days }) => {
        const app = await renderHomeScreen();
        await before(app);

        await change(app);

        expect(await storedDays()).toEqual(days);
        await restart();
        Object.entries(days).forEach(([key, codes]) => expect(dayFlags(Number(key.slice(-2)))).toEqual(codes));
    });

    test('the last change is written straight away, so closing right after it loses nothing', async () => {
        const app = await renderHomeScreen();
        await app.setDay(12, 'France');
        await app.tapDay(12);
        setItem.mockClear();

        await app.removeChip('France');
        screen.unmount();

        expect(setItem).toHaveBeenCalledTimes(1);
        expect(await storedDays()).toEqual({});
    });

    test('"Cancel" in a dialog and picking a country the day already has write nothing', async () => {
        const app = await renderHomeScreen();
        await app.setDay(12, 'France');
        setItem.mockClear();

        await app.tapDay(12);
        await app.pickCountry('Italy');
        await app.answer('Cancel');
        await app.pickCountry('France');
        expect(isPickerOpen()).toBe(false);
        await trip(app, 'Portugal', 12, 12, 'Cancel');
        await app.closeTripSheet();

        expect(setItem).not.toHaveBeenCalled();
        expect(await storedDays()).toEqual({ [JUNE(12)]: ['FR'] });
    });
});

describe('Loading', () => {
    function holdNextRead() {
        let finish: (raw: string | null) => void = () => {};
        getItem.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
        return (raw: string | null) => act(async () => finish(raw));
    }

    test('nothing is shown until the saved days are read, then the calendar shows them at once', async () => {
        const finishRead = holdNextRead();
        render(<HomeScreen />);

        expect(screen.queryByText('MON')).not.toBeOnTheScreen();
        expect(screen.queryByLabelText('Add trip')).not.toBeOnTheScreen();
        expect(screen.queryByText('Jun')).not.toBeOnTheScreen();
        expect(isTopCountriesShown()).toBe(false);

        await finishRead(saved({ [JUNE(12)]: ['FR'] }));

        // The first calendar on screen already has the saved days.
        expect(dayFlags(12)).toEqual(['FR']);
        expect(topCountries()).toEqual([['France', 1]]);
    });

    test('the splash screen is hidden only after the saved days are read', async () => {
        const finishRead = holdNextRead();
        render(<HomeScreen />);
        expect(SplashScreen.hideAsync).not.toHaveBeenCalled();

        await finishRead(null);

        expect(screen.getByText('MON')).toBeOnTheScreen();
        expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
    });

    test('the root layout keeps the splash screen up from startup', () => {
        jest.isolateModules(() => require('@/app/_layout'));
        expect(SplashScreen.preventAutoHideAsync).toHaveBeenCalledTimes(1);
    });

    test('the splash screen is hidden when reading fails too', async () => {
        getItem.mockRejectedValueOnce(new Error('disk error'));
        await renderHomeScreen();
        expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
    });
});

describe('Broken saved data', () => {
    test('unreadable data: the app opens empty and the original is kept in a backup', async () => {
        const broken = '{"version":1,"days":{"2025-06-12":["FR"';
        await seed(broken);

        const app = await renderHomeScreen();

        expect(dayFlags(12)).toEqual([]);
        expect(isTopCountriesShown()).toBe(false);
        const backup = await backups();
        expect(Object.values(backup)).toEqual([broken]);
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain(Object.keys(backup)[0]);

        // Works normally from here on, and the backup stays.
        await app.setDay(12, 'France');
        await restart();
        expect(dayFlags(12)).toEqual(['FR']);
        expect(Object.values(await backups())).toEqual([broken]);
    });

    test('data from a newer app version is not overwritten before it is backed up', async () => {
        const newer = saved({ [JUNE(12)]: ['FR'] }, CURRENT_VERSION + 1);
        await seed(newer);

        await renderHomeScreen();

        expect(dayFlags(12)).toEqual([]);
        expect(Object.values(await backups())).toEqual([newer]);
    });

    test('invalid days are dropped, valid ones kept, and the original is backed up', async () => {
        const mixed = saved({
            [JUNE(10)]: ['FR'],
            [JUNE(11)]: ['XX'], // unknown country
            [JUNE(12)]: ['FR', 'IT', 'ES'], // more than 2
            [JUNE(13)]: ['DE', 'DE'], // duplicate
            '2025-06-31': ['FR'], // no such date
            [JUNE(14)]: ['IT', 'FR'],
        });
        await seed(mixed);

        const app = await renderHomeScreen();

        expect([10, 11, 12, 13, 14].map((day) => dayFlags(day))).toEqual([['FR'], [], [], [], ['IT', 'FR']]);
        expect(dayFlags(1, 'next')).toEqual([]); // "2025-06-31" did not turn into 1 July
        expect(topCountries()).toEqual([
            ['France', 2],
            ['Italy', 1],
        ]);
        expect(Object.values(await backups())).toEqual([mixed]);
        expect(await storedDays()).toEqual({ [JUNE(10)]: ['FR'], [JUNE(14)]: ['IT', 'FR'] });

        await app.tapDay(14);
        expect(dayChips()).toEqual(['Italy', 'France']);
    });

    test('if reading fails: the app opens and works, but nothing is written over the saved data', async () => {
        const original = saved({ [JUNE(12)]: ['FR'] });
        await seed(original);
        getItem.mockRejectedValueOnce(new Error('disk error'));

        const app = await renderHomeScreen();
        await app.setDay(13, 'Italy');

        expect(dayFlags(13)).toEqual(['IT']);
        expect(setItem).not.toHaveBeenCalled();
        expect(await AsyncStorage.getItem(STORAGE_KEY)).toBe(original);
        expect(warn).toHaveBeenCalledTimes(1);
    });

    test('a dialog still reads as before on a day loaded from storage', async () => {
        await seed(saved({ [JUNE(12)]: ['FR', 'IT'] }));
        const app = await renderHomeScreen();

        await app.tapDay(12);
        await app.pickCountry('Spain');

        expect(readDialog().buttons).toEqual(['Add', 'Replace France', 'Replace Italy', 'Cancel']);
    });
});

// Today is 15 June 2025 (jest.config.js) unless a test sets another date.
// The trip sheet's save button is labelled "Add Trip".
import {
    calendarYear,
    dayFlags,
    dialogButton,
    isDialogOpen,
    isTripSheetOpen,
    readDialog,
    renderHomeScreen,
    topCountries,
    tripCountry,
    tripDates,
    tripMonth,
    tripSaveButton,
} from './helpers/home-screen';

/** Flags on each day `from`..`to` of the month on screen: { 10: ['FR'], 11: [] }. */
function flagsFrom(from: number, to: number): Record<number, string[]> {
    const flags: Record<number, string[]> = {};
    for (let day = from; day <= to; day++) flags[day] = dayFlags(day);
    return flags;
}

describe('Trip sheet', () => {
    describe('opening', () => {
        test('with no day tapped: no start day, on the month the calendar shows', async () => {
            const app = await renderHomeScreen();

            await app.openTripSheet();

            expect(tripMonth()).toBe('June 2025');
            expect(tripDates()).toBe('Pick the first day');
            expect(tripCountry()).toBe('Choose a country');

            await app.closeTripSheet();
            await app.showMonth(2025, 8);
            await app.openTripSheet();

            expect(tripMonth()).toBe('September 2025');
            expect(tripDates()).toBe('Pick the first day');
        });

        test('starts on the last tapped day, on that day\'s month, even if the calendar moved on', async () => {
            const app = await renderHomeScreen();
            await app.tapDay(12);
            await app.closePicker();
            await app.showMonth(2025, 8);

            await app.openTripSheet();

            expect(tripMonth()).toBe('June 2025');
            expect(tripDates()).toBe('Jun 12, 2025 — pick the last day');
        });

        test('the last tapped day counts when a country was set on it', async () => {
            const app = await renderHomeScreen();
            await app.setDay(20, 'France');

            await app.openTripSheet();

            expect(tripDates()).toBe('Jun 20, 2025 — pick the last day');
        });

        test('a greyed day of the next month opens the sheet on that month', async () => {
            const app = await renderHomeScreen();
            await app.tapDay(3, 'next');
            await app.closePicker();

            await app.openTripSheet();

            expect(tripMonth()).toBe('July 2025');
            expect(tripDates()).toBe('Jul 3, 2025 — pick the last day');
        });
    });

    describe('picking the days', () => {
        test('a start, then a later day, is the range between them', async () => {
            const app = await renderHomeScreen();
            await app.openTripSheet();

            await app.tripTapDay(10);
            expect(tripDates()).toBe('Jun 10, 2025 — pick the last day');

            await app.tripTapDay(14);
            expect(tripDates()).toBe('Jun 10, 2025 → Jun 14, 2025 · 5 days');
        });

        test('tapping the end before the start swaps them', async () => {
            const app = await renderHomeScreen();
            await app.openTripSheet();
            await app.chooseTripCountry('France');

            await app.tripTapDay(14);
            await app.tripTapDay(10);
            expect(tripDates()).toBe('Jun 10, 2025 → Jun 14, 2025 · 5 days');

            await app.saveTrip();
            expect(flagsFrom(9, 15)).toEqual({
                9: [], 10: ['FR'], 11: ['FR'], 12: ['FR'], 13: ['FR'], 14: ['FR'], 15: [],
            });
        });

        test('a day before the last tapped day swaps them too', async () => {
            const app = await renderHomeScreen();
            await app.tapDay(14);
            await app.closePicker();
            await app.openTripSheet();

            await app.tripTapDay(10);

            expect(tripDates()).toBe('Jun 10, 2025 → Jun 14, 2025 · 5 days');
        });

        test('one tap is a one-day trip', async () => {
            const app = await renderHomeScreen();
            await app.openTripSheet();
            await app.chooseTripCountry('France');

            await app.tripTapDay(12);
            expect(tripDates()).toBe('Jun 12, 2025 — pick the last day');
            await app.saveTrip();

            expect(isTripSheetOpen()).toBe(false);
            expect(flagsFrom(11, 13)).toEqual({ 11: [], 12: ['FR'], 13: [] });
            expect(topCountries()).toEqual([['France', 1]]);
        });
    });

    describe('save button', () => {
        test('is disabled until a country and a start are picked (country first)', async () => {
            const app = await renderHomeScreen();
            await app.openTripSheet();
            expect(tripSaveButton()).toBeDisabled();

            await app.chooseTripCountry('France');
            expect(tripCountry()).toBe('France');
            expect(tripSaveButton()).toBeDisabled();

            await app.tripTapDay(12);
            expect(tripSaveButton()).toBeEnabled();
        });

        test('is disabled until a country and a start are picked (start from the last tapped day)', async () => {
            const app = await renderHomeScreen();
            await app.tapDay(12);
            await app.closePicker();
            await app.openTripSheet();
            expect(tripSaveButton()).toBeDisabled();

            await app.chooseTripCountry('France');

            expect(tripSaveButton()).toBeEnabled();
        });
    });

    describe('no overlap with existing days', () => {
        test('saves without asking, and leaves other days alone', async () => {
            const app = await renderHomeScreen();
            await app.setDay(20, 'Italy');

            await app.addTrip('France', 10, 12);

            expect(isDialogOpen()).toBe(false);
            expect(isTripSheetOpen()).toBe(false);
            expect(flagsFrom(9, 13)).toEqual({ 9: [], 10: ['FR'], 11: ['FR'], 12: ['FR'], 13: [] });
            expect(dayFlags(20)).toEqual(['IT']);
            expect(topCountries()).toEqual([
                ['France', 3],
                ['Italy', 1],
            ]);
        });

        test('days that already have only the trip country are not an overlap, and get it only once', async () => {
            const app = await renderHomeScreen();
            await app.setDay(11, 'France');

            await app.addTrip('France', 10, 12);

            expect(isDialogOpen()).toBe(false);
            expect(flagsFrom(10, 12)).toEqual({ 10: ['FR'], 11: ['FR'], 12: ['FR'] });
            expect(topCountries()).toEqual([['France', 3]]);
        });
    });

    describe('overlap with existing days', () => {
        test('asks one question for the whole trip, and one answer covers every day', async () => {
            const app = await renderHomeScreen();
            await app.setDay(10, 'Italy');
            await app.setDay(11, 'Italy');
            await app.setDay(12, 'Spain');

            await app.addTrip('France', 9, 13);

            expect(readDialog()).toEqual({
                title: 'Days already taken',
                message: '3 of 5 days already have a country (Italy and Spain). Add France or replace?',
                buttons: ['Add', 'Replace', 'Cancel'],
            });

            await app.answer('Add');

            expect(isDialogOpen()).toBe(false);
            expect(isTripSheetOpen()).toBe(false);
            expect(flagsFrom(9, 13)).toEqual({
                9: ['FR'], 10: ['IT', 'FR'], 11: ['IT', 'FR'], 12: ['ES', 'FR'], 13: ['FR'],
            });
        });

        test('"Add" fills days that have room, skips full days and never adds the country twice', async () => {
            const app = await renderHomeScreen();
            // 10 has room, 11 is full, 12 and 13 already have France, 14 is empty.
            await app.setDay(10, 'Italy');
            await app.setDay(11, 'Italy', 'Spain');
            await app.setDay(12, 'France');
            await app.setDay(13, 'France', 'Italy');

            await app.addTrip('France', 10, 14);

            expect(readDialog().message).toBe(
                '3 of 5 days already have a country (Italy and Spain). Add France or replace?' +
                    '\n\nAdd: 1 day already with 2 countries will be kept as it is.'
            );
            expect(dialogButton('Add')).toBeEnabled();

            await app.answer('Add');

            expect(flagsFrom(10, 14)).toEqual({
                10: ['IT', 'FR'],
                11: ['IT', 'ES'],
                12: ['FR'],
                13: ['FR', 'IT'],
                14: ['FR'],
            });
            expect(topCountries()).toEqual([
                ['France', 4],
                ['Italy', 3],
                ['Spain', 1],
            ]);
        });

        test('"Add" is disabled when it would change nothing', async () => {
            const app = await renderHomeScreen();
            // 10 is full, 11 already has France.
            await app.setDay(10, 'Italy', 'Spain');
            await app.setDay(11, 'France', 'Italy');

            await app.addTrip('France', 10, 11);

            expect(readDialog()).toEqual({
                title: 'Days already taken',
                message:
                    '2 of 2 days already have a country (Italy and Spain). Replace them with France?' +
                    '\n\nAdd is not available: every day of this trip already has 2 countries or France.',
                buttons: ['Add', 'Replace', 'Cancel'],
            });
            expect(dialogButton('Add')).toBeDisabled();
            expect(dialogButton('Replace')).toBeEnabled();

            await app.answer('Add');

            expect(isDialogOpen()).toBe(true);
            expect(flagsFrom(10, 11)).toEqual({ 10: ['IT', 'ES'], 11: ['FR', 'IT'] });
        });

        test('"Replace" makes every day of the trip the trip country, and only those days', async () => {
            const app = await renderHomeScreen();
            // 9 is outside the trip, 13 is empty.
            await app.setDay(9, 'Italy');
            await app.setDay(10, 'Italy');
            await app.setDay(11, 'Italy', 'Spain');
            await app.setDay(12, 'Germany', 'France');

            await app.addTrip('France', 10, 13);
            await app.answer('Replace');

            expect(isDialogOpen()).toBe(false);
            expect(isTripSheetOpen()).toBe(false);
            expect(flagsFrom(9, 14)).toEqual({
                9: ['IT'], 10: ['FR'], 11: ['FR'], 12: ['FR'], 13: ['FR'], 14: [],
            });
            expect(topCountries()).toEqual([
                ['France', 4],
                ['Italy', 1],
            ]);
        });

        test('"Cancel" saves nothing and goes back to the trip sheet', async () => {
            const app = await renderHomeScreen();
            await app.setDay(10, 'Italy');

            await app.addTrip('France', 9, 11);
            await app.answer('Cancel');

            expect(isDialogOpen()).toBe(false);
            expect(isTripSheetOpen()).toBe(true);
            expect(tripCountry()).toBe('France');
            expect(tripDates()).toBe('Jun 9, 2025 → Jun 11, 2025 · 3 days');
            expect(flagsFrom(9, 11)).toEqual({ 9: [], 10: ['IT'], 11: [] });
            expect(topCountries()).toEqual([['Italy', 1]]);

            await app.closeTripSheet();

            expect(flagsFrom(9, 11)).toEqual({ 9: [], 10: ['IT'], 11: [] });
            expect(topCountries()).toEqual([['Italy', 1]]);
        });
    });

    describe('a trip across the new year', () => {
        afterEach(() => {
            jest.setSystemTime(new Date(2025, 5, 15, 12, 0, 0));
        });

        test.each([
            ['15 Jun 2025 (months before)', new Date(2025, 5, 15, 12)],
            ['31 Dec 2025 (during the trip)', new Date(2025, 11, 31, 12)],
            ['2 Jan 2026 (last day of the trip)', new Date(2026, 0, 2, 12)],
            ['10 Mar 2027 (more than a year later)', new Date(2027, 2, 10, 12)],
        ])('Dec 30 – Jan 2 fills all 4 days when today is %s', async (_label, today) => {
            jest.setSystemTime(today);
            const app = await renderHomeScreen();
            expect(calendarYear()).toBe(today.getFullYear());
            await app.showMonth(2025, 11);

            await app.openTripSheet();
            expect(tripMonth()).toBe('December 2025');
            await app.tripTapDay(30);
            await app.tripNextMonth();
            expect(tripMonth()).toBe('January 2026');
            await app.tripTapDay(2);
            expect(tripDates()).toBe('Dec 30, 2025 → Jan 2, 2026 · 4 days');
            await app.chooseTripCountry('Portugal');
            await app.saveTrip();

            expect(isDialogOpen()).toBe(false);
            expect(isTripSheetOpen()).toBe(false);
            expect(topCountries()).toEqual([['Portugal', 4]]);

            // December 2025, with Jan 1–3 greyed at the end.
            expect(flagsFrom(28, 31)).toEqual({ 28: [], 29: [], 30: ['PT'], 31: ['PT'] });
            expect([1, 2, 3].map((day) => dayFlags(day, 'next'))).toEqual([['PT'], ['PT'], []]);

            // January 2026, with Dec 29–31 greyed at the start.
            await app.showMonth(2026, 0);
            expect(flagsFrom(1, 4)).toEqual({ 1: ['PT'], 2: ['PT'], 3: [], 4: [] });
            expect([29, 30, 31].map((day) => dayFlags(day, 'previous'))).toEqual([[], ['PT'], ['PT']]);
        });
    });
});

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
    addCountryToDay,
    applyTrip,
    countCountryDays,
    type DayCountries,
    dateRangeKeys,
    findTripConflicts,
    formatCountryNames,
    fromDateKey,
    removeCountryFromDay,
    replaceCountryAt,
    setDayCountry,
    toDateKey,
} from '@/utils/day-countries';

const DAY = '2025-06-03';

describe('date keys', () => {
    test('formats local dates as YYYY-MM-DD', () => {
        assert.equal(toDateKey(new Date(2025, 5, 3)), DAY);
        assert.equal(toDateKey(new Date(2025, 0, 1, 23, 59)), '2025-01-01');
    });

    test('round-trips through fromDateKey', () => {
        assert.equal(toDateKey(fromDateKey(DAY)), DAY);
    });
});

describe('a single day', () => {
    test('set puts exactly one country on the day', () => {
        assert.deepEqual(setDayCountry({}, DAY, 'FR')[DAY], ['FR']);
        assert.deepEqual(setDayCountry({ [DAY]: ['FR', 'IT'] }, DAY, 'ES')[DAY], ['ES']);
    });

    test('add keeps the first country on the left and appends the second', () => {
        assert.deepEqual(addCountryToDay({ [DAY]: ['FR'] }, DAY, 'IT')[DAY], ['FR', 'IT']);
    });

    test('add never goes beyond 2 countries', () => {
        assert.deepEqual(addCountryToDay({ [DAY]: ['FR', 'IT'] }, DAY, 'ES')[DAY], ['FR', 'IT']);
    });

    test('adding the same country again does nothing', () => {
        const days: DayCountries = { [DAY]: ['FR'] };
        assert.equal(addCountryToDay(days, DAY, 'FR'), days);
    });

    test('replace at an index keeps the other country in place', () => {
        const days: DayCountries = { [DAY]: ['FR', 'IT'] };
        assert.deepEqual(replaceCountryAt(days, DAY, 1, 'ES')[DAY], ['FR', 'ES']);
        assert.deepEqual(replaceCountryAt(days, DAY, 0, 'ES')[DAY], ['ES', 'IT']);
    });

    test('replacing with the country from the other slot does not duplicate it', () => {
        assert.deepEqual(replaceCountryAt({ [DAY]: ['FR', 'IT'] }, DAY, 0, 'IT')[DAY], ['IT']);
    });

    test('either country can be removed', () => {
        assert.deepEqual(removeCountryFromDay({ [DAY]: ['FR', 'IT'] }, DAY, 'FR')[DAY], ['IT']);
        assert.deepEqual(removeCountryFromDay({ [DAY]: ['FR', 'IT'] }, DAY, 'IT')[DAY], ['FR']);
    });

    test('removing the last country clears the day', () => {
        assert.ok(!(DAY in removeCountryFromDay({ [DAY]: ['FR'] }, DAY, 'FR')));
    });

    test('does not mutate the input', () => {
        const days: DayCountries = { [DAY]: ['FR'] };
        addCountryToDay(days, DAY, 'IT');
        setDayCountry(days, DAY, 'ES');
        assert.deepEqual(days, { [DAY]: ['FR'] });
    });
});

describe('date ranges', () => {
    test('includes both ends', () => {
        assert.deepEqual(dateRangeKeys(new Date(2025, 5, 1), new Date(2025, 5, 3)), [
            '2025-06-01',
            '2025-06-02',
            '2025-06-03',
        ]);
    });

    test('a one-day range has one key', () => {
        assert.deepEqual(dateRangeKeys(new Date(2025, 5, 1), new Date(2025, 5, 1)), ['2025-06-01']);
    });

    test('reversed dates give the same ascending range', () => {
        assert.deepEqual(
            dateRangeKeys(new Date(2025, 5, 3), new Date(2025, 5, 1)),
            dateRangeKeys(new Date(2025, 5, 1), new Date(2025, 5, 3))
        );
    });

    test('crosses month, leap-day and year boundaries', () => {
        assert.equal(dateRangeKeys(new Date(2025, 1, 26), new Date(2025, 2, 2)).length, 5);
        assert.equal(dateRangeKeys(new Date(2024, 1, 28), new Date(2024, 2, 1)).length, 3);
        assert.equal(dateRangeKeys(new Date(2025, 11, 30), new Date(2026, 0, 2)).length, 4);
    });
});

describe('trips', () => {
    const days: DayCountries = {
        '2025-06-01': ['FR'],
        '2025-06-02': ['ES'],
        '2025-06-03': ['IT', 'DE'],
        '2025-06-04': ['ES', 'IT'],
    };
    const keys = dateRangeKeys(new Date(2025, 5, 1), new Date(2025, 5, 5));

    test('conflicts are days with a country other than the trip one', () => {
        const conflicts = findTripConflicts(days, keys, 'ES');
        assert.deepEqual(conflicts.conflictKeys, ['2025-06-01', '2025-06-03', '2025-06-04']);
        assert.deepEqual(conflicts.fullKeys, ['2025-06-03']);
        assert.deepEqual(conflicts.conflictCodes, ['IT', 'DE', 'FR']);
    });

    test('addable days are the ones "add" would change', () => {
        assert.deepEqual(findTripConflicts(days, keys, 'ES').addableKeys, ['2025-06-01', '2025-06-05']);
    });

    test('nothing is addable when every day is full or already has the country', () => {
        const blocked: DayCountries = { '2025-07-01': ['IT', 'DE'], '2025-07-02': ['ES', 'FR'] };
        const conflicts = findTripConflicts(blocked, ['2025-07-01', '2025-07-02'], 'ES');
        assert.deepEqual(conflicts.addableKeys, []);
        assert.equal(conflicts.conflictKeys.length, 2);
    });

    test('add appends where there is room and never duplicates or overfills', () => {
        const added = applyTrip(days, keys, 'ES', 'add');
        assert.deepEqual(added['2025-06-01'], ['FR', 'ES']);
        assert.deepEqual(added['2025-06-02'], ['ES']);
        assert.deepEqual(added['2025-06-03'], ['IT', 'DE']);
        assert.deepEqual(added['2025-06-04'], ['ES', 'IT']);
        assert.deepEqual(added['2025-06-05'], ['ES']);
    });

    test('replace makes every day of the trip just the trip country', () => {
        const replaced = applyTrip(days, keys, 'ES', 'replace');
        keys.forEach((key) => assert.deepEqual(replaced[key], ['ES']));
    });

    test('does not mutate the input', () => {
        applyTrip(days, keys, 'ES', 'replace');
        assert.deepEqual(days['2025-06-01'], ['FR']);
    });
});

describe('Top Countries', () => {
    test('a day with two countries counts for both', () => {
        const counts = countCountryDays({
            '2025-06-01': ['FR', 'IT'],
            '2025-06-02': ['FR'],
            '2025-06-03': ['IT'],
            '2025-06-04': ['ES'],
        });
        assert.deepEqual(counts, [
            { code: 'FR', count: 2, name: 'France' },
            { code: 'IT', count: 2, name: 'Italy' },
            { code: 'ES', count: 1, name: 'Spain' },
        ]);
    });
});

describe('country name lists', () => {
    test('joins names for dialog messages', () => {
        assert.equal(formatCountryNames(['FR']), 'France');
        assert.equal(formatCountryNames(['FR', 'IT']), 'France and Italy');
        assert.equal(formatCountryNames(['FR', 'IT', 'ES']), 'France, Italy and Spain');
    });
});

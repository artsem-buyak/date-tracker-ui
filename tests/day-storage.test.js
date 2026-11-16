const assert = require('node:assert/strict');
const { describe, test } = require('node:test');

const { COUNTRY_NAMES } = require('@/constants/countries');
const { dateRangeKeys } = require('@/utils/day-countries');
const {
    BACKUP_KEY_PREFIX,
    CURRENT_VERSION,
    STORAGE_KEY,
    createDayStorage,
    isValidDateKey,
    parseStoredDays,
    serializeDays,
} = require('@/utils/day-storage');

const NOW = new Date(Date.UTC(2025, 5, 15, 0, 0, 0));
const BACKUP_KEY = `${BACKUP_KEY_PREFIX}${NOW.toISOString()}`;

const stored = (days, version = CURRENT_VERSION) => JSON.stringify({ version, days });

/** In-memory AsyncStorage stand-in. `writes` lists every setItem in call order, failed ones too. */
function memoryStorage(initial = {}) {
    const data = new Map(Object.entries(initial));
    const storage = {
        data,
        writes: [],
        reads: 0,
        failReads: false,
        failWritesTo: () => false,
        async getItem(key) {
            storage.reads++;
            if (storage.failReads) throw new Error('read failed');
            return data.has(key) ? data.get(key) : null;
        },
        async setItem(key, value) {
            storage.writes.push([key, value]);
            if (storage.failWritesTo(key)) throw new Error('write failed');
            data.set(key, value);
        },
    };
    return storage;
}

/** Like memoryStorage, but each setItem waits until the test calls finishWrite(). */
function slowStorage() {
    const storage = memoryStorage();
    const waiting = [];
    storage.setItem = (key, value) => {
        storage.writes.push([key, value]);
        return new Promise((resolve, reject) => waiting.push({ key, value, resolve, reject }));
    };
    storage.finishWrite = async (fail = false) => {
        const write = waiting.shift();
        if (!write) throw new Error('no write in progress');
        if (fail) {
            write.reject(new Error('write failed'));
        } else {
            storage.data.set(write.key, write.value);
            write.resolve();
        }
        await new Promise((resolve) => setImmediate(resolve));
    };
    storage.waitingWrites = () => waiting.length;
    return storage;
}

function open(storage) {
    const warnings = [];
    const dayStorage = createDayStorage(storage, {
        warn: (message, ...details) => warnings.push([message, ...details]),
        now: () => NOW,
    });
    return { dayStorage, warnings };
}

const savedDays = (storage) => JSON.parse(storage.data.get(STORAGE_KEY)).days;

describe('stored format', () => {
    test('is { version, days } with the current version', () => {
        const days = { '2025-06-12': ['FR', 'IT'], '2025-06-13': ['FR'] };
        assert.deepEqual(JSON.parse(serializeDays(days)), { version: CURRENT_VERSION, days });
    });

    test('saved days come back unchanged after a restart', async () => {
        const storage = memoryStorage();
        const days = { '2024-02-29': ['FR', 'IT'], '2025-06-13': ['DE'], '2025-12-31': ['JP'] };

        const first = open(storage);
        await first.dayStorage.load();
        await first.dayStorage.save(days);

        const second = open(storage);
        assert.deepEqual(await second.dayStorage.load(), {
            status: 'loaded',
            days,
            droppedKeys: [],
            backupKey: null,
        });
        assert.deepEqual([...first.warnings, ...second.warnings], []);
    });

    test('the order of the two countries is kept', async () => {
        const storage = memoryStorage({ [STORAGE_KEY]: stored({ '2025-06-12': ['IT', 'FR'] }) });
        const { days } = await open(storage).dayStorage.load();
        assert.deepEqual(days['2025-06-12'], ['IT', 'FR']);
    });

    test('nothing saved yet: starts empty and writes nothing', async () => {
        const storage = memoryStorage();
        const { dayStorage, warnings } = open(storage);
        assert.deepEqual(await dayStorage.load(), { status: 'empty', days: {} });
        assert.equal(storage.writes.length, 0);
        assert.deepEqual(warnings, []);
    });

    test('loading valid data writes nothing', async () => {
        const storage = memoryStorage({ [STORAGE_KEY]: stored({ '2025-06-12': ['FR'] }) });
        await open(storage).dayStorage.load();
        assert.equal(storage.writes.length, 0);
    });
});

describe('invalid days are dropped, valid ones kept', () => {
    const VALID = { '2025-06-12': ['FR', 'IT'], '2025-06-13': ['FR'] };

    function parseWith(extra) {
        const result = parseStoredDays(stored({ ...VALID, ...extra }));
        assert.equal(result.status, 'ok');
        return result;
    }

    test('bad dates', () => {
        const bad = [
            'not-a-date',
            '2025-6-12',
            '25-06-12',
            '2025/06/12',
            '2025-06-12T00:00:00Z',
            ' 2025-06-12',
            '2025-00-10',
            '2025-13-01',
            '2025-06-00',
            '2025-06-31',
            '2025-02-29', // not a leap year
            '1900-02-29', // divisible by 100, not by 400
            '0999-01-01',
            '',
        ];
        const result = parseWith(Object.fromEntries(bad.map((key) => [key, ['FR']])));
        assert.deepEqual(result.days, VALID);
        assert.deepEqual([...result.droppedKeys].sort(), [...bad].sort());
    });

    test('real dates at month, leap-day and year edges are kept', () => {
        ['2024-02-29', '2000-02-29', '2025-01-31', '2025-04-30', '2025-12-31', '1000-01-01', '9999-12-31'].forEach(
            (key) => assert.ok(isValidDateKey(key), key)
        );
    });

    test('unknown countries', () => {
        const result = parseWith({
            '2025-07-01': ['XX'],
            '2025-07-02': ['FR', 'XX'], // one bad code drops the whole day
            '2025-07-03': ['fr'],
            '2025-07-04': ['France'],
            '2025-07-05': ['toString'], // inherited from Object.prototype, not a country
            '2025-07-06': ['__proto__'],
            '2025-07-07': [''],
        });
        assert.deepEqual(result.days, VALID);
        assert.equal(result.droppedKeys.length, 7);
    });

    test('every country in COUNTRY_NAMES is accepted', () => {
        const codes = Object.keys(COUNTRY_NAMES);
        const keys = dateRangeKeys(new Date(2025, 0, 1), new Date(2025, 0, codes.length));
        const days = Object.fromEntries(keys.map((key, i) => [key, [codes[i]]]));
        assert.deepEqual(parseStoredDays(stored(days)), { status: 'ok', days, droppedKeys: [] });
    });

    test('more than 2 countries: the whole day is dropped', () => {
        const result = parseWith({ '2025-07-01': ['FR', 'IT', 'ES'] });
        assert.deepEqual(result.days, VALID);
        assert.deepEqual(result.droppedKeys, ['2025-07-01']);
    });

    test('duplicates: the whole day is dropped', () => {
        const result = parseWith({ '2025-07-01': ['FR', 'FR'] });
        assert.deepEqual(result.days, VALID);
        assert.deepEqual(result.droppedKeys, ['2025-07-01']);
    });

    test('no countries or not a list of codes', () => {
        const result = parseWith({
            '2025-07-01': [],
            '2025-07-02': 'FR',
            '2025-07-03': null,
            '2025-07-04': { 0: 'FR' },
            '2025-07-05': [42],
            '2025-07-06': [['FR']],
        });
        assert.deepEqual(result.days, VALID);
        assert.equal(result.droppedKeys.length, 6);
    });

    test('a "__proto__" day key is dropped and does not touch the result object', () => {
        const raw = `{"version":${CURRENT_VERSION},"days":{"__proto__":["FR"],"2025-06-12":["FR"]}}`;
        const result = parseStoredDays(raw);
        assert.deepEqual(result.days, { '2025-06-12': ['FR'] });
        assert.deepEqual(result.droppedKeys, ['__proto__']);
        assert.equal(Object.getPrototypeOf(result.days), Object.prototype);
    });

    test('loading keeps the valid days and reports the dropped ones', async () => {
        const storage = memoryStorage({
            [STORAGE_KEY]: stored({ ...VALID, '2025-02-30': ['FR'], '2025-07-01': ['FR', 'FR'] }),
        });
        const { dayStorage, warnings } = open(storage);
        const result = await dayStorage.load();
        assert.equal(result.status, 'loaded');
        assert.deepEqual(result.days, VALID);
        assert.deepEqual(result.droppedKeys, ['2025-02-30', '2025-07-01']);
        assert.equal(warnings.length, 1);
        assert.match(warnings[0][0], /2 invalid day\(s\).*2025-02-30, 2025-07-01/);
    });
});

describe('unreadable saved data', () => {
    const unreadable = {
        'broken JSON': '{"version":1,"days":{',
        'empty string': '',
        'JSON null': 'null',
        'an array': '[]',
        'a string': '"hello"',
        'a number': '42',
        'no version': JSON.stringify({ days: { '2025-06-12': ['FR'] } }),
        'version as a string': JSON.stringify({ version: '1', days: {} }),
        'version 0': JSON.stringify({ version: 0, days: {} }),
        'fractional version': JSON.stringify({ version: 1.5, days: {} }),
        'a newer version': stored({ '2025-06-12': ['FR'] }, CURRENT_VERSION + 1),
        'no days': JSON.stringify({ version: CURRENT_VERSION }),
        'days as an array': JSON.stringify({ version: CURRENT_VERSION, days: [['FR']] }),
        'days as null': JSON.stringify({ version: CURRENT_VERSION, days: null }),
    };

    Object.entries(unreadable).forEach(([name, raw]) => {
        test(`${name}: the app starts empty and the original is backed up before it is replaced`, async () => {
            const storage = memoryStorage({ [STORAGE_KEY]: raw });
            const { dayStorage, warnings } = open(storage);

            const result = await dayStorage.load();

            assert.equal(result.status, 'unreadable');
            assert.deepEqual(result.days, {});
            assert.equal(result.backupKey, BACKUP_KEY);
            assert.equal(storage.data.get(BACKUP_KEY), raw);
            // Backup first, then the main key is replaced.
            assert.deepEqual(storage.writes.map(([key]) => key), [BACKUP_KEY, STORAGE_KEY]);
            assert.deepEqual(JSON.parse(storage.data.get(STORAGE_KEY)), { version: CURRENT_VERSION, days: {} });
            assert.equal(warnings.length, 1);
            assert.ok(warnings[0][0].includes(BACKUP_KEY));
            assert.ok(dayStorage.canSave());
        });
    });

    test('partly invalid data is backed up before the cleaned days replace it', async () => {
        const raw = stored({ '2025-06-12': ['FR'], '2025-06-13': ['FR', 'IT', 'ES'] });
        const storage = memoryStorage({ [STORAGE_KEY]: raw });

        const result = await open(storage).dayStorage.load();

        assert.equal(result.backupKey, BACKUP_KEY);
        assert.equal(storage.data.get(BACKUP_KEY), raw);
        assert.deepEqual(storage.writes.map(([key]) => key), [BACKUP_KEY, STORAGE_KEY]);
        assert.deepEqual(savedDays(storage), { '2025-06-12': ['FR'] });
    });

    test('the next start reads the repaired value and makes no second backup', async () => {
        const storage = memoryStorage({ [STORAGE_KEY]: stored({ '2025-06-12': ['FR'], bad: ['FR'] }) });
        await open(storage).dayStorage.load();
        const writesBefore = storage.writes.length;

        const { dayStorage, warnings } = open(storage);
        const result = await dayStorage.load();

        assert.deepEqual(result.days, { '2025-06-12': ['FR'] });
        assert.equal(result.backupKey, null);
        assert.equal(storage.writes.length, writesBefore);
        assert.deepEqual(warnings, []);
    });

    test('if the backup fails, nothing is overwritten for the rest of the session', async () => {
        const raw = '{"broken';
        const storage = memoryStorage({ [STORAGE_KEY]: raw });
        storage.failWritesTo = (key) => key.startsWith(BACKUP_KEY_PREFIX);
        const { dayStorage, warnings } = open(storage);

        const result = await dayStorage.load();
        await dayStorage.save({ '2025-06-12': ['FR'] });

        assert.equal(result.backupKey, null);
        assert.equal(dayStorage.canSave(), false);
        assert.equal(storage.data.get(STORAGE_KEY), raw);
        assert.deepEqual(storage.writes.map(([key]) => key), [BACKUP_KEY]);
        assert.match(warnings[0][0], /backing them up failed/);
    });

    test('partly invalid data whose backup fails: valid days are shown, nothing is written', async () => {
        const raw = stored({ '2025-06-12': ['FR'], '2025-06-13': ['XX'] });
        const storage = memoryStorage({ [STORAGE_KEY]: raw });
        storage.failWritesTo = (key) => key !== STORAGE_KEY;
        const { dayStorage } = open(storage);

        const result = await dayStorage.load();
        await dayStorage.save({ '2025-06-14': ['IT'] });

        assert.deepEqual(result.days, { '2025-06-12': ['FR'] });
        assert.equal(storage.data.get(STORAGE_KEY), raw);
    });

    test('if reading fails, the app starts empty and nothing is written this session', async () => {
        const raw = stored({ '2025-06-12': ['FR'] });
        const storage = memoryStorage({ [STORAGE_KEY]: raw });
        storage.failReads = true;
        const { dayStorage, warnings } = open(storage);

        const result = await dayStorage.load();
        await dayStorage.save({ '2025-06-13': ['IT'] });

        assert.equal(result.status, 'read-failed');
        assert.deepEqual(result.days, {});
        assert.equal(dayStorage.canSave(), false);
        assert.equal(storage.writes.length, 0);
        assert.equal(storage.data.get(STORAGE_KEY), raw);
        assert.equal(warnings.length, 1);
    });
});

describe('format versions and migrations', () => {
    test('the current version needs no migration', () => {
        const result = parseStoredDays(stored({ '2025-06-12': ['FR'] }));
        assert.deepEqual(result, { status: 'ok', days: { '2025-06-12': ['FR'] }, droppedKeys: [] });
    });

    test('older data runs through each migration step, in order, up to the current version', () => {
        const seen = [];
        const format = {
            version: 3,
            migrations: {
                1: (v1) => (seen.push(v1.version), { ...v1, steps: ['1->2'] }),
                2: (v2) => (seen.push(v2.steps.join()), { days: v2.days }),
            },
        };
        const result = parseStoredDays(stored({ '2025-06-12': ['FR'] }, 1), format);
        assert.deepEqual(result, { status: 'ok', days: { '2025-06-12': ['FR'] }, droppedKeys: [] });
        assert.deepEqual(seen, [1, '1->2']);
    });

    test('the days are validated after migrating, not before', () => {
        // A made-up v2 whose migration renames an old code "UK" to "GB".
        const format = {
            version: 2,
            migrations: {
                1: (v1) => ({
                    days: Object.fromEntries(
                        Object.entries(v1.days).map(([key, codes]) => [key, codes.map((c) => (c === 'UK' ? 'GB' : c))])
                    ),
                }),
            },
        };
        const result = parseStoredDays(stored({ '2025-06-12': ['UK', 'FR'], '2025-06-13': ['XX'] }, 1), format);
        assert.deepEqual(result, { status: 'ok', days: { '2025-06-12': ['GB', 'FR'] }, droppedKeys: ['2025-06-13'] });
    });

    test('a missing migration step makes the data unreadable instead of guessing', () => {
        const result = parseStoredDays(stored({}, 1), { version: 3, migrations: { 1: (data) => data } });
        assert.deepEqual(result, { status: 'unreadable', reason: 'no migration from format v2' });
    });

    test('a failing migration makes the data unreadable', () => {
        const failing = { version: 2, migrations: { 1: () => { throw new Error('boom'); } } };
        const result = parseStoredDays(stored({}, 1), failing);
        assert.equal(result.status, 'unreadable');
        assert.match(result.reason, /migration from v1 failed: Error: boom/);
    });

    test('data from a newer app version is not read as if it were current', () => {
        const result = parseStoredDays(stored({ '2025-06-12': ['FR'] }, CURRENT_VERSION + 1));
        assert.equal(result.status, 'unreadable');
        assert.match(result.reason, /newer version/);
    });
});

describe('saving', () => {
    test('nothing is written before load() has finished', async () => {
        const storage = memoryStorage({ [STORAGE_KEY]: stored({ '2025-06-12': ['FR'] }) });
        const { dayStorage } = open(storage);

        assert.equal(dayStorage.canSave(), false);
        await dayStorage.save({});

        assert.equal(storage.writes.length, 0);
    });

    test('load() reads once', async () => {
        const storage = memoryStorage();
        const { dayStorage } = open(storage);
        const [a, b] = await Promise.all([dayStorage.load(), dayStorage.load()]);
        await dayStorage.load();
        assert.equal(a, b);
        assert.equal(storage.reads, 1);
    });

    test('each change is written straight away, inside the save() call', async () => {
        const storage = memoryStorage();
        const { dayStorage } = open(storage);
        await dayStorage.load();

        const saving = dayStorage.save({ '2025-06-12': ['FR'] });
        assert.equal(storage.writes.length, 1);
        await saving;

        dayStorage.save({ '2025-06-12': ['FR', 'IT'] });
        assert.equal(storage.writes.length, 2);
        await dayStorage.flush();

        assert.deepEqual(savedDays(storage), { '2025-06-12': ['FR', 'IT'] });
    });

    test('stores only the version and the days', async () => {
        const storage = memoryStorage();
        const { dayStorage } = open(storage);
        await dayStorage.load();
        await dayStorage.save({ '2025-06-12': ['FR'] });
        assert.deepEqual([...storage.data.keys()], [STORAGE_KEY]);
        assert.deepEqual(Object.keys(JSON.parse(storage.data.get(STORAGE_KEY))), ['version', 'days']);
    });

    test('while a write is in progress, only the newest change waits, and it is written last', async () => {
        const storage = slowStorage();
        const { dayStorage } = open(storage);
        await dayStorage.load();

        const first = dayStorage.save({ a: 1 });
        dayStorage.save({ b: 2 });
        const last = dayStorage.save({ c: 3 });
        assert.equal(storage.waitingWrites(), 1);

        await storage.finishWrite();
        assert.equal(storage.waitingWrites(), 1);
        await storage.finishWrite();
        await Promise.all([first, last]);

        assert.deepEqual(
            storage.writes.map(([, value]) => JSON.parse(value).days),
            [{ a: 1 }, { c: 3 }]
        );
        assert.deepEqual(savedDays(storage), { c: 3 });
    });

    test('save() resolves only after its change is written', async () => {
        const storage = slowStorage();
        const { dayStorage } = open(storage);
        await dayStorage.load();

        let done = false;
        dayStorage.save({ a: 1 }).then(() => (done = true));
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(done, false);

        await storage.finishWrite();
        assert.equal(done, true);
    });

    test('flush() waits for the waiting change too', async () => {
        const storage = slowStorage();
        const { dayStorage } = open(storage);
        await dayStorage.load();

        dayStorage.save({ a: 1 });
        dayStorage.save({ b: 2 });
        let flushed = false;
        dayStorage.flush().then(() => (flushed = true));

        await storage.finishWrite();
        assert.equal(flushed, false);
        await storage.finishWrite();
        assert.equal(flushed, true);
        assert.deepEqual(savedDays(storage), { b: 2 });
    });

    test('a failed write is reported, not thrown, and the next change writes everything again', async () => {
        const storage = slowStorage();
        const { dayStorage, warnings } = open(storage);
        await dayStorage.load();

        const failing = dayStorage.save({ '2025-06-12': ['FR'] });
        await storage.finishWrite(true);
        await failing;
        assert.equal(storage.data.has(STORAGE_KEY), false);
        assert.equal(warnings.length, 1);

        const next = dayStorage.save({ '2025-06-12': ['FR'], '2025-06-13': ['IT'] });
        await storage.finishWrite();
        await next;
        assert.deepEqual(savedDays(storage), { '2025-06-12': ['FR'], '2025-06-13': ['IT'] });
    });

    test('a failed write does not drop the change waiting behind it', async () => {
        const storage = slowStorage();
        const { dayStorage } = open(storage);
        await dayStorage.load();

        dayStorage.save({ a: 1 });
        dayStorage.save({ b: 2 });
        await storage.finishWrite(true);
        await storage.finishWrite();
        await dayStorage.flush();

        assert.deepEqual(savedDays(storage), { b: 2 });
    });

    test('the snapshot is taken when save() is called', async () => {
        const storage = slowStorage();
        const { dayStorage } = open(storage);
        await dayStorage.load();

        dayStorage.save({ a: 1 });
        const days = { '2025-06-12': ['FR'] };
        dayStorage.save(days);
        days['2025-06-13'] = ['IT'];
        await storage.finishWrite();
        await storage.finishWrite();

        assert.deepEqual(savedDays(storage), { '2025-06-12': ['FR'] });
    });
});

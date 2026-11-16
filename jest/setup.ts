import AsyncStorage from '@react-native-async-storage/async-storage';

// The library's own in-memory mock. Its data lives for the whole test file, so it is cleared per test.
jest.mock('@react-native-async-storage/async-storage', () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

beforeEach(async () => {
    await AsyncStorage.clear();
});

beforeAll(() => {
    if (process.env.TZ !== 'Pacific/Auckland' || new Date().getTimezoneOffset() !== -720) {
        throw new Error('UI tests must run in the Pacific/Auckland time zone (set in jest.config.js).');
    }
    const today = new Date();
    if (today.getFullYear() !== 2025 || today.getMonth() !== 5 || today.getDate() !== 15) {
        throw new Error(`UI tests expect today to be 15 June 2025, got ${today.toString()}.`);
    }
});

// React warnings (act(...), duplicate keys, ...) fail the test.
let consoleErrorSpy: jest.SpyInstance;

beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, 'error');
});

afterEach(() => {
    const calls = consoleErrorSpy.mock.calls;
    consoleErrorSpy.mockRestore();
    if (calls.length > 0) {
        throw new Error(`console.error was called during the test:\n${calls.map((args) => args.join(' ')).join('\n')}`);
    }
});

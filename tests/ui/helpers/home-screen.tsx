// Drives the home screen like a user and reads only what's on screen. The same text can
// appear in several places (day numbers, country names), so queries are scoped to the part
// of the screen in use: month calendar, picker, trip sheet or dialog.
import HomeScreen from '@/app/index';
import { COUNTRY_NAMES } from '@/constants/countries';
import { render, screen, userEvent, within } from '@testing-library/react-native';

type Element = ReturnType<typeof screen.getByText>;
type GridMonth = 'this' | 'previous' | 'next';

const SEARCH_PLACEHOLDER = 'Search country...';
const TOP_COUNTRIES_TITLE = 'Top Countries';
const TRIP_TITLE = 'Add Trip'; // The trip sheet's title and its save button.
const MONTH_TITLE = /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/;
const COUNTRY_NAME_SET = new Set(Object.values(COUNTRY_NAMES));

function closest(element: Element, matches: (node: Element) => boolean): Element | null {
    for (let node = element.parent; node; node = node.parent) {
        if (matches(node)) return node;
    }
    return null;
}

// Touchables render a host View that handles the tap.
function isTappable(node: Element): boolean {
    return typeof node.type === 'string' && typeof node.props.onClick === 'function';
}

function textOf(node: Element): string {
    return node.children.map((child) => (typeof child === 'string' ? child : textOf(child))).join('');
}

// Month calendar

function monthCalendar(): Element {
    const calendar = closest(screen.getByText('MON'), (node) => within(node).queryAllByText(/^\d{1,2}$/).length > 0);
    if (!calendar) throw new Error('Month calendar not found');
    return calendar;
}

/**
 * A day number in the month calendar. The grid also shows greyed days of the previous month
 * (before the 1st) and of the next month (after the last day), so a number can appear twice.
 */
export function calendarDay(day: number, month: GridMonth = 'this'): Element {
    const matches = within(monthCalendar()).getAllByText(String(day));
    const greyed = matches.length === 2 ? (day > 15 ? 'previous' : 'next') : null;
    if (month === 'this') return greyed === 'previous' ? matches[1] : matches[0];
    if (greyed !== month) throw new Error(`No greyed day ${day} from the ${month} month on screen`);
    return greyed === 'previous' ? matches[0] : matches[1];
}

/** Flags on that day, left half first: [] | ['FR'] | ['FR', 'IT']. */
export function dayFlags(day: number, month: GridMonth = 'this'): string[] {
    const cell = closest(calendarDay(day, month), isTappable);
    if (!cell) throw new Error(`Day ${day} is not tappable`);
    return within(cell)
        .queryAllByTestId(/^flag-/)
        .map((flag) => String(flag.props.testID).replace('flag-', ''));
}

export function calendarYear(): number {
    return Number(textOf(within(monthCalendar()).getByText(/^\d{4}$/)));
}

// Top Countries

export function isTopCountriesShown(): boolean {
    return screen.queryByText(TOP_COUNTRIES_TITLE) !== null;
}

/** Rows top to bottom: [['France', 2], ['Italy', 1]]; [] when hidden. */
export function topCountries(): [name: string, days: number][] {
    const title = screen.queryByText(TOP_COUNTRIES_TITLE);
    if (!title) return [];
    const block = closest(title, (node) => within(node).queryAllByText(/[\s\S]/).length > 1);
    if (!block) throw new Error('Top Countries block not found');
    const texts = within(block).getAllByText(/[\s\S]/).map(textOf);
    const rowTexts = texts.slice(texts.indexOf(TOP_COUNTRIES_TITLE) + 1);

    const rows: [string, number][] = [];
    for (let i = 0; i < rowTexts.length; i += 2) {
        const [name, days] = [rowTexts[i], rowTexts[i + 1]];
        if (!COUNTRY_NAME_SET.has(name) || !/^\d+$/.test(days ?? '')) {
            throw new Error(`Unexpected Top Countries row: ${JSON.stringify(rowTexts)}`);
        }
        rows.push([name, Number(days)]);
    }
    return rows;
}

// Country picker: the day's sheet, or the trip sheet's country list

function findPicker(): Element | null {
    const search = screen.queryByPlaceholderText(SEARCH_PLACEHOLDER);
    return search && closest(search, (node) => within(node).queryByText('Select Country') !== null);
}

export function isPickerOpen(): boolean {
    return findPicker() !== null;
}

export function picker(): Element {
    const sheet = findPicker();
    if (!sheet) throw new Error('The country picker is not open');
    return sheet;
}

/** Countries in the "On this day" chips, in order. */
export function dayChips(): string[] {
    return within(picker())
        .queryAllByLabelText(/^Remove /)
        .map((chip) => String(chip.props.accessibilityLabel).replace(/^Remove /, ''));
}

/** Country rows listed under the search field, in order. */
export function listedCountries(): string[] {
    return within(picker())
        .queryAllByText(/./)
        .filter((text) => COUNTRY_NAME_SET.has(textOf(text)) && closest(text, isTappable) !== null)
        .map(textOf);
}

function countryRow(name: string): Element {
    const row = within(picker())
        .queryAllByText(name)
        .find((text) => closest(text, isTappable) !== null);
    if (!row) throw new Error(`"${name}" is not in the picker list`);
    return row;
}

function pickerCloseButton(): Element {
    // The chips' ✕ buttons are labelled "Remove <country>"; the header's ✕ has no label.
    const close = within(picker())
        .getAllByText('✕')
        .find((text) => closest(text, isTappable)?.props.accessibilityLabel === undefined);
    if (!close) throw new Error('Picker close button not found');
    return close;
}

// Choice dialog. Only its buttons have the "button" role.

export function isDialogOpen(): boolean {
    return screen.queryAllByRole('button').length > 0;
}

export function dialogButton(label: string): Element {
    return screen.getByRole('button', { name: label });
}

export function readDialog(): { title: string; message: string; buttons: string[] } {
    const buttons = screen.getAllByRole('button');
    const isPlainText = (text: Element) => closest(text, isTappable) === null;
    const dialog = closest(buttons[0], (node) => within(node).queryAllByText(/[\s\S]/).some(isPlainText));
    if (!dialog) throw new Error('Dialog not found');
    const [title, message] = within(dialog).queryAllByText(/[\s\S]/).filter(isPlainText).map(textOf);
    return { title, message, buttons: buttons.map(textOf) };
}

// Trip sheet

function findTripSheet(): Element | null {
    const previousMonth = screen.queryByLabelText('Previous month');
    return previousMonth && closest(previousMonth, (node) => within(node).queryAllByText(TRIP_TITLE).length === 2);
}

/** True while the trip sheet shows its dates (not its country list). */
export function isTripSheetOpen(): boolean {
    return findTripSheet() !== null;
}

function tripSheet(): Element {
    const sheet = findTripSheet();
    if (!sheet) throw new Error('The trip sheet is not open');
    return sheet;
}

/** E.g. "June 2025". */
export function tripMonth(): string {
    return textOf(within(tripSheet()).getByText(MONTH_TITLE));
}

/** E.g. "Pick the first day", "Jun 12, 2025 — pick the last day", "Jun 10, 2025 → Jun 14, 2025 · 5 days". */
export function tripDates(): string {
    return textOf(within(tripSheet()).getByText(/^Pick the first day$| — pick the last day$| → /));
}

export function tripSaveButton(): Element {
    const save = within(tripSheet())
        .getAllByText(TRIP_TITLE)
        .find((text) => closest(text, isTappable) !== null);
    if (!save) throw new Error('Trip save button not found');
    return save;
}

function tripCountryButton(): Element {
    // The other "›" is the calendar's labelled "Next month" button.
    const chevron = within(tripSheet())
        .getAllByText('›')
        .find((text) => closest(text, isTappable)?.props.accessibilityLabel === undefined);
    const button = chevron && closest(chevron, isTappable);
    if (!button) throw new Error('Trip country button not found');
    return button;
}

/** "Choose a country" or the chosen country's name. */
export function tripCountry(): string {
    return within(tripCountryButton())
        .getAllByText(/[\s\S]/)
        .map(textOf)
        .filter((text) => text !== '›')
        .join('');
}

// Rendering and user actions

/** Renders the home screen and waits until the saved days are loaded (the calendar is on screen). */
export async function renderHomeScreen() {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await screen.findByText('MON');

    const app = {
        tapDay: (day: number, month: GridMonth = 'this') => user.press(calendarDay(day, month)),
        pickCountry: (name: string) => user.press(countryRow(name)),
        searchCountry: (query: string) => user.type(within(picker()).getByPlaceholderText(SEARCH_PLACEHOLDER), query),
        removeChip: (name: string) => user.press(within(picker()).getByLabelText(`Remove ${name}`)),
        closePicker: () => user.press(pickerCloseButton()),
        answer: (label: string) => user.press(dialogButton(label)),

        async showMonth(year: number, monthIndex: number) {
            while (calendarYear() < year) await user.press(within(monthCalendar()).getByText('›'));
            while (calendarYear() > year) await user.press(within(monthCalendar()).getByText('‹'));
            const monthName = new Date(year, monthIndex, 1).toLocaleString('en-US', { month: 'short' });
            await user.press(screen.getByText(monthName));
        },

        openTripSheet: () => user.press(screen.getByLabelText('Add trip')),
        closeTripSheet: () => user.press(within(tripSheet()).getByText('✕')),
        tripTapDay: (day: number) => user.press(within(tripSheet()).getByText(String(day))),
        tripNextMonth: () => user.press(within(tripSheet()).getByLabelText('Next month')),
        async chooseTripCountry(name: string) {
            await user.press(tripCountryButton());
            await app.pickCountry(name);
        },
        saveTrip: () => user.press(tripSaveButton()),

        /** Selects `from`..`to` in the trip calendar's month, whatever was selected before. */
        async selectTripDates(from: number, to: number = from) {
            // Opened with a start day and no end: a tap would only set the end, so finish that range first.
            if (tripDates().endsWith('pick the last day')) await app.tripTapDay(from);
            await app.tripTapDay(from);
            if (to !== from) await app.tripTapDay(to);
        },

        async addTrip(country: string, from: number, to: number = from) {
            await app.openTripSheet();
            await app.chooseTripCountry(country);
            await app.selectTripDates(from, to);
            await app.saveTrip();
        },

        /** Sets a day through the picker: the first country is picked, the next one added. */
        async setDay(day: number, ...names: string[]) {
            for (const name of names) {
                await app.tapDay(day);
                await app.pickCountry(name);
                if (isDialogOpen()) await app.answer('Add');
            }
            if (isPickerOpen()) throw new Error(`Picker still open after setting day ${day}`);
        },
    };
    return app;
}

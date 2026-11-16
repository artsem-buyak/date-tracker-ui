// Flags are stand-ins (jest/svg-transform.js): dayFlags() lists which flags a day shows, left to right.
import { calendarDay, dayFlags, renderHomeScreen } from './helpers/home-screen';

const DAY = 12;

describe('Calendar cell', () => {
    test('an empty day shows just its number', async () => {
        await renderHomeScreen();

        expect(calendarDay(DAY)).toBeOnTheScreen();
        expect(dayFlags(DAY)).toEqual([]);
    });

    test('a day with one country shows that one flag, with the day number still visible', async () => {
        const app = await renderHomeScreen();

        await app.setDay(DAY, 'France');

        expect(dayFlags(DAY)).toEqual(['FR']);
        expect(calendarDay(DAY)).toBeOnTheScreen();
    });

    test('a day with two countries shows a split flag: first country left, second right', async () => {
        const app = await renderHomeScreen();

        await app.setDay(DAY, 'France', 'Italy');

        expect(dayFlags(DAY)).toEqual(['FR', 'IT']);
        expect(calendarDay(DAY)).toBeOnTheScreen();
    });

    test('only the changed day gets a flag', async () => {
        const app = await renderHomeScreen();

        await app.setDay(DAY, 'France', 'Italy');

        expect(dayFlags(DAY - 1)).toEqual([]);
        expect(dayFlags(DAY + 1)).toEqual([]);
    });

    test.each([
        { remove: 'France', left: ['IT'] },
        { remove: 'Italy', left: ['FR'] },
    ])('removing $remove turns the split flag back into a single $left flag', async ({ remove, left }) => {
        const app = await renderHomeScreen();
        await app.setDay(DAY, 'France', 'Italy');

        await app.tapDay(DAY);
        await app.removeChip(remove);

        expect(dayFlags(DAY)).toEqual(left);

        await app.closePicker();
        expect(dayFlags(DAY)).toEqual(left);
    });

    test('removing both countries leaves the day without a flag', async () => {
        const app = await renderHomeScreen();
        await app.setDay(DAY, 'France', 'Italy');

        await app.tapDay(DAY);
        await app.removeChip('France');
        await app.removeChip('Italy');
        await app.closePicker();

        expect(dayFlags(DAY)).toEqual([]);
        expect(calendarDay(DAY)).toBeOnTheScreen();
    });
});

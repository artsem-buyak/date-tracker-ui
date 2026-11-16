import { within } from '@testing-library/react-native';

import {
    dayChips,
    dayFlags,
    dialogButton,
    isDialogOpen,
    isPickerOpen,
    listedCountries,
    picker,
    readDialog,
    renderHomeScreen,
} from './helpers/home-screen';

// Today is 15 June 2025 (jest.config.js).
const DAY = 12;
const DAY_LABEL = 'Thu, Jun 12, 2025';

describe('One day', () => {
    test('tapping a day opens the picker for that date, with nothing on the day yet', async () => {
        const app = await renderHomeScreen();

        await app.tapDay(DAY);

        expect(within(picker()).getByText(DAY_LABEL)).toBeOnTheScreen();
        expect(within(picker()).queryByText('On this day')).not.toBeOnTheScreen();
        expect(dayChips()).toEqual([]);
    });

    test('an empty day + a country: the day gets it and the picker closes', async () => {
        const app = await renderHomeScreen();
        expect(dayFlags(DAY)).toEqual([]);

        await app.tapDay(DAY);
        await app.pickCountry('France');

        expect(isDialogOpen()).toBe(false);
        expect(isPickerOpen()).toBe(false);
        expect(dayFlags(DAY)).toEqual(['FR']);
        expect(dayFlags(DAY + 1)).toEqual([]);

        await app.tapDay(DAY);
        expect(dayChips()).toEqual(['France']);
    });

    test.each([
        { has: ['France'], again: 'France' },
        { has: ['France', 'Italy'], again: 'Italy' },
    ])('picking a country the day already has ($has, again $again) does nothing', async ({ has, again }) => {
        const app = await renderHomeScreen();
        await app.setDay(DAY, ...has);
        const flagsBefore = dayFlags(DAY);

        await app.tapDay(DAY);
        await app.pickCountry(again);

        expect(isDialogOpen()).toBe(false);
        expect(isPickerOpen()).toBe(false);
        expect(dayFlags(DAY)).toEqual(flagsBefore);
        await app.tapDay(DAY);
        expect(dayChips()).toEqual(has);
    });

    describe('a different country on a day with one country', () => {
        test('asks "Add / Replace / Cancel" and changes nothing until answered', async () => {
            const app = await renderHomeScreen();
            await app.setDay(DAY, 'France');

            await app.tapDay(DAY);
            await app.pickCountry('Italy');

            expect(readDialog()).toEqual({
                title: DAY_LABEL,
                message: 'This day already has country - France. Add Italy or replace?',
                buttons: ['Add', 'Replace', 'Cancel'],
            });
            expect(dialogButton('Add')).toBeEnabled();
            expect(dialogButton('Replace')).toBeEnabled();
            expect(dialogButton('Cancel')).toBeEnabled();
            expect(dayChips()).toEqual(['France']);
            expect(dayFlags(DAY)).toEqual(['FR']);
        });

        test('"Add" keeps both: France on the left half of the flag, Italy on the right', async () => {
            const app = await renderHomeScreen();
            await app.setDay(DAY, 'France');

            await app.tapDay(DAY);
            await app.pickCountry('Italy');
            await app.answer('Add');

            expect(isDialogOpen()).toBe(false);
            expect(isPickerOpen()).toBe(false);
            expect(dayFlags(DAY)).toEqual(['FR', 'IT']);
            await app.tapDay(DAY);
            expect(dayChips()).toEqual(['France', 'Italy']);
        });

        test('"Replace" keeps only the new country', async () => {
            const app = await renderHomeScreen();
            await app.setDay(DAY, 'France');

            await app.tapDay(DAY);
            await app.pickCountry('Italy');
            await app.answer('Replace');

            expect(isDialogOpen()).toBe(false);
            expect(isPickerOpen()).toBe(false);
            expect(dayFlags(DAY)).toEqual(['IT']);
            await app.tapDay(DAY);
            expect(dayChips()).toEqual(['Italy']);
        });

        test('"Cancel" changes nothing and keeps the picker open', async () => {
            const app = await renderHomeScreen();
            await app.setDay(DAY, 'France');

            await app.tapDay(DAY);
            await app.pickCountry('Italy');
            await app.answer('Cancel');

            expect(isDialogOpen()).toBe(false);
            expect(isPickerOpen()).toBe(true);
            expect(within(picker()).getByText(DAY_LABEL)).toBeOnTheScreen();
            expect(dayChips()).toEqual(['France']);
            expect(dayFlags(DAY)).toEqual(['FR']);

            // Still usable: picking again asks again.
            await app.pickCountry('Spain');
            expect(readDialog().message).toBe('This day already has country - France. Add Spain or replace?');
        });
    });

    describe('a full day (2 countries)', () => {
        test('a third country: "Add" is disabled and there is one "Replace" per country', async () => {
            const app = await renderHomeScreen();
            await app.setDay(DAY, 'France', 'Italy');

            await app.tapDay(DAY);
            await app.pickCountry('Spain');

            expect(readDialog()).toEqual({
                title: DAY_LABEL,
                message:
                    'This day already has 2 countries - France and Italy. A day can hold up to 2 countries, ' +
                    'so Spain can only replace one of them.',
                buttons: ['Add', 'Replace France', 'Replace Italy', 'Cancel'],
            });
            expect(dialogButton('Add')).toBeDisabled();
            expect(dialogButton('Replace France')).toBeEnabled();
            expect(dialogButton('Replace Italy')).toBeEnabled();
        });

        test('"Replace France" swaps the first country and keeps Italy in place', async () => {
            const app = await renderHomeScreen();
            await app.setDay(DAY, 'France', 'Italy');

            await app.tapDay(DAY);
            await app.pickCountry('Spain');
            await app.answer('Replace France');

            expect(isDialogOpen()).toBe(false);
            expect(isPickerOpen()).toBe(false);
            expect(dayFlags(DAY)).toEqual(['ES', 'IT']);
            await app.tapDay(DAY);
            expect(dayChips()).toEqual(['Spain', 'Italy']);
        });

        test('"Replace Italy" swaps the second country and keeps France in place', async () => {
            const app = await renderHomeScreen();
            await app.setDay(DAY, 'France', 'Italy');

            await app.tapDay(DAY);
            await app.pickCountry('Spain');
            await app.answer('Replace Italy');

            expect(isDialogOpen()).toBe(false);
            expect(isPickerOpen()).toBe(false);
            expect(dayFlags(DAY)).toEqual(['FR', 'ES']);
            await app.tapDay(DAY);
            expect(dayChips()).toEqual(['France', 'Spain']);
        });

        test('"Cancel" keeps both countries and the picker open', async () => {
            const app = await renderHomeScreen();
            await app.setDay(DAY, 'France', 'Italy');

            await app.tapDay(DAY);
            await app.pickCountry('Spain');
            await app.answer('Cancel');

            expect(isDialogOpen()).toBe(false);
            expect(isPickerOpen()).toBe(true);
            expect(dayChips()).toEqual(['France', 'Italy']);
            expect(dayFlags(DAY)).toEqual(['FR', 'IT']);
        });
    });

    describe('removing a country with its chip', () => {
        test('removing the first country leaves the second, and the picker stays open', async () => {
            const app = await renderHomeScreen();
            await app.setDay(DAY, 'France', 'Italy');

            await app.tapDay(DAY);
            await app.removeChip('France');

            expect(isPickerOpen()).toBe(true);
            expect(dayChips()).toEqual(['Italy']);
            expect(dayFlags(DAY)).toEqual(['IT']);
        });

        test('removing the second country leaves the first', async () => {
            const app = await renderHomeScreen();
            await app.setDay(DAY, 'France', 'Italy');

            await app.tapDay(DAY);
            await app.removeChip('Italy');

            expect(dayChips()).toEqual(['France']);
            expect(dayFlags(DAY)).toEqual(['FR']);
        });

        test('removing the last country empties the day', async () => {
            const app = await renderHomeScreen();
            await app.setDay(DAY, 'France');

            await app.tapDay(DAY);
            await app.removeChip('France');

            expect(within(picker()).queryByText('On this day')).not.toBeOnTheScreen();
            expect(dayChips()).toEqual([]);
            expect(dayFlags(DAY)).toEqual([]);

            // An emptied day is set without asking.
            await app.pickCountry('Italy');
            expect(isDialogOpen()).toBe(false);
            expect(dayFlags(DAY)).toEqual(['IT']);
        });
    });

    describe('country search', () => {
        test.each(['germany', 'GERMANY', 'gErMa'])('ignores case: "%s" finds Germany', async (query) => {
            const app = await renderHomeScreen();
            await app.tapDay(DAY);

            await app.searchCountry(query);

            expect(listedCountries()).toEqual(['Germany']);
        });

        test('matches part of a name and lists every match', async () => {
            const app = await renderHomeScreen();
            await app.tapDay(DAY);

            await app.searchCountry('LAND');

            expect(listedCountries()).toEqual(
                expect.arrayContaining(['Finland', 'Iceland', 'Ireland', 'Netherlands', 'Poland', 'Switzerland'])
            );
            expect(listedCountries()).not.toContain('France');
            expect(listedCountries().every((name) => name.toLowerCase().includes('land'))).toBe(true);
        });

        test('shows "No countries found" when nothing matches', async () => {
            const app = await renderHomeScreen();
            await app.tapDay(DAY);
            expect(within(picker()).queryByText('No countries found')).not.toBeOnTheScreen();

            await app.searchCountry('Atlantis');

            expect(listedCountries()).toEqual([]);
            expect(within(picker()).getByText('No countries found')).toBeOnTheScreen();
        });

        test('a country picked from the search results goes on the day', async () => {
            const app = await renderHomeScreen();
            await app.tapDay(DAY);

            await app.searchCountry('japan');
            expect(listedCountries()).toEqual(['Japan']);
            await app.pickCountry('Japan');

            expect(isPickerOpen()).toBe(false);
            expect(dayFlags(DAY)).toEqual(['JP']);
        });
    });
});

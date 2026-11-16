import { isPickerOpen, isTopCountriesShown, renderHomeScreen, topCountries } from './helpers/home-screen';

describe('Top Countries', () => {
    test('is hidden while no day has a country', async () => {
        await renderHomeScreen();

        expect(isTopCountriesShown()).toBe(false);
        expect(topCountries()).toEqual([]);
    });

    test('appears with the first country and its day count', async () => {
        const app = await renderHomeScreen();

        await app.setDay(12, 'France');

        expect(isTopCountriesShown()).toBe(true);
        expect(topCountries()).toEqual([['France', 1]]);
    });

    test('a day with two countries counts for both', async () => {
        const app = await renderHomeScreen();

        await app.setDay(12, 'France', 'Italy');
        expect(topCountries()).toEqual(expect.arrayContaining([['France', 1], ['Italy', 1]]));
        expect(topCountries()).toHaveLength(2);

        await app.setDay(13, 'France');
        expect(topCountries()).toEqual([
            ['France', 2],
            ['Italy', 1],
        ]);
    });

    test('shows only the top 3, most days first', async () => {
        const app = await renderHomeScreen();
        // France 4 days, Italy 3, Spain 2, Germany 1.
        await app.setDay(10, 'France', 'Italy');
        await app.setDay(11, 'France', 'Italy');
        await app.setDay(12, 'France', 'Italy');
        await app.setDay(13, 'France', 'Spain');
        await app.setDay(16, 'Spain', 'Germany');

        expect(topCountries()).toEqual([
            ['France', 4],
            ['Italy', 3],
            ['Spain', 2],
        ]);

        // Spain drops out, Germany moves in.
        await app.tapDay(13);
        await app.removeChip('Spain');
        await app.closePicker();
        await app.tapDay(16);
        await app.removeChip('Spain');
        await app.closePicker();

        expect(topCountries()).toEqual([
            ['France', 4],
            ['Italy', 3],
            ['Germany', 1],
        ]);
    });

    test('updates after every change to a day', async () => {
        const app = await renderHomeScreen();

        await app.setDay(12, 'France');
        expect(topCountries()).toEqual([['France', 1]]);

        await app.setDay(13, 'France');
        expect(topCountries()).toEqual([['France', 2]]);

        await app.tapDay(12);
        await app.pickCountry('Italy');
        await app.answer('Add');
        expect(topCountries()).toEqual([
            ['France', 2],
            ['Italy', 1],
        ]);

        await app.tapDay(13);
        await app.pickCountry('Spain');
        await app.answer('Replace');
        expect(topCountries()).toEqual(expect.arrayContaining([['France', 1], ['Italy', 1], ['Spain', 1]]));
        expect(topCountries()).toHaveLength(3);

        await app.tapDay(12);
        await app.pickCountry('Germany');
        await app.answer('Replace Italy');
        expect(topCountries()).toEqual(expect.arrayContaining([['France', 1], ['Germany', 1], ['Spain', 1]]));
        expect(topCountries()).toHaveLength(3);

        await app.tapDay(12);
        await app.pickCountry('Italy');
        await app.answer('Cancel');
        expect(topCountries()).toEqual(expect.arrayContaining([['France', 1], ['Germany', 1], ['Spain', 1]]));
        expect(topCountries()).toHaveLength(3);

        // Updates while the picker is still open.
        await app.removeChip('France');
        expect(isPickerOpen()).toBe(true);
        expect(topCountries()).toEqual(expect.arrayContaining([['Germany', 1], ['Spain', 1]]));
        expect(topCountries()).toHaveLength(2);

        await app.removeChip('Germany');
        await app.closePicker();
        await app.tapDay(13);
        await app.removeChip('Spain');
        expect(isTopCountriesShown()).toBe(false);
        expect(topCountries()).toEqual([]);
    });
});

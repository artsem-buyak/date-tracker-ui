# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Saved data

The marked days are saved on the device with [AsyncStorage](https://react-native-async-storage.github.io/async-storage/) (`@react-native-async-storage/async-storage`). On iOS and Android that is the app's own storage; on web it is the browser's `localStorage` for the site. Only the days are saved, not the tapped day or the month on screen. The code is in `utils/day-storage.ts` (loading, checking, saving) and `hooks/use-saved-day-countries.ts` (wiring it to the screen).

**Key and format.** Everything is one JSON value under the key `days-tracker/day-countries`:

```json
{ "version": 1, "days": { "2025-06-12": ["FR", "IT"], "2025-06-13": ["FR"] } }
```

`days` maps a local date (`YYYY-MM-DD`) to 1 or 2 country codes from `constants/countries.ts`, in flag order (left half first). A day without countries is left out.

**Loading.** While the days are read, the screen shows only its blue background; on iOS and Android the splash screen stays up until then (held in `app/_layout.tsx`, hidden by `app/index.tsx`). A day is dropped if its key isn't a real `YYYY-MM-DD` date or if it has an unknown country, no country, more than 2 countries or the same country twice; the other days are kept.

**Saving.** Every change is written straight away (no delay), as a full copy of all days. If a write is still running, only the newest change waits behind it, so the last change is always the last one written. A failed write is logged with `console.warn`; the next change writes everything again.

**Backups.** If the saved value can't be read (broken JSON, no or invalid `version`, a `version` newer than this app knows, `days` not an object) or some days had to be dropped, the original value is first copied, unchanged, to `days-tracker/day-countries/backup/<ISO time of loading>`, e.g. `days-tracker/day-countries/backup/2025-06-15T00:00:00.000Z`. Only after that backup is written is the main key replaced with the days that could be read (`"days": {}` if none). This happens once, while loading; the app then opens with those days and `console.warn` names the backup key. Backups are never deleted by the app. If writing the backup fails, or reading the main key fails, the app still opens but writes nothing until the next start, so the saved value is never replaced without a copy.

**Changing the format later.** In `utils/day-storage.ts`:

1. Raise `CURRENT_VERSION` (e.g. to 2) and change `serializeDays` to write the new shape.
2. Add `MIGRATIONS[1]`: it gets the stored version 1 object and returns the version 2 object. Each step only goes one version up; loading runs every step from the saved version up to `CURRENT_VERSION` (so add `MIGRATIONS[2]` for version 3, and so on, and keep the old steps).
3. If the shape of `days` changes, change the checks after the migration loop in `parseStoredDays`: the days are checked after migrating.
4. Add tests to `tests/day-storage.test.js` that load a saved version 1 value and check the result.

A value with a newer `version` than the app knows (e.g. after installing an older build) is not read; it is backed up as described above.

**Rebuild native builds.** AsyncStorage is a native module. Expo Go already includes it, but a development or release build made before it was added has to be rebuilt (`npm run ios` / `npm run android`, or a new EAS build); an old build fails at startup with `NativeModule: AsyncStorage is null`.

**Known limit.** On web, two tabs of the app both save their own copy; the last one saved wins.

## Testing

Requires Node 20.19.4 or newer (React Native 0.81's minimum).

```bash
npm test          # UI tests (tests/ui): Jest + React Native Testing Library, no device or simulator
npm run verify    # logic tests for utils/day-countries and utils/day-storage (tests/*.test.js, node:test)
```

The UI tests run with today fixed to 15 June 2025 and the time zone set to Pacific/Auckland (see `jest.config.js`). The first run after a fresh clone is slower while Jest compiles React Native. AsyncStorage is replaced by the library's in-memory mock (`jest/setup.ts`), emptied before each test; `tests/ui/persistence.test.tsx` restarts the app by unmounting the screen and rendering it again on the same storage.

What the UI tests don't cover:

- **How the split flag is drawn.** Flags are replaced by stand-ins in tests, so the tests check which flags a day shows and in which order, not the halves or the divider.
- **The empty Top Countries box.** "Hidden when empty" is checked through the "Top Countries" title only; an empty box left on screen without its title would not be caught.
- **React Compiler.** It's enabled for Metro builds but not applied under Jest, so the tests run the components uncompiled.
- **Real device storage.** Saving and loading are tested only through the AsyncStorage in-memory mock (and `utils/day-storage` against an in-memory fake). The real native storage on iOS and Android, the browser's `localStorage`, a real app restart and the real splash screen are not tested; check those by hand: mark a day, close the app completely, open it again.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## License

MIT, see [`LICENSE`](LICENSE).

The flag images in `assets/flags/` are from [circle-flags](https://github.com/HatScripts/circle-flags) by HatScripts, MIT licensed, see [`assets/flags/LICENSE.md`](assets/flags/LICENSE.md).

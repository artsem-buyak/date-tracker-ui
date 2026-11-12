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

## Testing

Requires Node 20.19.4 or newer (React Native 0.81's minimum).

```bash
npm test          # UI tests (tests/ui): Jest + React Native Testing Library, no device or simulator
npm run verify    # logic tests for utils/day-countries (tests/*.test.js, node:test)
```

The UI tests run with today fixed to 15 June 2025 and the time zone set to Pacific/Auckland (see `jest.config.js`). The first run after a fresh clone is slower while Jest compiles React Native.

What the UI tests don't cover:

- **How the split flag is drawn.** Flags are replaced by stand-ins in tests, so the tests check which flags a day shows and in which order, not the halves or the divider.
- **The empty Top Countries box.** "Hidden when empty" is checked through the "Top Countries" title only; an empty box left on screen without its title would not be caught.
- **React Compiler.** It's enabled for Metro builds but not applied under Jest, so the tests run the components uncompiled.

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

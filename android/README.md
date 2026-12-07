# Astrovaish for Android

The Android app opens Kundli, AI astrologer chat, and Tarot inside the app. It displays Astrovaish’s live feature pages and uses the same account and backend. Sign in inside the app to see your saved profile. The app requires an internet connection and saves report PDFs through Android’s file picker.

## Build

Open this directory in Android Studio or use JDK 17 and Android SDK 36.

```sh
./gradlew :app:assembleDebug :app:lintDebug
```

The debug APK is at `app/build/outputs/apk/debug/app-debug.apk`. It supports Android 9 or later.

On a test phone, open each feature from Home, check sign-in and profile loading, save a Kundli PDF and reopen it in Files, then switch between chat and Tarot to check that the current chat is still open.

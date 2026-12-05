# 📱 Building the Android APK

The Android project is fully scaffolded and ready. Follow these steps to build your APK.

## Prerequisites (one-time install)

1. **Install Android Studio** → https://developer.android.com/studio
   - During install, accept the Android SDK license agreements
   - Install **Android SDK Platform 33+** (API level 33 = Android 13)
   - Install **Build Tools 33.0.0+**

2. **Java (JDK 17+)** — bundled inside Android Studio, or install separately from https://adoptium.net

---

## One-Time Project Setup

After installing Android Studio, open a terminal in your project root:

```powershell
# 1. Build the web app
cd "c:\Users\kurei\Documents\App Dev\Casual_Kanji_Calligraphy"
npm run build

# 2. Sync the web assets into the Android project
npx cap sync android

# 3. Open in Android Studio (to accept SDK licenses + set SDK path)
npx cap open android
```

In Android Studio:
- Wait for Gradle sync to finish
- Go to **File → Project Structure → SDK Location** and confirm paths are set

---

## Build a Debug APK (fastest, no signing needed)

```powershell
cd "c:\Users\kurei\Documents\App Dev\Casual_Kanji_Calligraphy\android"
.\gradlew.bat assembleDebug
```

Your APK will be at:
```
android\app\build\outputs\apk\debug\app-debug.apk
```

---

## Build a Release APK (signed, installable on any Android device)

```powershell
# 1. Generate a keystore (one-time, keep this file safe!)
keytool -genkey -v -keystore kanji-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias kanji

# 2. Build signed release APK
cd "c:\Users\kurei\Documents\App Dev\Casual_Kanji_Calligraphy\android"
.\gradlew.bat assembleRelease `
  -Pandroid.injected.signing.store.file="..\..\kanji-release-key.jks" `
  -Pandroid.injected.signing.store.password=YOUR_STORE_PASSWORD `
  -Pandroid.injected.signing.key.alias=kanji `
  -Pandroid.injected.signing.key.password=YOUR_KEY_PASSWORD
```

Release APK at:
```
android\app\build\outputs\apk\release\app-release.apk
```

---

## Rebuild Workflow (after code changes)

Every time you change the web app, run:

```powershell
npm run build
npx cap sync android
# Then rebuild the APK as above
```

---

## Install on Android Device

```powershell
# Enable USB Debugging on your Android device, then:
adb install android\app\build\outputs\apk\debug\app-debug.apk
```

Or just copy the `.apk` file to your device and open it with a file manager (enable "Install from unknown sources" in Android settings).

---

## Stylus Support Notes

The app uses the **Pointer Events API** which Android WebView fully supports for:
- **Samsung S Pen / Wacom stylus** — pressure (0.0–1.0), tilt X/Y
- **Active stylus** — same as above
- **Finger touch** — pressure defaults to 0.5, touch radius used for spread

For the best calligraphy experience, use a pressure-sensitive stylus on a tablet.

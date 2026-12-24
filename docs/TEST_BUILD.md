# How to get the app onto an Android phone or tablet

The test version of TorkiBricks is one file, `TorkiBricks-test.apk`. No Expo account is needed for it.
It is not the store version.

## Install it

1. Open the file on the phone (from the project's Library in Claude, or send it to yourself).
2. Android asks to allow installing from this app: allow it once, then press **Install**.
   If Play Protect warns that it does not know the app, choose **More details > Install anyway**.
3. Open TorkiBricks. A newer test file installs over the old one and keeps the stars.

## What to check on the device

- The first screen opens and Torki is there. **Hear it** plays the recorded voice.
- Build with Torki: the cake can be finished, and going back one piece works.
- Adventures or the workshop: the 3D table appears, you can add, drag and turn bricks.
- The page still scrolls when you drag beside or under the table.
- A world: paint the ground, call the friends, keep a build on the shelf.
- Music plays, stops with the music button, and rests when you leave the app.
- Close the app and open it again: stars and builds are still there.

Write down anything that looks wrong or feels slow, with the name of the device.

## What has and has not been checked

- On an Android 13 emulator: the app installs, opens, starts its storage and music, and the first screen and a
  building screen look right. The 3D table could not be tried there: that emulator has no hardware help, and
  Android's web view (which draws the table) stops before any page, even an empty one, can run.
- In a phone-sized Chrome: the packed 3D table takes taps, drags, marks and shelf models (`tools/phonetable.js`).
- On the owner's phone (22 December 2026, version 1.0): it worked.
- Not checked: version 1.1 on a real device, speed on slow tablets, how the voice sounds, closing and reopening.

## For whoever builds it (Claude or a developer)

- Needs Java 17, Android SDK (platform `android-37.0`, build tools 37, NDK 27.1.12297006, CMake 3.22.1).
- `npx expo prebuild -p android --clean`, then `./gradlew assembleRelease` in `android/`, with
  `-PreactNativeArchitectures=arm64-v8a,armeabi-v7a`. The file is in `android/app/build/outputs/apk/release/`.
- Where Maven Central is blocked or answers "too many requests", point it at Google's mirror
  (`https://maven-central.storage-download.googleapis.com/maven2`) in a Gradle init script: change the address of every
  repository whose url holds `repo.maven.apache.org`, for the settings, the build scripts and the projects.
- Raise `org.gradle.jvmargs` in `android/gradle.properties` to `-Xmx6g -XX:MaxMetaspaceSize=2g`: with the standard value the
  build runs out of memory near the end.
- It is signed with the standard test key. The Google Play version needs its own key, so testers will have to
  remove the test app before installing the store version.
- An Expo account (EAS, `.github/workflows/android-test-build.yml`) is only needed later, for store builds
  made on Expo's computers.

iPhone and iPad need a paid Apple developer account first, so they come after Android works.

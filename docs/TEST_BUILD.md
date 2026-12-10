# How to get the app onto an Android phone or tablet

This makes a test version of TorkiBricks (an `.apk` file) that you install by tapping a link.
It is not the store version yet. You do this once; later builds are one click.

## One-time setup (about 10 minutes)

1. Make a free account at https://expo.dev.
2. On expo.dev open **Account settings > Access tokens**, press **Create token**, and copy it.
3. On GitHub open the repository **torkibricks > Settings > Secrets and variables > Actions**,
   press **New repository secret**, name it `EXPO_TOKEN`, paste the token, save.

## Every time you want a new test app

1. On GitHub open **Actions > Android test build > Run workflow**.
2. Wait about 15 to 25 minutes. On https://expo.dev open **Projects > torkibricks > Builds**.
3. Open the finished build on the phone or tablet and press **Install**. Android will ask you to
   allow installing from the browser the first time.

## What to check on the device

- The map opens and Turki is there.
- An island game: tap answers, hear the click, press "Hear it".
- A copy game or a story place: the 3D table appears, you can add, drag and turn bricks.
- Music plays and stops with the switch under "For grown-ups".
- Close the app and open it again: stars are still there.

Write down anything that looks wrong or feels slow, with the name of the device.

## What has and has not been checked

Checked on the build computer: the Android app bundles without errors, with the 3D table, sounds,
music and voice included. Not checked: running on a real device. The first run on a phone is the
real test, and the saved-progress storage (an encrypted database) has never run on a device yet.

iPhone and iPad need a paid Apple developer account first, so they come after Android works.

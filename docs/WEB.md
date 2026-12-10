# The browser version

The same code makes the phone app and the browser version. The browser version works on any
device with a modern browser, can be added to the home screen, and keeps working without internet
after the first visit.

- Build it: `npm run build:web` (makes the `dist` folder, with the offline file list).
- Check it: `npx serve -s dist -l 4173`, then `node tools/phone.js`, `node tools/offline.js`.
- Put it online: upload the `dist` folder to any static web host, at the top of a domain or
  sub-domain (for example `play.example.com`). It needs https for the home-screen install.
- Add to home screen: on Android, Chrome menu > "Install app". On iPhone and iPad, Safari share
  button > "Add to Home Screen".

Progress is saved in the browser on that device. It is not shared between devices.

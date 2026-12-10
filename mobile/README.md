# FaceApp native mobile app

The Android/iOS client is built with Expo and React Native. The native client is separate from the web app at the repository root and does not embed the website in a WebView.

## Development

```sh
cd mobile
npm install
npm run typecheck
npx expo start
```

## Implemented native modules

- Supabase email/password sign-in and sign-up, persisted sessions, profile setup.
- Home feed backed by the existing posts table and its Row Level Security audience rules.
- Text and multi-photo/video post creation, audience selection, post likes, comments, post owner edit/delete, viewer repost.
- Stories gallery upload, active story listing, story viewer, view records, and segmented progress.
- Friends search, friend requests (send, accept, decline, cancel), and starting direct conversations.
- Reels listing from video posts and native video playback.
- Notifications list and read state updates.
- Direct messages with realtime incoming message updates.
- Menu sign-out.

## Not yet complete

Native parity with the web app is not complete. Remaining work includes profile and cover editing, full story creation tools (stickers, text, music, mentions, trim/crop), story likes and replies, richer chat/group controls, read receipts and active status, blocking/reporting, notification routing, settings and Account Center, dark mode, and end-to-end device testing.

## Android release

`eas.json` includes an installable preview APK profile and a production Android App Bundle profile. No signed APK is considered released until an EAS build completes and the installed app is tested on a physical Android device.

## Backend

The client uses the FaceApp Supabase project and public publishable key. Never put a Supabase secret or service-role key in the mobile app. Private/public/friends post visibility is enforced by database Row Level Security, not by trusting client-side filtering.

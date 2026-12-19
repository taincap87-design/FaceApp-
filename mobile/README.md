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
- Stories gallery upload with Friends/Public/Only me audience selection, per-person story grouping, per-person segmented progress, story likes/views, and 9:16 image crop on selection.
- Friends search, friend requests (send, accept, decline, cancel), and starting direct conversations.
- Communities discovery, create/join flows, and publishing text posts to a community.
- Profile screen with avatar and cover photo upload using existing profile fields and media storage.
- Reels listing from video posts and native video playback.
- Notifications list and read state updates.
- Direct messages with realtime incoming message updates, in-chat online/offline presence, a three-dot typing indicator, and live Seen receipts using the existing conversation_members.last_read_at field.
- Story creation opens a native editor after media selection, with creator-music selection from the existing music_tracks library; the selected track plays automatically while that story is being viewed. Photo and video stories use the native media editor: crop/straighten, text and sticker layers on photos, plus video trimming, cropping, text and sticker overlays. Exports pass into the story upload flow before music, mentions and audience are applied. Username mentions are persisted through story_mentions and notifications.
- Settings with a locally persisted light/dark appearance preference.
- Main navigation follows Home, Friends, Reels, Messages, Notifications, Menu; the bar hides while the Android/iOS keyboard is open in a conversation.
- Menu sign-out.

## Not yet complete

Native parity with the web app is not complete. Remaining work includes licensed-music catalog/rights management and physical-device validation of native editor exports, story replies, richer chat/group controls, voice notes, blocking/reporting, notification routing, and end-to-end device testing. The native appearance toggle currently persists the selected theme locally; individual screen components still need a complete dark-palette pass. Story playback uses the selected track's existing audio_url; availability and playback depend on the music source being reachable and licensed for use.

## Android release

`eas.json` includes an installable preview APK profile and a production Android App Bundle profile. No signed APK is considered released until an EAS build completes and the installed app is tested on a physical Android device.

## Backend

The client uses the FaceApp Supabase project and public publishable key. Never put a Supabase secret or service-role key in the mobile app. Private/public/friends post visibility is enforced by database Row Level Security, not by trusting client-side filtering.

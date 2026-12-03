# FaceApp mobile (Expo)

This is the Expo / React Native mobile client for FaceApp. The web app remains at the repository root.

## Setup in Termux (Android)

1. Install Termux from its official F-Droid or GitHub release (avoid outdated Play Store builds).
2. In Termux run:

   ```sh
   pkg update -y && pkg upgrade -y
   pkg install -y nodejs-lts git
   git clone https://github.com/taincap87-design/FaceApp-.git
   cd FaceApp-/mobile
   npm install
   npx expo start --tunnel
   ```

3. Install **Expo Go** on the Android phone and scan the QR code shown by Expo. If the tunnel is slow, try `npx expo start` while the phone and Termux share the same Wi-Fi.
4. For later sessions, open Termux and run `cd FaceApp-/mobile && npx expo start --tunnel`.

The project already contains the FaceApp Supabase project URL and public publishable key. Optional: copy `.env.example` to `.env` only if you need to override them. Never put a Supabase secret or service-role key in this app.

To check TypeScript locally, run `npm run typecheck`.

The client uses the FaceApp Supabase project and its public publishable key. Never put a Supabase secret or service-role key in this app.

## Implemented mobile foundation

- Email sign-up/sign-in with persisted sessions and automatic profile/username setup.
- Real member feed and text posts.
- Photo upload to the `faceapp-media` bucket.
- Username search and friend requests.
- Private direct messages and group chats with Realtime message updates.
- Notifications and verification request submission.
- Six primary destinations: Home, Friends, Reels, Messages, Notifications, Menu.

## Android release

`eas.json` contains a `preview` profile that builds an installable Android APK and a `production` profile for an Android App Bundle. The signed APK still requires the project to be linked to an authorized Expo account and an EAS build to complete.

## Backend

Messaging, saved posts, reposts, polls and verification requests use Supabase tables with Row Level Security. Private conversations and messages are restricted to their participants. The `messages` table is enabled for Supabase Realtime.

# FaceApp mobile (Expo)

This is the Expo / React Native mobile client for FaceApp. The web app remains at the repository root.

## Setup

1. Install Node.js and run `cd mobile && npm install`.
2. Optional: copy `.env.example` to `.env` to override the configured Supabase URL and publishable key.
3. Run `npx expo start` and open the QR code with Expo Go.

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

# FaceApp mobile (Expo)

This is the Expo / React Native mobile client for FaceApp. The existing web starter at the repository root is left untouched.

## Setup

1. Install Node.js and run `cd mobile && npm install`.
2. Copy `.env.example` to `.env`.
3. Set `EXPO_PUBLIC_SUPABASE_URL` to the FaceApp Supabase project URL and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to its publishable key. Never put a Supabase secret or service-role key in this app.
4. Run `npx expo start` and open the QR code with Expo Go.

The first implementation includes email sign-up/sign-in, persisted sessions, a live posts feed, text posting, and the six primary navigation destinations. Friends, Reels, chat threads, media uploads, and full notification workflows are staged for subsequent implementation against the existing database and storage policies.

## Backend

Uses the existing FaceApp Supabase project. The app expects the existing `profiles` and `posts` tables. No database schema is changed by this client starter.

# FaceApp mobile (Expo)

This is the Expo / React Native mobile client for FaceApp. The existing web starter at the repository root is left untouched.

## Setup

1. Install Node.js and run `cd mobile && npm install`.
2. Optional: copy `.env.example` to `.env` to override the configured Supabase URL and publishable key.
3. Run `npx expo start` and open the QR code with Expo Go.

The client uses the existing FaceApp Supabase project and its public publishable key. Never put a Supabase secret or service-role key in this app.

## Implemented foundation

- Email sign-up/sign-in with persisted sessions.
- Automatic member profile setup and a unique username handle.
- Real member posts feed and text posting.
- Private direct-message conversations with message history and Realtime message updates.
- Username-based direct chat creation.
- Six primary destinations: Home, Friends, Reels, Messages, Notifications, Menu.

## Backend

The messaging migration creates `conversations`, `conversation_members`, and `messages`, with Row Level Security enabled. Conversation and message access is restricted to participants. The `messages` table is enabled for Supabase Realtime.

The existing web starter at the repository root is not modified by the mobile client.

# FACEAPP Social — social networking platform

FACEAPP Social is a social app for meeting people, building friendships, sharing posts and videos, messaging privately or in groups, and joining a community.

## Brand and navigation
- Official brand identity: black and white only.
- Main navigation: Home, Friends, Reels, Messages, Notifications, Menu.
- Responsive two-column desktop layout and compact mobile layout.
- Stories are opened separately from Home; Settings and Account Center stay inside Menu.

## Current web implementation
- Supabase email/password authentication and member profiles.
- Automatic username handle for new profiles.
- Profile editing, avatar and cover uploads, and public/friends/private visibility.
- Home feed with real member posts, text/photo/video/audio uploads, audience selection, editing and deleting own posts.
- Likes, comments, sharing, repost records and saved posts.
- Poll creation and one-vote-per-member poll options.
- Friends discovery, friend requests and accept/decline.
- Private direct conversations and group conversations, message history and Supabase Realtime updates.
- Notifications for friend requests, post likes, comments and reposts.
- Reels discovery from member video posts.
- Communities discovery, public membership and community-specific posting.
- Automatic Home feed pagination as members scroll.
- Stories with photo/video and optional audio.
- Account Center with email and phone verification workflows and FaceApp badge requests.
- Market Center listings.
- Row Level Security on application tables and private messaging.

## Mobile implementation
The Expo / React Native app lives in `mobile/` and is a separate native client, not a WebView wrapper. Native authentication, profile setup, feed/posts, stories, friends, video Reels, notifications and basic direct messaging are under active implementation. Native feature parity is not complete and no signed APK has been released; see `mobile/README.md` for the verified status.

## Important configuration
- Supabase Auth Site URL and Redirect URLs must include the production FACEAPP Social domain.
- Phone OTP requires Phone Auth and a configured SMS provider.
- Only trusted administrators may approve verification requests and set `profiles.is_verified`.
- The browser and mobile app use only the Supabase publishable key. Never expose a secret or service-role key.
- Storage uses the `faceapp-media` bucket with user-folder ownership policies.

## Build and release status
The code is committed to GitHub `main`. Netlify's latest production deploys are currently being skipped because the account has exceeded its credit usage, so the live website will not update until Netlify permits another deployment. The Expo Android bundle and signed APK have not yet been built and tested; an Expo/EAS account authorization is still required for the signed APK.

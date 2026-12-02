# FaceApp web starter

A mobile-first black-and-white social networking web application starter connected to the existing Supabase project.

## Included in this first working phase
- Email/password sign-up and sign-in using Supabase Auth
- Profile creation and editing
- Profile visibility setting
- Text posts with public/friends/only-me audience selection
- Feed pagination starter (latest 20 posts)
- Like and delete-own-post actions
- Friend requests: send, accept, decline, cancel
- Notifications view
- Six main navigation destinations in the requested order

## Not yet implemented
Stories, media upload, comments UI, repost/share, Reels, messaging, calls, Pages, Groups, Marketplace, verification workflow, admin console, QR profiles, birthday reminders, APK and Play Store release. These must not be represented as complete.

## Deploy to Netlify
1. Extract this ZIP.
2. Create a new GitHub repository and upload the contents of this folder.
3. In Netlify choose **Add new project → Import an existing project** and connect that repository.
4. Build command: leave blank. Publish directory: `.`.
5. Deploy. No server-side secrets are required for this frontend; the Supabase publishable key is intended for browser use. Never add a Supabase secret/service-role key to this project.

The Supabase schema and row-level security policies for the initial phase were applied to the existing project `fmwkjiuvablbsyxvawgz`.

## Important
This is an initial functional foundation, not a finished production social network. Confirm your Supabase Auth email-confirmation settings and test privacy/RLS with separate test accounts before inviting real users.

### Email confirmation redirect

The signup flow sets `emailRedirectTo` to the current site origin. In Supabase Authentication → URL Configuration, set the Site URL to your deployed Netlify URL and add that URL (and its wildcard path) to Redirect URLs. After changing this, send a fresh confirmation email; older emails may still contain the old localhost destination.

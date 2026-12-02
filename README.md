# FaceApp web starter — blue and black social platform

## Brand and layout
- Official identity: deep black / midnight navy with electric-blue highlights and white typography.
- Top navigation: Home, Friends, Reels, Messages, Notifications and Menu.
- Compact two-column desktop layout with a social feed and supporting panels.
- Stories are opened separately from Home (no Stories strip on the Home feed).
- Account Center and verification controls stay inside Menu.

## Current implementation
- Supabase email/password authentication and profile records.
- Profile editing, avatar and cover uploads.
- Public/friends/private profile visibility setting.
- Feed post creation with image/video/audio upload, likes and delete-own-post.
- Friend requests, notifications, stories and basic Market Center listings.
- Email confirmation resend, phone OTP flow (requires a configured Supabase SMS provider), and administrator-controlled verified badge display.
- Responsive mobile layout.

## Known incomplete features
This is a working foundation, not yet a complete production social network. Reels discovery, private/group real-time messaging, comments, reposts, polls, saved collections, moderation/admin tools, and advanced privacy-aware feed ranking still need implementation and testing. The current Reels and Messages screens are placeholders; do not treat them as complete features.

## Netlify
The repository is connected to Netlify for Git-based continuous deployment. A push to the production branch should trigger a new deploy. Confirm the deploy status in Netlify after each push.

## Supabase safety and setup
- Configure Supabase Auth Site URL and Redirect URLs for the deployed FaceApp domain.
- Enable Phone Auth and configure an SMS provider before testing phone OTP.
- Ensure Row Level Security policies restrict access correctly; test with multiple accounts.
- Keep Supabase secret/service-role keys out of frontend code. The browser must use only the publishable key.
- Only trusted administrators should be able to set profiles.is_verified.
- Create and configure the faceapp-media Storage bucket with appropriate policies.

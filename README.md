# FaceApp web starter — revised white two-column build

This revision implements the approved visual direction:
- White/black/grey visual identity.
- Top navigation with Home, Friends, Reels, Messages, Notifications and Menu.
- Two-column desktop layout: compact social feed on the left, trending topics and Market Center on the right.
- No Stories strip on the Home page. Stories are managed together on the dedicated Stories page (open from Menu), including photo/video upload and optional personal audio upload.
- Global search for profiles, post text and Market Center listings.
- Profile and cover photo upload/change from Menu.
- Account Center and Logout are inside Menu; no logout control in the header.
- Account Center includes email confirmation status and a resend-confirmation action.
- Account Center includes phone-number OTP verification through Supabase Auth.
- Verified profile badges display on profile cards, feed posts, friend lists and search results when `profiles.is_verified` is set by an administrator.
- Basic Market Center listing creation and browsing.
- Supabase Storage bucket `faceapp-media` and database foundation for stories/listings.

## Deploy to Netlify
1. Extract this ZIP.
2. Upload the files to your existing GitHub repository (replace the existing `index.html`, `styles.css`, `app.js`, and `README.md`).
3. In Netlify, trigger a deploy from the connected GitHub repository. Publish directory: `.`; build command: blank.

## Important status
This is a revised functional foundation, not a finished production social network. Existing Supabase authentication and profile/post/friend foundations are retained. Reels discovery, private/group messaging, comments, reposts, payments/checkout, seller chat, advanced search indexing, audio licensing/catalogue, moderation and admin tools are not implemented. Music upload means users can attach audio files they own or have permission to use; it does not provide a licensed music catalogue.

## Verification setup
- Email verification uses Supabase Auth email confirmation. Configure the Supabase Auth Site URL and Redirect URLs to include the deployed FaceApp domain. The resend action sends a fresh signup confirmation link.
- Phone OTP uses `supabase.auth.updateUser({ phone })` followed by `verifyOtp({ phone, token, type: 'phone_change' })`. In Supabase Dashboard, enable Phone Auth and configure an SMS provider before testing; without that provider, SMS delivery will fail and the UI will show the provider error.
- The FaceApp verified badge is a separate administrator-reviewed status stored in `profiles.is_verified`. Email or phone confirmation alone does not grant a public verification badge. Only trusted administrators should be allowed to change this field; do not expose an admin update policy to ordinary users.

The browser uses the Supabase publishable key. Never put a Supabase secret/service-role key in frontend files. Test permissions with separate accounts before public launch.

ST TEMPLATE WORLD PRO — MODULAR WEBSITE UPDATE

WHAT CHANGED
- Rebuilt the public homepage with a cleaner professional responsive design.
- Added separate pages: templates.html, ai.html, pricing.html, about.html, trust.html,
  contact.html, privacy.html and terms.html.
- Added shared design layer: css/pro.css.
- Added shared navigation/footer: js/site-shell.js.
- Added scroll reveal and optional click SFX: js/pro-effects.js.
- Added separate AI modules under js/ai/: rules.js, commands.js, chat.js,
  voice.js, sfx.js and vfx.js.
- Added templates page logic in js/templates-page.js.
- Kept admin.html, js/admin.js, js/cloud.js and existing data files/assets.

IMPORTANT HONESTY / LAUNCH NOTES
1. The AI page is a local intent-based demo, not a connected LLM. For real AI,
   create a backend endpoint and store provider secrets only on the server.
2. No payment gateway is included. Pricing page deliberately avoids invented prices.
3. Contact email is not configured. Add a verified address/social support route.
4. privacy.html and terms.html are starter drafts and need owner/legal review.
5. Existing Firebase/Supabase configuration and security rules need a separate audit.
6. Existing Admin Studio GitHub token workflow should be migrated to a secure backend
   before production use; do not treat browser storage as secure secret storage.
7. Test Firebase Auth, Firestore rules, upload permissions, mobile browser support,
   microphone permissions and all admin workflows after deployment.

DEPLOYMENT
- Upload the contents of this folder to the same site root.
- Preserve folder structure.
- Keep the existing admin.html and js/admin.js.
- Configure a real support contact before launch.
- Do not publish claims about certifications, uptime, reviews or payment security
  unless independently verified.

8. The original homepage is preserved as legacy-home.html, including its existing inline AI drawer and account interface. The new index.html is the new modular public homepage.

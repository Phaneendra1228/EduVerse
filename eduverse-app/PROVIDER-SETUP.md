# EduVerse service activation

Run [Connect-EduVerse.ps1](scripts/Connect-EduVerse.ps1) from the project on your Windows computer with PowerShell. The form sends only filled fields to EduVerse production on Vercel, then requests a new deployment. It uses your existing Vercel CLI login. Keep all secrets out of screenshots, chat and Git.

The site URL is https://eduverse-app-ochre.vercel.app. Start with one service and leave the other sections blank. If you need to retry a partial upload, re-enter both values for that service.

## Google sign-in

In [Google Cloud](https://console.cloud.google.com/auth/clients) configure your app audience, consent screen and a Web application OAuth client. Add the site URL as an authorized origin. The exact redirect URI is `https://eduverse-app-ochre.vercel.app/api/auth/callback/google`. Enter the client ID and client secret. If the app is in testing, add the accounts that need access as test users.

## GitHub sign-in

Register a [GitHub OAuth App](https://github.com/settings/applications/new) using the site URL as the homepage and `https://eduverse-app-ochre.vercel.app/api/auth/callback/github` as the authorization callback. Generate a client secret. Use the client ID and secret in the form. The GitHub account must have a verified primary email.

## Test checkout

Use the [Razorpay dashboard](https://dashboard.razorpay.com/) in test mode. Enter the test key ID and key secret. To test signed events, create a webhook for payment.captured and order.paid at `https://eduverse-app-ochre.vercel.app/api/payments/webhook` and supply the same separate webhook secret in the form. No enrollment is granted for test transactions. Live payments require separate merchant activation, live credentials and explicit live enablement. Do not put live keys in this form.

## Email password recovery

In [Brevo](https://app.brevo.com/) verify the sender address, enable transactional sending and create a dedicated API key. Use a free sending account. Enter both fields and test Forgot Password with an existing password-based account you control. Links expire after 20 minutes. The app limits recovery mail to 250 requests per UTC day. Other use of the same account also consumes its quota.

## Cloud tutor

Use a [Google AI Studio](https://aistudio.google.com/apikey) key from a project eligible for free access with billing disabled. Restrict it to the Gemini API. With no Gemini key, the app tries the free NVIDIA model through Vercel AI Gateway using server-side OIDC. Vercel may require account verification. Sign in before testing. Cloud providers may retain learning prompts. Avoid sending any personal or confidential material.

After redeployment, use a private browser window to check the enabled sign-in options. Do not enable billing to resolve an error without reviewing the provider's pricing.

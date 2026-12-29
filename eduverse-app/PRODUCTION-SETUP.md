# EduVerse production setup

Use [Vercel production variables](https://vercel.com/phanee2005-3270s-projects/eduverse-app/settings/environment-variables). Keep secrets out of chat and source control. Redeploy after updating variables.

## Restore the existing database

Open [Atlas](https://cloud.mongodb.com/) and select the original project. If the cluster is paused, [resume it](https://www.mongodb.com/docs/atlas/pause-terminate-cluster/). If it is missing, check the project and available backups with the Atlas owner before making changes. Do not seed or overwrite the database.

Check Connect > Drivers against MONGODB_URI. Preserve the existing database name. Update Vercel and local .env.local if the connection string changed. Verify that /api/courses no longer reports offline in X-Catalog-Status and check a known account and its enrollments.

## Social login

Register the following callbacks in the corresponding OAuth applications.

| Provider | Production callback | Vercel variables |
| --- | --- | --- |
| [Google](https://console.cloud.google.com/apis/credentials) | https://eduverse-app-ochre.vercel.app/api/auth/callback/google | GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET |
| [GitHub](https://github.com/settings/developers) | https://eduverse-app-ochre.vercel.app/api/auth/callback/github | GITHUB_ID and GITHUB_SECRET |

Check /api/auth/providers after deployment. Test both accounts after database recovery.

## Razorpay

Use [Razorpay](https://dashboard.razorpay.com/) test keys in RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET. Leave RAZORPAY_LIVE unset. Test checkout on a paid course with a test account. Test payments should confirm without enrolling. Free courses use the existing enrollment flow.

The existing 18% GST calculation was retained. Confirm tax settings and capture configuration with the business owner before any live rollout. Live mode requires both live keys and RAZORPAY_LIVE=true. The current implementation verifies payments during the browser callback only. Reconcile interrupted payments with Razorpay before retrying. Add webhook recovery before accepting live payments.

Run node checkout.test.mjs with Node 24 for offline gateway checks.

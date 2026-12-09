# My Money (Next.js + Upstash Redis on Vercel)

One Vercel project: the app, the login and the database connection.

## Set up (about 10 minutes)
1. Put this folder in a new GitHub repository (GitHub > New repository > "uploading an existing file" works).
2. Vercel > Add New > Project > import that repository > Deploy.
3. In the project: Storage > Create Database (or Marketplace) > **Upstash Redis**, free plan > connect it to this project (all environments).
   Vercel adds the database variables for you (KV_REST_API_URL and KV_REST_API_TOKEN).
4. Settings > Environment Variables, add two:
   - `OWNER_PASSWORD` - the password you will type to sign in
   - `AUTH_SECRET` - any long random text, 40+ characters (it signs the login cookie)
5. Deployments > Redeploy (variables only apply to new deployments).
6. Open `your-site.vercel.app/api/health` - it must say `"ready":true`; if not, it lists what is missing.
7. Open the site on your iPhone in Safari, sign in, then Share > Add to Home Screen.

## First sign in with existing data
If your phone already holds records from the old app, the app asks once whether to keep this
phone's data or the cloud's. The first time, choose **Cancel** (replace the cloud with this phone's data).

## Local test
Copy `.env.example` to `.env.local`, fill in the values, run `npm install` and `npm run dev`.

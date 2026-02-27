# Manual Setup Guide

Complete these steps before running the app locally or deploying to Netlify.

---

## 1. Auth0

### 1.1 Create an application

1. Go to [manage.auth0.com](https://manage.auth0.com) and log in (or create a free account).
2. Navigate to **Applications → Applications → Create Application**.
3. Name it (e.g. `AstroDemo`), select **Regular Web Application**, click **Create**.
4. Open the **Settings** tab. Copy these three values into your `.env`:
   - **Domain** → `AUTH0_DOMAIN`
   - **Client ID** → `AUTH0_CLIENT_ID`
   - **Client Secret** → `AUTH0_CLIENT_SECRET`

### 1.2 Configure allowed URLs

Still on the **Settings** tab, fill in:

| Field | Value |
|---|---|
| Allowed Callback URLs | `http://localhost:8888/callback, https://YOUR-SITE.netlify.app/callback` |
| Allowed Logout URLs | `http://localhost:8888, https://YOUR-SITE.netlify.app` |

Click **Save Changes**.

### 1.3 Disable public sign-ups

1. Go to **Authentication → Database → Username-Password-Authentication**.
2. Open the **Settings** tab.
3. Toggle **Disable Sign Ups** to **ON**.
4. Click **Save**.

Now only users you create manually can log in.

### 1.4 Create admin users

1. Go to **User Management → Users → Create User**.
2. Fill in email, password, and set the connection to **Username-Password-Authentication**.
3. Repeat for each admin you need.

### 1.5 (Optional) Restrict login to an allowlist

If you want to block any future users added accidentally, create an Auth0 Action:

1. Go to **Actions → Library → Create Action → Build from scratch**.
2. Name it `Email Allowlist`, trigger **Login / Post Login**.
3. Paste this code and update the list of emails:

```js
exports.onExecutePostLogin = async (event, api) => {
  const allowed = ['admin@example.com', 'other@example.com'];
  if (!allowed.includes(event.user.email)) {
    api.access.deny('Access denied.');
  }
};
```

4. Click **Deploy**, then go to **Actions → Flows → Login**, drag the action into the flow, and click **Apply**.

---

## 2. GitHub

### 2.1 Create the content repository

1. Go to [github.com/new](https://github.com/new).
2. Name it `astrodemo-content` (or whatever you set in `GITHUB_REPO`).
3. Set it to **Private** (recommended) or Public.
4. Initialize with a README so the repo is non-empty.
5. Create the initial directory structure by adding a placeholder file:
   - Create `content/posts/.gitkeep` (you can do this via the GitHub UI: **Add file → Create new file**, type `content/posts/.gitkeep` as the filename, commit).

### 2.2 Generate a Personal Access Token

1. Go to **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Fill in:
   - **Token name**: `astrodemo-cms`
   - **Expiration**: choose an appropriate duration
   - **Resource owner**: your account
   - **Repository access**: select **Only select repositories** → pick `astrodemo-content`
3. Under **Permissions → Repository permissions**, set:
   - **Contents**: **Read and write**
4. Click **Generate token**. Copy it immediately — it won't be shown again.
5. Paste it into `.env` as `GITHUB_TOKEN`.

### 2.3 Fill in the remaining GitHub env vars

```
GITHUB_OWNER=your-github-username
GITHUB_REPO=astrodemo-content
GITHUB_BRANCH=main
```

---

## 3. Local environment

### 3.1 Create your `.env` file

```bash
cp .env.example .env
```

Open `.env` and fill in all values. For `SESSION_SECRET`, generate a strong random string:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3.2 Install the Netlify CLI

Sessions use Netlify Blobs, which requires the Netlify runtime. Use `netlify dev` instead of `astro dev`:

```bash
npm install -g netlify-cli
netlify login        # authenticates the CLI with your Netlify account
netlify link         # links this directory to your Netlify site (create it first if needed)
netlify dev          # starts the dev server at http://localhost:8888
```

> `astro dev` will start but sessions will not persist — always use `netlify dev` locally.

---

## 4. Netlify

### 4.1 Create the site

1. Go to [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project**.
2. Connect to GitHub and select your Astro project repo (not the content repo).
3. Build settings should auto-detect from `netlify.toml`:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
4. Click **Deploy site**.

### 4.2 Set environment variables

1. Go to **Site configuration → Environment variables → Add a variable**.
2. Add each variable from your `.env` with its **production** values:

| Variable | Production value |
|---|---|
| `AUTH0_DOMAIN` | same as local |
| `AUTH0_CLIENT_ID` | same as local |
| `AUTH0_CLIENT_SECRET` | same as local |
| `AUTH0_CALLBACK_URL` | `https://YOUR-SITE.netlify.app/callback` |
| `SESSION_SECRET` | same as local (or generate a new one) |
| `GITHUB_TOKEN` | same as local |
| `GITHUB_OWNER` | same as local |
| `GITHUB_REPO` | same as local |
| `GITHUB_BRANCH` | `main` |
| `SITE_URL` | `https://YOUR-SITE.netlify.app` |

3. Trigger a new deploy after saving: **Deploys → Trigger deploy → Deploy site**.

### 4.3 Update Auth0 URLs with the real Netlify domain

Once Netlify assigns a domain (or you set a custom one):

1. Return to **Auth0 → Applications → AstroDemo → Settings**.
2. Append the production URLs to **Allowed Callback URLs** and **Allowed Logout URLs** (keep the localhost entries for local dev).
3. **Save Changes**.

---

## Verification checklist

- [ ] `/login` redirects to the Auth0 Universal Login page
- [ ] Logging in with a created user redirects to `/admin`
- [ ] Visiting `/admin` in an incognito window redirects to `/login`
- [ ] Creating a post writes `content/posts/slug.json` to the GitHub content repo
- [ ] Uploading an image writes `images/slug/filename` to the GitHub content repo
- [ ] `/posts/slug` renders the post with the correct image
- [ ] `?edit=slug` pre-fills the admin form and updates (not duplicates) the GitHub file
- [ ] Clicking logout clears the Auth0 SSO session and redirects back to the home page

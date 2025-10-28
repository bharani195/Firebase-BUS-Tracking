# 🚨 QUICK FIX - Login Error 500

## The Problem
Your login is failing with a **500 Internal Server Error** because the Firebase Admin SDK is not configured.

## The Solution (2 minutes)

### Step 1: Get Your Service Account Key
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select project: **studio-1170100857-8c034**
3. Click ⚙️ Settings → **Project settings**
4. Go to **Service accounts** tab
5. Click **Generate new private key**
6. Click **Generate key** (a JSON file will download)

### Step 2: Add to Your Project
1. Rename the file to: `firebase-service-account.json`
2. Put it in the **root folder** (same level as `package.json`)

### Step 3: Restart Dev Server
```bash
# Stop the current server (Ctrl+C)
npm run dev
```

### Step 4: Test Login
✅ You should now see: `✅ Firebase Admin initialized...` in console
✅ Login should work without 500 errors

---

## ⚠️ Important
- Don't commit `firebase-service-account.json` to Git (already in .gitignore)
- For production, use environment variables instead (see `FIREBASE_SETUP_GUIDE.md`)

---

## Still Need Help?
See `ERROR_FIXES.md` for detailed explanation of all fixes applied.

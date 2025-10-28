# Firebase Service Account Setup Guide

## ⚠️ CRITICAL: You need to configure Firebase Admin SDK

The login/registration is failing because the **Firebase Admin SDK is not configured**. You have two options:

---

## Option 1: Download Service Account JSON (Recommended for Development)

### Step 1: Go to Firebase Console
1. Visit [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **studio-1170100857-8c034**

### Step 2: Generate Service Account Key
1. Click the gear icon ⚙️ (Settings) → **Project settings**
2. Go to the **Service accounts** tab
3. Click **Generate new private key**
4. Click **Generate key** in the confirmation dialog
5. A JSON file will download automatically

### Step 3: Add to Your Project
1. Rename the downloaded file to: `firebase-service-account.json`
2. Move it to the **root directory** of your project:
   ```
   Firebase-BUS-KEC-main/
   ├── firebase-service-account.json  ← Place here
   ├── package.json
   ├── src/
   └── ...
   ```

### Step 4: Add to .gitignore
Make sure the file is in `.gitignore` to avoid committing secrets:
```
firebase-service-account.json
```

---

## Option 2: Use Environment Variables (Recommended for Production)

Instead of using a file, you can set environment variables in your `.env.local`:

1. Open the downloaded service account JSON file
2. Add these to your `.env.local` file:

```env
FIREBASE_CLIENT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour-Private-Key-Here\n-----END PRIVATE KEY-----\n"
```

**Important:** 
- Keep the quotes around `FIREBASE_PRIVATE_KEY`
- The `\n` characters should be literal `\n` (not actual newlines)

---

## ✅ Verification

After setup, restart your dev server:

```bash
npm run dev
```

You should see in the console:
```
✅ Firebase Admin initialized with service account file
```
or
```
✅ Firebase Admin initialized with environment variables
```

---

## 🔒 Security Best Practices

1. **Never commit** `firebase-service-account.json` to Git
2. **Never commit** `.env.local` to Git  
3. For production (Vercel/Netlify/etc.), use environment variables via their dashboard
4. Rotate your service account keys periodically

---

## 🐛 Troubleshooting

### Still getting 500 error?
- Check the server console for detailed error messages
- Verify the service account has the correct permissions
- Ensure you're using the correct Firebase project

### Can't find service accounts tab?
- You may need to be an owner/editor of the Firebase project
- Make sure you're looking at the correct project

---

## 📝 Current Project Details

- **Project ID:** `studio-1170100857-8c034`
- **Auth Domain:** `studio-1170100857-8c034.firebaseapp.com`


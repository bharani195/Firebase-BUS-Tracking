# 🏗️ Authentication Architecture Diagram

## Current System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE (Browser)                         │
│                                                                          │
│  ┌────────────────┐                              ┌────────────────┐    │
│  │ Login Form     │                              │ Register Form  │    │
│  │                │                              │                │    │
│  │ • Email/Pass   │                              │ • Name         │    │
│  │ • Google Btn   │                              │ • Email/Pass   │    │
│  └───────┬────────┘                              │ • Role         │    │
│          │                                       │ • Google Btn   │    │
│          │                                       └───────┬────────┘    │
│          │                                               │             │
└──────────┼───────────────────────────────────────────────┼─────────────┘
           │                                               │
           │                                               │
           ▼                                               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    FIREBASE AUTHENTICATION (Auth Layer)                  │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │  • signInWithEmailAndPassword()                                  │  │
│  │  • createUserWithEmailAndPassword()                              │  │
│  │  • signInWithPopup(GoogleAuthProvider)                           │  │
│  │  • getIdToken()                                                  │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                          │
│  Returns: { user: { uid, email, displayName, photoURL }, idToken }      │
└──────────────────────────────────────┬───────────────────────────────────┘
                                       │
                                       │ idToken (Bearer Token)
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         API LAYER (Next.js)                              │
│                                                                          │
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────┐ │
│  │ POST /api/login     │  │ POST /api/users/    │  │ POST /api/users/│ │
│  │                     │  │      create         │  │      upsert     │ │
│  │ • Verify idToken   │  │                     │  │                 │ │
│  │ • Create session   │  │ • Verify idToken   │  │ • Verify token │ │
│  │   cookie           │  │ • Save to MongoDB  │  │ • Upsert user  │ │
│  └─────────────────────┘  └─────────────────────┘  └─────────────────┘ │
│                                       │                     │            │
└───────────────────────────────────────┼─────────────────────┼────────────┘
                                        │                     │
                                        ▼                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      SERVICE LAYER (TypeScript)                          │
│                                                                          │
│  src/lib/services/user.service.ts                                       │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │  • createUser(userData)       → MongoDB Insert                   │  │
│  │  • getUserByUid(uid)          → MongoDB Find                     │  │
│  │  • getUserByEmail(email)      → MongoDB Find                     │  │
│  │  • updateUser(uid, updates)   → MongoDB Update                   │  │
│  │  • upsertUser(userData)       → MongoDB Upsert                   │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                       │                                  │
└───────────────────────────────────────┼──────────────────────────────────┘
                                        │
                                        ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    MONGODB ATLAS (Database Layer)                        │
│                                                                          │
│  Connection: mongodb+srv://bharanidharanb24mca_db_user:***@cluster1     │
│                                                                          │
│  Database: bus_kec_db                                                   │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │  Collection: users                                               │  │
│  │  ┌────────────────────────────────────────────────────────────┐ │  │
│  │  │  Document: {                                               │ │  │
│  │  │    _id: ObjectId,                                          │ │  │
│  │  │    uid: "firebase_uid_123",                                │ │  │
│  │  │    name: "John Doe",                                       │ │  │
│  │  │    email: "john@example.com",                              │ │  │
│  │  │    role: "student",                                        │ │  │
│  │  │    photoUrl: "https://...",                                │ │  │
│  │  │    createdAt: ISODate,                                     │ │  │
│  │  │    updatedAt: ISODate                                      │ │  │
│  │  │  }                                                         │ │  │
│  │  └────────────────────────────────────────────────────────────┘ │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Registration Flow (Email/Password)

```
User                 Auth Form            Firebase Auth        API Route         MongoDB
  │                     │                      │                   │                │
  │ Fill Form          │                      │                   │                │
  │─────────────────>  │                      │                   │                │
  │                    │                      │                   │                │
  │                    │ createUser()         │                   │                │
  │                    │─────────────────────>│                   │                │
  │                    │                      │                   │                │
  │                    │ { user, uid }        │                   │                │
  │                    │<─────────────────────│                   │                │
  │                    │                      │                   │                │
  │                    │ POST /api/users/create (with idToken)    │                │
  │                    │──────────────────────────────────────────>│                │
  │                    │                      │                   │                │
  │                    │                      │                   │ insertOne()    │
  │                    │                      │                   │───────────────>│
  │                    │                      │                   │                │
  │                    │                      │                   │ { insertedId } │
  │                    │                      │                   │<───────────────│
  │                    │                      │                   │                │
  │                    │ { success: true }    │                   │                │
  │                    │<──────────────────────────────────────────│                │
  │                    │                      │                   │                │
  │                    │ POST /api/login (with idToken)           │                │
  │                    │──────────────────────────────────────────>│                │
  │                    │                      │                   │                │
  │                    │ Set session cookie   │                   │                │
  │                    │<──────────────────────────────────────────│                │
  │                    │                      │                   │                │
  │ Redirect /dashboard│                      │                   │                │
  │<───────────────────│                      │                   │                │
```

---

## 🔑 Login Flow (Email/Password)

```
User                 Auth Form            Firebase Auth        API Route         MongoDB
  │                     │                      │                   │                │
  │ Enter Credentials  │                      │                   │                │
  │─────────────────>  │                      │                   │                │
  │                    │                      │                   │                │
  │                    │ signIn()             │                   │                │
  │                    │─────────────────────>│                   │                │
  │                    │                      │                   │                │
  │                    │ { user, idToken }    │                   │                │
  │                    │<─────────────────────│                   │                │
  │                    │                      │                   │                │
  │                    │ POST /api/login (with idToken)           │                │
  │                    │──────────────────────────────────────────>│                │
  │                    │                      │                   │                │
  │                    │ Set session cookie   │                   │                │
  │                    │<──────────────────────────────────────────│                │
  │                    │                      │                   │                │
  │ Redirect /dashboard│                      │                   │                │
  │<───────────────────│                      │                   │                │
  │                    │                      │                   │                │
  │ Visit /dashboard   │                      │                   │                │
  │─────────────────────────────────────────────────────────────────────────────> │
  │                    │                      │                   │                │
  │                    │  getCurrentUser()    │                   │                │
  │                    │  (verifies session)  │                   │                │
  │                    │  ────────────────────────────────────────>│                │
  │                    │                      │                   │                │
  │                    │                      │                   │ findOne({uid}) │
  │                    │                      │                   │───────────────>│
  │                    │                      │                   │                │
  │                    │                      │                   │ { user data }  │
  │                    │                      │                   │<───────────────│
  │                    │                      │                   │                │
  │                    │  User object         │                   │                │
  │<───────────────────────────────────────────────────────────────│                │
```

---

## 🔵 Google Sign-In Flow

```
User                 Auth Form            Google OAuth        API Routes        MongoDB
  │                     │                      │                   │                │
  │ Click Google Btn   │                      │                   │                │
  │─────────────────>  │                      │                   │                │
  │                    │                      │                   │                │
  │                    │ signInWithPopup()    │                   │                │
  │                    │─────────────────────>│                   │                │
  │                    │                      │                   │                │
  │ Google Login UI    │                      │                   │                │
  │<───────────────────────────────────────── │                   │                │
  │                    │                      │                   │                │
  │ Authenticate       │                      │                   │                │
  │─────────────────────────────────────────> │                   │                │
  │                    │                      │                   │                │
  │                    │ { user, idToken }    │                   │                │
  │                    │<─────────────────────│                   │                │
  │                    │                      │                   │                │
  │                    │ POST /api/users/upsert (with idToken)    │                │
  │                    │──────────────────────────────────────────>│                │
  │                    │                      │                   │                │
  │                    │                      │                   │ findOne()      │
  │                    │                      │                   │───────────────>│
  │                    │                      │                   │                │
  │                    │                      │                   │ exists?        │
  │                    │                      │                   │<───────────────│
  │                    │                      │                   │                │
  │                    │                      │                   │ updateOne()    │
  │                    │                      │                   │ or insertOne() │
  │                    │                      │                   │───────────────>│
  │                    │                      │                   │                │
  │                    │                      │                   │ { user }       │
  │                    │                      │                   │<───────────────│
  │                    │                      │                   │                │
  │                    │ { success, isNewUser }│                  │                │
  │                    │<──────────────────────────────────────────│                │
  │                    │                      │                   │                │
  │                    │ POST /api/login (with idToken)           │                │
  │                    │──────────────────────────────────────────>│                │
  │                    │                      │                   │                │
  │                    │ Set session cookie   │                   │                │
  │                    │<──────────────────────────────────────────│                │
  │                    │                      │                   │                │
  │ Redirect /dashboard│                      │                   │                │
  │<───────────────────│                      │                   │                │
```

---

## 🗄️ Data Storage Comparison

### ❌ OLD ARCHITECTURE (Firestore)

```
Firebase Auth ──────┐
                    │
                    ├──> Firestore ──> users collection
                    │    (REMOVED)      (DELETED)
                    │
                    └──> Session Cookies
```

### ✅ NEW ARCHITECTURE (MongoDB)

```
Firebase Auth ──────┐
                    │
                    ├──> MongoDB ──> bus_kec_db ──> users collection
                    │    (ACTIVE)     (ACTIVE)       (ACTIVE)
                    │
                    └──> Session Cookies
                         (Firebase Admin SDK)
```

---

## 📊 Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React + Next.js 15 | UI Components & Forms |
| **Auth (Client)** | Firebase Auth | User authentication |
| **Auth (Server)** | Firebase Admin SDK | Session management |
| **Database** | MongoDB Atlas | User data storage |
| **API** | Next.js API Routes | Backend endpoints |
| **Validation** | Zod + React Hook Form | Form validation |
| **HTTP** | Fetch API | API requests |

---

## 🔒 Security Flow

```
┌─────────────────────────────────────────────────────────────┐
│  1. User authenticates with Firebase                        │
│     ↓                                                        │
│  2. Firebase returns idToken (JWT)                          │
│     ↓                                                        │
│  3. Client sends idToken to API route                       │
│     ↓                                                        │
│  4. API verifies idToken with Firebase Admin SDK            │
│     ↓                                                        │
│  5. If valid, API performs MongoDB operation                │
│     ↓                                                        │
│  6. API creates session cookie (HTTP-only, secure)          │
│     ↓                                                        │
│  7. Subsequent requests use session cookie                  │
│     ↓                                                        │
│  8. getCurrentUser() verifies session & fetches from MongoDB│
└─────────────────────────────────────────────────────────────┘
```

---

## ✅ Key Benefits

1. **No Firestore Rules** - Eliminated permission errors
2. **MongoDB Flexibility** - Easy to query and aggregate
3. **Clean Separation** - Auth layer vs Data layer
4. **Secure API** - All MongoDB operations behind authenticated endpoints
5. **Session Persistence** - 5-day session cookies
6. **Type Safety** - TypeScript interfaces for all data

---

**Last Updated:** October 27, 2025  
**Architecture Status:** ✅ PRODUCTION READY


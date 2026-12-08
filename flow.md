# RentConnect — Application Architecture & Workflow Documentation

## 1. Application Overview

**RentConnect** is a client-side React single-page application (SPA) built with Vite 6 and backed by Firebase (Authentication, Cloud Firestore, Cloud Storage, and Firebase Hosting). The platform enables direct owner-to-seeker workflows for renting and buying properties across five normalized categories (`Commercial Shop`, `Room`, `PG / Hostel`, `Flat / Apartment`, and `Independent House`), with built-in fallback support for offline/local demonstration using baseline records in `src/data/mockProperties.js`.

---

## 2. Technology Architecture

| Layer | Technology / Module | Responsibility |
|---|---|---|
| **UI Runtime** | React `18.3.1`, React Router DOM `6.28.0` | Component tree, lazy-loaded route bundles (`React.lazy` + `Suspense`), URL search param filter state |
| **Build & Bundling** | Vite `6.0.1` (`vite.config.js`) | ES module bundling, code-splitting into React, Firebase (`core`, `auth`, `firestore`, `storage`), and `i18n` chunks |
| **Backend Platform** | Firebase SDK `13.3.0` (`src/services/firebase.js`) | Email/Password Auth, Firestore NoSQL database, Firebase Storage media buckets, SPA Hosting |
| **State Contexts** | `ThemeContext`, `LanguageContext`, `AuthContext` | Manual Light/Dark mode, 11-language translation & RTL direction, session & profile synchronization |
| **Data & Validation** | `src/utils/propertyNormalizer.js`, `src/constants/propertyConstants.js`, Service Layer (`src/services/*.js`) | Unified schema v1/v2 normalization, Indian currency formatting (`₹`), slot/date verification, security payload builders |
| **Security Policies** | `firestore.rules`, `storage.rules`, `firestore.indexes.json` | Field allowlists, immutable `ownerId`/`createdAt`, self-booking bans, storage size/MIME checks |
| **Environment Config** | `.env.local` (git-ignored), `.env.example` | Supplies `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` |

---

## 3. Application Initialization

Initialization executes in three deterministic stages to prevent FOUC (Flash of Unstyled Content), direction flicker, or missing environment crashes:

1. **Pre-React HTML Bootstrap (`index.html`):** Inline `<script>` reads `localStorage.getItem('rentconnect_theme')` (defaults strictly to `'light'`) and `localStorage.getItem('rentconnect_language')` (defaults strictly to `'en'`), immediately setting `data-theme`, `style.colorScheme`, `lang`, and `dir` (`'rtl'` for `'ur'`, `'ltr'` otherwise) on `<html>`.
2. **Firebase Initialization (`src/services/firebase.js`):** Checks `VITE_FIREBASE_API_KEY` and `VITE_FIREBASE_PROJECT_ID`. If valid, reuses or initializes a single Firebase app, Firestore, Auth, and optional Storage (`isStorageConfigured`). If absent or placeholder values exist, sets `isFirebaseConfigured = false` so public property flows degrade cleanly to `mockProperties`.
3. **React Provider Tree (`src/main.jsx` → `src/App.jsx`):** Wraps `<Router>` inside nested `ThemeProvider` → `LanguageProvider` → `AuthProvider`, rendering persistent `Navbar`, `<Suspense fallback={<RouteLoader />}>`, `<Routes>`, and `Footer`.

### Overall Application Flowchart

```mermaid
flowchart TD
    Start["Browser Loads index.html"] --> Boot["Inline Script Reads rentconnect_theme & rentconnect_language"]
    Boot --> RenderRoot["React Mounts App.jsx: ThemeProvider -> LanguageProvider -> AuthProvider"]
    RenderRoot --> AuthSub["AuthContext Subscribes to Firebase Auth"]
    RenderRoot --> RouteCheck{"Requested Route"}

    RouteCheck -->|"/ (Public)"| Home["HomePage"]
    RouteCheck -->|"/properties (Public)"| Props["PropertiesPage"]
    RouteCheck -->|"/property/:id (Public)"| Details["PropertyDetailsPage"]
    RouteCheck -->|"/login, /signup, /reset-password"| AuthPages["Auth Pages"]
    RouteCheck -->|"/profile, /dashboard, /favorites, /my-visits"| Guard{"ProtectedRoute: Authenticated?"}
    RouteCheck -->|"* (Unknown Path)"| NotFound["NotFoundPage"]

    Guard -->|"authLoading = true"| Spinner["Verifying Session Spinner"]
    Guard -->|"user = null"| RedirectLogin["Redirect to /login With state.from"]
    Guard -->|"user Present"| ProtectedPage["Render Profile / Dashboard / Form / Favorites / Visits"]
    AuthPages -->|"Login or Signup Success"| RestoreRoute["Navigate to state.from or /"]
```

---

## 4. Routing Structure (`src/App.jsx`)

| Path | Component | Access | Notes |
|---|---|---|---|
| `/` | `HomePage` | Public | Loaded eagerly for fast initial paint |
| `/properties` | `PropertiesPage` | Public (Lazy) | Syncs filters bidirectionally with URL query params |
| `/property/:id` | `PropertyDetailsPage` | Public (Lazy) | Loads single property + opens `BookVisitModal` |
| `/login` | `LoginPage` | Public (Lazy) | Preserves `location.state.from` post-login target |
| `/signup` | `SignupPage` | Public (Lazy) | Creates Auth account + `users/{uid}` Firestore doc |
| `/reset-password` | `ResetPasswordPage` | Public (Lazy) | Triggers Firebase `sendPasswordResetEmail` |
| `/profile` | `ProfilePage` | Protected (Lazy) | Edit name, phone, primary role, profile avatar |
| `/dashboard` | `DashboardPage` | Protected (Lazy) | Owner metrics, listings, incoming visit requests, seeker shortcut |
| `/dashboard/add` | `PropertyFormPage` | Protected (Lazy) | Create new schema v2 listing |
| `/dashboard/edit/:id` | `PropertyFormPage` | Protected (Lazy) | Edit owned v2 listing (`ownerId === user.uid`) |
| `/favorites` | `FavoritesPage` | Protected (Lazy) | Saved listings from `users/{uid}/favorites` |
| `/my-visits` | `MyVisitsPage` | Protected (Lazy) | Sent visit requests (`Upcoming/Active` vs `Past/Closed`) |
| `*` | `NotFoundPage` | Public (Lazy) | Catch-all 404 recovery page |

---

## 5. Authentication Flow (`src/context/AuthContext.jsx`, `src/services/authService.js`)

On mount, `AuthContext` registers `subscribeToAuthChanges(onAuthStateChanged)`. Whenever a Firebase user emits:
1. Updates `user` state (`null` when signed out).
2. Calls `getUserProfile(firebaseUser.uid)` to fetch `users/{uid}` from Firestore.
3. If the profile fetch throws or the document is missing in context fallback, constructs an in-memory minimal profile fallback while setting `authLoading = false`.

### Authentication & Profile Synchronization Flowchart

```mermaid
flowchart TD
    Init["AuthContext Mounts"] --> CheckCfg{"isFirebaseConfigured?"}
    CheckCfg -->|"No"| Guest["Set user=null, authLoading=false"]
    CheckCfg -->|"Yes"| Listen["onAuthStateChanged Listener"]

    Listen -->|"null"| Clear["Set user=null, profile=null, authLoading=false"]
    Listen -->|"Firebase User"| LoadProf["getUserProfile(uid) -> Firestore users/{uid}"]

    LoadProf -->|"Doc Exists"| SaveState["Set user + profile State"]
    LoadProf -->|"Doc Missing"| BackfillOrFallback["Backfill on Login or In-Memory Fallback"]
    BackfillOrFallback --> SaveState
    SaveState --> Ready["authLoading=false"]

    Ready --> Actions{"User Action"}
    Actions -->|"Update Profile"| UpdateDoc["updateUserProfile(uid, updates) -> users/{uid}"]
    Actions -->|"Forgot Password"| ResetEmail["sendPasswordResetEmail(email)"]
    Actions -->|"Logout"| SignOut["signOut(auth) -> Clear State -> Navigate /"]
```

---

## 6. Signup Flow (`src/pages/SignupPage.jsx`)

1. Client validates `fullName` (`>= 2` chars), `email` (`@`), optional `phoneNumber` (`isValidPhoneNumber`: 10–25 chars, `>= 10` digits), `password` (`>= 6` chars), and `password === confirmPassword`.
2. User chooses onboarding role (`renter`, `buyer`, or `owner`).
3. `signupWithEmail` calls Firebase Auth `createUserWithEmailAndPassword`, updates `displayName`, and writes `users/{uid}` with `uid`, `fullName`, normalized lowercase `email`, `phoneNumber`, `role`, empty `profileImage`/`profileImagePath`, and `serverTimestamp()` timestamps.
4. Redirects to `location.state?.from || '/'`.

---

## 7. Login Flow (`src/pages/LoginPage.jsx`)

1. Validates non-empty email and password locally.
2. `loginWithEmail` executes `signInWithEmailAndPassword` with trimmed lowercase email.
3. Reads `users/{uid}`; if an existing Auth user lacks a Firestore profile document, backfills `users/{uid}` safely with `role: 'renter'`.
4. Maps Firebase error codes via `localizeAuthError(err, t)` across all 11 languages.

---

## 8. User Roles & Permissions

- **Selectable Roles (`USER_ROLES`):** `'renter'`, `'buyer'`, `'owner'`.
- **Role Scope:** Roles customize onboarding labels and show a seeker guidance banner (`seeker-quick-banner`) on `/dashboard` when non-owners have 0 listings.
- **Authorization Model:** Enforcement happens by **Firebase UID ownership** in `firestore.rules` and `storage.rules` rather than restricting routes by role string—meaning any authenticated user can browse, favorite, book visits on *other* owners' listings, or publish properties under their own `ownerId === request.auth.uid`.
- **Legacy v1 Showcase Records:** Six baseline documents (`pg-adajan-01`, `room-citylight-03`, `room-vesu-02`, `shop-adajan-01`, `shop-citylight-03`, `shop-vesu-02`) lack `ownerId` and `schemaVersion`. They are publicly readable, cannot be edited or deleted from clients (`resource.data.ownerId is string` guard), and store `ownerId: null` / `isLegacyProperty: true` when users book visits on them.

---

## 9. Renter Journey

```mermaid
flowchart LR
    R1["Open Home (/)"] --> R2["Select 'For Rent' Intent"]
    R2 --> R3["Search Locality/Pincode or Pick Room / PG / Shop"]
    R3 --> R4["PropertiesPage Filtered Results"]
    R4 --> R5["Open PropertyDetailsPage (/property/:id)"]
    R5 --> R6{"Want to Save?"}
    R6 -->|"Yes"| R7["Toggle Favorite -> users/{uid}/favorites/{id}"]
    R5 --> R8{"Ready to Visit?"}
    R8 -->|"Yes"| R9["BookVisitModal -> visitRequests/{id}"]
    R9 --> R10["Track or Cancel Pending Visit in /my-visits"]
```

---

## 10. Buyer Journey

1. Selects **For Sale (Buy)** (`#home-intent-sale`) on `HomePage` or clicks **Buy Property** in `Footer` (`/properties?transactionType=sale`).
2. `PG / Hostel` disables/flags itself as rental-only automatically when Sale intent is active.
3. Uses Sale budget presets (`Under ₹30L`, `₹30L–₹60L`, `Above ₹60L`) in `PropertiesPage`.
4. Inspects `Asking Sale Price` (omits `/month` and rental deposit) on `PropertyDetailsPage`, reveals direct phone if owner opted in, or submits a purchase inspection visit via `BookVisitModal`.

---

## 11. Owner Journey

```mermaid
flowchart TD
    O1["Sign In -> Open /dashboard"] --> O2["Load getOwnerProperties(uid) & getOwnerVisitRequests(uid)"]
    O2 --> O3{"Owner Action"}
    O3 -->|"Publish Listing"| O4["/dashboard/add -> 6-Section Editor"]
    O4 --> O5["Upload Photos (Storage) + Validate Payload -> Firestore properties/{id}"]
    O3 -->|"Edit Existing"| O6["/dashboard/edit/:id (Verified ownerId == uid)"]
    O3 -->|"Availability Toggle"| O7["togglePropertyAvailability -> 'available' / 'unavailable'"]
    O3 -->|"Delete Listing"| O8["Confirm Modal -> deleteProperty(id, uid)"]
    O3 -->|"Manage Visit Requests"| O9["Pending: Accept or Decline -> Accepted: Mark Completed"]
```

---

## 12. Rent / Buy Selection

- Defined in `TRANSACTION_TYPES` (`'rent' | 'sale'`).
- Normalized via `normalizeProperty`: `PG / Hostel` (`RENTAL_ONLY_CATEGORIES`) always forces `transactionType = 'rent'`.
- Switching between `rent` and `sale` on `PropertiesPage` clears min/max price bounds so rental ranges (`₹10k`) do not hide sale budgets (`₹30L+`), and automatically switches active category back to `'All'` if `PG / Hostel` was selected before choosing Sale.

---

## 13. Property Search Flow

1. Submitting `#location-search` on `HomePage` navigates to `/properties?transactionType=<intent>&location=<query>`.
2. `PropertiesPage` derives active criteria directly from URL `searchParams`: `transactionType`, `category`, `location`, `minPrice` (accepting legacy `minRent`), `maxPrice` (accepting legacy `maxRent`), and `availability`.
3. `normalizeLocation` indexes `city`, `locality`, `fullAddress`, `pincode`, and `displayText` into lowercase `searchText`. Filtering matches substring queries against `[searchText, title, category, suitableFor, amenities]`.

---

## 14. Search Filters & Sorting

- **Implemented Client Filters (`PropertiesPage.jsx`):**
  - Transaction filter (`All`, `rent`, `sale`)
  - Availability filter (`All`, `available`)
  - Category filter (`All` + 5 canonical `ALL_CATEGORIES`; legacy `'Residential Room / PG'` queries match both `Room` and `PG / Hostel`)
  - Location text filter + Min/Max INR bounds (`min > max` and negative inputs trigger `.filter-error-banner` without throwing)
  - Quick budget presets and dismissible `.active-filter-strip` chips
- **Sorting Behavior (Implemented vs. Planned):**
  - **Implemented:** `propertyService.js` (`getProperties` and `getOwnerProperties`) and `visitService.js` (`sortByNewest`) sort records newest-first by `createdAt` descending.
  - **Planned / Not Implemented:** There is currently **no user-facing sort selector** (e.g., Price Low-to-High, Price High-to-Low, Area sq.ft) in `PropertiesPage.jsx`.

---

## 15. Property Details Navigation

Clicking any `PropertyCard` image, title, or **View Details** navigates to `/property/:id`. `PropertyDetailsPage` calls `getPropertyById(id)`, which queries Firestore `properties/{id}` first and falls back to `mockProperties` if unconfigured or missing. If neither exists, renders the centered "Listing not found" empty panel; otherwise renders `normalizeProperty(data)`.

---

## 16. Contact Owner Flow

RentConnect protects owner phone numbers by default (`showDirectPhone = false` on new v2 listings; legacy v1 listings preserve `owner.phone` compatibility):

- **On Listing Cards (`OwnerContactModal.jsx`):** Clicking **Contact** opens a modal showing property summary + owner name. If `showDirectPhone && directPhone`, shows phone number, `tel:` call CTA, and `mailto:` (legacy email if present). Otherwise displays a privacy notice with direct navigation to `/property/:id` to book a visit.
- **On Property Details (`ContactOwnerSection.jsx`):** Inside the sticky sidebar rail, when `showDirectPhone && directPhone` is true, renders the formatted phone number, a **Copy** clipboard button (`Copied` state resets after `2200ms`), and `#call-owner-action` (`tel:` link). When private, shows a lock notice stating inquiries route through verified visit requests.

---

## 17. Favorites Flow (`src/services/favoriteService.js`, `src/pages/FavoritesPage.jsx`)

- Favorites are persisted privately under Firestore subcollection `users/{uid}/favorites/{propertyId}` containing `{ propertyId, savedAt: serverTimestamp() }`.
- Unauthenticated clicks on card `#fav-btn-<id>` or details `#details-favorite-btn` navigate to `/login`.
- Authenticated clicks call `toggleFavorite(uid, propertyId, isCurrentlyFavorite)`, updating local `Set` state on `HomePage`, `PropertiesPage`, and `PropertyDetailsPage`, while `FavoritesPage` filters all loaded properties against `getUserFavoriteIds(uid)`.

---

## 18. Visit Booking Flow (`src/components/BookVisitModal.jsx`, `src/services/visitService.js`)

```mermaid
flowchart TD
    B1["Click Book a Visit"] --> B2{"Signed In?"}
    B2 -->|"No"| B3["Show Auth Gate -> Log In / Sign Up Saves Draft to localStorage"]
    B2 -->|"Yes"| B4{"user.uid == property.ownerId?"}
    B4 -->|"Yes"| B5["Show Own-Property Guard + Edit Listing Link"]
    B4 -->|"No"| B6["Render Visit Form & Hydrate Draft if Present"]
    B6 --> B7["Submit -> validateVisitRequestInput & computeVisitAtTimestamp"]
    B7 -->|"Invalid"| B8["Display Inline Error Alert"]
    B7 -->|"Valid"| B9["createVisitRequest -> Firestore visitRequests/{id}"]
    B9 -->|"Rejected by Rules/Network"| B8
    B9 -->|"Resolved"| B10["clearVisitDraft -> Show #visit-confirmation-screen"]
```

- **Local Calendar & Slot Integrity:** `getLocalDateString()` formats `YYYY-MM-DD` in local time rather than UTC to avoid late-evening date shifts. `computeVisitAtTimestamp(visitDate, visitTime)` combines the local date and slot start time into a `Timestamp` and disables today's already-elapsed time slots via `isVisitSlotInPast`.
- **Server-Side Verification (`firestore.rules`):** `createVisitRequest` verifies `data.visitAt >= request.time`, target property exists and is not `'unavailable'`, `data.ownerId` matches the real property doc (or `null` with `isLegacyProperty == true`), and `prop.ownerId != request.auth.uid`.

---

## 19. Visit Cancellation & Status Transition Flow

`updateVisitRequestStatus({ requestId, nextStatus, actorUid })` enforces a strict state machine in both `visitService.js` (`canTransitionVisitStatus`) and `firestore.rules` (`isValidVisitStatusTransition`):

```mermaid
stateDiagram-v2
    [*] --> pending: "Requester Creates Visit"
    pending --> accepted: "Owner Accepts"
    pending --> declined: "Owner Declines"
    pending --> cancelled: "Requester Cancels (MyVisitsPage)"
    accepted --> completed: "Owner Marks Completed"
    declined --> [*]
    cancelled --> [*]
    completed --> [*]
```

Only `status` and `updatedAt` may change; all requester, property, date, and owner fields are immutable after creation.

---

## 20. Owner Property Creation Flow (`src/pages/PropertyFormPage.jsx`)

```mermaid
flowchart TD
    F1["Fill Form + Select <= 8 Local Images / HTTPS URLs"] --> F2["Client Validation (Title >= 5, Price > 0, City/Locality >= 2, Desc >= 20)"]
    F2 -->|"Invalid"| F3["Show Form Error Banner"]
    F2 -->|"Valid"| F4{"pendingFiles.length > 0?"}
    F4 -->|"Yes"| F5["uploadImagesWithRollback -> propertyImages/{uid}/{propertyKey}/..."]
    F5 -->|"Upload Error"| F6["Roll Back Newly Uploaded Files Only -> Show Localized Error"]
    F4 -->|"No"| F7["Filter imagePaths + buildPropertyPayload"]
    F5 -->|"Success"| F7
    F7 --> F8["createProperty -> Firestore addDoc(properties)"]
    F8 -->|"Firestore Write Error"| F6
    F8 -->|"Success"| F9["Navigate to /property/{created.id}"]
```

---

## 21. Owner Property Editing Flow (`PropertyFormPage.jsx` at `/dashboard/edit/:id`)

1. Calls `getPropertyById(editId)` and confirms `existing.ownerId === user.uid` before hydrating form state and matching saved URLs to `imagePaths`.
2. Any saved Storage image removed by the owner is queued in `removedSavedPaths`—Storage deletion is deferred until `updateProperty(...)` succeeds so an aborted save never destroys live photos.
3. Any newly uploaded files are rolled back cleanly if validation or `updateDoc` fails.

---

## 22. Property Deletion Flow (`DashboardPage.jsx`)

Clicking **Delete** on `#owner-card-<id>` opens a confirmation dialog (`Escape`-dismissible). Confirming calls `deleteProperty(id, user.uid)`, which verifies `existing.ownerId === authenticatedUid` before calling `deleteDoc` (also enforced by `firestore.rules`). Removes the item from local dashboard state upon success.

*(Note: While Firestore document deletion succeeds cleanly, previously uploaded Storage images for a deleted property are not automatically purged during `deleteProperty` unless removed individually during Edit.)*

---

## 23. Availability Management (`DashboardPage.jsx`, `PropertyDetailsPage.jsx`)

Owners toggle any owned v2 listing between `'available'` and `'unavailable'` via `togglePropertyAvailability(id, nextStatus, uid)`. Properties marked `'unavailable'` display an **Unavailable** badge on cards/details and disable the `#book-visit-btn-sidebar` / `#book-visit-btn-mobile` buttons; `firestore.rules` also rejects visit creation targeting unavailable properties.

---

## 24. Firebase Authentication Flow

`authService.js` wraps Firebase Auth operations (`createUserWithEmailAndPassword`, `signInWithEmailAndPassword`, `signOut`, `sendPasswordResetEmail`, `updateProfile`, `onAuthStateChanged`) and translates Firebase error codes (`auth/email-already-in-use`, `auth/invalid-email`, `auth/weak-password`, `auth/invalid-credential`, `auth/too-many-requests`, `auth/network-request-failed`, `auth/operation-not-allowed`) into localized UI feedback via `localizeAuthError(err, t)`.

---

## 25. Firestore Read & Write Operations

| Collection Path | Read Access | Write Access | Composite Indexes (`firestore.indexes.json`) |
|---|---|---|---|
| `properties/{propertyId}` | Public (`true`) for marketplace & 6 legacy showcase docs | Create/Update/Delete restricted to `ownerId == request.auth.uid`, schema allowlist, HTTPS URL & Storage path checks, `serverTimestamp()` | 1. `ownerId ASC, createdAt DESC`<br>2. `transactionType ASC, category ASC, price ASC`<br>3. `availability ASC, transactionType ASC, price ASC` |
| `users/{uid}` | Self only (`request.auth.uid == uid`) | Self create/update with allowlist, immutable `uid`/`email`/`createdAt`, `delete: false` | Single-doc key lookup |
| `users/{uid}/favorites/{propertyId}` | Self only | Self create/update/delete; `propertyId == pathParam` | Collection scan under `users/{uid}` |
| `visitRequests/{requestId}` | Only requester (`requesterUid`) or listing owner (`ownerId`) | Create requires valid target available property + non-owner; Update strictly transitions `status`/`updatedAt`; `delete: false` | 4. `requesterUid ASC, createdAt DESC`<br>5. `ownerId ASC, createdAt DESC`<br>6. `ownerId ASC, status ASC, createdAt DESC` |

### Firebase Data Interaction Flow

```mermaid
flowchart LR
    UI["React Pages & Components"] --> Norm["propertyNormalizer & Services"]
    Norm -->|"Live Configured"| FS["Cloud Firestore"]
    Norm -->|"Unconfigured / Empty / Network Fallback"| Mock["src/data/mockProperties.js"]
    UI --> AuthSvc["authService.js"] --> FBAuth["Firebase Auth"]
    UI --> StorSvc["storageService.js"] --> FBStor["Firebase Storage"]
    FS --> Rules["firestore.rules & indexes"]
    FBStor --> SRules["storage.rules"]
```

---

## 26. Firebase Storage Upload & Retrieval (`src/services/storageService.js`, `storage.rules`)

- **Property Photos:** Uploaded via `uploadBytesResumable` with progress callback to `propertyImages/{uid}/{propertyKey}/{timestamp}_{sanitizedFilename}`. Enforces extensions `.jpg`/`.jpeg`/`.png`/`.webp`, MIME `image/(jpeg|png|webp)`, and `5 MB` cap (`MAX_IMAGE_SIZE_BYTES`). Publicly readable (`allow read: if true`) to serve marketplace photos via Firebase Download URLs.
- **Profile Photos:** Uploaded to `profileImages/{uid}/{timestamp}_{sanitizedFilename}` enforcing `2 MB` cap (`MAX_PROFILE_IMAGE_BYTES`). Read/write/delete restricted strictly to `request.auth.uid == uid`.
- **Rollback & Deletion Guards:** `uploadImagesWithRollback` deletes only newly created Storage objects from a failed batch via `deletePropertyImageByPath(path, uid)`, which rejects any path outside `propertyImages/{uid}/` or `profileImages/{uid}/`.

---

## 27. Google Maps Integration Flow

- **Implementation Status:** **Not implemented (Planned).**
- No map SDK, geocoding request, latitude/longitude schema field, or interactive map widget exists in the codebase. Currently, address and pincode data flow as text attributes (`location.city`, `location.locality`, `location.fullAddress`, `location.pincode`) inside Firestore documents and URL query params (`?location=...`).

---

## 28. Language Switching Flow (`src/context/LanguageContext.jsx`, `src/utils/languageUtils.js`)

1. Changing `#language-selector` calls `setLanguage(code)` which normalizes against `SUPPORTED_LANGUAGE_CODES` (`en, hi, bn, te, mr, ta, gu, kn, ml, pa, ur`), writes `rentconnect_language` to `localStorage`, and updates React state.
2. Vite splits dictionaries cleanly into `i18n-core` (`en`, context, utils), `i18n-pack-a` (`hi, bn, te, mr, ta`), and `i18n-pack-b` (`gu, kn, ml, pa, ur`).
3. `applyLanguageToDocument` updates `<html lang="...">`, `<html dir="rtl|ltr">`, and localized `<title>`.
4. Domain helpers (`getCategoryLabel`, `getTransactionLabel`, `getAvailabilityLabel`, `getVisitStatusLabel`, `getUserRoleLabel`, `getFurnishingLabel`, `getVisitSlotLabel`, `formatLocalizedListingPrice`) translate UI presentation without ever altering canonical Firestore enum keys.

---

## 29. Light / Dark Theme Switching Flow (`src/context/ThemeContext.jsx`, `src/utils/themeUtils.js`)

1. Theme preference is stored under `rentconnect_theme` cleanly separated from `rentconnect_language` (never calls `window.matchMedia('(prefers-color-scheme: dark)')` and defaults strictly to `'light'`).
2. Clicking `#theme-toggle-btn` invokes `toggleTheme()`, persists `'light'` or `'dark'` safely (swallowing `QuotaExceededError`/`SecurityError`), updates `document.documentElement.setAttribute('data-theme', next)` and `colorScheme`, and syncs across open tabs via `window` `'storage'` listener.

---

## 30. Error Handling

- **Validation Before Network Calls:** Forms validate lengths, positive numeric prices, 6-digit Indian pincodes, phone formats, min/max filter bounds, local future visit slots, and `PG / Hostel` rental-only rules synchronously before hitting Firestore or Storage.
- **Error Translation:** Firebase Auth errors map through `localizeAuthError(err, t)` and Storage errors map through `localizeStorageError(err, t)`.
- **Graceful Degradation:** Missing Firebase credentials or Firestore read failures fall back to `mockProperties` (`source: 'local'` or `'fallback'`) while surfacing status indicators on `PropertiesPage` and `PropertyDetailsPage`.

---

## 31. Loading States

- **Route Suspense:** `App.jsx` renders centered `<RouteLoader />` while lazy page chunks stream in.
- **Auth Guard Verification:** `ProtectedRoute.jsx` renders a centered loading spinner (`t('protectedRoute.verifying')`) while `authLoading === true` so authenticated refreshes on `/dashboard` or `/profile` do not flash-redirect to `/login`.
- **Page & Action Spinners:** Pages initialize `loading` cleanly via initial state (`useState(true)` or `useState(() => Boolean(editId))`) and disable submission controls (`submitting`, `busyId`, `uploadingPhoto`) during active async promises to avoid duplicate submissions.

---

## 32. Empty States

Every collection-driven screen renders `.empty-state-panel` with token-aware SVG line art (`EmptyStateIllustration`), clear explanatory copy, and a direct recovery CTA:
- `PropertiesPage`: `variant="search"` + budget fix notice or **Reset All Filters** CTA.
- `PropertyDetailsPage` (missing ID): `variant="notFound"` + **Browse All Available** link.
- `FavoritesPage`: `variant="favorites"` + **Explore Properties** link.
- `MyVisitsPage` & Dashboard Visits tab: `variant="visits"` + **Find Properties** link.
- `DashboardPage` (0 listings): `variant="dashboard"` + **Publish First Property** CTA.
- `NotFoundPage`: `variant="notFound"` + Home & Browse links.

---

## 33. Security & Access Control

- **Environment Isolation:** Public Web Firebase keys are injected at build time via Vite `VITE_FIREBASE_*` environment variables defined in git-ignored `.env.local` (never hardcode keys in source or docs).
- **Firestore Protection (`firestore.rules`):**
  - Default-deny wildcard rule (`match /{document=**} { allow read, write: if false; }`).
  - Strict property field allowlists, immutable `ownerId`/`createdAt`, HTTPS-only image URLs (`^https://...`), UID-scoped `imagePaths`, server timestamps (`request.time`), and `ownerId` non-null checks blocking client mutations on legacy v1 records.
  - Self-scoped `users/{uid}` and `favorites`, email token matching, and non-deletable `users` and `visitRequests`.
  - Server-side prevention of self-booking (`prop.ownerId != request.auth.uid`) and visit time manipulation (`data.visitAt >= request.time`).
- **Storage Protection (`storage.rules`):** Strict UID path matching, extension allowlist, image MIME matching, `5 MB` property / `2 MB` profile caps, and default deny.
- **Automated Verification:** Rules and validation are covered by `tests/securityRules.test.mjs`, `tests/visitAndStorage.test.mjs`, `tests/marketplace.test.mjs`, `tests/i18n.test.mjs`, `tests/theme.test.mjs`, and `tests/emulatorRules.test.mjs` (requires local Java + Firebase Emulators).

---

## 34. Important Edge Cases

1. **Unconfigured Firebase Demo Mode:** When `.env.local` is absent (such as clean CI or evaluator environments), public browsing (`HomePage`, `PropertiesPage`, `PropertyDetailsPage`) works against `mockProperties`, while Auth, Favorites, Booking, and Dashboard writes surface clear localized warnings instead of crashing.
2. **Legacy v1 vs v2 Property Compatibility:** `normalizeProperty` bridges legacy fields (`category: 'Residential Room / PG'`, string `location`, `rent`, `details.area`, `ownerPhone`) seamlessly alongside v2 structured fields (`locationData`, `price`, `sizeSqFt`, `showDirectPhone`), without altering legacy Firestore records.
3. **PG / Hostel Rental-Only Invariant:** Enforced across 4 independent layers: Home category tiles, Properties filter pills, `PropertyFormPage` form toggle, and `firestore.rules` (`data.category != 'PG / Hostel' || data.transactionType == 'rent'`).
4. **Timezone Safe Date Booking:** Late-night bookings in IST (`UTC+05:30`) avoid past-date rejections caused by `toISOString()` UTC date rollover by using local calendar computation (`getLocalDateString` + `computeVisitDate`).
5. **Accepted Visit Cancellation Boundary:** Requesters can cancel only `pending` requests (`canTransitionVisitStatus` & `firestore.rules` line 223); `accepted` visits hide the requester Cancel button on `MyVisitsPage` so users are not presented with an unauthorized action.
6. **Non-Deletable User & Visit Documents:** Because `firestore.rules` sets `allow delete: if false` on `users/{uid}` and `visitRequests/{requestId}`, client apps and test scripts must never create throwaway test users or visit documents in production Firestore without an Admin cleanup process.

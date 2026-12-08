# RentConnect — UI/UX Design System & Interface Specification

## 1. Project Overview

**RentConnect** is a React 18 + Vite 6 + Firebase v13 residential and commercial property marketplace connecting property owners, renters, and buyers directly with zero brokerage. It supports rental and sale workflows across five property categories (`Commercial Shop`, `Room`, `PG / Hostel`, `Flat / Apartment`, and `Independent House`), owner listing management with Firebase Storage image uploads, visit scheduling, private favorites, manual Light and Dark modes, and 11 Indian languages (English plus 10 Indian languages including Urdu RTL).

All visual styling uses custom CSS custom properties and vanilla component/page stylesheets rather than a third-party UI framework, under the **Earth & Estate** visual direction.

---

## 2. Design Goals & Philosophy

**Direction:** **Earth & Estate — Editorial Luxury + Minimal Indian Property Marketplace**

- **Editorial Restraint over Generic SaaS Clutter:** Content hierarchy uses refined serif headlines (`Newsreader`), warm paper-like neutral canvases (`#F4F0E7`), crisp white structured cards (`#FFFFFF`), hairline borders, and disciplined spacing instead of rounded gradients, glassmorphism, or decorative visual noise.
- **Photography & Architecture First:** Property cards prioritize the `16:10` visual frame with minimal overlays (only the Favorite action button and an Unavailable badge when applicable). Missing or broken photographs fall back cleanly to custom architectural line-art SVGs (`public/images/shop-placeholder.svg`, `public/images/room-placeholder.svg`).
- **Functional Clarity for High-Stakes Decisions:** Pricing uses tabular numerals (`font-variant-numeric: tabular-nums`) and Indian numbering formatting (`₹` lakhs/crores via `toLocaleString('en-IN')`), transaction types distinguish `/month` rentals from direct sale pricing cleanly, and owner privacy choices are communicated transparently.
- **Zero Cartoon Emoji Chrome:** All navigation, specification chips, modals, empty states, and status alerts use stroke-consistent `1.6px` custom SVG icons (`src/components/Icons.jsx`) and token-driven illustrations (`src/components/Illustrations.jsx`).

---

## 3. Brand Identity

| Element | Implementation | File Reference |
|---|---|---|
| **Wordmark** | `RentConnect` with `.brand-wordmark` (`Newsreader`, `20px`, weight `600`, `-0.02em` tracking in English; forced sans-serif `letter-spacing: 0` on non-English locales) | `src/components/Navbar.jsx`, `src/components/Footer.jsx`, `src/index.css` |
| **Brand Mark** | `BrandMarkIcon` — minimal architectural gable house & doorway (`1.6px` stroke SVG) nested in `.brand-mark-box` (`34px x 34px` desktop, `30px x 30px` small mobile) | `src/components/Icons.jsx`, `src/components/Navbar.css` |
| **Direction Lock** | `.brand-name` sets `direction: ltr; unicode-bidi: isolate;` so the brand wordmark always reads left-to-right even inside Urdu RTL (`dir="rtl"`) | `src/index.css` |
| **Placeholder Elevation Art** | Warm stone architectural line elevations for Commercial Shops and Residential Rooms/PGs with zero embedded text | `public/images/shop-placeholder.svg`, `public/images/room-placeholder.svg` |

---

## 4. Color Palette

All colors are defined in `src/index.css` under `:root` (Light Mode) and `:root[data-theme='dark']` (Dark Mode).

### 4.1 Light Theme Tokens (`:root`)

| Token | Value | Role |
|---|---|---|
| `--bg` | `#F4F0E7` (`rgb(244, 240, 231)`) | Warm Ivory primary page canvas |
| `--bg-subtle` | `#EAE4D7` | Subtle input well, card frame, inactive well background |
| `--surface` | `#FFFFFF` | Primary card, header, modal, and filter panel surface |
| `--surface-elevated` | `#FCFBF8` | Subtle hover elevation surface |
| `--footer-bg` | `#ECE6DA` | Editorial footer background |
| `--text-main` | `#252824` | Charcoal primary copy & headings |
| `--text-secondary` | `#5C6156` | Olive Slate labels, metadata, and body paragraphs |
| `--text-muted` | `#5F6459` | AA-compliant secondary helper captions |
| `--primary` | `#263B32` | Deep Forest primary actions, active tabs, editorial split background |
| `--primary-hover` | `#1D2E27` | Primary hover fill |
| `--primary-text` | `#F6F2EA` | Warm cream text on `--primary` controls |
| `--primary-soft` | `rgba(38, 59, 50, 0.08)` | Active nav pill & icon container tint |
| `--primary-border` | `rgba(38, 59, 50, 0.24)` | Subtle primary border accent |
| `--accent` | `#9A5D3B` | Controlled Terracotta Deep eyebrow labels & icons |
| `--accent-hover` | `#7F4B2F` | Accent hover fill |
| `--accent-decorative` | `#B87955` | Subtle decorative hairline borders & editorial accent quotes |
| `--accent-soft` | `rgba(154, 93, 59, 0.1)` | Transaction badge & active save button background |
| `--border` | `#D8D2C5` | Stone hairline borders |
| `--border-strong` | `#8C8575` | Emphasized input frames, secondary buttons, modal shells |
| `--border-subtle` | `#E5DFD3` | Light internal dividers |
| `--success` / `-bg` / `-border` | `#2A5B44` / `#E8F1EC` / `#BBD3C5` | Available listings, accepted visits, profile save confirmation |
| `--warning` / `-bg` / `-border` | `#8C5A1B` / `#F6EFE2` / `#DFC9A6` | Pending visits, legacy notice, Firebase non-configured banner |
| `--danger` / `-bg` / `-border` | `#9B3630` / `#F7E9E8` / `#E0BDBB` | Unavailable status, validation errors, destructive delete/logout |
| `--focus-ring` | `rgba(38, 59, 50, 0.35)` | Visible focus outline ring |

### 4.2 Dark Theme Tokens (`:root[data-theme='dark']`)

| Token | Value | Role |
|---|---|---|
| `--bg` | `#151916` (`rgb(21, 25, 22)`) | Deep neutral forest-charcoal background |
| `--bg-subtle` | `#1A201B` | Nested inset boxes & media frames |
| `--surface` | `#1D231E` | Card, navbar, modal, and panel background |
| `--surface-elevated` | `#242B25` | Elevated hover surface |
| `--footer-bg` | `#111512` | Footer canvas |
| `--text-main` | `#EDE8DE` | Warm Ivory primary text |
| `--text-secondary` | `#B7B3A6` | Warm stone secondary copy |
| `--text-muted` | `#9E9B8E` | Accessible muted metadata |
| `--primary` | `#355346` | Deep Sage-Forest primary button fill |
| `--primary-hover` | `#416555` | Primary hover fill |
| `--primary-text` | `#F6F2EA` | Button label contrast text |
| `--accent` | `#D4956F` | Warm Terracotta highlight |
| `--accent-hover` | `#E0A784` | Accent hover highlight |
| `--border` | `#323B33` | Subtle dark hairline border |
| `--border-strong` | `#465247` | Emphasized dark frame border |
| `--success` / `-bg` / `-border` | `#79B896` / `rgba(53, 83, 70, 0.26)` / `rgba(121, 184, 150, 0.35)` | Available & accepted badges |
| `--warning` / `-bg` / `-border` | `#D8AD6C` / `rgba(140, 90, 27, 0.22)` / `rgba(216, 173, 108, 0.35)` | Pending & warning alerts |
| `--danger` / `-bg` / `-border` | `#DF8882` / `rgba(155, 54, 48, 0.22)` / `rgba(223, 136, 130, 0.35)` | Unavailable & error states |
| `--focus-ring` | `rgba(212, 149, 111, 0.42)` | High-visibility dark focus ring |

---

## 5. Typography & Font Hierarchy

Fonts are preconnected and loaded from Google Fonts in `index.html`, backed by multi-script sans fallbacks in `src/index.css`:

- **Display / Editorial Serif (`--font-serif`):** `'Newsreader', Georgia, 'Times New Roman', serif` (`400`, `500`, `600`). Applied via `.editorial-heading`, `.brand-wordmark`, `.card-title`, `.sidebar-price`, and `.stat-value`.
- **UI & Multi-Script Sans (`--font-sans`):** `'Plus Jakarta Sans', 'Noto Sans', 'Noto Sans Devanagari', 'Noto Sans Bengali', 'Noto Sans Telugu', 'Noto Sans Tamil', 'Noto Sans Gujarati', 'Noto Sans Kannada', 'Noto Sans Malayalam', 'Noto Sans Gurmukhi', 'Noto Sans Arabic', 'Noto Nastaliq Urdu', system-ui, -apple-system, BlinkMacSystemFont, sans-serif`.
- **Non-English Script Safeguard:** `html:not([lang='en']) h1, h2, h3, .editorial-heading, .brand-wordmark` forces `--font-sans` and `letter-spacing: 0` so Indic abugidas and Urdu Nastaliq characters render without clipped diacritics or serif substitution. Urdu (`html[lang='ur'] body`) increases line height to `1.8`.

| Text Style | Size / Clamp | Weight / Line Height | Letter Spacing |
|---|---|---|---|
| **Hero `h1`** | `clamp(34px, 4.6vw, 52px)` | `500` / `1.12` | `-0.02em` |
| **Page / Details `h1`** | `clamp(26px, 3.2vw–3.6vw, 38px)` | `500` / `1.15` | `-0.02em` |
| **Section Heading `h2`** | `clamp(24px, 3vw, 32px)` (or `24px`) | `500` / `1.15` | `-0.02em` |
| **Card Title `h3`** | `19px` (2-line clamp) | `500` / `1.28` | `-0.02em` |
| **Card Price** | `20px` (Sidebar `32px`) | `700` (Sidebar `600`) | `.tabular-nums` (`tnum`) |
| **Body Copy** | `16px` base (`14.5px`–`15.5px` body blocks) | `400` / `1.55`–`1.75` | normal |
| **Eyebrow Label** | `11px` | `700`, uppercase | `0.07em`–`0.1em` |

---

## 6. Spacing & Layout Grid

- **Maximum Container Width:** `--container-max: 1200px` centered via `.ee-container` (`padding-inline: 24px` desktop/tablet, `16px` at `<= 640px`).
- **Header Height:** `--header-height: 70px` sticky top navigation bar.
- **Grid Architecture:**
  - **Featured & Marketplace Listing Grids:** `repeat(3, minmax(0, 1fr))` (`24px` gap) -> `2` columns at `<= 1024px` -> `1` column at `<= 640px`.
  - **All-Categories Strip:** `repeat(5, minmax(0, 1fr))` (`14px` gap) -> `3` columns at `<= 1024px` -> `2` columns at `<= 760px` -> `1` column at `<= 460px`.
  - **Property Details Two-Column Rail:** `minmax(0, 1.85fr) minmax(300px, 1fr)` (`28px` gap) collapsing to `1fr` at `<= 920px`.
  - **Property Editor Two-Column Rail:** `minmax(0, 1.65fr) minmax(300px, 1fr)` collapsing to `1fr` at `<= 1024px`.
  - **Auth Split Container:** `max-width: 980px` (`1fr 1.05fr`) or `1040px` for Signup (`0.92fr 1.18fr`), collapsing to a `520px` centered single-column card at `<= 860px`.

---

## 7. Border Radius, Shadows & Elevation

- **Border Radius Scale:**
  - `--radius-xs: 4px` (badges, chips, segmented active tabs, spec items, avatars)
  - `--radius-sm: 6px` (buttons, inputs, selects, nav pills, category tiles)
  - `--radius-md: 8px` (cards, filter panels, search wrapper, form section panels)
  - `--radius-lg: 10px` (modals, auth split container, profile shell, empty-state panels)
  - `--radius-pill: 999px` (numeric filter count badges only)
- **Shadow Hierarchy:** Minimal elevation relies on `1px` Stone/Forest hairline borders first, paired with restrained shadows only for hovered cards (`--shadow-md`), sticky bars, and modals/dropdowns (`--shadow-lg`):
  - Light: `--shadow-sm: 0 1px 2px rgba(37, 40, 36, 0.05)`, `--shadow-md: 0 8px 24px rgba(37, 40, 36, 0.07)`, `--shadow-lg: 0 18px 40px rgba(37, 40, 36, 0.12)`
  - Dark: `--shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.28)`, `--shadow-md: 0 8px 24px rgba(0, 0, 0, 0.34)`, `--shadow-lg: 0 18px 40px rgba(0, 0, 0, 0.48)`

---

## 8. Light Mode Design

Light Mode is the strict default for new users (`index.html` bootstrap script + `src/utils/themeUtils.js`, ignoring OS `prefers-color-scheme`). Warm Ivory (`#F4F0E7`) acts as the background canvas while Crisp White (`#FFFFFF`) frames interactive property cards, filter panels, and forms, giving natural visual separation without heavy drop shadows. Primary Deep Forest buttons (`#263B32`) anchor user calls to action cleanly against warm neutrals.

---

## 9. Dark Mode Design

Dark Mode activates manually via `#theme-toggle-btn`, setting `data-theme="dark"` and `colorScheme = 'dark'` on `<html>`, persisted in `localStorage` (`rentconnect_theme`). Surfaces step cleanly from `#151916` (canvas) -> `#1D231E` (cards/navbar) -> `#242B25` (hover elevation) with `#323B33` / `#465247` borders and Warm Ivory (`#EDE8DE`) copy. `ThemeContext.jsx` also listens for cross-tab `storage` events to keep multiple tabs synchronized.

---

## 10. Responsive Design Strategy

Tested and tuned at **1440px, 1280px, 1024px, 768px, 390px, and 375px** with `overflow-x: clip` on `html`/`body` and CSS media breakpoints:

- `<= 1024px`: Listing grids drop from 3 to 2 columns; Property Form preview rail switches to mobile toggle button (`t('form.showPreviewMobile')`).
- `<= 960px`: Desktop nav links and account trigger switch cleanly into the `.mobile-menu-toggle` drawer (`44px x 44px`).
- `<= 920px`: Property Details sidebar unsticks and stacks cleanly below the description.
- `<= 900px`: PropertiesPage filter panel collapses into a toggleable drawer behind `.mobile-filters-trigger` so property cards remain immediately visible above the fold on mobile.
- `<= 860px`: Auth desktop left architectural panel hides (`.auth-editorial-panel { display: none; }`) so Login/Signup forms sit at the top of the viewport.
- `<= 768px`: Property Details activates `.mobile-sticky-bar` fixed to the bottom with `padding-bottom: 104px` clearance on `.property-details-page`.
- `<= 640px`: Single-column grids across cards, specs, dashboard metrics, and form rows; padding reduces from `24px` to `16px`; touch controls expand to `>= 44px`.
- `<= 440px`: Navbar compacts brand mark (`30px`, `17px` wordmark) and hides `.lang-globe-icon` so brand + language select + theme toggle + menu toggle fit inside `375px` with zero clipping.

---

## 11. Navigation & Navbar

- **Files:** `src/components/Navbar.jsx`, `src/components/Navbar.css`
- **Purpose:** Sticky single-row top navigation, language switching, Light/Dark switching, and session management.
- **Layout:** Left `.navbar-brand`; center `.navbar-links` (`Home`, `Find Property`, and when authenticated: `Saved`, `Visits`, `Dashboard`); right `.navbar-utilities` (`#language-selector`, `#theme-toggle-btn`, and either `#nav-login-link`/`#nav-signup-link` or Account Dropdown `.account-menu-wrap`).
- **Interactions:** Clicking Account opens `.account-dropdown` (`Profile & Settings`, `Saved`, `Visits`, `Dashboard`, and `#nav-logout-btn`), dismissed on outside `mousedown`, `Escape`, or link click. Mobile drawer mounts conditionally via hamburger toggle (`.mobile-drawer`) with `#nav-logout-btn-mobile`.

---

## 12. Footer

- **Files:** `src/components/Footer.jsx`, `src/components/Footer.css`
- **Purpose:** Anchored editorial footer connecting directly to marketplace intents and property categories.
- **Layout:** `1.6fr 1fr 1fr` grid (`3` columns desktop -> `2` columns at `<= 820px` -> `1` column at `<= 540px`) on `--footer-bg`.
- **Elements:** Brand mark + tagline, **Marketplace** links (`Home`, `Rent Property`, `Buy Property`, `Owner Dashboard`), **Categories** links (all 5 canonical `CATEGORIES` URL-encoded), and bottom copyright border bar.

---

## 13. Homepage Layout

- **Files:** `src/pages/HomePage.jsx`, `src/pages/HomePage.css`
- **Structure:** Four clean vertical bands on alternating `--surface` / `--bg` backgrounds:
  1. **Hero Section** (`.hero-section` on `--surface`)
  2. **Featured Curated Spaces** (`.featured-section` showing 3 listings on `--bg`)
  3. **Primary Categories & 5-Category Matrix** (`.categories-section` on `--bg`)
  4. **Marketplace Value Proposition Strip** (`.trust-section` 3-column architectural feature band on `--surface`)
- Renders `OwnerContactModal` when a user clicks **Contact** on any featured card.

---

## 14. Hero Section

- **Location:** `src/pages/HomePage.jsx`, `src/pages/HomePage.css`
- **Elements:** Terracotta eyebrow (`Earth & Estate Marketplace`), `Newsreader` display `<h1>`, concise subtitle, segmented intent toggle (`#home-intent-rent`, `#home-intent-sale`), and unified search box (`SearchIcon` + `#location-search` + `ee-btn-primary` submit).
- **Interactions:** Toggling Rent/Buy updates `transactionIntent` state, which dynamically parameterizes the search redirect (`/properties?transactionType=...&location=...`), the two large entry cards (`#category-commercial-shop`, `#category-room-pg`), and the 5-category grid (`PG / Hostel` locks to `rent` when Buy intent is active).

---

## 15. Featured Properties

- **Location:** `src/pages/HomePage.jsx` (`featuredListings` memo)
- **Behavior:** Reuses the single `getProperties()` fetch cleanly without extra Firestore reads, prioritizing up to 3 `available` normalized listings (falling back to the first 3 listings if fewer than 3 are available). Includes header link to `/properties` (`View all listings`) and responsive `3 -> 2 -> 1` `PropertyCard` grid.

---

## 16. Property Listing Cards

- **Files:** `src/components/PropertyCard.jsx`, `src/components/PropertyCard.css`
- **Anatomy:**
  1. **`16:10` Media Frame (`.card-media-frame`):** Lazy-loaded cover image (`object-fit: cover`) with error fallback to `shop-placeholder.svg` or `room-placeholder.svg`; top-right Save heart button (`#fav-btn-<id>`, `40px` desktop / `44px` mobile); optional top-left `Unavailable` hairline badge (`.card-status-strip`).
  2. **Typographic Eyebrow (`.card-eyebrow-row`):** `Transaction · Category` (e.g., `FOR RENT · COMMERCIAL SHOP`).
  3. **Title & Location:** `19px` `Newsreader` title (2-line clamp) + `MapPinIcon` location line.
  4. **Spec Chips (`.card-specs-strip`):** Up to 4 compact chips (`sizeSqFt`, `bedrooms`/`roomType`, `bathrooms`, `furnishing`, or commercial `suitableFor`) paired with `13px` stroke icons + 1-line truncated top amenities summary.
  5. **Footer Divider, Price & Actions:** `.tabular-nums.ltr-isolate` formatted price, `Owner: <publicOwnerName>`, primary `View Details` link, and secondary `Contact` button opening `OwnerContactModal`.

---

## 17. Search & Filtering UI

- **Files:** `src/pages/PropertiesPage.jsx`, `src/pages/PropertiesPage.css`
- **Behavior:** Filter state is derived directly from URL `useSearchParams()` so Footer links, Home searches, and browser history remain synchronized.
- **Controls:**
  - Transaction tabs: `#tx-filter-all`, `#tx-filter-rent`, `#tx-filter-sale` with dynamic listing counts.
  - Availability dropdown: `#availability-filter` (`All Statuses` / `Available Only`).
  - Category pills: `#filter-btn-all` + `#filter-btn-<slug>` for all 5 categories (`PG / Hostel` indicates `Rent Only`).
  - Input row: `#prop-location` (searches `city`, `locality`, `fullAddress`, `pincode`, `title`, `category`, `suitableFor`, `amenities`), `#min-rent`, `#max-rent` (with individual clear `×` buttons) + transaction-aware budget preset chips (`₹5k–10k`, `₹10k–20k`, `Under ₹7k` for Rent; `Under ₹30L`, `₹30L–₹60L`, `Above ₹60L` for Sale).
  - Dismissible `.active-filter-strip` pills above the grid and `.filter-error-banner` if `min > max` or negative values are entered.

---

## 18. Property Details Page

- **Files:** `src/pages/PropertyDetailsPage.jsx`, `src/pages/PropertyDetailsPage.css`
- **Layout (`2fr / 1fr` Editorial Grid):**
  - **Left Column:** Breadcrumb (`← Back to all listings`), header badges (transaction, category, availability, data source tag), `Newsreader` title, full address/pincode, **Save Property** button (`#details-favorite-btn`), owner **Edit My Listing** shortcut (when `user.uid === property.ownerId`), `16:10` image gallery with clickable thumbnail strip, structured **Specifications & Features** grid (`specs-grid`) + amenities chips, and full description block.
  - **Right Sticky Rail (`.details-sidebar`):** Single pricing box, refundable deposit line (rentals), primary **Book a Visit** button (`#book-visit-btn-sidebar` — disabled when unavailable; replaced by **Manage Your Listing** `#owner-edit-listing-sidebar` for listing owner), privacy notice when phone is hidden, and integrated `ContactOwnerSection` (`#direct-owner-contact`) when direct phone is opted in.
  - **Mobile Bottom Sticky Bar (`<= 768px`):** Fixed bar displaying price + `#book-visit-btn-mobile` (or owner edit link).
- **Modals:** Clicking Book a Visit opens `BookVisitModal` (`BookVisitModal.jsx`, `BookVisitModal.css`); clicking Contact on cards opens `OwnerContactModal` (`OwnerContactModal.jsx`, `OwnerContactModal.css`).

---

## 19. Login, Signup & Reset Password Screens

- **Files:** `src/pages/LoginPage.jsx`, `src/pages/SignupPage.jsx`, `src/pages/ResetPasswordPage.jsx`, `src/pages/AuthPages.css`
- **Layout:** Centered two-column split card (`.auth-split-shell`) pairing a Deep Forest `#263B32` architectural left panel (`AuthArchitectureIllustration` + editorial headline) with the Crisp White / Dark Surface right form panel. Collapses cleanly into a `520px` single-column form card at `<= 860px`.
- **Elements:** Accessible error/warning alerts (`role="alert"` / `role="status"`), `44px` minimum inputs (`#login-email`, `#login-password`, `#signup-name`, `#signup-email`, `#signup-phone`, `#signup-password`, `#signup-confirm-password`, `#reset-email`), Firebase configuration warning banner when unconfigured, and cross-links between Login, Signup, and Reset Password preserving `location.state.from` redirect targets.

---

## 20. User Onboarding

- **Interactive Role Picker:** During **Signup** (`SignupPage.jsx`) and inside **Profile** (`ProfilePage.jsx`), users choose a primary account role (`renter`, `buyer`, or `owner`) via rich 3-card radio buttons displaying localized titles and role descriptions (`USER_ROLES`).
- **Unified Account Capability:** Selecting `renter` or `buyer` sets onboarding UI guidance (such as the Seeker Quick Banner on `/dashboard`), while preserving full ability for any authenticated user to save favorites, book visits, or publish listings at any time.

---

## 21. Owner Dashboard

- **Files:** `src/pages/DashboardPage.jsx`, `src/pages/DashboardPage.css`
- **Purpose:** Manage owned v2 listings and respond to incoming visit requests.
- **Elements:**
  - Header quick actions (`/favorites`, `/my-visits`, and `#dashboard-add-property-btn` → `/dashboard/add`).
  - 4-column tabular KPI row (`#stat-total-listings`, `#stat-available-listings`, `#stat-unavailable-listings`, `#stat-pending-visits`).
  - Tabs: **My Properties (`#tab-my-properties`)** and **Incoming Visits (`#tab-incoming-visits`)**.
  - Legacy showcase notice banner explaining read-only protection of the 6 baseline records.
  - Owner cards (`#owner-card-<id>`) with `Edit`, `Mark Unavailable` / `Mark Available`, and `Delete` (triggers Escape-dismissible confirmation modal `#confirm-delete-btn`).
  - Visit request cards (`#owner-visit-<reqId>`) showing requester name/phone, requested date & slot, optional message, and state-transition actions (`Accept`, `Decline`, `Mark Completed`).

---

## 22. Renter / Buyer Dashboard

- When a user whose profile role is `renter` or `buyer` and who has zero listings opens `/dashboard`, `.seeker-quick-banner` renders prominently above the KPI cards explaining that they are browsing as a seeker and linking directly to **Saved Properties (`/favorites`)** and **My Visit Requests (`/my-visits`)**, while keeping `+ Add Property` and tabs accessible if they choose to list a space.

---

## 23. Property Creation & Editing Forms

- **Files:** `src/pages/PropertyFormPage.jsx`, `src/pages/PropertyFormPage.css`
- **Layout:** Two-column workspace (`listing-editor-form` + sticky `.form-preview-rail` rendering a live interactive `PropertyCard` preview; toggles via `.mobile-preview-toggle` accordion at `<= 1024px`).
- **Numbered Editorial Sections (`01`–`06`):**
  - `01`: Transaction toggle (`#form-tx-rent`, `#form-tx-sale` restricting `PG / Hostel` to Rent), Category (`#prop-category`), Availability (`#prop-availability`), Title (`#prop-title`).
  - `02`: Pricing (`#prop-price`) + Rental Security Deposit (`#prop-deposit`, hidden in Sale mode).
  - `03`: Structured Location (`#prop-city`, `#prop-locality`, `#prop-pincode`, `#prop-address`).
  - `04`: Specifications (`#prop-size` required for commercial, `#prop-bedrooms`, `#prop-bathrooms`, `#prop-roomtype`, `#prop-furnishing`, `#prop-floor`, `#prop-parking`, `#prop-suitable` / `#prop-available-for`, `#prop-amenities`, `#prop-description`).
  - `05`: Photos & Media (`#property-photo-input` supporting up to 8 JPEG/PNG/WebP images `<= 5 MB` with upload progress indicator, `#manual-image-url` HTTPS attachment, saved vs pending tags, per-image remove buttons).
  - `06`: Contact Privacy (`#prop-show-phone` opt-in checkbox + conditional `#prop-public-phone` field; defaults to protected visit-request contact).

---

## 24. Favorites UI

- **File:** `src/pages/FavoritesPage.jsx` (shares `src/pages/DashboardPage.css`)
- **Behavior:** Displays saved properties in a responsive `3 -> 2 -> 1` `.favorites-grid` reusing `PropertyCard` (`isSaved` toggled to remove cleanly) and `OwnerContactModal`. Empty states render `EmptyStateIllustration variant="favorites"` with CTA back to `/properties`.

---

## 25. Visit Requests UI

- **User Visits Page (`src/pages/MyVisitsPage.jsx`):** Groups submitted requests into **Upcoming & Active Visits** (`pending`, `accepted`) and **Past & Closed Visits** (`completed`, `declined`, `cancelled`). Shows status pill, date + localized time slot, owner name, legacy notice if applicable, **Cancel Request** button strictly for `pending` visits, and **View Property** link. Empty states render `EmptyStateIllustration variant="visits"`.
- **Book Visit Modal (`src/components/BookVisitModal.jsx`, `BookVisitModal.css`):**
  - Renders three states cleanly: (1) Logged-out Auth Gate saving drafts to `localStorage` before redirecting to `/login` or `/signup`, (2) Self-Listing Guard (`#own-listing-booking-guard`) preventing owners from booking their own properties, and (3) Interactive Date/Time-Slot Booking Form -> Post-Firestore Confirmation Screen (`#visit-confirmation-screen`) with `#return-to-details-btn`.

---

## 26. Multilingual Interface & Urdu RTL

- **Files:** `src/context/LanguageContext.jsx`, `src/utils/languageUtils.js`, `src/i18n/{index,en,hi,bn,te,mr,ta,gu,kn,ml,pa,ur}.js`
- **Supported Locales (11):** English (`en`, default), हिन्दी (`hi`), বাংলা (`bn`), తెలుగు (`te`), मराठी (`mr`), தமிழ் (`ta`), ગુજરાતી (`gu`), ಕನ್ನಡ (`kn`), മലയാളം (`ml`), ਪੰਜਾਬੀ (`pa`), and اردو (`ur`).
- **UI Behavior:**
  - `#language-selector` displays native language names cleanly in Navbar.
  - Updates `document.documentElement.lang`, `dir` (`rtl` strictly for `ur`, `ltr` for the other 10), and localized `<title>` synchronously on load (`index.html`) and interactively (`LanguageContext`).
  - CSS logical properties (`padding-inline`, `inset-inline-start`, `inset-inline-end`, `border-inline-start`, `text-align: start`) mirror layouts automatically in `dir="rtl"`. Directional icons (`ArrowRightIcon`, `ArrowLeftIcon`, `LogOutIcon`) carry `.rtl-flip-icon` (`transform: scaleX(-1)` in RTL).
  - Currency values, phone numbers, emails, and `RentConnect` use `.ltr-isolate` to prevent bidi scrambling.

---

## 27. Google Maps UI

- **Implementation Status:** **Not implemented (Planned).**
- A codebase audit across `src/`, `index.html`, and `package.json` confirms no Google Maps, Leaflet, or Mapbox library, API key, coordinate field, or map component exists today.
- Location display and filtering are currently handled through normalized text structures (`city`, `locality`, `fullAddress`, `pincode`, `displayText`, `searchText`). Interactive map pins, radius search, and location pickers remain planned future enhancements.

---

## 28. Reusable UI Components

| Component / Style | Role | Key Props / Tokens |
|---|---|---|
| `Icons.jsx` | 29 custom `1.6px` stroke SVG icons (`BrandMarkIcon`, `MapPinIcon`, `SearchIcon`, `SlidersIcon`, `BuildingIcon`, `BedIcon`, `HomeIcon`, `MaximizeIcon`, `BathIcon`, `SofaIcon`, `LayersIcon`, `CarIcon`, `BriefcaseIcon`, `UsersIcon`, `CalendarIcon`, `PhoneIcon`, `HeartIcon`, `EditIcon`, `ShieldIcon`, `LockIcon`, `CheckCircleIcon`, `AlertIcon`, `InfoIcon`, `GlobeIcon`, `SunIcon`, `MoonIcon`, `MenuIcon`, `CloseIcon`, `ArrowRightIcon`, `ArrowLeftIcon`, `ChevronDownIcon`, `RupeeBadgeIcon`, `LogOutIcon`, `UserIcon`, `PlusIcon`) | `size`, `className`, `filled` (`HeartIcon`) |
| `Illustrations.jsx` | Architectural SVG scenes (`EmptyStateIllustration` with variants `'search' \| 'favorites' \| 'visits' \| 'dashboard' \| 'notFound'`; `AuthArchitectureIllustration`) | `variant`, `width`, `height` |
| `.ee-btn*` (`src/index.css`) | Unified `44px` minimum height button variants: `.ee-btn-primary`, `.ee-btn-secondary`, `.ee-btn-ghost`, `.ee-btn-danger`, `.ee-btn-accent` | CSS variables |
| `PropertyCard.jsx` | Marketplace & Preview listing card | `property`, `onContactClick`, `isSaved`, `onToggleSave` |
| `ContactOwnerSection.jsx` | Conditional direct phone reveal, clipboard copy, and `tel:` call button | `propertyTitle`, `ownerName`, `ownerPhone`, `showDirectPhone` |
| `OwnerContactModal.jsx` | Quick-view contact modal from listing cards | `property`, `onClose` |
| `BookVisitModal.jsx` | Visit request scheduling modal & auth/owner gate | `property`, `isOpen`, `onClose` |
| `ProtectedRoute.jsx` | Auth loading guard & `/login` state-preserving redirect wrapper | `children` |

---

## 29. Accessibility Considerations

- **Keyboard & Focus:** Global `:focus-visible` `2px` outline ring (`--focus-ring`) across all interactive controls; `Escape` closes Navbar dropdowns/drawers, `BookVisitModal`, `OwnerContactModal`, and Dashboard delete modal.
- **ARIA & Semantics:** Landmark structure (`<header>`, `<nav>`, `<main>`, `<footer>`), `role="tablist"` / `role="tab"` / `aria-selected` on transaction filters, `role="radiogroup"` / `role="radio"` / `aria-checked` on role cards, `role="dialog" aria-modal="true"` on modals, `role="alert"` on error banners, `aria-expanded` on dropdown/drawer toggles, and explicit `<label htmlFor="...">` bindings across every form field.
- **Motion & Touch Targets:** `@media (prefers-reduced-motion: reduce)` collapses transitions/animations to `0.01ms`. Interactive mobile controls maintain `>= 44px` hit areas.
- **Color Contrast:** Charcoal (`#252824`) on `#F4F0E7`/`#FFFFFF` and Warm Ivory (`#EDE8DE`) on `#151916`/`#1D231E` exceed WCAG AA contrast ratios; `--text-muted` tokens (`#5F6459` light, `#9E9B8E` dark) ensure AA legibility on secondary captions.

---

## 30. Design Consistency Guidelines

1. **Always consume CSS variables from `src/index.css`** (`var(--bg)`, `var(--surface)`, `var(--primary)`, `var(--accent)`, `var(--text-main)`, `var(--border)`) rather than hardcoded hex colors in component stylesheets so Light and Dark modes stay synchronized.
2. **Never use UI emojis** in component JSX or `src/i18n/*.js`; add or reuse crisp stroke icons in `src/components/Icons.jsx`.
3. **Never apply serif tracking or display fonts to non-English text** — let `.editorial-heading` inherit `--font-sans` automatically when `lang !== 'en'`.
4. **Always use logical CSS properties** (`padding-inline`, `margin-inline`, `inset-inline-start/end`, `text-align: start`) and wrap currency/phone strings in `.tabular-nums.ltr-isolate` to preserve Urdu RTL integrity.
5. **Maintain 100% parity across all 11 dictionaries** in `src/i18n/*.js` and validate changes with `npm run lint`, `npm test`, and `npm run build`.

# Califnco — Round 1 Software Developer Assessment
## End-to-end implementation plan for an AI code editor

> **Purpose:** Use this document as the master execution plan in your AI code editor. Build a working Android water-purifier e-commerce app, a live Vercel admin panel, Firebase-backed real-time synchronization, and a fully scheduled Instagram product-posting automation.
>
> **Assessment deadline:** Within 48 hours of receiving the assignment. Prioritize a small number of complete, demonstrable flows over a large collection of unreliable features.
>
> **Important:** AI coding tools are allowed, but the evaluator will check whether you understand the implementation and whether it works. Do not submit features that are only mocked in the UI while claiming they are integrated.

---

# 1. Assignment requirements — source-of-truth checklist

Use this section as the acceptance checklist. Do not silently drop any item.

## 1.1 Mandatory mobile application — Android

Build an e-commerce water purifier application using a cross-platform framework and Firebase.

### Customer role
- [ ] Customer registration/login.
- [ ] Browse a catalog of **50+ products** across purifiers, dispensers, pumps, filters, and spare parts.
- [ ] Product images must be clean, realistic, and relevant to the product names.
- [ ] Product details.
- [ ] Add/remove/update cart quantities.
- [ ] Checkout and place an order.
- [ ] Delivery address selection/entry.
- [ ] Map-based address selection using a free alternative (OpenStreetMap, MapTiler, or Geoapify; do not depend on Google Maps billing).
- [ ] Razorpay **test-mode** payment flow.
- [ ] Order history.
- [ ] Service booking.
- [ ] Customer profile.
- [ ] Push notifications.

### Dealer role
- [ ] Separate dealer registration/login or dealer account flow.
- [ ] Role stored as `Dealer`.
- [ ] Dealer sees the same catalog as customers.
- [ ] Dealer sees lower wholesale prices.
- [ ] Dealer can place bulk orders.
- [ ] Dealer order history.
- [ ] Dealer access is subject to admin approval.

### Admin panel
- [ ] Admin can view/manage orders.
- [ ] Admin can approve/reject dealer applications.
- [ ] Admin can view/manage service requests (service desk).
- [ ] Admin panel must be deployed live on **Vercel**.
- [ ] Admin actions and mobile app data must use the same Firebase project and collections.

## 1.2 Mandatory AI automation

- [ ] Automatically publish **one product daily** to Instagram.
- [ ] Generate a product image using an AI image-generation service.
- [ ] Generate a caption and hashtags using an LLM.
- [ ] Publish the image and caption to Instagram through Meta Graph API.
- [ ] Workflow must run on a schedule without manual triggering.
- [ ] Store/read product input data from Google Sheets or an equivalent documented free alternative.
- [ ] Host the generated image at a publicly accessible URL before sending it to Meta.
- [ ] If a suggested free tier is unavailable or has changed, use a zero-cost alternative and document the substitution and reason.

## 1.3 Bonus items

- [ ] **WhatsApp Status (+10):** Post the daily product to WhatsApp Status using WAHA locally through Docker and a secondary number. Treat this as a bonus, not a blocker for mandatory deliverables.
- [ ] **App polish (+5):** Animations, image lightbox/zoom, referral system, and dark mode. Implement only after mandatory flows are stable.

## 1.4 Scoring priorities

| Area | Evaluation | Points |
|---|---|---:|
| Mobile app | Customer, Dealer, Admin core functionality | 30 |
| Mobile app | UI polish and relevant product imagery | 15 |
| Mobile app | Code structure, cleanliness, architecture | 10 |
| Mobile app | Firebase Auth, Firestore, FCM | 8 |
| Mobile app | Razorpay test checkout | 5 |
| Mobile app | Maps/address integration | 4 |
| Mobile app | Email and SMS notifications | 3 |
| AI automation | Scheduled daily workflow | 10 |
| AI automation | AI-generated image | 8 |
| AI automation | AI-generated caption and hashtags | 7 |
| **Total mandatory** |  | **100** |
| Bonus | WhatsApp Status | +10 |
| Bonus | App polish | +5 |

**Strategy:** First make the end-to-end customer order → Firestore → live admin order flow reliable. Then finish dealer approval/wholesale ordering, integrations, and the scheduled automation. UI polish is important, but it must not replace working functionality.

---

# 2. Recommended implementation stack

Choose one coherent stack and keep it consistent. Avoid changing frameworks halfway through.

## 2.1 Main application

| Layer | Recommended choice | Reason |
|---|---|---|
| Android app | **React Native with Expo + TypeScript** | Cross-platform framework, fast development, familiar React/TypeScript workflow |
| Navigation | Expo Router or React Navigation | Clear customer/dealer navigation |
| UI | React Native Paper or a small reusable component system | Consistent UI without excessive setup |
| Forms | React Hook Form + Zod (optional) | Reliable validation |
| Backend/data | Firebase Authentication + Cloud Firestore | Explicitly suggested by the assignment; Spark plan |
| Push notifications | Firebase Cloud Messaging via Expo-compatible setup | Required push-alert capability |
| Product image hosting | Cloudinary free tier, or another free public image host | Assignment says Firebase Storage is not free |
| Admin panel | React + TypeScript + Vite | Simple, fast admin web app |
| Admin hosting | **Vercel** | Explicit requirement |
| Payments | Razorpay Test Mode | Explicit requirement |
| Map/address | OpenStreetMap with a compatible free map/geocoding library/provider | Avoid Google Maps billing |
| Email | EmailJS (or another documented free alternative) | Suggested by assignment |
| SMS | TextBee (or another documented free alternative) | Suggested by assignment |

**Important implementation notes**
- Keep Firebase configuration in environment variables. Never commit private keys or service-account JSON.
- Firebase client configuration is not a substitute for Firestore Security Rules.
- Do not store card details. Use Razorpay's test checkout flow.
- Do not mark an order as paid based only on a client-side success screen. Verify payment/order status through the trusted integration path available to the project. If a server-side signature verification endpoint is not feasible within the deadline, clearly label the limitation and do not pretend the client callback is secure verification.
- Verify current free-tier availability and provider requirements before depending on a service. The assignment explicitly permits a zero-cost alternative if a suggested free tier is unavailable.

## 2.2 AI automation

| Purpose | Recommended choice |
|---|---|
| Workflow orchestration | **n8n in Docker** |
| Schedule | n8n Schedule Trigger — daily |
| Product source | Google Sheets |
| Caption and hashtags | Gemini or Groq API |
| AI image generation | Hugging Face Inference API, or a currently available zero-cost alternative |
| Public image URL | Cloudinary or ImgBB |
| Instagram publishing | Meta Graph API |
| Bonus WhatsApp Status | WAHA in Docker + secondary number |

The Instagram account and Meta app must satisfy Meta's current publishing/API requirements. Confirm the account type, permissions, access token, Instagram account linkage, and publishing permissions early. Do not leave Meta setup until the final hour.

---

# 3. Architecture and project structure

## 3.1 High-level architecture

```text
                         FIREBASE PROJECT
                 ┌─────────────────────────────┐
                 │ Firebase Authentication     │
                 │ Cloud Firestore             │
                 │ FCM / Push Notifications    │
                 └──────────────┬──────────────┘
                                │
              ┌─────────────────┴──────────────────┐
              │                                    │
      REACT NATIVE / EXPO                    REACT ADMIN WEB
         ANDROID APP                         DEPLOYED ON VERCEL
              │                                    │
      Customer / Dealer                      Admin login
      Catalog / Cart                          Orders management
      Checkout / Orders                       Dealer approvals
      Service / Profile                       Service desk
      Address / Notifications                 Live Firestore updates
              │                                    │
              └──────────────┬─────────────────────┘
                             │
                 External integrations
        ┌──────────┬─────────┼──────────┬───────────┐
        │          │         │          │           │
     Razorpay   OpenStreetMap EmailJS  TextBee   Cloudinary
      Test       / geocoder             SMS       Images
```

```text
                    DAILY PRODUCT AUTOMATION
                               │
                     n8n Schedule Trigger
                               │
                     Read next product row
                       from Google Sheets
                               │
                    Generate product image
                               │
                    Upload image to public host
                               │
                  Generate caption + hashtags
                               │
                    Meta Graph API publishing
                               │
                  Record result / error in sheet
                               │
                 (Optional) WAHA WhatsApp Status
```

## 3.2 Suggested repository structure

Use a monorepo for clarity, or separate repositories if your editor/deployment workflow requires it. A monorepo is convenient for this assessment.

```text
califnco-assessment/
├── mobile/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (customer)/
│   │   ├── (dealer)/
│   │   └── product/
│   ├── src/
│   │   ├── components/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── catalog/
│   │   │   ├── cart/
│   │   │   ├── checkout/
│   │   │   ├── orders/
│   │   │   ├── service/
│   │   │   ├── profile/
│   │   │   └── notifications/
│   │   ├── navigation/
│   │   ├── services/
│   │   │   ├── firebase/
│   │   │   ├── razorpay/
│   │   │   ├── maps/
│   │   │   └── notifications/
│   │   ├── hooks/
│   │   ├── constants/
│   │   ├── types/
│   │   └── utils/
│   ├── assets/
│   ├── app.json
│   └── .env.example
│
├── admin/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── features/
│   │   │   ├── orders/
│   │   │   ├── dealers/
│   │   │   └── service-desk/
│   │   ├── services/firebase/
│   │   ├── hooks/
│   │   ├── types/
│   │   └── utils/
│   ├── .env.example
│   └── vercel.json
│
├── automation/
│   ├── docker-compose.yml
│   ├── README.md
│   ├── workflow-export/
│   └── sample-products.csv
│
├── docs/
│   ├── architecture.md
│   ├── firestore-schema.md
│   ├── setup.md
│   ├── testing-checklist.md
│   └── demo-script.md
│
└── README.md
```

Do not create every folder before it is needed. Create the minimum structure, then add modules as each phase begins.

---

# 4. Firestore data model

Design the collections before building screens. The mobile app and admin panel must use the same field names and collection structure.

## 4.1 `users/{uid}`

```ts
type UserRole = "Customer" | "Dealer" | "Admin";

interface User {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  dealerStatus?: "pending" | "approved" | "rejected";
  createdAt: Timestamp;
  fcmTokens?: string[];
}
```

Rules:
- New public registrations must never be allowed to self-assign `Admin`.
- Customer registration creates `role: "Customer"`.
- Dealer registration creates a dealer application with `role: "Dealer"` and `dealerStatus: "pending"`.
- Admin privileges must be assigned through a trusted/manual setup process, not a public registration form.
- A pending/rejected dealer must not be able to place dealer orders or access wholesale pricing.

## 4.2 `products/{productId}`

```ts
interface Product {
  id: string;
  name: string;
  category: "Purifier" | "Dispenser" | "Pump" | "Filter" | "Spare";
  description: string;
  imageUrl: string;
  customerPrice: number;
  dealerPrice: number;
  stock: number;
  isActive: boolean;
  createdAt: Timestamp;
}
```

Seed at least 50 distinct, realistic products. Store the image URL with the product record. Use images that actually match the product name/category; do not reuse one unrelated image across the catalog.

## 4.3 `orders/{orderId}`

```ts
interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userRole: "Customer" | "Dealer";
  items: Array<{
    productId: string;
    productName: string;
    imageUrl: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  subtotal: number;
  deliveryAddress: {
    name: string;
    phone: string;
    addressLine: string;
    city: string;
    postalCode: string;
    latitude?: number;
    longitude?: number;
  };
  paymentMethod: "Razorpay" | "CashOnDelivery";
  paymentStatus: "pending" | "paid" | "failed";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  orderStatus: "placed" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

Use a transaction or another safe stock-update strategy when creating an order. Prevent negative stock and duplicate order creation from repeated taps.

## 4.4 `services/{serviceId}`

```ts
interface ServiceRequest {
  id: string;
  userId: string;
  customerName: string;
  phone: string;
  productId?: string;
  issue: string;
  preferredDate: string;
  address: string;
  status: "pending" | "assigned" | "in_progress" | "completed" | "rejected";
  createdAt: Timestamp;
}
```

## 4.5 `dealerApplications/{applicationId}`

```ts
interface DealerApplication {
  id: string;
  userId: string;
  businessName: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  status: "pending" | "approved" | "rejected";
  createdAt: Timestamp;
  reviewedAt?: Timestamp;
  reviewedBy?: string;
}
```

You may keep dealer status on the user document as well, but update both consistently if both are used.

## 4.6 Optional `notifications/{notificationId}`

Store in-app notification records when useful:

```ts
interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: "order" | "dealer" | "service" | "general";
  read: boolean;
  createdAt: Timestamp;
}
```

## 4.7 Security rules — minimum expectations

- Users can read/update only their own profile fields, with role and approval fields protected.
- Customers can read active products.
- Approved dealers can read active products and receive dealer pricing from the application.
- Users can read only their own orders and service requests.
- Admin can read/manage all orders, dealer applications, and service requests.
- A user must not be able to grant themselves Admin or approve their own dealer application.
- Validate important fields and ownership in Firestore Rules.
- Do not rely on hiding buttons in the UI as authorization.

For a time-limited demo, seed an admin account securely and document how it was created. Test the rules using Firebase's available rules simulator/emulator where practical.

---

# 5. Execution phases

## Phase 0 — Understand the task and prepare the workspace

**Goal:** Start with a fixed scope, a running toolchain, and no avoidable setup surprises.

### Steps
1. Create the repository and the folder structure above.
2. Initialize Git and make the first commit.
3. Install the required Node.js tooling and Expo tooling.
4. Create a Firebase project.
5. Enable Email/Password Authentication.
6. Create the Firestore database.
7. Register the Android app in Firebase.
8. Create a separate Vercel project for the admin app.
9. Create Cloudinary account and test one public image upload.
10. Create Razorpay test credentials.
11. Check the Meta/Instagram publishing prerequisites.
12. Install Docker Desktop and verify `docker --version` and `docker compose version`.
13. Create `.env.example` files and keep actual credentials only in local environment files.

### Deliverables
- Repository runs locally.
- Firebase project exists.
- Admin app can be deployed to a temporary Vercel URL.
- External integration credentials/prerequisites are identified.
- A short `docs/setup.md` records setup steps.

### Gate
Do not begin feature work until the mobile app and admin app both start successfully and Firebase connectivity has been tested.

---

## Phase 1 — Firebase foundation and authentication

**Goal:** Implement a single source of truth for identity and roles.

### Mobile steps
1. Configure Firebase SDK.
2. Create reusable Firebase Auth and Firestore service modules.
3. Build registration and login screens.
4. Implement sign-out and persisted authentication state.
5. On customer signup, create a user document with `role: "Customer"`.
6. On dealer signup, create a pending dealer application and dealer user record.
7. Build an auth/session hook or context.
8. Route users according to their role and dealer approval status.
9. Show a clear pending/rejected screen for dealers who are not approved.

### Admin steps
1. Configure the same Firebase project.
2. Build admin login.
3. Protect admin routes.
4. Verify the signed-in user has `role: "Admin"` before showing admin data.
5. Seed/create the admin account securely; never add a public “register as admin” option.

### Test cases
- Customer can register, log in, and log out.
- Dealer can apply and is pending by default.
- Customer cannot open dealer/admin screens by changing a route.
- Pending dealer cannot access wholesale ordering.
- Non-admin cannot access admin pages.

### Gate
Authentication and role routing must work before catalog/cart development.

---

## Phase 2 — Product catalog and product data

**Goal:** Deliver a polished catalog with 50+ real-looking, correctly categorized products.

### Steps
1. Define the five categories: Purifiers, Dispensers, Pumps, Filters, Spares.
2. Prepare a seed data file containing at least 50 unique products.
3. Give every product:
   - unique ID
   - accurate name
   - category
   - short description
   - customer price
   - lower dealer price
   - stock count
   - relevant image URL
   - active status
4. Upload product images to Cloudinary or the selected free image host.
5. Seed the Firestore `products` collection using a controlled script or admin-only seed process.
6. Build catalog list/grid UI.
7. Add category filtering and search if time permits.
8. Build product detail screen.
9. Show customer price to customers.
10. Show wholesale price only to approved dealers.
11. Add loading, empty, and error states.

### Image quality checklist
- Product name and image must match.
- Consistent aspect ratio and image treatment.
- No broken URLs.
- Avoid repeated images where they make products appear unrelated.
- Keep images optimized so the app remains responsive.

### Test cases
- Confirm Firestore contains at least 50 active products.
- Confirm all five categories have products.
- Customer sees retail price.
- Approved dealer sees lower dealer price.
- Pending dealer cannot see/use dealer pricing.
- Product detail shows the correct image and information.

### Gate
Catalog and price differentiation must be demonstrable before proceeding.

---

## Phase 3 — Cart, address, checkout, orders, and stock

**Goal:** Complete the main customer purchase flow and make the resulting order appear in Firestore.

### Steps
1. Implement cart state with add, remove, increment, and decrement.
2. Calculate line totals and subtotal from product prices.
3. Recalculate price based on the signed-in user's approved role.
4. Validate stock before checkout.
5. Build checkout form:
   - recipient name
   - phone
   - address
   - city
   - postal code
   - map-selected location/coordinates where available
6. Integrate the selected OpenStreetMap-compatible map/address approach.
7. Show order summary and selected payment method.
8. Integrate Razorpay test checkout.
9. Handle success, cancellation, and failure states.
10. Create the order document in Firestore with a unique order ID.
11. Update stock safely.
12. Clear the cart only after successful order creation.
13. Build customer order history and order detail.
14. Subscribe to relevant order updates where real-time status is needed.

### Payment implementation requirements
- Use only Razorpay test mode for the assessment.
- Use test credentials, not live keys.
- Do not collect or store card details in your app.
- Display a clear payment success/failure result.
- Store the Razorpay order/payment references available to the app.
- Do not falsely describe a client-side callback as secure server-side verification.
- If the project includes a small trusted backend/serverless endpoint, use it for order creation/signature verification. Keep secret keys out of the mobile app and Vercel client bundle.

### Order creation safety
- Disable the Place Order button while processing.
- Prevent duplicate submissions.
- Check that product documents still exist and stock is sufficient.
- Use a Firestore transaction for stock decrement/order creation where supported.
- Store a snapshot of item names/prices in the order so historical orders do not change when product prices are edited.

### Test cases
- Add multiple products and update quantities.
- Invalid/insufficient stock is rejected.
- Successful test payment produces one order.
- Failed/cancelled payment does not produce a falsely paid order.
- Order appears in Firestore.
- Customer sees the same order in order history.
- Stock decreases correctly and never becomes negative.

### Gate — highest priority
A customer must be able to place a test order and the order must be visible in Firestore. This is the core live demonstration.

---

## Phase 4 — Admin panel: live order management

**Goal:** Make the admin panel demonstrate real-time synchronization with the mobile app.

### Steps
1. Build an admin dashboard with summary counts:
   - total orders
   - pending orders
   - completed/delivered orders
   - pending dealer applications
   - pending service requests
2. Build an orders table/list.
3. Subscribe to Firestore order changes using a real-time listener.
4. Display:
   - order ID
   - customer/dealer name
   - date
   - total
   - payment status
   - order status
5. Build order detail view with items and delivery address.
6. Allow permitted status changes.
7. Update Firestore and show the change in the mobile order view.
8. Add loading, empty, and error states.
9. Deploy the admin panel to Vercel.
10. Configure production environment variables in Vercel.
11. Test the deployed URL, not only localhost.

### Critical demonstration
- Keep the mobile app, admin panel, and Firebase Console/Firestore visible.
- Place an order in the mobile app.
- The new order must appear in the admin panel **without refreshing**.
- Confirm the exact same order ID exists in Firestore.

### Gate
Do not proceed until the live Vercel admin panel receives a newly created mobile order in real time.

---

## Phase 5 — Dealer approval, wholesale ordering, and order history

**Goal:** Complete the separate dealer journey.

### Admin steps
1. Create dealer applications list.
2. Show business/contact details and application status.
3. Add Approve and Reject actions.
4. Update the dealer application status and user `dealerStatus`.
5. Record review timestamp and admin UID.
6. Ensure approval changes access without requiring a new account.

### Dealer mobile steps
1. Dealer logs in with the dealer account.
2. App checks dealer approval status from Firestore.
3. If pending/rejected, show the correct status screen.
4. If approved, show the same product catalog with wholesale prices.
5. Allow quantity selection and bulk ordering.
6. Validate stock and minimum quantity if you decide to define one.
7. Place order through the same order creation flow, storing `userRole: "Dealer"`.
8. Show dealer order history.

### Test cases
- New dealer application appears in admin.
- Admin approves dealer.
- Dealer can access the app and sees lower prices.
- Dealer can place a multi-item/bulk order.
- Dealer order appears in admin and Firestore.
- Dealer sees the order in their history.
- Rejected/pending dealer cannot place wholesale orders.

### Gate
Dealer approval must be an actual Firestore-backed state change, not a local UI toggle.

---

## Phase 6 — Service booking and admin service desk

**Goal:** Complete the service request workflow.

### Customer steps
1. Build a Service Booking screen.
2. Collect issue description, contact number, address, and preferred date.
3. Optionally associate the request with a purchased product.
4. Validate required fields.
5. Save a `services` document with `status: "pending"`.
6. Show the user's submitted service requests and their statuses.

### Admin steps
1. Build a Service Desk page.
2. List pending and historical service requests.
3. Open request details.
4. Update status to assigned, in progress, completed, or rejected.
5. Ensure the customer can see the updated status.

### Gate
A customer-created request must appear in the admin service desk and its status must sync back to the customer app.

---

## Phase 7 — Address/maps integration

**Goal:** Satisfy the map/address requirement with a free provider.

### Steps
1. Select one provider/library compatible with the chosen Expo/React Native setup.
2. Confirm the provider's current free-tier limits and whether an API key is required.
3. Display the map in the address selection screen.
4. Allow the user to select a location or marker.
5. Save latitude/longitude and the entered/formatted address to the order.
6. Show the saved address in order details and admin panel.
7. Handle permission denial and provider/network errors gracefully.

### Important
- Do not use Google Maps if it requires billing details for your intended setup.
- Do not claim map integration if the app only has a static map screenshot.
- If live geocoding is unavailable, allow manual address entry and clearly show that the pin coordinates are optional.

### Gate
The recording must show the user selecting/entering a delivery address and the resulting address saved on the order.

---

## Phase 8 — Email, SMS, and push notifications

**Goal:** Demonstrate notifications that arrive from real application events.

### Recommended event mapping

| Event | Channel | Recipient |
|---|---|---|
| Order placed | Email / push | Customer |
| Order status changed | Push / email | Customer |
| Dealer approved/rejected | Email / push | Dealer |
| Service request created/status changed | Email / push | Customer |
| Admin receives new order/service alert | Email (optional) | Admin |

### Steps
1. Build one reusable notification service per provider.
2. Trigger notification logic only after the corresponding Firestore operation succeeds.
3. Configure FCM/Expo-compatible push token registration.
4. Save each user's push token in their user document.
5. Test a push notification on a physical Android device.
6. Configure EmailJS template and send a test email.
7. Configure TextBee or a documented free SMS alternative and send a test SMS.
8. Handle provider errors without rolling back a successful order.
9. Avoid exposing provider secrets in the mobile app.

### Practical scope control
FCM is explicitly scored as part of Firebase integration, and email/SMS together are scored separately. Get at least one real, repeatable test for each channel. If a provider's free tier or device setup blocks delivery, document the exact limitation and a zero-cost alternative; do not show a fake “sent” toast.

### Gate
The recording should show actual notification evidence from the just-completed flow.

---

## Phase 9 — UI polish and app quality

**Goal:** Improve the visual score after the core flows work.

### Required polish
- Consistent typography, spacing, colors, and button styles.
- Responsive layouts for common Android screen sizes.
- Clear loading, empty, success, and error states.
- Product cards with relevant images.
- Product detail image zoom/lightbox if feasible.
- Smooth but restrained animations.
- Dark mode if feasible.
- Accessible labels and touch targets.

### Bonus prioritization
1. Dark mode.
2. Product image zoom/lightbox.
3. Small transition/press animations.
4. Referral system only if all mandatory requirements are already stable.

Do not spend the deadline building a referral feature while a required order or dealer flow is broken.

---

# 6. AI automation — n8n daily Instagram workflow

This is a separate mandatory deliverable. It must run automatically on a daily schedule and publish one product without a person manually pressing “Run”.

## 6.1 Product source sheet

Create a Google Sheet named `Califnco Daily Products` with columns:

| Column | Purpose |
|---|---|
| product_id | Unique product identifier |
| product_name | Product name |
| category | Product category |
| key_features | Main features |
| target_audience | Intended audience |
| product_image_reference | Optional reference image URL |
| posting_status | `pending`, `processing`, `posted`, `failed` |
| scheduled_date | Intended posting date |
| generated_image_url | Public URL after upload |
| generated_caption | Generated caption |
| instagram_media_id | Meta response ID |
| posted_at | Timestamp |
| error_message | Failure details |

Prepare multiple product rows so the workflow can run on subsequent days.

## 6.2 n8n workflow node plan

Build and test the workflow in this order:

```text
Schedule Trigger (daily)
        ↓
Read rows from Google Sheets
        ↓
Select the next eligible pending product
        ↓
Mark row as processing
        ↓
Create image prompt from product details
        ↓
AI image generation API
        ↓
Upload generated image to Cloudinary / ImgBB
        ↓
Generate caption + hashtags (Gemini / Groq)
        ↓
Validate image URL and caption
        ↓
Create Instagram media container (Meta Graph API)
        ↓
Wait / poll if required by Meta API
        ↓
Publish Instagram media container
        ↓
Update Google Sheet as posted
        ↓
Store media ID and posted timestamp
```

Add an error branch:
```text
Any node failure
      ↓
Update sheet row as failed
      ↓
Write error_message
      ↓
Notify owner (optional)
```

## 6.3 Detailed workflow instructions

### Step A — Schedule trigger
- Configure the workflow to run once every day.
- Choose and document the intended timezone (for example, Asia/Kolkata).
- Activate the workflow after testing.
- Ensure the Docker host and n8n instance remain running at the scheduled time. A locally hosted workflow cannot execute if the computer is powered off or Docker is stopped.

### Step B — Select product
- Read the sheet rows.
- Select exactly one row where `posting_status = pending`.
- If no eligible row exists, end gracefully and record that no product was available.
- Mark the selected row as `processing` to reduce duplicate posting risk.
- Do not randomly choose an already posted product unless the sheet explicitly permits reposting.

### Step C — Generate product image
- Construct a prompt from the product name, category, and features.
- Request a clean, commercial product photograph suitable for an e-commerce/Instagram post.
- Keep product identity accurate; do not generate unrelated products or fake brand marks.
- Use the selected image-generation API.
- If the suggested Hugging Face free inference option is unavailable or rate-limited, choose another zero-cost option and document it.

### Step D — Public image hosting
- Upload the generated image to Cloudinary or ImgBB.
- Verify the resulting URL is publicly accessible over HTTPS.
- Confirm that Meta can fetch the image from the URL.
- Save the URL in `generated_image_url`.

### Step E — Generate caption and hashtags
Use Gemini or Groq with a prompt similar to:

```text
You are writing an Instagram product post for a water purifier products business.

Product: {{product_name}}
Category: {{category}}
Features: {{key_features}}
Target audience: {{target_audience}}

Write:
1. A concise, useful promotional caption.
2. A clear call to action.
3. Relevant hashtags.

Rules:
- Do not invent certifications, performance claims, discounts, prices, or warranties.
- Do not make unsupported health or water-purity claims.
- Keep the tone professional and natural.
- Return only the caption and hashtags, ready for Instagram.
```

- Validate that the result is not empty.
- Save the generated caption to the sheet.
- Avoid repeating the same caption every day.

### Step F — Publish through Meta Graph API
- Confirm the Instagram account and Meta app meet current API publishing requirements.
- Use the correct account ID, permissions, access token, and API version.
- Create the media container using the public image URL and caption.
- Check the API response and any processing status.
- Publish the media container.
- Capture the returned media ID.
- Treat the post as successful only after Meta confirms publishing.
- Never write `posted` to the sheet merely because the request was sent.

### Step G — Update the sheet
On success:
- `posting_status = posted`
- save `generated_image_url`
- save `generated_caption`
- save `instagram_media_id`
- save `posted_at`
- clear `error_message`

On failure:
- `posting_status = failed`
- save a useful `error_message`
- retain enough data to retry safely without creating duplicate Instagram posts.

## 6.4 Automation test plan

- [ ] Run once manually in n8n during development.
- [ ] Confirm one pending row is selected.
- [ ] Confirm one AI image is generated.
- [ ] Confirm the hosted image URL is publicly accessible.
- [ ] Confirm caption and hashtags are generated.
- [ ] Confirm Meta publishes the post.
- [ ] Confirm the sheet is updated with the real media ID.
- [ ] Test an error case and ensure it is recorded.
- [ ] Activate the daily schedule.
- [ ] Demonstrate a scheduled trigger and a successful scheduled run in the recording.

**Important distinction:** A manual test run is useful during development, but the final evidence must also show the activated schedule and a scheduled execution. The assignment explicitly asks for a daily workflow that runs without manual input.

## 6.5 Instagram prerequisites to verify early
- Instagram professional account requirements.
- Correct Facebook/Meta account linkage.
- Meta app configuration and publishing permissions.
- Valid access token and token lifetime/refresh process.
- Current Graph API endpoint/version and media publishing requirements.
- Publicly accessible image URL.
- Any account or app review requirements that apply.

Do not invent or hardcode an API endpoint from an old tutorial. Verify the current Meta documentation when implementing.

---

# 7. Bonus — WhatsApp Status through WAHA

Only start this after the Instagram automation works.

1. Use a secondary number as instructed.
2. Run WAHA locally through Docker.
3. Pair the secondary WhatsApp account using the supported WAHA setup.
4. Reuse the day's product image and caption from the n8n workflow.
5. Add the WAHA status-publishing step after successful Instagram publishing, or as a separate branch.
6. Record the WAHA result separately from Instagram's result.
7. Test on the secondary account and confirm the status is visible.

Do not let the WhatsApp bonus delay the mandatory Instagram workflow. Confirm current WAHA capabilities and usage terms before implementation.

---

# 8. Testing strategy — test flows, not just screens

## 8.1 End-to-end test matrix

| ID | Test | Expected result |
|---|---|---|
| T01 | Customer registers | Auth user and Customer profile document created |
| T02 | Dealer registers | Dealer application created with pending status |
| T03 | Admin logs in | Admin dashboard is accessible only to Admin |
| T04 | Catalog loads | 50+ products display with relevant images |
| T05 | Customer opens product | Retail price displayed |
| T06 | Pending dealer opens catalog | Wholesale checkout is blocked |
| T07 | Admin approves dealer | Dealer status changes in Firestore |
| T08 | Approved dealer opens product | Lower dealer price displayed |
| T09 | Customer adds products to cart | Correct quantities and totals |
| T10 | Customer selects address | Address and coordinates saved |
| T11 | Razorpay test payment succeeds | Payment success flow completes |
| T12 | Order is created | One order document with a unique ID |
| T13 | Admin watches orders | New order appears without refresh |
| T14 | Firestore checked | Same order ID and details are present |
| T15 | Stock is updated | Stock decreases safely |
| T16 | Customer opens order history | New order appears |
| T17 | Dealer places bulk order | Dealer order appears in admin and dealer history |
| T18 | Customer books service | Service request appears in Firestore/admin |
| T19 | Admin updates service status | Customer sees updated status |
| T20 | Notification event occurs | Real email/SMS/push test is received |
| T21 | n8n daily workflow runs | One eligible product is processed |
| T22 | Instagram publishing succeeds | Real post appears on Instagram |
| T23 | Sheet is updated | Status, image URL, caption, media ID, timestamp saved |
| T24 | Error path is tested | Failure is recorded; no false success |
| T25 | Admin production URL is opened | Vercel deployment works |

## 8.2 Regression checklist before recording
- [ ] Customer login still works.
- [ ] Dealer login and approval still work.
- [ ] Admin login works on the deployed Vercel URL.
- [ ] No broken product images.
- [ ] No duplicate orders after repeated taps.
- [ ] Stock does not go negative.
- [ ] Firestore Security Rules are enabled and tested.
- [ ] Razorpay uses test credentials.
- [ ] Notifications are real, not simulated.
- [ ] n8n workflow is active.
- [ ] Instagram post is real and visible.
- [ ] All environment variables are configured in production.
- [ ] No secrets are committed to Git.

---

# 9. 48-hour execution schedule

This schedule is a prioritization guide, not a reason to rush integrations blindly. Start accounts/API prerequisites immediately because external approvals and credentials can be the biggest blockers.

| Time window | Focus | Must be working at the end |
|---|---|---|
| Hours 0–2 | Setup, Firebase, Expo, admin scaffold, Vercel, external account checks | Both apps start; Firebase project ready |
| Hours 2–6 | Auth, user roles, dealer pending state, Firestore schema/rules | Customer/dealer/admin access model works |
| Hours 6–11 | 50+ product seed data, image hosting, catalog and product detail | Catalog loads with correct images/prices |
| Hours 11–17 | Cart, address form/map, Razorpay test flow, order creation | Customer can place a test order |
| Hours 17–21 | Live admin orders, Firestore sync, order history | New order appears in admin without refresh |
| Hours 21–25 | Dealer approval, wholesale pricing, bulk order/history | Complete dealer journey |
| Hours 25–28 | Service booking and service desk | Service request sync works |
| Hours 28–32 | FCM, email, SMS integrations | At least one real test per channel |
| Hours 32–38 | n8n Docker, AI image, caption, public hosting, Meta publishing | One real Instagram post published |
| Hours 38–41 | Schedule activation, error handling, optional WAHA | Daily automation active; bonus if time |
| Hours 41–44 | UI polish, bug fixes, regression testing | Stable demo build |
| Hours 44–47 | Record 2:40–3:00 demo, verify links and deployment | Final recording and project links |
| Hour 47–48 | Final submission and buffer | Official submission completed |

### If time becomes tight
Use this priority order:
1. Customer login/catalog/cart/order creation.
2. Firestore order sync to live Vercel admin without refresh.
3. Dealer approval, wholesale price, bulk order, history.
4. 50+ relevant product records and good images.
5. Razorpay test flow.
6. Service booking/admin service desk.
7. Map/address.
8. FCM, email, SMS.
9. Scheduled AI Instagram workflow.
10. Bonus WhatsApp and extra polish.

However, **AI automation is mandatory**, not optional. Do not omit it from the final submission. Start its account/API prerequisite checks in the first two hours, and develop it in parallel once the main app foundation is stable.

---

# 10. How to work with your AI code editor

Use the editor as an implementation assistant, not as an autonomous developer that changes the whole repository without review.

## 10.1 Initial instruction to give the AI editor

Copy this prompt after adding this Markdown file to the project:

```text
You are my senior full-stack engineer and implementation mentor for the Califnco
Round 1 Software Developer assessment.

Read the entire CALIFNCO_ASSESSMENT_PLAN.md before changing any files.

Rules:
1. Treat the assignment requirements and acceptance checklists in that document
   as the source of truth.
2. Do not skip, silently simplify, or claim completion of a requirement that
   has not actually been implemented and tested.
3. Work phase by phase. Do not start a later phase until the current phase's
   acceptance criteria pass.
4. Before coding each phase:
   - inspect the existing repository;
   - explain the files you intend to create/change;
   - explain the implementation approach briefly;
   - identify dependencies, credentials, and external prerequisites.
5. Make small, maintainable changes. Do not rewrite unrelated working code.
6. Use TypeScript and clear types. Avoid `any` unless there is a documented
   reason.
7. Keep Firebase access in reusable service modules. Do not duplicate
   Firestore logic across screens.
8. Keep customer, dealer, and admin authorization enforced by Firebase
   Security Rules and trusted role data, not only by UI conditions.
9. Never expose secrets in client code or commit environment files.
10. Do not use fake success responses for Firebase, payments, notifications,
    maps, or Instagram publishing.
11. If a free-tier service is unavailable, stop and explain the blocker;
    propose a zero-cost alternative and document the choice before changing it.
12. After each implementation step:
    - run the relevant lint/typecheck/build/test commands;
    - fix errors before continuing;
    - tell me exactly what to test manually;
    - update the progress checklist in the plan.
13. Do not fabricate product image URLs, API responses, payment verification,
    Meta publishing results, or deployment success.
14. Keep the application usable on Android and ensure the admin panel is
    deployed to Vercel.
15. Explain important code decisions in beginner-friendly terms so I can
    confidently explain the project in the interview.

Start with Phase 0 only. Inspect the workspace and report the current state.
Do not implement all phases in one response.
```

## 10.2 Repeatable prompt for each phase

```text
Implement Phase [NUMBER] — [PHASE NAME] from CALIFNCO_ASSESSMENT_PLAN.md only.

First inspect the current code and compare it with the phase requirements.
List the exact files you will create or modify and the steps you will take.
Then implement the smallest complete solution.

Do not break completed phases. Do not add unrelated features.
Do not use mock success for integrations that are supposed to be real.

After coding:
1. Run typecheck/lint/build/tests available in this project.
2. Fix all errors introduced by your changes.
3. Give me a manual test checklist with exact steps.
4. Tell me which acceptance criteria are complete, incomplete, or blocked.
5. Update the progress checklist in CALIFNCO_ASSESSMENT_PLAN.md.
Wait for my confirmation before starting the next phase.
```

## 10.3 Debugging prompt

```text
Debug this issue without rewriting the application.

First reproduce or trace the issue from the provided error and relevant files.
Identify the root cause, not just the visible symptom.
Explain the cause briefly, then make the smallest safe fix.
Do not change unrelated files or remove existing functionality.
Run the relevant checks after the fix and give me exact manual verification steps.
If the issue depends on credentials, Firebase rules, provider configuration,
or device setup, identify that clearly instead of pretending it is a code bug.
```

## 10.4 Code review prompt

```text
Review the current implementation against CALIFNCO_ASSESSMENT_PLAN.md.

Check:
- requirement coverage;
- authentication and role authorization;
- Firestore schema consistency between mobile and admin;
- Firestore security rules;
- duplicate order and stock race conditions;
- payment status handling;
- loading/error/empty states;
- secret management;
- broken or irrelevant product images;
- Android compatibility;
- Vercel production configuration;
- n8n scheduling, retry/error handling, and actual Meta publishing.

Return findings ordered by severity:
Critical, High, Medium, Low.
Do not modify code until I approve the proposed fixes.
```

## 10.5 Important AI-editor working rules
- Ask it to inspect files before editing.
- Work on one phase at a time.
- Review diffs before accepting large edits.
- Run the app after each meaningful feature.
- Test on a physical Android device when device permissions, maps, notifications, or payment checkout are involved.
- Keep a known-good Git commit before risky integration work.
- Ask the editor to explain code you do not understand.
- Never paste production secrets into prompts or commit them.
- Keep a `KNOWN_ISSUES.md` file so blockers are not forgotten.
- Do not let the AI mark a requirement complete based only on code generation; require a test result.

---

# 11. Mandatory 2:40–3:00 screen-recording plan

The assignment requires a **live screen recording**, target approximately 2:40 and maximum 3:00. Screenshots or slides alone are not accepted. Do not cut or speed up the synchronization segment. Rehearse on the recording device first.

Prepare the phone, deployed admin panel, and Firebase Console before recording.

| Approx. time | Show | Action / proof |
|---|---|---|
| 0:00–0:10 | Overview | Phone, live admin panel, and Firebase Firestore visible side by side |
| 0:10–0:35 | Customer login + catalog | Log in, scroll catalog, open a product; show relevant image and optional zoom/dark mode |
| 0:35–0:55 | Cart + address/map | Add product to cart and select/enter delivery address on the map |
| 0:55–1:20 | Razorpay test payment | Complete the test checkout and show the success result |
| 1:20–1:40 | Live synchronization | Show the order appearing in admin **without refresh** and the same order ID in Firestore; hold the views for about five seconds |
| 1:40–1:55 | Notifications | Show the email/SMS/push notifications that just arrived |
| 1:55–2:20 | Dealer journey | Admin approves dealer; dealer logs in, shows wholesale price, places bulk order, and opens order history |
| 2:20–2:35 | Service desk | Show a service request in the admin panel and its status |
| 2:35–2:55 | AI automation | Show n8n schedule trigger + scheduled run, then the actual Instagram post with AI image and caption/hashtags |

The timing is tight. Keep navigation prepared and avoid typing long details during the recording. If the service desk cannot fit, show it briefly while preserving all explicitly requested views, especially the synchronization segment and automation.

### Recording quality checklist
- [ ] Recording is clear and readable.
- [ ] Total duration is no more than 3:00.
- [ ] Phone, admin panel, and Firestore are visible for the sync demonstration.
- [ ] Order appears in admin without a manual refresh.
- [ ] Same order ID is visible in Firestore.
- [ ] Do not cut or speed up the sync segment.
- [ ] Payment test success is visible.
- [ ] Notifications shown are real.
- [ ] Dealer approval and wholesale flow are visible.
- [ ] n8n schedule and actual Instagram post are visible.
- [ ] Recording link is accessible to anyone with the link.

---

# 12. Final submission checklist

Submit through the official Round 1 Submission Form linked in the invitation email.

- [ ] Android app build/install instructions or required app link.
- [ ] Live Vercel admin panel URL.
- [ ] Source-code repository link(s).
- [ ] n8n workflow export or documented workflow access/setup.
- [ ] Instagram post/account evidence as appropriate.
- [ ] Screen-recording link.
- [ ] README with setup instructions, stack, architecture, test accounts, and known limitations.
- [ ] `.env.example` files with variable names only; no actual secrets.
- [ ] Google Drive recording/project links set to **Anyone with the link can view**.
- [ ] Test credentials/instructions are documented safely.
- [ ] Verify every submitted link in a private/incognito browser window.
- [ ] Confirm the official submission form has been submitted.

## README must explain
1. Project overview.
2. Technology stack.
3. Mobile app setup and Android run/build steps.
4. Admin panel setup and live Vercel URL.
5. Firebase collections and role model.
6. How to create/use the demo customer, dealer, and admin accounts.
7. Razorpay test-mode setup and limitations.
8. Map provider and setup.
9. Email/SMS/FCM setup.
10. n8n Docker setup and workflow activation.
11. Meta/Instagram prerequisites.
12. Any free-tier substitutions and why they were selected.
13. Known limitations honestly.

---

# 13. Progress tracker

Update this table as work is completed. A phase is complete only after its tests pass.

| Phase | Status | Evidence / notes |
|---|---|---|
| 0. Workspace and service setup | Done | Monorepo, GitHub (`origin/main`), Firebase, Cloudinary, Razorpay Test Mode, Vercel, EmailJS, Cloudflare Workers AI, Gemini, Meta Graph API v27.0, and Docker n8n all configured and verified. |
| 1. Firebase and authentication | Done | Customer, Dealer, and Admin accounts tested live with role routing and Firestore Security Rules. |
| 2. 50+ product catalog | Done | 54 distinct products seeded in Firestore with 54/54 verified unique watermark-free Cloudinary HTTPS images (`0` missing, `0` duplicates, `0` broken). |
| 3. Cart, address, payment, orders | Done | Customer & Dealer retail/bulk orders placed live with atomic stock decrement, server-verified Razorpay test payments (`HMAC-SHA256`), and clean WebView checkout fix (`ee201c0`). |
| 4. Live Vercel admin and order sync | Done | Deployed at `https://admin-sigma-bay-72.vercel.app` with real-time `onSnapshot` Overview/Orders/Dealers/Service Desk/Catalog. |
| 5. Dealer approval and bulk ordering | Done | Admin approves Dealer -> wholesale prices unlock live -> bulk order (`₹23,640`) placed & synced. |
| 6. Service booking and service desk | Done | Atomic `setDoc` fix (`83beb72`) verified; mobile booking appears in Admin Service Desk & user history. |
| 7. Maps/address | Done | Free OpenStreetMap + Leaflet WebView picker with GPS and Nominatim reverse geocoding working on Android device. |
| 8. FCM, email, SMS | Configured — record proof | EmailJS configured & wired, `admin/api/send-sms.ts` deployed, Expo local notifications active (remote FCM requires EAS dev/preview APK on Expo SDK 53+). |
| 9. UI polish | Deferred (optional bonus) | Clean ocean-blue theme complete across mobile and admin; bonus dark mode/referral deferred per agreed scope. |
| 10. n8n daily Instagram automation | Done — activate schedule | Verified live in Docker n8n (`califnco-n8n`): `@califncoautomation` now has `posts=1` published automatically via Cloudflare Workers AI (`FLUX.1-schnell`) -> Cloudinary -> Gemini `3.5-flash-lite` -> Meta Graph API `v27.0` -> Google Sheet updated. |
| 11. WhatsApp Status bonus | Deferred | Not started per agreed mandatory-first scope. |
| 12. Regression and recording | Next | Activate n8n daily schedule + record 2:40–3:00 live demo + verify links in incognito. |
| 13. Final submission | Next | Submit via official Round 1 Submission Form. |

---

# 14. Final engineering principles

1. **One Firebase project:** Mobile and admin must read/write the same Firestore database.
2. **Real-time proof:** The admin panel must receive a new order without refresh.
3. **Role security:** Dealer pricing and admin controls must be protected by actual authorization, not just hidden UI.
4. **Reliable order flow:** Prevent duplicate orders, invalid stock updates, and false payment success.
5. **Relevant product data:** 50+ products must have appropriate names, categories, prices, and matching images.
6. **Real integrations:** Do not replace Firebase, Razorpay, FCM, email/SMS, maps, or Meta publishing with fake success screens.
7. **Scheduled automation:** The final n8n workflow must be active and scheduled, not merely a manually executed demo.
8. **Honest free-tier choices:** Verify current provider limits and document alternatives.
9. **Quality over quantity:** This principle is explicitly stated in the assignment. A complete working flow is better than many broken screens.
10. **Understand your code:** Be prepared to explain the architecture, Firestore model, role checks, order lifecycle, payment flow, and n8n workflow.

**Start with Phase 0. Do not ask the AI editor to build the entire project in one prompt.**

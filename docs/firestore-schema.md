# Shared Firestore Schema

Both `mobile/` and `admin/` MUST use these exact collection and field names.

## `users/{uid}`
- `uid: string`
- `name: string`
- `email: string`
- `phone: string`
- `role: "Customer" | "Dealer" | "Admin"`
- `dealerStatus?: "pending" | "approved" | "rejected"` (present only for `role === "Dealer"`)
- `businessName?: string` (optional for Dealer)
- `fcmTokens?: string[]`
- `createdAt: Timestamp`

## `products/{productId}`
- `id: string`
- `name: string`
- `category: "Purifier" | "Dispenser" | "Pump" | "Filter" | "Spare"`
- `description: string`
- `specs?: string[]`
- `imageUrl: string`
- `customerPrice: number` (INR)
- `dealerPrice: number` (INR, strictly less than `customerPrice`)
- `stock: number`
- `isActive: boolean`
- `createdAt: Timestamp`

## `orders/{orderId}`
- `id: string`
- `orderNumber: string` (e.g., `CLF-20261225-XXXX`)
- `userId: string`
- `userName: string`
- `userRole: "Customer" | "Dealer"`
- `items: Array<{ productId, productName, imageUrl, quantity, unitPrice, lineTotal }>`
- `subtotal: number`
- `deliveryAddress: { name, phone, addressLine, city, postalCode, latitude?, longitude? }`
- `paymentMethod: "Razorpay" | "CashOnDelivery"`
- `paymentStatus: "pending" | "paid" | "failed"`
- `razorpayOrderId?: string`
- `razorpayPaymentId?: string`
- `razorpaySignatureVerified?: boolean`
- `orderStatus: "placed" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled"`
- `createdAt: Timestamp`
- `updatedAt: Timestamp`

## `services/{serviceId}`
- `id: string`
- `userId: string`
- `customerName: string`
- `phone: string`
- `productId?: string`
- `productName?: string`
- `issue: string`
- `preferredDate: string`
- `address: string`
- `status: "pending" | "assigned" | "in_progress" | "completed" | "rejected"`
- `createdAt: Timestamp`
- `updatedAt?: Timestamp`

## `dealerApplications/{applicationId}`
- `id: string`
- `userId: string`
- `businessName: string`
- `contactName: string`
- `phone: string`
- `email: string`
- `address: string`
- `status: "pending" | "approved" | "rejected"`
- `createdAt: Timestamp`
- `reviewedAt?: Timestamp`
- `reviewedBy?: string`

## `notifications/{notificationId}`
- `id: string`
- `userId: string`
- `title: string`
- `body: string`
- `type: "order" | "dealer" | "service" | "general"`
- `read: boolean`
- `createdAt: Timestamp`

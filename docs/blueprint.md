# **App Name**: SecureParcel

## Core Features:

- Role-Based Access Control: Secure user authentication (Admin, Agent, Livreur) using Firebase Auth with Custom Claims, enforced by strict Firestore Security Rules to manage permissions.
- Agent Parcel Creation: Agents can create new parcels via a web interface, manually enter pricing details, which triggers backend services for unique tracking number generation, commission calculation, and QR code creation. Initial status: 'EN_ATTENTE'.
- Livreur Parcel Pickup Management: Couriers (Livreurs) can view parcels available for pickup from assigned stores, scan QR codes to confirm collection ('RECUPERE'), and access their personal delivery history.
- Admin Dashboard & Management: Admins have full oversight, managing all users (Agents, Livreur), defining tariff rules, assigning couriers to parcels, and accessing immutable audit logs.
- Real-time Parcel Status Updates: System to manage and update parcel statuses (e.g., 'EN_ATTENTE', 'RECUPERE', 'EN_TRANSIT', 'LIVRE'), ensuring critical fields cannot be modified after initial validation via server-side logic.
- Commission & Audit Log Review: Dedicated interfaces for Admins to access global audit logs and configure commission percentages, and for Agents to review their personal commissions.
- Tracking API Readiness: Underlying data model and server logic structured to easily expose a secure REST endpoint ('GET /track/{trackingNumber}') for future public and WhatsApp Business API integrations.

## Style Guidelines:

- Primary action color: A professional and trustworthy blue (#269DD9) to signify security and efficiency. (HSL: 200, 70%, 50%)
- Background color: A subtle, desaturated cool gray (#F0F2F5) to ensure a clean and modern canvas. (HSL: 200, 20%, 95%)
- Accent color: A deep, rich indigo (#1430B8) used sparingly for strong emphasis and critical calls to action, providing high contrast. (HSL: 230, 80%, 40%)
- Headlines and body text: 'Inter' (sans-serif) for its modern, highly readable, and neutral aesthetic, suitable for clear data presentation across the application.
- Clean, contemporary line icons with a minimalist style, clearly communicating actions (e.g., scan, assign, track) and status updates.
- A responsive, grid-based layout focused on clarity and data hierarchy, designed for efficient navigation and quick comprehension of parcel details and logistics workflows across different devices.
- Subtle and fluid UI transitions and micro-interactions for state changes, such as parcel status updates and menu navigation, enhancing user feedback and experience without distractions.
# JavanFoods Frontend (`university_food_system_frontend`)

Modern, responsive frontend for **JavanFoods** (`javan-foods.ir`) — a multi-role university food reservation, QR meal verification, and decision-support dashboard platform built with **Next.js 15**, **React 19**, **TypeScript**, and **Tailwind CSS**.

---

## Key Features

- **Role-Based Dashboards:**
  - **Student Dashboard (`/student-dashboard`):** Browse daily/weekly menus, reserve meals, manage balance/payments, and view QR tickets.
  - **Receiver Dashboard (`/receiver-dashboard`):** Fast QR-code scanning and meal distribution verification using device camera (`html5-qrcode` / `qr-scanner`).
  - **Admin Dashboard (`/admin-dashboard`):** Manage menus, users, distribution stats, and operational analytics with interactive charts (`Chart.js` & `Recharts`).
- **Persian / Jalali Calendar Support:** Built-in Jalali date pickers and formatting (`date-fns-jalali`, `jalaali-js`, `react-multi-date-picker`).
- **Authentication & Flows:** Sign-up, forgot password, profile editing (`/edit-profile`), and payment flows (`/payment`).
- **Accessible & Modern UI:** Built with **Radix UI** primitives, **Tailwind CSS**, **Framer Motion** animations, and toast notifications.
- **PWA-Ready:** Includes web app manifest (`app/manifest.ts`) for mobile-friendly installation.

---

## Project Structure

```text
university_food_system_frontend/
├── app/
│   ├── admin-dashboard/      # Admin analytics & operations UI
│   ├── receiver-dashboard/   # QR scanner & meal delivery verification UI
│   ├── student-dashboard/    # Menu browsing, reservations & tickets
│   ├── payment/              # Payment & transaction views
│   ├── edit-profile/         # Profile management
│   ├── sign-up/              # User registration
│   ├── forgot-password/      # Password recovery flow
│   ├── contexts/             # React context providers
│   └── manifest.ts           # Web app manifest
├── components/               # Reusable UI components
├── lib/                      # API client & helper utilities
├── public/                   # Static assets
├── tests/                    # Node test suite
├── DEPLOYMENT.md             # Deployment notes
└── next.config.ts            # Next.js configuration
```

---

## Tech Stack

- **Framework:** Next.js 15 · React 19 · TypeScript
- **Styling & UI:** Tailwind CSS · Radix UI · Lucide React · Framer Motion
- **Forms & Validation:** React Hook Form · Zod
- **Data & Charts:** Axios · Chart.js (`react-chartjs-2`) · Recharts
- **QR & Dates:** `html5-qrcode` · `qrcode.react` · `date-fns-jalali` · `jalaali-js`
- **Testing:** Node built-in test runner (`node --test`)

---

## Getting Started

```bash
# 1. Clone the repository
git clone https://github.com/amirsahebi/university_food_system_frontend.git
cd university_food_system_frontend

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js dev server (`0.0.0.0`) |
| `npm run build` | Build production bundle |
| `npm run start` | Run production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run tests in `tests/**/*.test.mjs` |

---

## Related Repository

- **Backend (Django 5.1 + DRF + Celery):** [`university_food_system`](https://github.com/amirsahebi/university_food_system)
- **Live Site:** [javan-foods.ir](https://javan-foods.ir)

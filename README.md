# 💪 X FITNESS — Gym Management System

A full-stack Gym Management System built with **Node.js**, **Express**, and **MongoDB**. Manage members, trainers, attendance, payments, and health records from a clean web dashboard.

---

## 🚀 Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Backend    | Node.js, Express.js               |
| Database   | MongoDB + Mongoose ODM            |
| Auth       | JWT (JSON Web Tokens) + bcryptjs  |
| Frontend   | HTML, CSS, Vanilla JavaScript     |
| Dev Tool   | Nodemon                           |

---

## 📁 Project Structure

```
XFitness_Backend_Updated/
├── public/                  # Frontend files (served statically)
│   ├── index.html           # Login / Register page
│   ├── style.css            # Login page styles
│   ├── script.js            # Login page JS
│   ├── dashboard.html       # Main dashboard
│   ├── dashboard.css        # Dashboard styles
│   └── dashboard.js         # Dashboard JS (all API calls)
│
├── models/                  # Mongoose schemas
│   ├── User.js              # Admin/staff accounts
│   ├── Member.js            # Gym members
│   ├── Trainer.js           # Trainers
│   ├── Attendance.js        # Attendance records
│   ├── Payment.js           # Payment records
│   └── Health.js            # BMI / health records
│
├── routes/                  # Express API routes
│   ├── auth.js              # Login, Register, /me
│   ├── members.js           # CRUD for members
│   ├── trainers.js          # CRUD + salary management
│   ├── attendance.js        # Mark & view attendance
│   ├── payments.js          # Record & view payments
│   ├── health.js            # BMI calculation & records
│   └── dashboard.js         # Summary stats
│
├── middleware/
│   └── auth.js              # JWT verification middleware
│
├── seedData.js              # Seeds default admin + sample data
├── server.js                # App entry point
├── package.json
└── .env                     # Environment variables
```

---

## ⚙️ Setup & Installation

### Prerequisites
- [Node.js](https://nodejs.org/) v16 or higher
- [MongoDB](https://www.mongodb.com/try/download/community) running locally (or MongoDB Atlas URI)

### Steps

```bash
# 1. Clone or extract the project
cd XFitness_Backend_Updated

# 2. Install dependencies
npm install

# 3. Configure environment (edit .env if needed)
# Default .env is ready to use with local MongoDB

# 4. Start the server
npm start          # production
# OR
npm run dev        # development (auto-restart with nodemon)
```

Then open your browser at: **http://localhost:3000**

---

## 🔧 Environment Variables (`.env`)

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/xfitness_db
JWT_SECRET=xfitness_secret_key_2026
JWT_EXPIRE=7d
```

> Change `JWT_SECRET` to a strong random string in production.

---

## 🔑 Default Login Credentials

On first run, the system auto-seeds an admin account:

| Field    | Value      |
|----------|------------|
| Username | `admin`    |
| Password | `admin123` |

> You can register additional admin/staff accounts from the Sign Up page.

---

## 📡 API Reference

All protected routes require the header:
```
Authorization: Bearer <token>
```

### Auth
| Method | Endpoint              | Description              | Auth Required |
|--------|-----------------------|--------------------------|---------------|
| POST   | `/api/auth/login`     | Login, returns JWT token | ❌            |
| POST   | `/api/auth/register`  | Register new account     | ❌            |
| GET    | `/api/auth/me`        | Get current user info    | ✅            |

### Members
| Method | Endpoint             | Description                   |
|--------|----------------------|-------------------------------|
| GET    | `/api/members`       | List all members (+ search)   |
| POST   | `/api/members`       | Add new member                |
| PUT    | `/api/members/:id`   | Update member details         |
| DELETE | `/api/members/:id`   | Remove member                 |

### Trainers
| Method | Endpoint                  | Description              |
|--------|---------------------------|--------------------------|
| GET    | `/api/trainers`           | List all trainers        |
| POST   | `/api/trainers`           | Add new trainer          |
| PUT    | `/api/trainers/:id/pay`   | Mark salary as paid      |
| DELETE | `/api/trainers/:id`       | Remove trainer           |

### Attendance
| Method | Endpoint           | Description                          |
|--------|--------------------|--------------------------------------|
| GET    | `/api/attendance`  | Get records (filter by date/type)    |
| POST   | `/api/attendance`  | Mark attendance for member/trainer   |

### Payments
| Method | Endpoint              | Description                  |
|--------|-----------------------|------------------------------|
| GET    | `/api/payments`       | List recent 100 payments     |
| POST   | `/api/payments`       | Record a payment             |
| GET    | `/api/payments/summary` | Collection stats summary   |

### Health / BMI
| Method | Endpoint        | Description                          |
|--------|-----------------|--------------------------------------|
| GET    | `/api/health`   | Get health records (filter by name)  |
| POST   | `/api/health`   | Log weight/height, auto-calc BMI     |

### Dashboard
| Method | Endpoint              | Description              |
|--------|-----------------------|--------------------------|
| GET    | `/api/dashboard/stats`| Full summary statistics  |

---

## 🎯 Features

- **Member Management** — Register members with tier (Basic / Gold / VIP), assign trainers, track payment status
- **Trainer Management** — Add trainers, track salary and payment status
- **Attendance** — Mark daily attendance for members and trainers (Present / Absent / Late)
- **Payments** — Record fee collections, view pending dues and collection rate
- **Health & BMI** — Log weight/height, auto-calculate BMI with category (Underweight / Normal / Overweight / Obese)
- **Dashboard Stats** — Live counts of active members, today's attendance, revenue, tier breakdown
- **JWT Auth** — Secure token-based login; all API routes are protected

---

## 💳 Membership Tiers & Fees

| Tier  | Monthly Fee |
|-------|-------------|
| Basic | Rs 1,500    |
| Gold  | Rs 3,000    |
| VIP   | Rs 5,000    |

---

## 📦 Scripts

```bash
npm start      # Start server with Node
npm run dev    # Start with Nodemon (auto-restart on file change)
```

---

## 🌱 Sample Data

On first startup, the system automatically seeds:
- 1 admin user (`admin / admin123`)
- 5 sample members (mix of tiers and payment statuses)
- 3 sample trainers

---

## 📝 Notes

- Attendance time is recorded automatically based on server time at the moment of marking.
- Member status (Active / Expired / Pending) is calculated based on `lastPaymentDate` — members expire after 30 days.
- BMI category follows standard WHO guidelines.
- The `config/` folder is reserved for future DB configuration abstraction.

# 💪 X FITNESS — Gym Management System
### Node.js + Express + MongoDB Backend

---

## ⚡ Quick Start (3 Steps)

```bash
# Step 1 - Dependencies install karo
npm install

# Step 2 - MongoDB chalu karo (PC par installed hona chahiye)
# Windows: net start MongoDB
# Mac/Linux: sudo systemctl start mongod

# Step 3 - Server chalao
npm start
```

**Browser mein kholo → http://localhost:3000**

---

## 🔑 Default Login

| Username | Password |
|----------|----------|
| admin    | admin123 |

---

## 📁 Project Structure

```
XFitness_Backend/
├── server.js        ← Main server
├── seedData.js      ← Sample data (auto loads)
├── .env             ← DB settings
├── package.json
│
├── models/          ← MongoDB Schemas
│   ├── User.js
│   ├── Member.js
│   ├── Trainer.js
│   ├── Attendance.js
│   ├── Payment.js
│   └── Health.js
│
├── routes/          ← API Endpoints
│   ├── auth.js
│   ├── members.js
│   ├── trainers.js
│   ├── attendance.js
│   ├── payments.js
│   ├── health.js
│   └── dashboard.js
│
├── middleware/
│   └── auth.js      ← JWT verification
│
└── public/          ← Frontend
    ├── index.html   ← Login page
    ├── style.css
    ├── script.js    ← Login API
    ├── dashboard.html
    ├── dashboard.css
    └── dashboard.js ← Dashboard API
```

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login |
| POST | /api/auth/register | Register |
| GET | /api/members | All members |
| POST | /api/members | Add member |
| PUT | /api/members/:id | Update member |
| DELETE | /api/members/:id | Delete member |
| GET | /api/trainers | All trainers |
| POST | /api/trainers | Add trainer |
| GET | /api/attendance | Attendance |
| POST | /api/attendance | Mark attendance |
| GET | /api/payments | All payments |
| POST | /api/payments | Record payment |
| POST | /api/health | Save BMI |
| GET | /api/dashboard/stats | Stats |

---

## 🔧 .env Settings

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/xfitness_db
JWT_SECRET=xfitness_secret_key_2026
JWT_EXPIRE=7d
```

---

**X FITNESS Gym Management — Node.js + Express + MongoDB**

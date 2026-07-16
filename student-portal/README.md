# Student Portal Management System

A full-stack Student Portal built with **plain HTML/CSS/JavaScript** on the front end and **Node.js + Express + SQLite** on the back end. Supports three roles — **Student**, **Teacher**, and **Admin** — each with their own dashboard.

## Features

**Student**
- Register / log in
- View profile
- Browse & enroll in courses
- View attendance history
- View grades
- View & pay fees (simulated payment)
- View weekly timetable
- View notifications/announcements

**Teacher**
- View assigned courses & roster
- Mark attendance per course/date
- Enter exam grades for students
- Post notifications to students
- View teaching timetable

**Admin**
- Dashboard with key stats (students, teachers, courses, unpaid fees)
- Manage users (create/delete students, teachers, admins)
- Manage courses (create, assign teachers, delete)
- Manage fee records for students
- Manage the class timetable
- Broadcast notifications to any audience

## Tech Stack

- **Frontend:** HTML5, CSS3, vanilla JavaScript (fetch API, localStorage for session)
- **Backend:** Node.js, Express
- **Database:** SQLite (file-based, zero config)
- **Auth:** JWT (JSON Web Tokens) + bcrypt password hashing

## Project Structure

```
student-portal/
├── backend/
│   ├── config/db.js          # SQLite connection + schema
│   ├── middleware/auth.js    # JWT auth & role guard
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── student.routes.js
│   │   ├── teacher.routes.js
│   │   └── admin.routes.js
│   ├── server.js             # App entry point
│   ├── seed.js                # Sample data loader
│   ├── package.json
│   └── .env
└── frontend/
    ├── index.html             # Login / Register
    ├── student.html
    ├── teacher.html
    ├── admin.html
    ├── css/style.css
    └── js/
        ├── api.js             # Shared fetch helper
        ├── login.js
        ├── student.js
        ├── teacher.js
        └── admin.js
```

## Setup & Run

1. **Install dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **(Optional but recommended) Seed sample data**
   ```bash
   npm run seed
   ```
   This creates demo accounts (password `password123` for all):
   - `admin@portal.com`
   - `teacher@portal.com`
   - `student@portal.com`

   It also creates a sample course, enrollment, grade, attendance entry, fee record, notification, and timetable slot.

3. **Start the server**
   ```bash
   npm start
   ```
   The app will be available at **http://localhost:5000** — the Express server serves the frontend directly, so you don't need a separate frontend server.

4. **Log in** using one of the seeded accounts, or register a new account from the login page (you can register as any role for testing purposes).

## Notes

- The SQLite database file (`database.sqlite`) is created automatically inside `backend/` the first time the server runs.
- The JWT secret lives in `backend/.env` — change it before deploying anywhere real.
- Fee "payment" is simulated (no real payment gateway is integrated) — clicking **Pay Now** simply marks the fee record as paid. Swapping in a real gateway (Stripe, Razorpay, etc.) would only require changing the `/api/student/fees/:feeId/pay` route.
- This is a learning/demo-grade project — for production use you'd want things like rate limiting, input validation/sanitization, refresh tokens, HTTPS, and a hosted database.

## Possible Extensions

- Password reset via email
- File uploads (assignments, profile pictures)
- Real-time notifications (WebSockets)
- Pagination & search on admin tables
- Export grades/attendance to PDF or CSV

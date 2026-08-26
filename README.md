# 🎓 Teacher Scheduling & Timetable Management System

[![React](https://img.shields.io/badge/Frontend-React%2018-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%20%7C%20Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MySQL](https://img.shields.io/badge/Database-MySQL%208.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

A full-stack institutional web application built to automate timetable management, teacher scheduling, conflict detection, and departmental workload distribution.

---

## 📑 Table of Contents

- [Key Features & Role Capabilities](#-key-features--role-capabilities)
  - [👑 Super Admin](#1--super-admin-dashboard)
  - [🏢 Head of Department (HOD)](#2--head-of-department-hod-dashboard)
  - [👨‍🏫 Teacher](#3--teacher-dashboard)
- [⚙️ System Architecture & Tech Stack](#-system-architecture--tech-stack)
- [🗄️ Database Architecture & Storage Location](#️-database-architecture--storage-location)
  - [Physical Storage Location on Disk](#where-is-the-database-stored-on-disk)
  - [Entity-Relationship & Tables](#database-tables--schema)
  - [Scheduling Rules & Conflict Prevention Engine](#intelligent-scheduling-rules--constraints)
- [🚀 Quick Start & Installation Guide](#-quick-start--installation-guide)
  - [1. Prerequisites](#1-prerequisites)
  - [2. Database Setup](#2-database-setup)
  - [3. Backend Setup](#3-backend-setup)
  - [4. Frontend Setup](#4-frontend-setup)
- [📡 API Endpoints Reference](#-api-endpoints-reference)
- [📂 Project Structure](#-project-structure)

---

## 🌟 Key Features & Role Capabilities

### 1. 👑 Super Admin Dashboard
- **Teacher & Staff Management**: Add, update, and remove teachers and assign roles (`admin`, `hod`, `teacher`).
- **Department Administration**: Create and delete academic departments (e.g., Computer Science, Mathematics).
- **Classroom & Lab Management**: Add and manage lecture halls, labs, and rooms across campus.
- **Safety Safeguards**: Built-in protections preventing admins from accidentally deleting themselves or removing the last system administrator.

### 2. 🏢 Head of Department (HOD) Dashboard
- **Subject Management**: Add and maintain departmental curriculum subjects.
- **Visual Timetable Builder**: Interactive weekly scheduling grid (Monday through Saturday, 8 time slots daily).
- **Conflict Prevention Engine**: Real-time validation preventing double-booking of rooms or teachers.
- **Workload Enforcement**: Automatic limits on daily and weekly class loads per teacher.
- **Department Timetable Overview**: Complete department-wide schedule visualization.

### 3. 👨‍🏫 Teacher Dashboard
- **Personal Weekly Timetable**: Clean, dedicated view of assigned lectures, subjects, time slots, and room locations.
- **Live Class Slot Mapping**: Real-time indication of current and upcoming lectures.

---

## ⚙️ System Architecture & Tech Stack

```mermaid
graph TD
    A[React Client / Browser - Port 3000] -->|Axios REST API Calls| B[Node.js / Express Server - Port 5000]
    B -->|MySQL Connection Pool| C[(MySQL Database: teacher_scheduling)]
```

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, React Router v6, Axios, Modern CSS |
| **Backend** | Node.js, Express.js (v5), `mysql2` client, CORS middleware |
| **Database** | MySQL 8.0 Server (Relational DB with foreign key constraints & cascading deletes) |

---

## 🗄️ Database Architecture & Storage Location

### Where is the Database Stored on Disk?

The application connects to a MySQL 8.0 service running locally. On your Windows machine, MySQL physically stores the database files in:

```
C:\ProgramData\MySQL\MySQL Server 8.0\Data\teacher_scheduling\
```

> ℹ️ **Note on `C:\ProgramData`**: This is a hidden Windows system directory. To view it in File Explorer, enable **View > Show > Hidden items**. Inside, MySQL stores data as InnoDB tablespace files (`.ibd` and table metadata).

### Database Tables & Schema

The database `teacher_scheduling` consists of 5 relational tables:

1. **`departments`**: Stores institutional departments (`id`, `department_name`).
2. **`rooms`**: Classrooms, lecture halls, and labs (`id`, `room_name`).
3. **`teachers`**: User credentials and department assignments (`id`, `name`, `email`, `password`, `role`, `department_id`).
4. **`subjects`**: Courses offered per department (`id`, `subject_name`, `department_id`).
5. **`schedule`**: Weekly schedule allocations (`id`, `teacher_id`, `subject_id`, `room_id`, `day`, `slot`).

The full SQL initialization script is available in [`database.sql`](./database.sql).

### Intelligent Scheduling Rules & Constraints

The scheduling engine enforces strict academic constraints at the API level:
- 🚫 **No Double Booking**: A teacher or room cannot be booked in the same day/slot twice.
- 🍱 **Lunch Break Constraint**: A teacher cannot have back-to-back classes in both Slot 5 (12:00-1:00) and Slot 6 (1:00-2:00).
- ⏱️ **Daily Workload Limit**: Maximum **6 classes** per day per teacher.
- 📊 **Weekly Workload Limit**: Maximum **28 classes** per week per teacher.
- 🔒 **Department Boundary Isolation**: HODs can only assign teachers and subjects belonging to their own department.

---

## 🚀 Quick Start & Installation Guide

### 1. Prerequisites
- **Node.js** (v18 or higher) — [Download Node.js](https://nodejs.org/)
- **MySQL Server** (v8.0) — [Download MySQL](https://dev.mysql.com/downloads/installer/)

---

### 2. Database Setup

1. Open your MySQL client (e.g. MySQL Workbench or Command Line Client).
2. Execute the included [`database.sql`](./database.sql) file:
```sql
SOURCE path/to/teacher-schedule-prjt/database.sql;
```
3. Update MySQL credentials in [`backend/server.js`](./backend/server.js) (lines 15-20) if your password differs:
```javascript
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'your_mysql_password',
  database: 'teacher_scheduling'
});
```

---

### 3. Backend Setup

Open a terminal window:
```powershell
cd backend
npm install
node server.js
```
The server will start on **`http://localhost:5000`**.

---

### 4. Frontend Setup

Open a second terminal window:
```powershell
cd frontend
npm install
npm start
```
The application will launch automatically in your browser at **`http://localhost:3000`**.

---

## 📡 API Endpoints Reference

### 🔐 Authentication
- `POST /login` — Authenticate user and return role/department info.

### 👑 Admin Endpoints
- `GET /teachers` — Retrieve list of all registered teachers & admins.
- `POST /add-teacher` — Create new teacher, HOD, or admin user.
- `PUT /teacher/:id` — Update teacher details and credentials.
- `DELETE /teacher/:id` — Remove teacher account (with protection against self/last-admin deletion).
- `GET /departments` | `POST /add-department` | `DELETE /department/:id` — Department management.
- `GET /rooms` | `POST /add-room` | `DELETE /room/:id` — Room management.

### 🏢 HOD Endpoints
- `GET /subjects?department_id=X` — List subjects in department.
- `POST /add-subject` | `DELETE /subject/:id` — Subject creation and removal.
- `GET /hod-teachers?department_id=X` — List teachers belonging to HOD's department.
- `POST /schedule` — Assign timetable slot with automated conflict & workload checks.
- `DELETE /schedule/:id` — Remove a scheduled class.
- `GET /dept-schedule?department_id=X` — Fetch full department timetable.

### 👨‍🏫 Teacher Endpoints
- `GET /teacher-schedule/:id` — Fetch personal weekly timetable for logged-in teacher.

---

## 📂 Project Structure

```
teacher-scheduling-system/
├── database.sql               # Full MySQL database schema dump
├── README.md                  # Comprehensive documentation
├── .gitignore                 # Root Git ignore rules
│
├── backend/                   # Express.js REST API Backend
│   ├── package.json           # Backend dependencies (express, mysql2, cors)
│   └── server.js              # API routes, business logic & DB connection
│
└── frontend/                  # React.js Single Page Application
    ├── package.json           # Frontend dependencies (react, react-router-dom, axios)
    ├── public/                # Static assets & HTML template
    └── src/
        ├── api.js             # Axios base instance configuration
        ├── App.js             # Application router & navigation
        ├── index.css          # Global styling
        └── pages/
            ├── LoginPage.js        # Role-based login screen
            ├── AdminDashboard.js   # Admin management panel
            ├── HodDashboard.js     # Timetable scheduling & builder
            └── TeacherDashboard.js # Teacher personal timetable view
```

---

## 📄 License
This project is open source and available under the [MIT License](LICENSE).

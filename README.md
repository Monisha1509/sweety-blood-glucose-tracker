# Sweety – Blood Glucose Tracker

A full-stack blood glucose tracking application built with React, Node.js, Express.js, and PostgreSQL. Users can securely record, manage, and monitor their daily blood glucose readings.

## Features

- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- User-specific glucose records.
- Add, view, edit, and delete glucose readings.
- Four daily time slots:
  - Morning (fasting)
  - After breakfast
  - After lunch
  - After dinner
- Glucose validation between 40 and 600 mg/dL.
- Maximum four readings per day.
- Duplicate time-slot prevention.
- Future-date prevention.
- Daily, month-to-date, and previous-month reports.
- Maximum, minimum, and average glucose statistics.
- Glucose trend chart using Recharts.
- Reading history with pagination.

## Technology Stack

### Frontend

- React
- Vite
- CSS
- Recharts

### Backend

- Node.js
- Express.js
- PostgreSQL
- bcrypt
- JSON Web Token (JWT)
- pg

## Project Structure

```text
sweety/
├── client/
│   └── frontend/
│       ├── src/
│       │   ├── App.jsx
│       │   ├── App.css
│       │   ├── index.css
│       │   └── main.jsx
│       ├── package.json
│       └── ...
├── server/
│   ├── db.js
│   ├── server.js
│   ├── seed.js
│   ├── package.json
│   └── .env.example
├── .gitignore
└── README.md
```

## Prerequisites

Before running this project, install:

- Node.js and npm
- PostgreSQL
- Git

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd sweety
```

### 2. Database setup

1. Open PostgreSQL using pgAdmin.
2. Create a database named `sweety_db`.
3. Create the `users` and `readings` tables with the required columns and constraints.

### 3. Backend setup

Open a terminal in the main project folder:

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder using the following configuration:

```env
DB_USER=your_postgres_username
DB_HOST=localhost
DB_NAME=sweety_db
DB_PASSWORD=your_postgres_password
DB_PORT=5432
JWT_SECRET=your_secret_key
```

Replace the placeholder values with your local PostgreSQL credentials and a secure JWT secret.

### 4. Insert demo data

Make sure you are inside the `server` folder:

```bash
npm run seed
```

### 5. Start the backend

From the `server` folder:

```bash
npm start
```

For development with automatic server restarts:

```bash
npm run dev
```

### 6. Start the frontend

Open a separate terminal from the main project folder:

```bash
cd client/frontend
npm install
npm run dev
```

Open the local URL displayed in the terminal by Vite.

## Demo Login

The seed script creates the following demo account:

- **Email:** demo@sweety.com
- **Password:** Demo@123

## API Endpoints

| Method | Endpoint                         | Description                           |
| ------ | -------------------------------- | ------------------------------------- |
| POST   | `/register`                      | Register a user                       |
| POST   | `/login`                         | User login                            |
| POST   | `/readings`                      | Add a glucose reading                 |
| GET    | `/readings`                      | Get the authenticated user's readings |
| PUT    | `/readings/:id`                  | Update a glucose reading              |
| DELETE | `/readings/:id`                  | Delete a glucose reading              |
| GET    | `/reports/daily?date=YYYY-MM-DD` | Get daily report                      |
| GET    | `/reports/month-to-date`         | Get current month report              |
| GET    | `/reports/previous-month`        | Get previous month report             |

Protected endpoints require a valid JWT authentication token.

## Security and Validation

- User passwords are hashed using bcrypt.
- JWT is used for authentication.
- Users can access only their own glucose readings.
- Glucose values must be between 40 and 600 mg/dL.
- Duplicate readings for the same date and time slot are prevented.
- Future dates are not allowed.
- A maximum of four readings is allowed per day.

## Future Improvements

- Docker support.
- Automated frontend and backend tests.
- Redis caching.
- BullMQ background jobs.
- Additional healthcare reporting features.

## Author

Developed as a full-stack project assignment.

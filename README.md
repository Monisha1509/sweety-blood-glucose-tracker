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
sweety-blood-glucose-tracker/
├── client/
│   └── frontend/
│       ├── src/
│       │   ├── assets/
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
├── screenshots/
│   ├── dashboard.png
│   ├── login.png
│   ├── register.png
│   ├── daily-report.png
│   ├── monthly-report.png
│   ├── previous-month.png
│   ├── validation-daily-limit.png
│   ├── validation-duplicate.png
│   ├── validation-future-date.png
│   ├── validation-max-value.png
│   └── validation-min-value.png
├── .gitignore
└── README.md
```

## Prerequisites

Before running this project, install:

- Node.js and npm
- PostgreSQL
- Git

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Monisha1509/sweety-blood-glucose-tracker.git
cd sweety-blood-glucose-tracker
```

### 2. Database Setup

1. Open PostgreSQL using pgAdmin.
2. Create a database named `sweety_db`.
3. Open the Query Tool for `sweety_db`.
4. Execute the following SQL statements.

#### Create Users Table

```sql
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### Create Readings Table

```sql
CREATE TABLE IF NOT EXISTS readings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reading_date DATE NOT NULL,
    time_slot VARCHAR(30) NOT NULL
        CHECK (time_slot IN (
            'Morning (fasting)',
            'After breakfast',
            'After lunch',
            'After dinner'
        )),
    glucose_value INTEGER NOT NULL
        CHECK (glucose_value BETWEEN 40 AND 600),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, reading_date, time_slot)
);
```

The database constraints ensure valid glucose values, prevent duplicate time slots for the same user and date, and automatically delete a user's readings when that user is deleted.

### 3. Backend Setup

Open a terminal in the project folder:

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

**Important:** Do not upload your actual `.env` file or database credentials to GitHub.

### 4. Insert Demo Data

Make sure you are inside the `server` folder:

```bash
npm run seed
```

This command runs the seed script and inserts demo data into the database.

### 5. Start the Backend

From the `server` folder:

```bash
npm start
```

For development with automatic server restarts:

```bash
npm run dev
```

### 6. Start the Frontend

Open a separate terminal from the main project folder:

```bash
cd client/frontend
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Demo Login

The seed script creates the following demo account:

- **Email:** demo@sweety.com
- **Password:** Demo@123

## API Endpoints

| Method | Endpoint                                  | Description                       |
| ------ | ----------------------------------------- | --------------------------------- |
| POST   | `/register`                               | Register a user                   |
| POST   | `/login`                                  | User login                        |
| POST   | `/readings`                               | Add a glucose reading             |
| GET    | `/readings`                               | Get authenticated user's readings |
| PUT    | `/readings/:id`                           | Update a glucose reading          |
| DELETE | `/readings/:id`                           | Delete a glucose reading          |
| GET    | `/reports/daily?date=YYYY-MM-DD`          | Get daily report                  |
| GET    | `/reports/month-to-date?date=YYYY-MM-DD`  | Get month-to-date report          |
| GET    | `/reports/previous-month?date=YYYY-MM-DD` | Get previous-month report         |

Protected endpoints require a valid JWT authentication token.

## Security and Validation

- User passwords are hashed using bcrypt.
- JWT is used for authentication.
- Users can access only their own glucose readings.
- Glucose values must be whole numbers between 40 and 600 mg/dL.
- Duplicate readings for the same date and time slot are prevented.
- Future dates are not allowed.
- A maximum of four readings is allowed per day.

## Testing

The application was manually tested for the following:

- User registration and login.
- Adding, viewing, editing, and deleting glucose readings.
- Glucose value validation (40–600 mg/dL).
- Duplicate time-slot prevention.
- Future-date prevention.
- Maximum four readings per day.
- Daily report.
- Month-to-date report.
- Previous-month report.
- Reading history pagination.

Automated test cases are not currently configured.

## Application Screenshots

### 1. Sweety Dashboard

![Sweety Dashboard](screenshots/dashboard.png)

### 2. Login

![Login](screenshots/login.png)

### 3. Registration

![Registration](screenshots/register.png)

### 4. Daily Report

![Daily Report](screenshots/daily-report.png)

### 5. Monthly Report

![Monthly Report](screenshots/monthly-report.png)

### 6. Previous Month Report

![Previous Month Report](screenshots/previous-month.png)

### 7. Validation Screenshots

#### Duplicate Reading Prevention

![Duplicate Reading Validation](screenshots/validation-duplicate.png)

#### Daily Reading Limit

![Daily Reading Limit](screenshots/validation-daily-limit.png)

#### Future Date Prevention

![Future Date Prevention](screenshots/validation-future-date.png)

#### Maximum Glucose Value

![Maximum Glucose Value](screenshots/validation-max-value.png)

#### Minimum Glucose Value

![Minimum Glucose Value](screenshots/validation-min-value.png)

## Project Demo Video

Watch the 2–3 minute demonstration of the Sweety Blood Glucose Tracker application:

[**Watch Sweety Project Demo Video**](https://drive.google.com/file/d/1vaMByePzr0tg_m3koWLkLyyOIy5kRONC/view?usp=drive_link)

## Future Improvements

- Docker support.
- Automated frontend and backend tests.
- Redis caching.
- BullMQ background jobs.
- API-level pagination.
- Additional healthcare reporting features.
- Optimize chart rendering and application performance.

## Author

Developed as a full-stack project assignment.

## Notes

### Assumptions

- Each user can record a maximum of four glucose readings per day, one for each available time slot.
- Glucose values are accepted as whole numbers between 40 and 600 mg/dL.
- Users can access only their own glucose readings.
- The monthly report displays the complete previous calendar month.
- PostgreSQL is used to store user and glucose reading information.

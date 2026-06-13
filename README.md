# TerraSmart - Smart Agriculture Management System

TerraSmart is a full-stack smart agriculture management platform with real-time IoT integration, automated irrigation feedback loops, and an alert system. It allows farmers to register, configure their fields, map sensors, view historical analysis, and monitor field conditions live.

---

## Architecture Overview

```mermaid
graph TD
    subgraph Frontend [React Web Client]
        UI[Dashboard & CRUD Panels]
        Theme[Dark / Light Mode Toggle]
        Auth[JWT Authentication & Context]
    end

    subgraph Backend [Express API Server]
        API[Express Routes & Middleware]
        AL[Auto-Irrigation & Alerts Logic]
        Seq[Sequelize ORM]
    end

    subgraph Database [Relational Storage]
        DB[(SQLite / MySQL / Postgres)]
    end

    subgraph IoT [Physical Simulation]
        Sim[Python IoT Simulator]
    end

    UI -->|JSON API / JWT| API
    API --> Seq
    Seq --> DB
    Sim -->|Ingests Sensor Data| API
    API -->|Irrigation Valve Feedback| Sim
```

- **Frontend**: Built with **React (Vite)**, **Vanilla CSS** (supporting glassmorphism, transitions, light/dark themes), **Recharts** (sensor analytics), and **Lucide-React** icons.
- **Backend**: **Node.js (Express)**, featuring structured controllers, routes, JWT security, and **Sequelize ORM** for database interaction.
- **Database**: Default is **SQLite** (zero config, file-based), with easy switch capability to **MySQL** or **PostgreSQL** via environment variables.
- **IoT Simulator**: **Python 3.11** script (pure standard library, zero external dependencies) replicating a closed-loop environment where irrigation levels rise/fall dynamically based on actual valve state.

---

## Folder Structure

```text
AGRICULTURE PROJECT/
├── .bin/                     # Portable Node.js binaries (for machines without global node)
├── backend/                  # Node.js Express server
│   ├── config/               # Database connection configs (Sequelize)
│   ├── controllers/          # Business logic handlers
│   ├── middleware/           # JWT auth validators
│   ├── models/               # Sequelize Schema Definitions
│   ├── routes/               # Express endpoints
│   ├── server.js             # Server entrypoint
│   └── database.sqlite       # Local SQLite Database (auto-generated)
├── frontend/                 # React client
│   ├── src/
│   │   ├── context/          # Auth & Theme State Providers
│   │   ├── pages/            # View Pages (Dashboard, Fields, Sensors, Profile)
│   │   ├── App.jsx           # App Layout & Shell Router
│   │   ├── index.css         # Complete design system & custom CSS styles
│   │   └── main.jsx          # App entrypoint
│   ├── index.html
│   └── vite.config.js
└── iot_simulator/            # IoT Sensor simulation client
    └── simulator.py          # Python closed-loop sensor simulator
```

---

## Features

1. **Farmer Authentication & Profiles**:
   - Secure register/login flow using `bcryptjs` and `jsonwebtoken`.
   - Update farmer contact details, names, and geographic locations.
2. **Field Management (CRUD)**:
   - Create, list, update, and delete agricultural zones.
   - Specify crop type (e.g., Wheat, Corn, Soy) and area in acres.
3. **Sensor Management**:
   - Register sensors with custom IDs (e.g., `SEN-MOIST-01`) and types (`soil_moisture`, `temperature`, `humidity`).
   - Assign sensors to specific fields.
4. **Real-time Monitoring & Dashboard**:
   - KPI metrics showing current average values of all metrics.
   - Interactive line graphs mapping historical sensor data trends.
   - Alerts Panel showing notifications for low soil moisture (<30%) and high temperature (>40°C).
   - Dynamic weather status simulator.
5. **Closed-Loop Automation & Smart Irrigation**:
   - Automatic triggers: Turning irrigation ON if soil moisture falls below 30%.
   - Turning irrigation OFF when soil moisture recovers to 60%.
   - Manual override toggle for the irrigation valve directly from the dashboard UI.
   - Python simulator reads irrigation state and automatically updates soil moisture calculation (moisture rises if valve is ON, decays if valve is OFF).

---

## Setup & Running Guide

### Prerequisites
- **Python 3.x** (for IoT Simulator)
- **Node.js** (v18+)

*Note: If Node.js is not installed on your system, the project comes with a portable Node.js binaries folder located in `.bin/`. You can prefix your command line with the portable path as shown below.*

### 1. Run the Backend
Go to the `backend/` folder, configure environment variables if needed, and run:

Using system Node:
```bash
cd backend
npm install
npm run start
```

Using the portable Node folder (Windows PowerShell):
```powershell
cd backend
$env:PATH = "..\.bin\node-v20.11.0-win-x64;" + $env:PATH
npm install
npm run start
```

The database `database.sqlite` will be automatically initialized and tables created. The server will run on [http://localhost:5000](http://localhost:5000).

### 2. Run the Frontend
Go to the `frontend/` folder and launch the Vite dev server:

Using system Node:
```bash
cd frontend
npm install
npm run dev
```

Using portable Node folder (Windows PowerShell):
```powershell
cd frontend
$env:PATH = "..\.bin\node-v20.11.0-win-x64;" + $env:PATH
npm install
npm run dev
```

The web application will launch at [http://localhost:3000](http://localhost:3000).

### 3. Run the IoT Simulator
The IoT simulator creates a dummy account, links fields, registers sensors, and feeds mock readings into the backend database. Run it using Python:

```bash
cd iot_simulator
python simulator.py
```

It will log sensor outputs and register them to the API every 5 seconds.

---

## Demo Credentials

You can log in to the web dashboard using the pre-seeded credentials:
- **Email**: `demo@farm.com`
- **Password**: `password123`

---

## Database Configuration Guide

By default, the backend runs on an SQLite database (`backend/database.sqlite`). You can switch to **MySQL** or **PostgreSQL** by editing the `.env` file in the `backend/` directory:

```env
PORT=5000
JWT_SECRET=your_jwt_secret_key

# Example for MySQL:
DB_HOST=localhost
DB_NAME=terrasmart
DB_USER=root
DB_PASS=yourmysqlpassword
DB_DIALECT=mysql

# Example for PostgreSQL (or use DATABASE_URL):
# DATABASE_URL=postgres://user:password@localhost:5432/dbname
```
Ensure you have created the target database schema on your DB server before starting the backend with external providers.

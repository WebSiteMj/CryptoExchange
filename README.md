# Crypto Exchange Prototype

Prototype cryptocurrency exchange for experimentation and demos. It includes:

- Customer registration and email/password login
- KYC form and simulated approval
- Simple dashboard with markets and order placement
- Optional Google OAuth login using OAuth 2.0

> **Important**: This project is **for demo/prototype use only**. It uses in-memory storage, plain-text passwords, and no real KYC or trading backend. Do not use it in production or with real funds.

## Stack

- **Frontend**: React + Vite (`client` folder)
- **Backend**: .NET 8 minimal API (`backend` folder)
- **Legacy prototype**: Node.js + Express + EJS (still present under `src`/`views`, but superseded by the React/.NET stack)

## Getting started

### 1. Backend (.NET) setup

Prerequisite: install the [.NET 8 SDK](https://dotnet.microsoft.com/).

From the project root:

```bash
cd backend
dotnet restore
dotnet run --urls=http://localhost:5000
```

This starts the API at `http://localhost:5000`.

### 2. Frontend (React) setup

From the project root:

```bash
cd client
npm install
npm run dev
```

This starts the React app at `http://localhost:5173`.

The frontend talks to the backend via `VITE_API_BASE_URL`:

```bash
# client/.env (optional)
VITE_API_BASE_URL=http://localhost:5000/api
```

### 4. Main screens

- **Registration**: create a customer profile with email, full name and password
- **Login**: email/password or "Login with Google" if OAuth is configured
- **KYC form**: capture full name, date of birth, address, ID number (simulated approval)
- **Dashboard**:
  - View static market prices (e.g. BTC-USD, ETH-USD)
  - Place simple buy/sell orders (after KYC is approved)
  - View your own orders in a table

You can log in with:

- Email/password (stored in-memory, demo only), or
- A **demo Google login** button on the React frontend that calls a backend endpoint to create a fake Google user (no real OAuth yet).

## Notes and limitations

- Data is stored **in memory only** and is lost when the server restarts.
- Passwords are stored in **plain text** for simplicity—never do this in real systems.
- There is **no real matching engine** or blockchain integration; orders are just recorded.
- KYC is a simple HTML form and instant “approved” flag; in reality you would integrate a third-party KYC provider and manual review flows.


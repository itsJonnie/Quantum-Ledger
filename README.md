# Quantum Ledger - Cryptocurrency Dashboard with Backend

Quantum Ledger (CIT384 project)

A full-stack cryptocurrency dashboard with user authentication, favorites, price alerts, and historical data storage.

## Features

- **Real-time Market Data**: Live cryptocurrency prices and market statistics
- **User Authentication**: Register and login system with JWT tokens
- **Favorites**: Save your favorite cryptocurrencies
- **Price Alerts**: Set alerts for price targets
- **Historical Data**: Track price history over time
- **Responsive Design**: Cyberpunk-themed UI that works on all devices

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Database**: SQLite
- **Authentication**: JWT (JSON Web Tokens)
- **API**: CoinGecko API

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Backend Server

```bash
npm start
```

The backend will run on `http://localhost:3000`

### 3. Configure Environment

Create or update `.env` with your settings:

```
PORT=3000
JWT_SECRET=change-me-in-production
NODE_ENV=development
# Optional but recommended: CoinGecko demo API key
COINGECKO_API_KEY=your-coingecko-key
```

If `COINGECKO_API_KEY` is set, the backend will send it in the `x-cg-demo-api-key` header to CoinGecko.

### 4. Open the Frontend

Open `index.html` in your browser or serve it with:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Market Data
- `GET /api/market-data` - Get global stats and top coins

### User Features (Requires Authentication)
- `GET /api/favorites` - Get user's favorite coins
- `POST /api/favorites` - Add coin to favorites
- `DELETE /api/favorites/:coin_id` - Remove coin from favorites
- `GET /api/alerts` - Get user's price alerts
- `POST /api/alerts` - Create price alert
- `DELETE /api/alerts/:id` - Delete price alert
- `GET /api/historical/:coin_id` - Get historical data for coin

## Database Schema

The SQLite database includes tables for:
- `users` - User accounts
- `favorites` - User's favorite cryptocurrencies
- `price_alerts` - Price alert settings
- `historical_data` - Historical price data

## Development

For development with auto-restart:

```bash
npm run dev
```

## Security Notes

- Change the JWT_SECRET in production
- Implement proper input validation
- Add rate limiting for production use
- Use HTTPS in production

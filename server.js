const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const axios = require('axios');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.')); // Serve static files

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Database setup
const db = new sqlite3.Database('./cryptopulse.db');

// Initialize database tables
db.serialize(() => {
  // Users table
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Favorites table
  db.run(`CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    coin_id TEXT NOT NULL,
    coin_name TEXT NOT NULL,
    coin_symbol TEXT NOT NULL,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id),
    UNIQUE(user_id, coin_id)
  )`);

  // Price alerts table
  db.run(`CREATE TABLE IF NOT EXISTS price_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    coin_id TEXT NOT NULL,
    coin_name TEXT NOT NULL,
    coin_symbol TEXT NOT NULL,
    target_price REAL NOT NULL,
    current_price REAL NOT NULL,
    alert_type TEXT CHECK(alert_type IN ('above', 'below')) NOT NULL,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Historical data table
  db.run(`CREATE TABLE IF NOT EXISTS historical_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    coin_id TEXT NOT NULL,
    coin_name TEXT NOT NULL,
    price REAL NOT NULL,
    market_cap REAL,
    volume_24h REAL,
    price_change_24h REAL,
    recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Create indexes for better performance
  db.run(`CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_alerts_user_id ON price_alerts(user_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_historical_coin_id ON historical_data(coin_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_historical_recorded_at ON historical_data(recorded_at)`);
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// CoinGecko API configuration
const COINGECKO_API_KEY = process.env.COINGECKO_API_KEY;
const COINGECKO_BASE_URL = 'https://api.coingecko.com/api/v3';

// Helper function to make CoinGecko API calls
const fetchFromCoinGecko = async (endpoint) => {
  try {
    const headers = {};
    if (COINGECKO_API_KEY) {
      headers['x-cg-demo-api-key'] = COINGECKO_API_KEY;
    }
    const response = await axios.get(`${COINGECKO_BASE_URL}${endpoint}`, { headers });
    return response.data;
  } catch (error) {
    console.error('CoinGecko API Error:', error.message);
    throw new Error('Failed to fetch data from CoinGecko');
  }
};

// Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// User registration
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    db.run(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
      [username, email, hashedPassword],
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(409).json({ error: 'Username or email already exists' });
          }
          return res.status(500).json({ error: 'Database error' });
        }

        const token = jwt.sign(
          { id: this.lastID, username, email },
          JWT_SECRET,
          { expiresIn: '24h' }
        );

        res.status(201).json({
          message: 'User created successfully',
          token,
          user: { id: this.lastID, username, email }
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// User login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  db.get(
    'SELECT * FROM users WHERE username = ? OR email = ?',
    [username, username],
    async (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, email: user.email },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        message: 'Login successful',
        token,
        user: { id: user.id, username: user.username, email: user.email }
      });
    }
  );
});

// Get market data (public endpoint)
app.get('/api/market-data', async (req, res) => {
  try {
    const [globalData, marketData] = await Promise.all([
      fetchFromCoinGecko('/global'),
      fetchFromCoinGecko('/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=10&page=1&sparkline=false')
    ]);

    // Store historical data
    if (marketData && Array.isArray(marketData)) {
      marketData.forEach(coin => {
        db.run(
          `INSERT INTO historical_data (coin_id, coin_name, price, market_cap, volume_24h, price_change_24h) 
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            coin.id,
            coin.name,
            coin.current_price,
            coin.market_cap,
            coin.total_volume,
            coin.price_change_percentage_24h
          ]
        );
      });
    }

    res.json({
      global: globalData.data,
      markets: marketData
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user favorites
app.get('/api/favorites', authenticateToken, (req, res) => {
  db.all(
    'SELECT * FROM favorites WHERE user_id = ? ORDER BY added_at DESC',
    [req.user.id],
    (err, favorites) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(favorites);
    }
  );
});

// Add to favorites
app.post('/api/favorites', authenticateToken, (req, res) => {
  const { coin_id, coin_name, coin_symbol } = req.body;

  if (!coin_id || !coin_name || !coin_symbol) {
    return res.status(400).json({ error: 'Coin ID, name, and symbol are required' });
  }

  db.run(
    'INSERT INTO favorites (user_id, coin_id, coin_name, coin_symbol) VALUES (?, ?, ?, ?)',
    [req.user.id, coin_id, coin_name, coin_symbol],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(409).json({ error: 'Coin already in favorites' });
        }
        return res.status(500).json({ error: 'Database error' });
      }
      res.status(201).json({ message: 'Added to favorites', id: this.lastID });
    }
  );
});

// Remove from favorites
app.delete('/api/favorites/:coin_id', authenticateToken, (req, res) => {
  const { coin_id } = req.params;

  db.run(
    'DELETE FROM favorites WHERE user_id = ? AND coin_id = ?',
    [req.user.id, coin_id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Favorite not found' });
      }
      res.json({ message: 'Removed from favorites' });
    }
  );
});

// Get price alerts
app.get('/api/alerts', authenticateToken, (req, res) => {
  db.all(
    'SELECT * FROM price_alerts WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id],
    (err, alerts) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(alerts);
    }
  );
});

// Create price alert
app.post('/api/alerts', authenticateToken, async (req, res) => {
  try {
    const { coin_id, coin_name, coin_symbol, target_price, alert_type } = req.body;

    if (!coin_id || !coin_name || !coin_symbol || !target_price || !alert_type) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (!['above', 'below'].includes(alert_type)) {
      return res.status(400).json({ error: 'Alert type must be "above" or "below"' });
    }

    // Get current price
    const coinData = await fetchFromCoinGecko(`/simple/price?ids=${coin_id}&vs_currencies=usd`);
    const current_price = coinData[coin_id]?.usd;

    if (!current_price) {
      return res.status(400).json({ error: 'Invalid coin ID' });
    }

    db.run(
      `INSERT INTO price_alerts (user_id, coin_id, coin_name, coin_symbol, target_price, current_price, alert_type) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, coin_id, coin_name, coin_symbol, target_price, current_price, alert_type],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        res.status(201).json({ message: 'Price alert created', id: this.lastID });
      }
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete price alert
app.delete('/api/alerts/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  db.run(
    'DELETE FROM price_alerts WHERE id = ? AND user_id = ?',
    [id, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Alert not found' });
      }
      res.json({ message: 'Alert deleted' });
    }
  );
});

// Get historical data for a coin
app.get('/api/historical/:coin_id', (req, res) => {
  const { coin_id } = req.params;
  const { days = 7 } = req.query;

  db.all(
    `SELECT * FROM historical_data 
     WHERE coin_id = ? 
     AND recorded_at >= datetime('now', '-${parseInt(days)} days')
     ORDER BY recorded_at ASC`,
    [coin_id],
    (err, data) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(data);
    }
  );
});

// Check triggered alerts
app.get('/api/alerts/check', authenticateToken, async (req, res) => {
  try {
    db.all(
      'SELECT * FROM price_alerts WHERE user_id = ? AND is_active = 1',
      [req.user.id],
      async (err, alerts) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        const triggeredAlerts = [];

        for (const alert of alerts) {
          try {
            const coinData = await fetchFromCoinGecko(`/simple/price?ids=${alert.coin_id}&vs_currencies=usd`);
            const currentPrice = coinData[alert.coin_id]?.usd;

            if (currentPrice) {
              let isTriggered = false;
              if (alert.alert_type === 'above' && currentPrice >= alert.target_price) {
                isTriggered = true;
              } else if (alert.alert_type === 'below' && currentPrice <= alert.target_price) {
                isTriggered = true;
              }

              if (isTriggered) {
                triggeredAlerts.push({
                  ...alert,
                  current_price: currentPrice
                });

                // Deactivate the alert
                db.run(
                  'UPDATE price_alerts SET is_active = 0 WHERE id = ?',
                  [alert.id]
                );
              }
            }
          } catch (error) {
            console.error(`Error checking alert for ${alert.coin_id}:`, error.message);
          }
        }

        res.json(triggeredAlerts);
      }
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 CryptoPulse Backend running on port ${PORT}`);
  console.log(`📊 Database initialized`);
  console.log(`🔗 API endpoints available at http://localhost:${PORT}/api/`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err.message);
    } else {
      console.log('✅ Database connection closed');
    }
    process.exit(0);
  });
});

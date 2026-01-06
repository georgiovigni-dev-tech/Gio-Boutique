import express from 'express';
import Database from 'better-sqlite3';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const app = express();
const db = new Database('boutique_v2.db');
const SECRET_KEY = "key_secrete_boutique_cfa"; 

app.use(cors());
app.use(express.json());

// --- Initialisation BDD ---
const initDb = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      password TEXT,
      name TEXT
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      price REAL
    );
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      total_amount REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER,
      product_name TEXT,
      quantity INTEGER,
      unit_price REAL,
      subtotal REAL,
      FOREIGN KEY(sale_id) REFERENCES sales(id) ON DELETE CASCADE
    );
  `);
};
initDb();

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.sendStatus(401);
  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// --- AUTH ---
app.post('/api/register', async (req, res) => {
  const { email, password, name } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  try {
    db.prepare('INSERT INTO users (email, password, name) VALUES (?, ?, ?)').run(email, hashedPassword, name);
    res.json({ success: true });
  } catch (err) { res.status(400).json({ error: "Email pris" }); }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !(await bcrypt.compare(password, user.password))) return res.status(400).json({ error: "Erreur auth" });
  const token = jwt.sign({ id: user.id, name: user.name }, SECRET_KEY);
  res.json({ token, name: user.name });
});

// --- CRUD PRODUITS ---
app.get('/api/products', authenticateToken, (req, res) => {
  res.json(db.prepare('SELECT * FROM products ORDER BY name').all());
});
app.post('/api/products', authenticateToken, (req, res) => {
  const { name, price } = req.body;
  const info = db.prepare('INSERT INTO products (name, price) VALUES (?, ?)').run(name, price);
  res.json({ id: info.lastInsertRowid, name, price });
});
app.put('/api/products/:id', authenticateToken, (req, res) => {
  const { name, price } = req.body;
  db.prepare('UPDATE products SET name=?, price=? WHERE id=?').run(name, price, req.params.id);
  res.json({ success: true });
});
app.delete('/api/products/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM products WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// --- CRUD VENTES ---
app.post('/api/sales', authenticateToken, (req, res) => {
  const { items, total } = req.body;
  const userId = req.user.id;
  const insertTransaction = db.transaction(() => {
    const info = db.prepare('INSERT INTO sales (user_id, total_amount) VALUES (?, ?)').run(userId, total);
    const saleId = info.lastInsertRowid;
    const stmt = db.prepare('INSERT INTO sale_items (sale_id, product_name, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)');
    for (const item of items) stmt.run(saleId, item.name, item.quantity, item.price, item.quantity * item.price);
    return saleId;
  });
  res.json({ success: true, saleId: insertTransaction() });
});

// Modifier une vente (Supprime les anciens items et remet les nouveaux)
app.put('/api/sales/:id', authenticateToken, (req, res) => {
  const { items, total } = req.body;
  const saleId = req.params.id;
  const updateTransaction = db.transaction(() => {
    db.prepare('UPDATE sales SET total_amount = ? WHERE id = ?').run(total, saleId);
    db.prepare('DELETE FROM sale_items WHERE sale_id = ?').run(saleId); // Reset items
    const stmt = db.prepare('INSERT INTO sale_items (sale_id, product_name, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)');
    for (const item of items) stmt.run(saleId, item.name, item.quantity, item.price, item.quantity * item.price);
  });
  updateTransaction();
  res.json({ success: true });
});

app.delete('/api/sales/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM sale_items WHERE sale_id = ?').run(req.params.id);
  db.prepare('DELETE FROM sales WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.get('/api/sales', authenticateToken, (req, res) => {
  const sales = db.prepare('SELECT * FROM sales WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').all(req.user.id);
  const salesWithItems = sales.map(sale => ({
    ...sale,
    items: db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(sale.id)
  }));
  res.json(salesWithItems);
});

// --- STATS ---
app.get('/api/stats', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const getSum = (mod) => db.prepare(`SELECT SUM(total_amount) as t FROM sales WHERE user_id = ? AND date(created_at, 'localtime') ${mod}`).get(userId).t || 0;
  
  res.json({
    today: getSum("= date('now', 'localtime')"),
    month: getSum("BETWEEN date('now','start of month') AND date('now','start of month','+1 month','-1 day')"),
    year: getSum("BETWEEN date('now','start of year') AND date('now','start of year','+1 year','-1 day')"),
    chart: db.prepare(`SELECT strftime('%d/%m', created_at) as date, SUM(total_amount) as amount FROM sales WHERE user_id = ? AND created_at >= date('now', '-7 days') GROUP BY date`).all(userId)
  });
});

app.listen(3001, () => console.log('Server running 3001'));
# Hostinger Deployment & Built-in MySQL Database Setup (`shop.hersheofficial.com`)

## 1. Connect Built-in Hostinger MySQL / MariaDB Database
1. In **Hostinger hPanel -> Databases -> Management**, create (or open) your MySQL database and copy:
   - Hostname (`localhost` or your Hostinger MySQL host)
   - Database Name
   - Database Username
   - Database Password
2. *(Optional)* You can import `database/hostinger_mysql_schema.sql` inside phpMyAdmin, **or let the Node server auto-create and seed all 8 tables (`categories`, `products`, `promotions`, `store_settings`, `orders`, `inquiries`, `subscribers`, `reward_transactions`) automatically on first startup.**

## 2. Configure Node.js App for `shop.hersheofficial.com`
Set these **Environment Variables** in Hostinger (or in a root `.env` file based on `.env.example`):

```env
PORT=3001
HOST=0.0.0.0
ADMIN_PASSCODE=your-secure-admin-passcode
ADMIN_TOKEN_SECRET=your-long-random-secret

DB_HOST=localhost
DB_PORT=3306
DB_NAME=your_hostinger_db_name
DB_USER=your_hostinger_db_user
DB_PASSWORD=your_hostinger_db_password

VITE_SHOP_URL=https://shop.hersheofficial.com
```

Build & start commands on Hostinger:
- **Build command:** `npm install && npm run build`
- **Start command:** `npm start` (`node server/index.js`)

## 3. Storefront, Admin & Navbar Links
- **Main Shop Storefront:** `https://shop.hersheofficial.com` and `/shop`
- **Store Admin Portal (`/admin`):** Manage all THRFTS & FTS and Gym Wear products, prices (HKD), stock, variations, categories, orders, rewards, and HKD payment methods (`Bank Transfer QR Code`, `Alipay`, `Mastercard`, `UnionPay`, `Cash on Delivery`).
- **Health Check:** `GET /api/health` returns `{ status: "ok", database: "mysql" | "sqlite", currency: "HKD" }`.

# Telegram Payment Bot

Telegram bot for payment verification with manual admin approval.

---

## 📁 Project Structure

```
src/
├── config/        # Environment config
├── models/        # Mongoose models (User, Payment)
├── bot/           # Telegram API wrapper + update handler
├── routes/        # Express route: POST /webhook
├── app.ts         # Express app setup
└── server.ts      # DB connect + server bootstrap
```

---

## ⚙️ Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
BOT_TOKEN=your_telegram_bot_token_here
ADMIN_TELEGRAM_ID=123456789
MONGO_URI=mongodb://localhost:27017/tg-payment-bot
WEBHOOK_URL=https://yourdomain.com
PORT=3000
DOCTOR_LINK=https://t.me/doktor_username
```

> `ADMIN_TELEGRAM_ID` — your personal Telegram numeric ID.  
> Get it from [@userinfobot](https://t.me/userinfobot).

---

## 🔗 Setting the Webhook

Run this **once** after deployment (replace values):

```bash
curl -X POST "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://yourdomain.com/webhook"}'
```

To verify the webhook is set:

```bash
curl "https://api.telegram.org/bot<BOT_TOKEN>/getWebhookInfo"
```

To remove webhook (if switching to polling):

```bash
curl "https://api.telegram.org/bot<BOT_TOKEN>/deleteWebhook"
```

---

## 🖥 Running Locally (Dev)

> For local dev you need a public HTTPS URL. Use [ngrok](https://ngrok.com/):

```bash
ngrok http 3000
```

Then set `WEBHOOK_URL=https://xxxx.ngrok.io` and re-run the setWebhook command above.

```bash
npm run dev
```

---

## 🏗 Build for Production

```bash
npm run build
npm start
```

---

## 🚀 Deploy on VPS

### Step 1 — Upload project

```bash
scp -r . user@yourserver:/opt/tg-payment-bot
```

Or clone from git:

```bash
git clone https://github.com/youruser/tg-payment-bot /opt/tg-payment-bot
```

### Step 2 — Install dependencies & build

```bash
cd /opt/tg-payment-bot
npm install
npm run build
```

### Step 3 — Create `.env`

```bash
cp .env.example .env
nano .env
```

### Step 4 — Install MongoDB (if not installed)

```bash
# Ubuntu/Debian
sudo apt install -y mongodb
sudo systemctl enable --now mongodb
```

### Step 5 — Set webhook

```bash
curl -X POST "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -d '{"url": "https://yourdomain.com/webhook"}'
```

### Step 6 — Use Nginx as reverse proxy (recommended)

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

Then enable SSL with Certbot:

```bash
sudo certbot --nginx -d yourdomain.com
```

---

## 🔧 Systemd Service

Create service file:

```bash
sudo nano /etc/systemd/system/tg-payment-bot.service
```

```ini
[Unit]
Description=Telegram Payment Bot
After=network.target mongod.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/tg-payment-bot
ExecStart=/usr/bin/node /opt/tg-payment-bot/dist/server.js
Restart=on-failure
RestartSec=5
EnvironmentFile=/opt/tg-payment-bot/.env
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable tg-payment-bot
sudo systemctl start tg-payment-bot
sudo systemctl status tg-payment-bot
```

View logs:

```bash
journalctl -u tg-payment-bot -f
```

---

## 🔄 User Flow

```
/start
  └─> Bot asks for phone (contact button)
        └─> Phone received → Bot asks for payment check image
              └─> User sends photo
                    └─> Photo forwarded to admin with [✅ Approve] [❌ Reject] buttons
                          ├─> Approve → User gets doctor link, status = APPROVED
                          └─> Reject  → User asked to resend check, status = WAITING_CHECK
```

---

## 🗄 Database Models

### User
| Field | Type | Values |
|-------|------|--------|
| telegramId | Number | Telegram user ID |
| phone | String | Phone number |
| status | Enum | `WAITING_PHONE` / `WAITING_CHECK` / `WAITING_APPROVE` / `APPROVED` |
| createdAt | Date | Auto |

### Payment
| Field | Type | Description |
|-------|------|-------------|
| userId | ObjectId | Ref → User |
| checkFileId | String | Telegram file_id |
| isApproved | Boolean | Default: false |
| createdAt | Date | Auto |

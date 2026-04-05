# 📱 Twilio SMS Webhook Server

[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org)
[![Express](https://img.shields.io/badge/framework-Express-blue)](https://expressjs.com)
[![Twilio](https://img.shields.io/badge/SMS-Twilio-red)](https://twilio.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A robust, production-ready **Node.js Webhook Server** designed to handle incoming Twilio SMS and Voice events with ease. This server provides automated logging, intelligent auto-replying, and multi-channel forwarding (SMS & Email).

---

## ✨ Features

- 🚀 **Instant Webhooks**: Receive SMS and Voice events from Twilio in real-time.
- 🤖 **Smart Auto-Reply**: Configurable automated responses based on message content.
- 📧 **Email Forwarding**: Automatically forward incoming SMS to your inbox via SMTP (Nodemailer).
- 📲 **SMS Forwarding**: Bridge incoming messages to your personal phone number.
- 🛡️ **Security First**: Built-in Twilio signature validation to prevent spoofing.
- 🪵 **Dual Logging**: Real-time console logs + persistent file-based logging (`logs/sms.log`).
- 🏥 **Health Monitoring**: Dedicated endpoints for status checks and log viewing.
- 🚇 **Integrated Tunneling**: Native support for **ngrok** to speed up local development.

---

## 🛠️ Tech Stack

- **Backend**: Node.js & Express
- **Messaging**: Twilio API & TwiML
- **Email**: Nodemailer (SMTP)
- **Tunneling**: @ngrok/ngrok
- **Process Management**: Nodemon (Dev) / PM2 (Prod recommended)

---

## 📐 System Architecture

```mermaid
sequenceDiagram
    participant U as User (Mobile)
    participant T as Twilio Cloud
    participant S as Your Express Server
    participant E as Email (SMTP)
    participant P as Your Phone

    U->>T: Sends SMS to your Twilio #
    T->>S: POST /sms (Webhook)
    S-->>S: Log Message to console/file
    rect rgb(240, 240, 240)
        Note right of S: Optional Forwarding
        S->>E: Forward via SMTP
        S->>P: Forward via Twilio API
    end
    S->>T: Respond with TwiML (Auto-Reply)
    T->>U: SMS Reply Sent
```

---

## 🚀 Quick Start

### 1. Installation
```bash
git clone https://github.com/your-username/twillio-server.git
cd twillio-server
npm install
```

### 2. Configuration
Create your environment file:
```bash
cp .env.example .env
```
Open `.env` and fill in your **Twilio SID**, **Auth Token**, and numbers.

### 3. Execution
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

---

## 🧪 Local Testing (ngrok)

To receive webhooks on your local machine, use the built-in ngrok support or run:

1. Start your server on port `3000`.
2. In a new terminal: `ngrok http 3000`.
3. Copy the `https://...` URL provided by ngrok.
4. Append `/sms` to it (e.g., `https://abc.ngrok.io/sms`).
5. Paste this into your **Twilio Console** under your phone number's "A message comes in" field.

---

## 🔐 Security & Production

### Twilio Signature Validation
In production, ALWAYS set `VALIDATE_TWILIO_SIGNATURE=true` and provide your `PUBLIC_URL`. This ensures that only legitimate requests from Twilio can trigger your webhooks.

### Process Management
For 24/7 uptime on VPS, use **PM2**:
```bash
npm install -g pm2
pm2 start src/server.js --name "twilio-sms"
```

---

## 🏥 Health & Logs

- **Health Check**: `GET /health`
- **View Logs**: `GET /logs` (Shows last 50 entries)

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

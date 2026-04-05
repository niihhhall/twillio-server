/**
 * utils/forwardEmail.js — Forward incoming SMS to your email address
 *
 * Uses Nodemailer with an SMTP transport (e.g., Gmail) to send an email
 * notification whenever an inbound SMS arrives.
 *
 * Prerequisites (.env):
 *   FORWARD_TO_EMAIL — Destination email address
 *   SMTP_HOST        — e.g. smtp.gmail.com
 *   SMTP_PORT        — e.g. 587 (TLS) or 465 (SSL)
 *   SMTP_USER        — Your Gmail/SMTP email address
 *   SMTP_PASS        — Your Gmail App Password (NOT your Google account password)
 *                      Generate at: Google Account → Security → App Passwords
 *
 * Note: For Gmail you MUST use an App Password (2FA required).
 *       Alternatively, swap this transport for SendGrid / Mailgun etc.
 */

'use strict';

const nodemailer = require('nodemailer');

// Lazily create a reusable transporter
let transporter;
function getTransporter() {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: Number(process.env.SMTP_PORT) || 587,
            secure: Number(process.env.SMTP_PORT) === 465, // true only for port 465
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });
    }
    return transporter;
}

/**
 * Forward an incoming SMS as an email notification.
 *
 * @param {object} options
 * @param {string} options.from        - Original sender's phone number
 * @param {string} options.to          - Your Twilio phone number that received the SMS
 * @param {string} options.body        - Original SMS text
 * @param {string} options.messageSid  - Twilio's unique message ID
 * @returns {Promise<object>}          - Nodemailer SentMessageInfo
 */
async function forwardViaEmail({ from, to, body, messageSid }) {
    const recipientEmail = process.env.FORWARD_TO_EMAIL;
    const senderEmail = process.env.SMTP_USER;

    if (!recipientEmail || !senderEmail) {
        throw new Error('FORWARD_TO_EMAIL and SMTP_USER must be set in .env');
    }

    const mail = await getTransporter().sendMail({
        from: `"Twilio SMS Forward" <${senderEmail}>`,
        to: recipientEmail,
        subject: `📩 New SMS from ${from}`,

        // Plain-text version (for email clients that don't render HTML)
        text: [
            'You received a new SMS via Twilio.',
            '',
            `From      : ${from}`,
            `To        : ${to}`,
            `Message   : ${body}`,
            `Message ID: ${messageSid}`,
            `Received  : ${new Date().toISOString()}`,
        ].join('\n'),

        // HTML version (richer display)
        html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
        <div style="background:#6c47ff;padding:16px 20px;">
          <h2 style="color:#fff;margin:0;font-size:16px;">📩 New SMS via Twilio</h2>
        </div>
        <div style="padding:20px;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr><td style="padding:6px 0;color:#6b7280;width:110px;">From</td>
                <td style="padding:6px 0;font-weight:600;">${from}</td></tr>
            <tr><td style="padding:6px 0;color:#6b7280;">To (Twilio)</td>
                <td style="padding:6px 0;">${to}</td></tr>
            <tr><td style="padding:6px 0;color:#6b7280;">Received</td>
                <td style="padding:6px 0;">${new Date().toLocaleString()}</td></tr>
            <tr><td style="padding:6px 0;color:#6b7280;">Message ID</td>
                <td style="padding:6px 0;font-size:12px;color:#9ca3af;">${messageSid}</td></tr>
          </table>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;"/>
          <p style="font-size:15px;color:#111827;background:#f9fafb;padding:12px;border-radius:6px;margin:0;">
            ${body.replace(/\n/g, '<br>')}
          </p>
        </div>
      </div>
    `,
    });

    console.log(`[FORWARD-EMAIL] Forwarded to ${recipientEmail} — ID: ${mail.messageId}`);
    return mail;
}

module.exports = { forwardViaEmail };

/**
 * routes/sms.js — Core SMS Webhook Handler
 *
 * This route is called by Twilio every time someone sends an SMS
 * to your Twilio phone number.
 *
 * Twilio sends a POST request with these fields (among others):
 *   From     — sender's E.164 phone number, e.g. +14155552671
 *   To       — your Twilio number
 *   Body     — the SMS text content
 *   MessageSid — unique ID for this message
 *
 * Full list of Twilio request parameters:
 *   https://www.twilio.com/docs/messaging/guides/webhook-request
 */

'use strict';

const express = require('express');
const twilio = require('twilio');
const { forwardViaSMS } = require('../utils/forwardSMS');
const { forwardViaEmail } = require('../utils/forwardEmail');

const router = express.Router();

/**
 * POST /sms
 *
 * Twilio calls this whenever an SMS arrives on your number.
 * Must respond within 5 seconds, otherwise Twilio retries.
 * Respond with TwiML (Twilio Markup Language) to control the reply.
 */
router.post('/', async (req, res) => {
    // ── 1. Extract fields from Twilio's POST body
    const {
        From: senderNumber,    // The person who texted your Twilio number
        To: twilioNumber,      // Your Twilio number that received the SMS
        Body: messageBody,     // The text of the SMS
        MessageSid: messageSid // Twilio's unique ID for this message
    } = req.body;

    // ── 2. Log the incoming message to your server console / logs
    console.log('─────────────────────────────────────────');
    console.log(`📩  Incoming SMS [${messageSid}]`);
    console.log(`   From    : ${senderNumber}`);
    console.log(`   To      : ${twilioNumber}`);
    console.log(`   Message : ${messageBody}`);
    console.log(`   Time    : ${new Date().toISOString()}`);
    console.log('─────────────────────────────────────────');

    // ── 3. Build a TwiML response to reply back to the sender
    //       TwiML is just XML — the Twilio helper generates it for you.
    const twiml = new twilio.twiml.MessagingResponse();

    // ── Optional: Customise reply based on message content ───────────
    const lowerBody = messageBody.trim().toLowerCase();
    let replyText;

    if (lowerBody === 'hello' || lowerBody === 'hi') {
        replyText = `Hey there! 👋 You messaged ${twilioNumber}. How can I help?`;
    } else if (lowerBody === 'stop') {
        // Honour opt-out (Twilio handles this automatically, but you can customise)
        replyText = 'You have been unsubscribed. Reply START to re-subscribe.';
    } else {
        replyText = `Got your message: "${messageBody}". Thanks for reaching out!`;
    }
    // ─────────────────────────────────────────────────────────────────

    // Attach the reply text to the TwiML response
    // To NOT send any reply, simply remove / comment out this line.
    twiml.message(replyText);

    // ── 4. Optionally forward the SMS to your personal phone (SMS forwarding)
    //       Set FORWARD_TO_PHONE in .env to activate this.
    if (process.env.FORWARD_TO_PHONE) {
        forwardViaSMS({
            from: senderNumber,
            body: messageBody,
            forwardTo: process.env.FORWARD_TO_PHONE,
        }).catch((err) => console.error('[FORWARD-SMS] Error:', err.message));
    }

    // ── 5. Optionally forward the SMS to your email address.
    //       Set FORWARD_TO_EMAIL and SMTP_* variables in .env to activate.
    if (process.env.FORWARD_TO_EMAIL) {
        forwardViaEmail({
            from: senderNumber,
            to: twilioNumber,
            body: messageBody,
            messageSid,
        }).catch((err) => console.error('[FORWARD-EMAIL] Error:', err.message));
    }

    // ── 6. Send back TwiML — Twilio reads this XML to decide what to do next
    //       (e.g., send the reply SMS defined in twiml.message(...) above)
    res.writeHead(200, { 'Content-Type': 'text/xml' });
    res.end(twiml.toString());
});

module.exports = { smsRouter: router };

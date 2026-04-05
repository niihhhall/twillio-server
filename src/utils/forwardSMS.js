/**
 * utils/forwardSMS.js — Forward incoming SMS to your personal phone number
 *
 * Uses the Twilio REST API to send a new outbound SMS from your Twilio number
 * to your personal phone number whenever an inbound SMS arrives.
 *
 * Prerequisites (.env):
 *   TWILIO_ACCOUNT_SID  — Your Twilio Account SID
 *   TWILIO_AUTH_TOKEN   — Your Twilio Auth Token
 *   TWILIO_PHONE_NUMBER — Your Twilio number (sender)
 *   FORWARD_TO_PHONE    — Your personal number (recipient, E.164 format)
 */

'use strict';

const twilio = require('twilio');

// Lazily initialise the Twilio REST client once
let client;
function getTwilioClient() {
    if (!client) {
        const accountSid = process.env.TWILIO_ACCOUNT_SID;
        const authToken = process.env.TWILIO_AUTH_TOKEN;

        if (!accountSid || !authToken) {
            throw new Error('TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN must be set in .env');
        }
        client = twilio(accountSid, authToken);
    }
    return client;
}

/**
 * Forward an incoming SMS to a personal phone number.
 *
 * @param {object} options
 * @param {string} options.from       - Original sender's phone number
 * @param {string} options.body       - Original SMS text
 * @param {string} options.forwardTo  - Destination personal phone number
 * @returns {Promise<object>}         - Twilio MessageInstance
 */
async function forwardViaSMS({ from, body, forwardTo }) {
    const twilioClient = getTwilioClient();
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;

    if (!fromNumber) {
        throw new Error('TWILIO_PHONE_NUMBER must be set in .env');
    }

    // Compose the forwarded text so you can identify what was relayed
    const forwardedText = `📩 Forwarded SMS\nFrom: ${from}\nMessage: ${body}`;

    const message = await twilioClient.messages.create({
        from: fromNumber,
        to: forwardTo,
        body: forwardedText,
    });

    console.log(`[FORWARD-SMS] Forwarded to ${forwardTo} — SID: ${message.sid}`);
    return message;
}

module.exports = { forwardViaSMS };

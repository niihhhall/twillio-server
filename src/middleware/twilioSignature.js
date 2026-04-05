/**
 * twilioSignature.js — Security Middleware
 *
 * Validates that every POST to /sms genuinely came from Twilio.
 * Twilio signs each request with your Auth Token using HMAC-SHA1.
 * The official Twilio Node helper library handles this automatically.
 *
 * Docs: https://www.twilio.com/docs/usage/webhooks/webhooks-security
 */

'use strict';

const twilio = require('twilio');

/**
 * Express middleware that verifies the X-Twilio-Signature header.
 *
 * Skipped when VALIDATE_TWILIO_SIGNATURE != "true" so you can develop locally
 * without the signature (ngrok or localhost testing).
 */
function twilioSignatureMiddleware(req, res, next) {
    // Only enforce validation when explicitly enabled (production)
    if (process.env.VALIDATE_TWILIO_SIGNATURE !== 'true') {
        return next();
    }

    const authToken = process.env.TWILIO_AUTH_TOKEN;
    if (!authToken) {
        console.error('[SECURITY] TWILIO_AUTH_TOKEN is not set. Cannot validate signature.');
        return res.status(500).send('Server misconfiguration: missing auth token');
    }

    // twilio.validateExpressRequest returns true if the request is authentic.
    // It needs:
    //   1. Your Auth Token
    //   2. The full public URL that Twilio posted to (must match exactly — protocol + domain + path + query)
    //   3. The POST parameters
    const isValid = twilio.validateExpressRequest(req, authToken, {
        // Override the URL if you are behind a proxy / load balancer
        // e.g., process.env.PUBLIC_URL + req.originalUrl
        url: process.env.PUBLIC_URL
            ? process.env.PUBLIC_URL + req.originalUrl
            : undefined,
    });

    if (!isValid) {
        console.warn('[SECURITY] Invalid Twilio signature — request rejected');
        // Respond with 403 so Twilio knows the signature failed
        return res.status(403).send('Forbidden: Invalid Twilio Signature');
    }

    next();
}

module.exports = { twilioSignatureMiddleware };

/**
 * routes/voice.js — Webhook handler for incoming Twilio Voice calls
 */

'use strict';

const express = require('express');
const twilio = require('twilio');
const { generateForwardVoiceTwiML } = require('../utils/forwardVoice');

const voiceRouter = express.Router();

/**
 * POST /voice
 * Twilio calls this when a voice call is received.
 */
voiceRouter.post('/', (req, res) => {
    console.log('[VOICE] POST /voice handler started');
    const from = req.body.From;
    const to = req.body.To;
    const forwardTo = process.env.FORWARD_TO_PHONE;

    console.log(`[VOICE] Incoming call from ${from} to ${to}`);

    if (!forwardTo) {
        console.error('[VOICE-ERROR] FORWARD_TO_PHONE is not set in .env');
        // Fallback TwiML if no forwarding number is configured
        const response = new twilio.twiml.VoiceResponse();
        response.say('Sorry, this service is not configured correctly.');
        return res.type('text/xml').send(response.toString());
    }

    try {
        const callerId = process.env.TWILIO_PHONE_NUMBER;
        const twiml = generateForwardVoiceTwiML({ forwardTo, callerId });
        console.log(`[FORWARD-VOICE] Forwarding call to ${forwardTo} (CallerId: ${callerId})`);
        res.type('text/xml').send(twiml);
        console.log('[VOICE] Response sent successfully');
    } catch (err) {
        console.error('[VOICE-ERROR]', err);
        res.status(500).send('Error generating TwiML');
    }
});

module.exports = { voiceRouter };

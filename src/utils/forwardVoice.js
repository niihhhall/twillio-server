/**
 * utils/forwardVoice.js — Generate TwiML for call forwarding
 *
 * Uses the Twilio TwiML VoiceResponse to generate instructions for Twilio
 * to dial a personal phone number when an inbound call arrives.
 */

'use strict';

const twilio = require('twilio');

/**
 * Generate TwiML for forwarding an incoming call.
 *
 * @param {object} options
 * @param {string} options.forwardTo  - Destination personal phone number
 * @returns {string}                  - TwiML XML string
 */
function generateForwardVoiceTwiML({ forwardTo, callerId }) {
    const response = new twilio.twiml.VoiceResponse();

    // We use <Dial> with 'callerId' to ensure the outbound call uses your 
    // Twilio number as the sender. Without this, Twilio tries to use the 
    // original caller's number, which is usually blocked for security.
    response.dial({ callerId: callerId }, forwardTo);

    return response.toString();
}

module.exports = { generateForwardVoiceTwiML };

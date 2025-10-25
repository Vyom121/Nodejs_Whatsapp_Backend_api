const wa = require('@open-wa/wa-automate');
const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');

const app = express();
app.use(bodyParser.json());

const PORT = process.env.PORT || 8080;

// Replace with your n8n webhook URL
const N8N_WEBHOOK_URL = 'https://your-n8n-instance.onrender.com/webhook/whatsapp';

wa.create({
    sessionId: 'my-session',
    headless: true, // no GUI
    qrTimeout: 0,   // wait indefinitely for QR scan
    authTimeout: 0,
    cacheEnabled: true
}).then(client => {
    console.log('WhatsApp client created');

    // ===================== SEND MESSAGE ROUTE =====================
    app.post('/send', async (req, res) => {
        const body = req.body || {};
        const { number, message } = body;

        if (!number || !message) {
            return res.status(400).json({ status: 'error', message: 'Number and message required' });
        }

        try {
            const result = await client.sendText(number + '@c.us', message);
            return res.json({ status: 'success', result });
        } catch (err) {
            return res.status(500).json({ status: 'error', message: err.message });
        }
    });

    // ===================== RECEIVE MESSAGE LISTENER =====================
    client.onMessage(async message => {
        console.log('New message received!');
        console.log('From:', message.from);
        console.log('Body:', message.body);

        // Example: auto-reply if needed
        // await client.sendText(message.from, 'Thanks for your message!');

        // Forward message to n8n webhook
        try {
            await axios.post(N8N_WEBHOOK_URL, {
                from: message.from,
                body: message.body
            });
            console.log('Message forwarded to n8n successfully');
        } catch (error) {
            console.error('Error forwarding message to n8n:', error.message);
        }
    });

    // ===================== START EXPRESS =====================
    app.listen(PORT, () => {
        console.log(`REST API running on port ${PORT}`);
    });
});

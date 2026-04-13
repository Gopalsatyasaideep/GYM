require('dotenv').config();
const { sendExpiryReminderEmail } = require('./utils/email.js');

async function sendTestMail() {
    console.log("Dispatching test expiration email...");
    try {
        const result = await sendExpiryReminderEmail(
            'test-nbwcuyaij@srv1.mail-tester.com', 
            'Tester', 
            3, 
            'Elite Premium Membership'
        );
        console.log("Delivery Result:", result);
    } catch (e) {
        console.error("Error sending test mail:", e);
    }
    process.exit(0);
}

sendTestMail();

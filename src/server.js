const express = require('express');
const bodyParser = require('body-parser');
require('dotenv').config();

const { handleWebhook } = require('./controllers/webhookController');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());

// Google Cloud Pub/Sub Push Webhook Endpoint
app.post('/webhook', handleWebhook);

app.get('/', (req, res) => {
  res.send('Gmail Auto-Reply Bot is running!');
});

const gmailService = require('./services/gmailService');
const { startSummaryCron } = require('./services/summaryService');

app.listen(PORT, async () => {
  console.log(`Server started on http://localhost:${PORT}`);
  console.log(`Webhook endpoint ready at http://localhost:${PORT}/webhook`);
  
  // Start watching Gmail Inbox
  console.log('Initiating Gmail watch...');
  await gmailService.watchInbox();

  // Start the Daily 8 PM CRON summary
  startSummaryCron();
});

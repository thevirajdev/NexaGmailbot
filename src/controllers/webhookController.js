const gmailService = require('../services/gmailService');
const geminiService = require('../services/geminiService');

// Delay helper between min and max ms (default 10s to 30s)
const randomDelay = (min = 10000, max = 30000) => {
  const ms = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise(resolve => setTimeout(resolve, ms));
};

// In-memory set to prevent duplicate processing of the same message
const processedMessages = new Set();

const handleWebhook = async (req, res) => {
  // Acknowledge early so Google PubSub doesn't retry
  res.status(200).send('OK');

  console.log('Received webhook notification from Google Pub/Sub.');

  try {
    // We check for unread messages whenever we get a notification.
    const unreads = await gmailService.getRecentUnreadMessages();
    if (!unreads || unreads.length === 0) return;

    for (const msg of unreads) {
      if (processedMessages.has(msg.id)) continue;
      processedMessages.add(msg.id);

      console.log(`\n--- Processing new unread message ID: ${msg.id} ---`);

      // Get full message details
      const details = await gmailService.getMessageDetails(msg.id);
      if (!details) continue;

      const threadId = details.threadId;

      // Extract basic headers for replying
      const headers = details.payload.headers;
      const recipient = headers.find(h => h.name === 'From') || headers.find(h => h.name === 'Return-Path');
      const subject = headers.find(h => h.name === 'Subject')?.value || '';
      const messageIdHeader = headers.find(h => h.name === 'Message-ID')?.value || '';
      
      const toAddress = headers.find(h => h.name === 'To')?.value || '';
      
      // Prevent bot from replying to itself
      if (recipient && toAddress && recipient.value.includes(toAddress)) {
         console.log('Skipping self-sent email.');
         await gmailService.markAsRead(msg.id);
         continue;
      }

      if (!recipient) {
         await gmailService.markAsRead(msg.id);
         continue;
      }

      // Fetch Thread Context (Last 5-10 messages)
      console.log('Fetching thread context...');
      const contextStr = await gmailService.getConversationContext(threadId, 10);

      // AI Generation
      console.log('Analyzing context and generating reply with Gemini...');
      const replyText = await geminiService.generateReply(contextStr);

      if (replyText === 'NO_REPLY_NEEDED' || !replyText) {
        console.log('AI decided no reply is needed for this message.');
        await gmailService.markAsRead(msg.id);
        continue;
      }

      // 30 Seconds Delay
      const delayMs = 30000;
      console.log(`Waiting for random delay (${delayMs / 1000} seconds) before sending reply...`);
      await randomDelay(30000, 30000);

      // Send reply
      console.log('Sending reply...');
      await gmailService.sendReply(threadId, recipient.value, subject, replyText, messageIdHeader);

      // Mark as read so it isn't picked up again
      await gmailService.markAsRead(msg.id);
      console.log(`Processing complete for message: ${msg.id}`);
    }
  } catch (error) {
    console.error('Error processing webhook:', error);
  }
};

module.exports = { handleWebhook };

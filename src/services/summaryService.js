const gmailService = require('./gmailService');
const geminiService = require('./geminiService');
const cron = require('node-cron');

const generateDailySummary = async () => {
  console.log('Initiating daily summary generation...');
  try {
    // 1 Day limit on inbox query
    const response = await gmailService.gmail.users.messages.list({
      userId: 'me',
      q: 'newer_than:1d',
      maxResults: 50 // Scan up to 50 latest messages
    });

    const messages = response.data.messages || [];
    if (messages.length === 0) {
      console.log('No messages in the last 24 hours to summarize.');
      return;
    }

    // Fetch sent items count for the last 24 hours
    const sentResponse = await gmailService.gmail.users.messages.list({
      userId: 'me',
      q: 'in:sent newer_than:1d',
      maxResults: 50
    });
    const sentCount = sentResponse.data.messages ? sentResponse.data.messages.length : 0;

    let summaryContext = '--- Emails from the last 24 hours ---\n\n';
    const uniqueSendersSet = new Set();
    
    // We fetch details for each message
    for (const msg of messages) {
       const details = await gmailService.getMessageDetails(msg.id);
       if (!details) continue;
       
       const headers = details.payload.headers;
       const from = headers.find(h => h.name === 'From')?.value || 'Unknown';
       uniqueSendersSet.add(from);
       const subject = headers.find(h => h.name === 'Subject')?.value || 'No Subject';
       // We only want a short snippet to prevent API token explosions
       const snippet = details.snippet || '';

       summaryContext += `From: ${from}\nSubject: ${subject}\nSnippet: ${snippet}\n---\n`;
    }

    const stats = {
      received: messages.length,
      sent: sentCount,
      uniqueSenders: uniqueSendersSet.size
    };

    console.log('Sending compiled emails to Gemini for Summarization with stats:', stats);
    const aiSummary = await geminiService.generateDailySummary(summaryContext, stats);

    // Get the user's own email to send it to themselves
    const profile = await gmailService.gmail.users.getProfile({ userId: 'me' });
    const myEmail = profile.data.emailAddress;

    if (myEmail && aiSummary) {
      const reportDate = new Date().toLocaleDateString();
      await gmailService.sendNewEmail(myEmail, `📊 Daily Email Report - ${reportDate}`, aiSummary);
      console.log(`Daily summary generated and sent to your email (${myEmail})!`);
    }
  } catch (error) {
    console.error('Error generating daily summary:', error);
  }
};

const startSummaryCron = () => {
   // "0 20 * * *" sets trigger at 20:00 (8:00 PM) server time every day.
   cron.schedule('0 20 * * *', () => {
       generateDailySummary();
   });
   console.log('Cron job for daily summary scheduled at 8:00 PM.');
};

module.exports = { startSummaryCron, generateDailySummary };

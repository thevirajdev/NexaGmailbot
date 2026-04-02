const { google } = require('googleapis');
require('dotenv').config();

class GmailService {
  constructor() {
    this.oAuth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );
    this.oAuth2Client.setCredentials({
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
    });
    this.gmail = google.gmail({ version: 'v1', auth: this.oAuth2Client });
  }

  async getRecentUnreadMessages() {
    try {
      const response = await this.gmail.users.messages.list({
        userId: 'me',
        q: 'is:unread newer_than:1d', // Only unread from last 24 hours
        maxResults: 5 // Process up to 5 unread per push
      });
      return response.data.messages || [];
    } catch (error) {
      console.error('Error fetching unread messages:', error);
      return [];
    }
  }

  async getMessageDetails(messageId) {
    try {
      const response = await this.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full'
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching message details:', error);
      return null;
    }
  }

  async getConversationContext(threadId, maxLimit = 10) {
    try {
      const response = await this.gmail.users.threads.get({
        userId: 'me',
        id: threadId,
        format: 'full' // or raw/minimal. Full gives headers easily.
      });
      
      const messages = response.data.messages || [];
      const recentMessages = messages.slice(-maxLimit);

      let contextStr = '';
      for (const msg of recentMessages) {
        const payload = msg.payload;
        let textPart = '';

        if (payload.parts) {
          const textBody = payload.parts.find(p => p.mimeType === 'text/plain');
          if (textBody && textBody.body.data) {
            textPart = Buffer.from(textBody.body.data, 'base64').toString('utf-8');
          }
        } else if (payload.body && payload.body.data) {
          textPart = Buffer.from(payload.body.data, 'base64').toString('utf-8');
        }

        const headers = payload.headers;
        const from = headers.find(h => h.name === 'From')?.value || 'Unknown';
        const date = headers.find(h => h.name === 'Date')?.value || 'Unknown';
        const subject = headers.find(h => h.name === 'Subject')?.value || 'No Subject';
        
        contextStr += `--- Message from ${from} on ${date} ---\nSubject: ${subject}\nBody: ${textPart}\n\n`;
      }
      return contextStr;
    } catch (error) {
      console.error('Error fetching thread context:', error);
      return '';
    }
  }

  async markAsRead(messageId) {
    try {
      await this.gmail.users.messages.modify({
        userId: 'me',
        id: messageId,
        requestBody: {
          removeLabelIds: ['UNREAD']
        }
      });
      console.log(`Message ${messageId} marked as read.`);
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  }

  async sendNewEmail(recipient, subject, bodyText) {
    const rawMessage = [
      `To: ${recipient}`,
      `Subject: ${subject}`,
      'Content-Type: text/plain; charset="UTF-8"',
      '',
      bodyText
    ].join('\n');

    const encodedMessage = Buffer.from(rawMessage)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    try {
      await this.gmail.users.messages.send({
        userId: 'me',
        requestBody: { raw: encodedMessage }
      });
      console.log(`New Email sent to ${recipient}`);
    } catch (error) {
      console.error('Error sending new email:', error);
    }
  }

  async sendReply(threadId, recipient, subject, body, replyToMessageId) {
    const rawMessage = [
      `To: ${recipient}`,
      `Subject: Re: ${subject}`,
      `In-Reply-To: ${replyToMessageId}`,
      `References: ${replyToMessageId}`,
      'Content-Type: text/plain; charset="UTF-8"',
      '',
      body
    ].join('\n');

    const encodedMessage = Buffer.from(rawMessage)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    try {
      await this.gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: encodedMessage,
          threadId: threadId
        }
      });
      console.log(`Reply sent to ${recipient}`);
    } catch (error) {
      console.error('Error sending email:', error);
    }
  }

  async watchInbox() {
    try {
      const response = await this.gmail.users.watch({
        userId: 'me',
        requestBody: {
          topicName: process.env.PUB_SUB_TOPIC_NAME,
          labelIds: ['INBOX'],
        }
      });
      console.log('Watch initialized, historyId:', response.data.historyId);
    } catch (error) {
      console.error('Failed to init watch:', error);
    }
  }
}

module.exports = new GmailService();

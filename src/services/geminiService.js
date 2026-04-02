require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

class GeminiService {
  constructor() {
    this.knowledgeBase = this.loadKnowledgeBase();
  }

  loadKnowledgeBase() {
    try {
      const knowledgePath = process.env.KNOWLEDGE_FILE_PATH || 'knowledge.txt';
      const fp = path.resolve(process.cwd(), knowledgePath);
      if (fs.existsSync(fp)) {
         return fs.readFileSync(fp, 'utf-8');
      }
      return 'You are a helpful assistant. Reply to emails professionally.';
    } catch (error) {
      console.error('Error reading knowledge base:', error);
      return 'You are a helpful assistant. Reply to emails professionally.';
    }
  }

  async generateReply(contextStr) {
    try {
      const prompt = `
You are an intelligent auto-reply assistant. We have provided you with a history of an email thread containing the last 5-10 messages, followed by rules you must follow.

--- Knowledge Base Instructions ---
${this.knowledgeBase}

--- Conversation History ---
${contextStr}

Analyze the final message in the history.
If the message warrants a reply, generate ONLY the text content of the reply. Do not include subject lines or routing headers.
If you determine no reply is needed (e.g., an automated system message, a promotional email, or a conversation ending "thank you"), output "NO_REPLY_NEEDED" exactly.
`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });

      return response.text.trim();
    } catch (error) {
      console.error('Error generating reply from Gemini:', error);
      return null;
    }
  }

  async generateDailySummary(contextStr, stats) {
    try {
      const prompt = `
You are a highly efficient assistant. Below are snippets of the last 24 hours of emails from my inbox. Review them carefully. Give me a clear and concise summary with the following structure:

1. STATISTICS:
- Total Emails Received: ${stats.received}
- Total Replies Sent: ${stats.sent}
- Unique Senders: ${stats.uniqueSenders}

2. CLASSIFICATION & SUMMARY:
Classify the emails into one of these exact categories: Important, Promotion, Security, Personal, Business, Client.
Group the summaries by these categories. Give a brief 1-2 sentence summary for the emails.
**CRITICAL**: Pay special attention to the "Client" category. Detail exactly what the clients need or are asking for so I don't miss any business opportunities. 

Ensure the final output is highly readable, professional, and well-structured.

--- EMAILS ---
${contextStr}
`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });

      return response.text.trim();
    } catch (error) {
      console.error('Error generating daily summary from Gemini:', error);
      return 'Summary generation failed due to API limitations or errors.';
    }
  }
}

module.exports = new GeminiService();

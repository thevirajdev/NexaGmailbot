# Gmail AI Auto-Reply Bot Implementation Plan

This implementation plan outlines the architecture and tasks required to build a Node.js Express auto-reply bot for Gmail. The bot will receive incoming emails via Google Cloud Pub/Sub webhooks, fetch conversation history, analyze the context using the Gemini free tier API and a "knowledge window", and reply after a randomized 30-second delay.

## User Review Required

> [!CAUTION]
> **Google Cloud Setup Required:** Before this bot can work, you will need to set up a project in the Google Cloud Console, enable the Gmail API, and configure Google Cloud Pub/Sub to push notifications to this Express webhook endpoint. This usually requires exposing your local server to the internet using a tool like `ngrok` during development.

> [!IMPORTANT]
> **Gemini API Key:** You will need a Gemini API key from Google AI Studio. The free tier may have rate limits, which we should consider if you expect a high volume of emails.

## Proposed Architecture & Changes

The application will be built purely in Node.js (Express) and utilize the `googleapis` and `@google/genai` (or axios for direct REST) libraries. 

### Core Application

#### [NEW] `package.json`
Dependencies will include:
- `express`: For the webhook server.
- `dotenv`: For managing environment variables.
- `axios`: For making HTTP requests to Gemini API (if not using the genai sdk) and general requests.
- `googleapis`: To interact with the Gmail API (fetching messages, sending replies, setting up watches).
- `body-parser`: To parse incoming webhook payloads.

#### [NEW] `.env.example`
A template for required environment variables:
- `PORT`: Server port (e.g., 3000)
- `GEMINI_API_KEY`: API key for Gemini.
- `GOOGLE_CLIENT_ID`: OAuth2 Client ID for Gmail.
- `GOOGLE_CLIENT_SECRET`: OAuth2 Client Secret for Gmail.
- `GOOGLE_REDIRECT_URI`: OAuth2 Redirect URI.
- `GOOGLE_REFRESH_TOKEN`: OAuth2 Refresh Token (used to get access tokens without manual login).
- `KNOWLEDGE_BASE`: Text or path to text containing the knowledge window.

#### [NEW] `src/server.js`
The entry point of the application. It will:
- Initialize the Express app.
- Define a `/webhook` POST route to receive Pub/Sub notifications from Gmail.
- Start the Express server on the configured port.

#### [NEW] `src/services/gmailService.js`
Handles all interactions with the Gmail API:
- `getRecentMessages(threadId)`: Fetches the last 5-10 messages in a thread for context.
- `getMessage(messageId)`: Fetches the content of a specific incoming email.
- `sendReply(threadId, message, toAddress, subject)`: Sends an email reply.

#### [NEW] `src/services/geminiService.js`
Handles the AI interactions:
- `analyzeAndGenerateReply(contextMessages, newMessage, knowledgeWindow)`: Evaluates the email history, integrates the knowledge window, queries Gemini, and decides if a reply should be sent and what it should be.

#### [NEW] `src/controllers/webhookController.js`
The business logic integrating everything:
1. Receives webhook notification, confirms it's a new email.
2. Extracts `messageId` and `threadId`.
3. Calls `gmailService` to fetch the new message and conversation history.
4. Calls `geminiService` to generate a reply.
5. If a reply is generated, waits for a random delay (~30 seconds).
6. Calls `gmailService` to send the reply.

#### [NEW] `knowledge.txt`
A placeholder file for your "knowledge window". The AI will read this file to gain context about what it should know when replying.

## Open Questions

> [!TIP]
> **Authentication Flow:** Since this is a server application, do you already have a `refresh_token` for your Gmail account, or should I also include a small script to help you obtain the initial authorization tokens via a browser?

> [!WARNING]
> **Message Deduplication:** Pub/Sub can sometimes deliver the same notification more than once. The webhook controller will need a simple memory cache to remember recently processed `messageId`s. Is in-memory storage sufficient, or do you want to use a database (e.g., SQLite/Redis) to persist this?

## Verification Plan

### Automated/Manual Verification
1. **Application Start**: Run `npm install` and `npm start` to ensure the server listens on the correct port and connects to APIs.
2. **Ngrok Tunnel**: The user will start `ngrok http 3000` to expose the webhook.
3. **Google Setup**: The user points the Pub/Sub push subscription to the ngrok URL.
4. **End-to-End Test**: The user sends an email to the connected Gmail account from an external account. The webhook should trigger, the terminal will log the context extraction, AI generation, the random 30-sec delay, and finally, the successful sending of the reply. The external account should receive the generated response.

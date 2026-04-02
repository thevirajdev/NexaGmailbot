# Gmail AI Auto-Reply Bot

An intelligent assistant for managing Gmail accounts with AI-powered responses and daily summaries.

## Features
- **AI-Powered Replies**: Uses Gemini AI to analyze and respond to incoming emails.
- **Gmail Integration**: Real-time monitoring using Google Cloud Pub/Sub and Gmail API.
- **Daily Summary**: Automated daily summary of email activities sent via cron job.
- **Custom Logic**: Context-aware responses based on a knowledge base (`knowledge.txt`).

## Tech Stack
- **Runtime**: Node.js
- **API**: Gmail API, Gemini API (Google Generative AI)
- **Deployment**: Render (Recommended)

## Setup & Local Development

1.  **Clone the Repo**:
    ```bash
    git clone <your-repo-url>
    cd <repo-name>
    ```

2.  **Install Dependencies**:
    ```bash
    npm install
    ```

3.  **Environment Variables**:
    Create a `.env` file with the following variables:
    ```env
    PORT=3000
    GOOGLE_CLIENT_ID=your_client_id
    GOOGLE_CLIENT_SECRET=your_client_secret
    GOOGLE_REDIRECT_URI=http://localhost:3000/oauth2callback
    GOOGLE_REFRESH_TOKEN=your_refresh_token
    GEMINI_API_KEY=your_gemini_api_key
    PUB_SUB_TOPIC_NAME=projects/your_project/topics/your_topic
    ```

4.  **Google OAuth2**:
    Run the auth script to generate your refresh token:
    ```bash
    npm run auth
    ```
    Open the browser, authenticate, and copy the refresh token into your `.env`.

5.  **Start the Bot**:
    ```bash
    npm start
    ```

## Deployment
This project is optimized for deployment on **Render**. For detailed steps, see the `implementation_plan.md` (if available) or follow Render's official Node.js deployment guide.

---
Built with ❤️ for NexAutomate.

const { google } = require('googleapis');
const express = require('express');
require('dotenv').config();

const app = express();
const port = 3000;

const oAuth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

// Generate an authentication URL
const authUrl = oAuth2Client.generateAuthUrl({
  access_type: 'offline', // Required to get a refresh token
  scope: [
    'https://www.googleapis.com/auth/gmail.modify',
    'https://www.googleapis.com/auth/pubsub'
  ],
});

app.get('/', (req, res) => {
  res.send(`<a href="${authUrl}">Login with Google</a>`);
});

app.get('/oauth2callback', async (req, res) => {
  const code = req.query.code;
  try {
    const { tokens } = await oAuth2Client.getToken(code);
    oAuth2Client.setCredentials(tokens);
    res.send(`
      <h1>Authentication successful!</h1>
      <p>Please copy your refresh token below and add it to your .env file as GOOGLE_REFRESH_TOKEN:</p>
      <textarea rows="4" cols="50">${tokens.refresh_token}</textarea>
      <p>Once you've saved the refresh token, you can close this window and run the main application using npm start.</p>
    `);
    console.log('Refresh Token:', tokens.refresh_token);
  } catch (error) {
    console.error('Error retrieving refresh token', error);
    res.send('Error during authentication.');
  }
});

app.listen(port, () => {
  console.log(`Auth server running on http://localhost:${port}`);
  console.log(`Open http://localhost:${port} in your browser to authenticate and get your refresh token.`);
});

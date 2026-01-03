import { LanguageServiceClient } from '@google-cloud/language';
import vision from '@google-cloud/vision';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { google } from 'googleapis';
import dotenv from 'dotenv';

dotenv.config();

// Initialize Google Cloud clients
const projectId = process.env.GOOGLE_PROJECT_ID || 'phishlens-hackathon';

// Gemini AI client
export const initGemini = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('⚠️ GEMINI_API_KEY not configured');
    return null;
  }
  return new GoogleGenerativeAI(apiKey);
};

// Natural Language Processing client
export const getLanguageClient = () => {
  if (!process.env.GOOGLE_CLOUD_KEYFILE_PATH) {
    console.warn('⚠️ GOOGLE_CLOUD_KEYFILE_PATH not configured');
    return null;
  }
  return new LanguageServiceClient({
    keyFilename: process.env.GOOGLE_CLOUD_KEYFILE_PATH,
    projectId,
  });
};

// Vision API client
export const getVisionClient = () => {
  if (!process.env.GOOGLE_CLOUD_KEYFILE_PATH) {
    console.warn('⚠️ GOOGLE_CLOUD_KEYFILE_PATH not configured');
    return null;
  }
  return new vision.ImageAnnotatorClient({
    keyFilename: process.env.GOOGLE_CLOUD_KEYFILE_PATH,
    projectId,
  });
};

// Gmail API client
export const getGmailClient = (accessToken) => {
  return google.gmail({
    version: 'v1',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
};

// OAuth2 client for Gmail authentication
export const getOAuth2Client = () => {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_OAUTH_CLIENT_ID,
    process.env.GOOGLE_OAUTH_CLIENT_SECRET,
    process.env.GOOGLE_OAUTH_REDIRECT_URI || 'http://localhost:4000/api/auth/google/callback'
  );
  return oauth2Client;
};

// Security Command Center client
export const getSecurityCenterClient = async () => {
  const { SecurityCenterClient } = await import('@google-cloud/security-center');
  if (!process.env.GOOGLE_CLOUD_KEYFILE_PATH) {
    console.warn('⚠️ GOOGLE_CLOUD_KEYFILE_PATH not configured');
    return null;
  }
  return new SecurityCenterClient({
    keyFilename: process.env.GOOGLE_CLOUD_KEYFILE_PATH,
    projectId,
  });
};

console.log('✓ Google Cloud clients configured');

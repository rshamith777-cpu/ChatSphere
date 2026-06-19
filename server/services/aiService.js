import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
let genAI = null;

if (apiKey) {
  try {
    genAI = new GoogleGenerativeAI(apiKey);
    console.log('Gemini AI service initialized with API Key.');
  } catch (err) {
    console.error('Failed to initialize Gemini API Client. Using mock fallback.', err);
  }
} else {
  console.log('No GEMINI_API_KEY found in env. Running AI services in Mock mode.');
}

// Helper: Real Gemini Call
async function callGemini(prompt, systemInstruction = '') {
  if (!genAI) return null;
  try {
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-1.5-flash',
      systemInstruction: systemInstruction 
    });
    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (err) {
    console.error('Gemini API execution error, falling back to mock:', err);
    return null;
  }
}

// 1. Summarize Messages
export const summarizeMessages = async (messages) => {
  if (!messages || messages.length === 0) {
    return 'No messages to summarize.';
  }

  const chatHistoryText = messages
    .map(m => `${m.senderName}: ${m.content}`)
    .join('\n');

  const prompt = `Summarize the following chat conversation history into a concise, professional 1-2 sentence summary of what was discussed, key decisions, or outstanding tasks:\n\n${chatHistoryText}`;

  if (genAI) {
    const res = await callGemini(prompt, 'You are ChatSphere AI, a helpful chat summarizer. Summarize chat history concisely.');
    if (res) return res;
  }

  // Fallback Mock Summarization
  const count = messages.length;
  const senders = [...new Set(messages.map(m => m.senderName))];
  const lastMsg = messages[messages.length - 1].content;
  
  return `AI Summary (Mock Mode): Discussion of ${count} messages between ${senders.join(' & ')}. The conversation concluded with: "${lastMsg.substring(0, 50)}${lastMsg.length > 50 ? '...' : ''}"`;
};

// 2. Generate Smart Replies
export const generateSmartReplies = async (messageText) => {
  const prompt = `Given the incoming message: "${messageText}"\nGenerate exactly 3 short, natural, contextual response suggestions. Return them as a JSON array of strings. Example format: ["Yes, sure!", "I'm busy", "Let's do it tomorrow"]. Do not output markdown other than JSON.`;

  if (genAI) {
    const res = await callGemini(prompt, 'You are ChatSphere AI. Suggest exactly three short smart reply suggestions in a JSON array format.');
    if (res) {
      try {
        // Parse JSON
        const cleaned = res.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleaned);
      } catch (e) {
        console.error('Failed to parse Gemini smart reply JSON:', res);
      }
    }
  }

  // Fallback Mock Smart Replies
  const text = messageText.toLowerCase();
  if (text.includes('hello') || text.includes('hi') || text.includes('hey')) {
    return ['Hey there!', 'Hello! How are you?', 'Hi!'];
  }
  if (text.includes('available') || text.includes('free') || text.includes('meet') || text.includes('call')) {
    return ['Sure, let\'s call now!', 'I\'m available in 10 mins.', 'Can we do it tomorrow?'];
  }
  if (text.includes('thank') || text.includes('thanks')) {
    return ['You\'re welcome!', 'Anytime!', 'No problem!'];
  }
  if (text.includes('deadline') || text.includes('project') || text.includes('due')) {
    return ['I\'m working on it.', 'Let\'s check the Task Board.', 'Do we need an extension?'];
  }
  if (text.includes('?')) {
    return ['Yes, definitely!', 'I\'m not sure, let me check.', 'No, I don\'t think so.'];
  }
  return ['Got it!', 'Sounds good!', 'Awesome!'];
};

// 3. Translate Message
export const translateMessage = async (text, targetLang) => {
  const prompt = `Translate the following text into ${targetLang}. Output ONLY the translated text, do not add any quotes or introductions:\n\n${text}`;

  if (genAI) {
    const res = await callGemini(prompt, `You are a professional translator. Translate the input text directly into ${targetLang}.`);
    if (res) return res;
  }

  // Fallback Mock Translation
  const translations = {
    es: { prefix: '[ES]', text: 'Hola! ' + text },
    fr: { prefix: '[FR]', text: 'Bonjour! ' + text },
    de: { prefix: '[DE]', text: 'Hallo! ' + text },
    zh: { prefix: '[ZH]', text: '你好! ' + text },
    ja: { prefix: '[JA]', text: 'こんにちは! ' + text }
  };

  const langCode = targetLang.substring(0, 2).toLowerCase();
  if (translations[langCode]) {
    return `${translations[langCode].text} (${translations[langCode].prefix})`;
  }
  return `[Translated to ${targetLang}] : ${text}`;
};

// 4. Detect Sentiment
export const detectSentiment = async (text) => {
  const prompt = `Analyze the sentiment of the following text. Respond with exactly one word: "positive", "neutral", or "negative".\n\n"${text}"`;

  if (genAI) {
    const res = await callGemini(prompt, 'You are a sentiment analyzer. Answer with exactly one of these words: positive, neutral, negative.');
    if (res) {
      const cleaned = res.toLowerCase().trim();
      if (['positive', 'neutral', 'negative'].includes(cleaned)) {
        return cleaned;
      }
    }
  }

  // Fallback Mock Sentiment Analysis
  const lower = text.toLowerCase();
  const positiveWords = ['great', 'awesome', 'good', 'excellent', 'love', 'happy', 'yes', 'perfect', 'agree', 'cool', 'nice', 'thanks', 'thank'];
  const negativeWords = ['bad', 'sad', 'hate', 'fail', 'error', 'wrong', 'no', 'cannot', 'delay', 'issue', 'problem', 'broken', 'difficult'];

  let posCount = 0;
  let negCount = 0;

  positiveWords.forEach(w => { if (lower.includes(w)) posCount++; });
  negativeWords.forEach(w => { if (lower.includes(w)) negCount++; });

  if (posCount > negCount) return 'positive';
  if (negCount > posCount) return 'negative';
  return 'neutral';
};

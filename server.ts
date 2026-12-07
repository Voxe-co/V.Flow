import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  // Allow installed Android APK / Capacitor WebView and native Java service to reach backend endpoints
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  const port = process.env.PORT || 3000;
  const ai = getAiClient();

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(ai),
      time: new Date().toISOString(),
    });
  });

  // AI Text Cleanup Engine (Gemini 4 Hydrogen — fast, low-latency voice polish)
  app.post('/api/cleanup', async (req, res) => {
    try {
      const {
        transcript,
        language = 'English (US)',
        outputScript = 'Latin / Roman',
        intensity = 'Balanced',
        style = 'Casual',
        autoPunctuation = true,
        customDictionary = [],
        snippets = [],
        appContext = '',
      } = req.body;

      if (!transcript || typeof transcript !== 'string') {
        return res.status(400).json({ error: 'Transcript is required' });
      }

      // Apply exact snippet expansions first
      let processedTranscript = transcript.trim();
      if (Array.isArray(snippets)) {
        for (const snippet of snippets) {
          if (snippet.isEnabled !== false && snippet.triggerPhrase && snippet.expansionText) {
            const regex = new RegExp(`\\b${escapeRegExp(snippet.triggerPhrase)}\\b`, 'gi');
            if (regex.test(processedTranscript)) {
              processedTranscript = processedTranscript.replace(regex, snippet.expansionText);
            }
          }
        }
      }

      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
      }

      const dictionaryLines =
        Array.isArray(customDictionary) && customDictionary.length > 0
          ? `\nPersonal Dictionary (prefer these exact spellings when contextually intended):\n` +
            customDictionary
              .filter((d: any) => d?.originalWord && d?.preferredSpelling)
              .map((d: any) => `- "${d.originalWord}" -> "${d.preferredSpelling}"`)
              .join('\n')
          : '';

      const systemInstruction = `You are FLOW, a precision AI Voice Typing cleanup engine inspired by Wispr Flow.
Convert raw spoken speech into clean, ready-to-send text while strictly preserving the speaker's original intent and language.

Rules:
1. Never invent information, add arguments, or alter names/dates/numbers unless the speaker explicitly corrects themselves.
2. Remove verbal fillers (um, uh, hmm, er, like, you know) and false starts/repetitions (e.g. "I want to, I want to go" -> "I want to go") when intensity is Balanced or Polished.
3. Smart Backtracking: resolve explicit spoken self-corrections (e.g. "meet at 5 PM, actually make that 6 PM" -> "meet at 6 PM"; "50,000 no sorry 40,000" -> "40,000"; "send to Rahul actually send to Rohit" -> "send to Rohit").
4. Smart Formatting: format spoken numbered lists ("one..., two..., three..."), bullet points, email greeting/body/closing, times ("five thirty PM" -> "5:30 PM"), and Indian/US currency ("ten thousand rupees" -> "₹10,000").
5. Language & Hinglish preservation: If the user speaks Hinglish (Roman Hindi mixed with English like "Hey bhai, mujhe kal ek important meeting attend karni hai"), preserve Hinglish naturally in Roman script without translating it into pure English or pure Hindi unless Hindi Devanagari script was explicitly requested.
6. Return ONLY the final cleaned text with zero commentary, zero markdown quotes, and zero preamble.`;

      const userPrompt = `Settings:
- Language: ${language}
- Output Script: ${outputScript}
- Cleanup Intensity: ${intensity}
- Writing Style: ${style}
- Auto Punctuation: ${autoPunctuation ? 'Enabled' : 'Minimal'}
${appContext ? `- Destination App: ${appContext}` : ''}${dictionaryLines}

Raw speech transcript:
${processedTranscript}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const cleaned = (response.text ?? processedTranscript).trim();
      const wordCount = cleaned.split(/\s+/).filter(Boolean).length;

      return res.json({
        success: true,
        original: transcript,
        cleaned,
        wordCount,
      });
    } catch (error: any) {
      console.error('Error in /api/cleanup:', error);
      return res.status(500).json({
        error: error?.message || 'AI cleanup failed',
      });
    }
  });

  // Pre-recorded Audio Transcription via Gemini 3.5 Transcribe
  app.post('/api/transcribe-audio', async (req, res) => {
    try {
      const { audioBase64, mimeType = 'audio/webm', language = 'English (US)' } = req.body;

      if (!audioBase64 || typeof audioBase64 !== 'string') {
        return res.status(400).json({ error: 'Audio data is required' });
      }

      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
      }

      const cleanMime = mimeType.split(';')[0].trim() || 'audio/webm';

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                data: audioBase64,
                mimeType: cleanMime,
              },
            },
            {
              text: `Transcribe this spoken audio accurately. Language preference: ${language}. If Hinglish is spoken, keep Hinglish in natural Roman script. Output only the spoken transcript.`,
            },
          ],
        },
      });

      const transcript = (response.text ?? '').trim();
      return res.json({ success: true, transcript });
    } catch (error: any) {
      console.error('Error in /api/transcribe-audio:', error);
      return res.status(500).json({
        error: error?.message || 'Audio transcription failed',
      });
    }
  });

  // AI Quick Commands (Make professional, shorter, bullet points, translate to Hindi, etc.)
  app.post('/api/command', async (req, res) => {
    try {
      const { text, command, language = 'English (US)' } = req.body;

      if (!text || !command) {
        return res.status(400).json({ error: 'Text and command are required' });
      }

      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Command: ${command}\nPreferred language context: ${language}\n\nText to transform:\n${text}`,
        config: {
          systemInstruction:
            'Apply the requested editing command strictly to the provided text. Preserve factual details (names, times, amounts). Output ONLY the transformed text without quotes or explanations.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const transformed = (response.text ?? text).trim();
      return res.json({
        success: true,
        result: transformed,
        wordCount: transformed.split(/\s+/).filter(Boolean).length,
      });
    } catch (error: any) {
      console.error('Error in /api/command:', error);
      return res.status(500).json({
        error: error?.message || 'AI command failed',
      });
    }
  });

  // Explicit PWA static routes
  app.get('/manifest.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/manifest+json');
    res.sendFile(path.resolve(__dirname, 'public/manifest.json'));
  });

  app.get('/sw.js', (_req, res) => {
    res.setHeader('Content-Type', 'application/javascript');
    res.setHeader('Service-Worker-Allowed', '/');
    res.sendFile(path.resolve(__dirname, 'public/sw.js'));
  });

  // Vite middleware for frontend development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(Number(port), '0.0.0.0', () => {
    console.log(`FLOW server running on http://localhost:${port}`);
  });
}

startServer();

import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  const port = process.env.PORT || 3000;

  // Initialize Gemini API
  // AI Studio injects GEMINI_API_KEY environment variable automatically
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  const ai = new GoogleGenAI({ apiKey: apiKey || 'dummy-key' });

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // AI Cleanup / Voice transcription processing endpoint
  app.post('/api/cleanup', async (req, res) => {
    try {
      const {
        transcript,
        language = 'English (US)',
        intensity = 'Balanced', // Minimal, Balanced, Polished
        style = 'Casual', // Casual, Professional, Formal, Friendly, Concise, Detailed
        customDictionary = [], // [{ originalWord, preferredSpelling }]
        snippets = [], // [{ triggerPhrase, expansionText }]
      } = req.body;

      if (!transcript || typeof transcript !== 'string') {
        return res.status(400).json({ error: 'Transcript is required' });
      }

      // Check snippets match first
      let processedTranscript = transcript;
      if (Array.isArray(snippets)) {
        for (const snippet of snippets) {
          if (snippet.isEnabled !== false && snippet.triggerPhrase && snippet.expansionText) {
            const regex = new RegExp(`\\b${snippet.triggerPhrase}\\b`, 'gi');
            if (regex.test(processedTranscript)) {
              processedTranscript = processedTranscript.replace(regex, snippet.expansionText);
            }
          }
        }
      }

      // Custom dictionary correction hints
      let dictionaryContext = '';
      if (Array.isArray(customDictionary) && customDictionary.length > 0) {
        dictionaryContext = `\nCustom Dictionary Preferred Spellings (prioritize these exact terms if spoken/implied):\n` +
          customDictionary.map(d => `- "${d.originalWord}" -> "${d.preferredSpelling}"`).join('\n');
      }

      const prompt = `You are FLOW, an advanced AI Voice Typing Assistant. Your job is to transform raw natural speech into clean, grammatically correct, properly formatted text without altering the original meaning.

Input Language: ${language}
Cleanup Intensity: ${intensity} (Minimal: punctuation & obvious fixes only; Balanced: remove fillers like um/uh/you know, fix grammar, auto punctuation; Polished: enhance readability and structure).
Writing Style Tone: ${style}
${dictionaryContext}

Rules:
1. Preserve original meaning and speaker's intent strictly.
2. Remove filler words (um, uh, hmm, you know) unless crucial.
3. Handle smart backtracking / self-corrections (e.g. "let's meet at five, actually make that six" -> "let's meet at six").
4. Format lists (numbered or bulleted) if requested or structured in speech.
5. Preserve Hinglish if spoken (e.g. "mujhe kal important meeting attend karni hai" should remain Roman Hindi/Hinglish unless translation style is requested).
6. Fix punctuation, capitalization, numbers (e.g. "five thirty PM" -> "5:30 PM", "ten thousand" -> "10,000").
7. Never hallucinate or invent information not present in the speech.
8. Output ONLY the final cleaned text, nothing else (no explanations or chat prefix).

Raw Spoken Text to Clean:
"${processedTranscript}"`;

      let finalCleanedText = processedTranscript;

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        });
        if (response && response.text) {
          finalCleanedText = response.text.trim();
        }
      } catch (geminiError: any) {
        console.error('Gemini API cleanup error:', geminiError);
        // Fallback rule-based cleanup if API fails or key is missing
        finalCleanedText = processedTranscript
          .replace(/\b(um|uh|hmm|er)\b/gi, '')
          .replace(/\s+/g, ' ')
          .trim();
      }

      const wordCount = finalCleanedText.split(/\s+/).filter(Boolean).length;

      res.json({
        success: true,
        original: transcript,
        cleaned: finalCleanedText,
        wordCount,
      });
    } catch (error: any) {
      console.error('Error in /api/cleanup:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Audio transcription simulation / real transcription using Gemini multimodal audio
  app.post('/api/transcribe-audio', async (req, res) => {
    try {
      const { audioBase64, mimeType = 'audio/webm', language = 'English (US)' } = req.body;
      
      if (!audioBase64) {
        return res.status(400).json({ error: 'Audio data required' });
      }

      // Convert base64 to buffer for Gemini API inlineData
      const audioBuffer = Buffer.from(audioBase64, 'base64');

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            inlineData: {
              data: audioBuffer.toString('base64'),
              mimeType: mimeType,
            },
          },
          {
            text: `Please transcribe this audio accurately. Language hint: ${language}. Return ONLY the verbatim transcript of what was spoken, without meta commentary.`
          }
        ],
      });

      const transcript = response.text ? response.text.trim() : '';

      res.json({ success: true, transcript });
    } catch (error: any) {
      console.error('Error in audio transcription:', error);
      res.status(500).json({ error: error.message || 'Audio transcription failed' });
    }
  });

  // Explicit PWA static routes
  app.get('/manifest.json', (req, res) => {
    res.setHeader('Content-Type', 'application/manifest+json');
    res.sendFile(path.resolve(__dirname, 'public/manifest.json'));
  });

  app.get('/sw.js', (req, res) => {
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
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(Number(port), '0.0.0.0', () => {
    console.log(`FLOW server running on http://localhost:${port}`);
  });
}

startServer();

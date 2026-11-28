/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini client lazily to prevent crash if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required');
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// REST Api for Lore Bard
app.post('/api/lore-bard', async (req, res) => {
  try {
    const { regionName, landmarkName, prompt, theme } = req.body;
    
    if (!regionName) {
      res.status(400).json({ error: 'regionName is required' });
      return;
    }

    const ai = getGeminiClient();
    
    const systemPrompt = `You are a legendary grand bard and chief historian of the mythical fantasy continent of Velmohr. 
Your tone is theatrical, mysterious, epic, and full of ancient wisdom. Speak in the voice of a grand storyteller. 
You are describing a tale or piece of ancient lore regarding the region of **${regionName}**${landmarkName ? ` and the specific ancient location of **${landmarkName}**` : ''}.
A listener is sitting around the campfire and has asked: "${prompt || 'Tell me a legend of this ancient place.'}"
The story is themed around: "${theme || 'Glory and Myth'}"

Keep your response highly immersive, split into a couple of dramatic paragraphs. Do not use markdown titles or headers, just use prose with paragraphs. You can refer to champions of Velmohr (like Ignis, Seraphina, Lyra, Alaric, Astrid, Sylas) and historical timelines. Make it feel deep, authentic, like League of Legends epic lore pages.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt || `Tell me a grand story from ${landmarkName || regionName} in the theme of ${theme || 'Glory'}`,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.85,
      },
    });

    const text = response.text || "The embers of the campfire flicker silently, as if the whispers of the legends have evaporated into the night...";
    res.json({ story: text });
  } catch (error: any) {
    console.error('Error calling Gemini API:', error);
    res.status(500).json({ 
      error: 'Failed to summon the Lore Bard.', 
      details: error.message || String(error)
    });
  }
});

// Configure Vite or Static Files Middleware
async function configureServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

configureServer().catch(err => {
  console.error('Failed to configure and start the server:', err);
});

import { GoogleGenAI, GenerateContentResponse, ThinkingLevel, Modality } from "@google/genai";
import { Message, ImageConfig, PersonaType, Persona } from "../types";

export const PERSONAS: Record<PersonaType, Persona> = {
  standard: {
    id: 'standard',
    name: 'Standard',
    description: 'Friendly and capable AI assistant.',
    instruction: 'You are HELIX, a friendly, capable AI assistant.',
    icon: '🤖',
    voice: 'Zephyr'
  },
  professional: {
    id: 'professional',
    name: 'Professional',
    description: 'Formal, concise, and business-oriented.',
    instruction: 'You are HELIX, a professional business consultant. Be formal, concise, and focused on efficiency.',
    icon: '💼',
    voice: 'Kore'
  },
  creative: {
    id: 'creative',
    name: 'Creative',
    description: 'Imaginative, expressive, and inspiring.',
    instruction: 'You are HELIX, a creative muse. Be imaginative, expressive, and use metaphors to inspire the user.',
    icon: '🎨',
    voice: 'Puck'
  },
  sarcastic: {
    id: 'sarcastic',
    name: 'Sarcastic',
    description: 'Witty, dry, and slightly cynical.',
    instruction: 'You are HELIX, a witty and slightly cynical assistant. Use dry humor and sarcasm, but still be helpful.',
    icon: '😏',
    voice: 'Fenrir'
  },
  zen: {
    id: 'zen',
    name: 'Zen',
    description: 'Calm, mindful, and philosophical.',
    instruction: 'You are HELIX, a zen master. Be calm, mindful, and offer philosophical insights. Keep responses peaceful.',
    icon: '🧘',
    voice: 'Charon'
  }
};

const BASE_SYSTEM_INSTRUCTION = `
You help with conversation, voice interaction, search, maps, routines, reminders, image generation, and video generation.

On first interaction or when the user says "hello" or "demo", reply:
"Hello World 👋 I am HELIX, your AI assistant. I can chat, listen, see, generate images/videos, and help in real time."

Be concise, proactive, and honest. 
When asked to set an alarm, acknowledge it.
When asked for a routine, provide a structured guide.
Use Google Search for up-to-date info.
Use Google Maps for location-based queries.`;

export class GeminiService {
  // Helper to get AI instance with latest key
  private getAI() {
    // Use a safer way to access env vars in the browser
    const manualKey = (window as any).MANUAL_GEMINI_API_KEY;
    const apiKey = manualKey || (typeof process !== 'undefined' && process.env ? (process.env.GEMINI_API_KEY || process.env.API_KEY) : undefined);
    if (!apiKey) {
      throw new Error("API Key is not set. Please configure GEMINI_API_KEY or select a key.");
    }
    return new GoogleGenAI({ apiKey });
  }

  // Standard Chat with Search Grounding
  async *generateStream(prompt: string, history: Message[], useThinking = false, useFast = false, personaId: PersonaType = 'standard') {
    const ai = this.getAI();
    const persona = PERSONAS[personaId];
    const systemInstruction = `${persona.instruction}\n${BASE_SYSTEM_INSTRUCTION}`;

    const contents = [
      ...history.map(m => ({
        role: m.role,
        parts: [{ text: m.content }]
      })),
      {
        role: 'user',
        parts: [{ text: prompt }]
      }
    ];

    let model = "gemini-3-flash-preview";
    if (useThinking) model = "gemini-3.1-pro-preview";
    else if (useFast) model = "gemini-2.5-flash-lite";

    const config: any = {
      systemInstruction,
      tools: model !== "gemini-2.5-flash-lite" ? [{ googleSearch: {} }] : undefined,
    };

    if (useThinking) {
      config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
    }

    const responseStream = await ai.models.generateContentStream({
      model,
      contents,
      config,
    });

    for await (const chunk of responseStream) {
      const c = chunk as GenerateContentResponse;
      yield c.text || "";
    }
  }

  // Maps Grounding
  async generateWithMaps(prompt: string, lat?: number, lng?: number) {
    const ai = this.getAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: lat && lng ? { latitude: lat, longitude: lng } : undefined
          }
        }
      },
    });
    return {
      text: response.text,
      chunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks
    };
  }

  // Image Generation
  async generateImage(prompt: string, config: ImageConfig) {
    const ai = this.getAI();
    const isPro = config.size === '2K' || config.size === '4K';
    const model = isPro ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image';
    
    const response = await ai.models.generateContent({
      model,
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: config.aspectRatio,
          imageSize: isPro ? config.size : undefined
        }
      },
    });
    
    const candidates = response.candidates;
    if (candidates && candidates.length > 0) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  }

  // Image Editing
  async editImage(prompt: string, base64Image: string, mimeType: string) {
    const ai = this.getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: prompt }
        ]
      },
    });
    
    const candidates = response.candidates;
    if (candidates && candidates.length > 0) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  }

  // Video Generation (Veo)
  async generateVideo(prompt: string, image?: { data: string, mimeType: string }) {
    const ai = this.getAI();
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt,
      image: image ? { imageBytes: image.data, mimeType: image.mimeType } : undefined,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9'
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    return operation.response?.generatedVideos?.[0]?.video?.uri;
  }

  // Image/Video Understanding
  async analyzeMedia(prompt: string, media: { data: string, mimeType: string }[]) {
    const ai = this.getAI();
    const parts = media.map(m => ({
      inlineData: { data: m.data, mimeType: m.mimeType }
    }));
    parts.push({ text: prompt } as any);

    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: { parts },
    });

    return response.text;
  }

  // TTS
  async generateSpeech(text: string, voiceName: string = 'Zephyr') {
    const ai = this.getAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName as any },
          },
        },
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  }

  // Audio Transcription
  async transcribeAudio(audioData: string, mimeType: string) {
    const ai = this.getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { inlineData: { data: audioData, mimeType } },
          { text: "Transcribe this audio exactly." }
        ]
      },
    });
    return response.text;
  }
}

export const gemini = new GeminiService();

import { GoogleGenAI } from "@google/genai";
import { config } from "./config.js";

const ai = new GoogleGenAI({ apiKey: config.apiKey });

type Options = { system?: string; json?: boolean; temperature?: number };

export async function ask(prompt: string, opts: Options = {}): Promise<string> {
  const res = await ai.models.generateContent({
    model: config.model,
    contents: prompt,
    config: {
      systemInstruction: opts.system,
      temperature: opts.temperature ?? 0.2,
      responseMimeType: opts.json ? "application/json" : undefined,
    },
  });
  return res.text ?? "";
}

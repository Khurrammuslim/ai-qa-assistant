import { GoogleGenAI } from "@google/genai";
import { config } from "./config.js";

const ai = new GoogleGenAI({ apiKey: config.apiKey });

export async function ask(prompt: string): Promise<string> {
  const res = await ai.models.generateContent({
    model: config.model,
    contents: prompt,
  });
  return res.text ?? "";
}

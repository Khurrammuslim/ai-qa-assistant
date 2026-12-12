import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function askJson<T>(prompt: string): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: { responseMimeType: "application/json" },
      });
      return JSON.parse(res.text ?? "{}") as T;
    } catch (e) {
      lastError = e;
      await sleep(2000 * attempt);
    }
  }
  throw new Error(`AI call 3 baar fail hui: ${(lastError as Error).message}`);
}
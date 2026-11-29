import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env variable: ${name}. .env file check karo.`);
  return value;
}

export const config = {
  apiKey: required("GEMINI_API_KEY"),
  model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
};

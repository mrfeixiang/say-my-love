import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL } from "../constants";

export const generateCosmicPoem = async (belovedName: string): Promise<string> => {
  try {
    // API Key must be from process.env.API_KEY as per system instructions
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const prompt = `Write a 1-sentence poetic love line comparing "${belovedName}" to the stars or cosmos. Keep it short, ethereal, and romantic. Do not include quotes.`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
    });

    return response.text || "You are the brightest star in my universe.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return `Even when the stars fall silent, my love for ${belovedName} echoes across the void.`;
  }
};

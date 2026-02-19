
import { GoogleGenAI, Type } from "@google/genai";
import { Soldier } from "../types";

// Initializing GoogleGenAI with exactly { apiKey: process.env.API_KEY } as per guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const parseSoldierData = async (fileContent: string): Promise<Soldier[]> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Parse the following text and extract soldier data. Return as a JSON array of objects with fields: name, unit, camp, gmail. 
    
    Data:
    ${fileContent}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            unit: { type: Type.STRING },
            camp: { type: Type.STRING },
            gmail: { type: Type.STRING }
          },
          required: ["name", "unit", "camp", "gmail"]
        }
      }
    }
  });

  try {
    // Access response.text property directly as per guidelines
    const rawJson = JSON.parse(response.text || '[]');
    return rawJson.map((item: any, index: number) => ({
      ...item,
      id: `soldier-${Date.now()}-${index}`,
      status: 'PENDING'
    }));
  } catch (e) {
    console.error("Failed to parse AI response", e);
    return [];
  }
};

export const generateProvisioning = (soldier: Soldier): Soldier => {
  const shortCode = Math.random().toString(36).substring(2, 6).toUpperCase();
  const username = `${soldier.unit}_${soldier.camp}_${shortCode}`;
  const password = Math.random().toString(36).substring(2, 10).toUpperCase();
  
  return {
    ...soldier,
    username,
    password,
    status: 'APPROVED'
  };
};

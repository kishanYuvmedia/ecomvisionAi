import { GoogleGenAI } from "@google/genai";

export async function generateEcomImage(
  productImages: { data: string; mimeType: string }[],
  scenario: string,
  modelType: 'none' | 'male' | 'female' = 'none',
  customApiKey?: string
) {
  const apiKey = customApiKey || process.env.GEMINI_API_KEY || "";
  if (!apiKey) {
    throw new Error("API Key is missing. Please provide a Gemini API key in settings.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = "gemini-2.5-flash-image";
  
  let modelPrompt = "";
  if (modelType === 'male') {
    modelPrompt = "A professional male model should be holding or wearing the product naturally. ";
  } else if (modelType === 'female') {
    modelPrompt = "A professional female model should be holding or wearing the product naturally. ";
  }

  const prompt = `You are a professional e-commerce photographer. 
  Using the provided product images as reference for the product's appearance, 
  generate a high-quality marketing shot of this product in the following scenario: ${scenario}.
  ${modelPrompt}
  Ensure the product looks exactly like the reference images but in this new setting.
  The output should be a single professional image.`;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        ...productImages.map(img => ({
          inlineData: {
            data: img.data,
            mimeType: img.mimeType
          }
        })),
        { text: prompt }
      ]
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("No image generated");
}

export const ECOM_SCENARIOS = [
  "Studio shot on a clean, minimalist white background with soft professional lighting.",
  "Lifestyle shot on a modern oak wooden table with a blurred home interior background.",
  "Premium product placement on a dark marble surface with dramatic side lighting and elegant shadows.",
  "Outdoor natural light shot in a lush green garden setting with soft morning sunlight.",
  "Minimalist aesthetic shot on a concrete surface with geometric shadows and a neutral color palette.",
  "Close-up detail shot focusing on texture and craftsmanship with a soft bokeh background."
];

export const ECOM_SCENARIOS_WITH_MODEL = [
  "A high-end fashion editorial shot in a minimalist urban loft with soft window light.",
  "A casual lifestyle shot in a cozy cafe setting with warm ambient lighting.",
  "A professional studio portrait with a clean grey background and high-contrast lighting.",
  "An outdoor lifestyle shot in a vibrant city street during golden hour.",
  "A sophisticated business setting with a modern office background and professional attire.",
  "A relaxed home setting, showing the product being used in a daily routine."
];

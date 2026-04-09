import { GoogleGenAI, Type } from "@google/genai";
import { Article, VerificationResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function verifyArticle(article: Article): Promise<VerificationResult> {
  const prompt = `
    Verify the following bibliographic entry and analyze its content for accuracy.
    
    Article Details:
    - Title: ${article.title}
    - Authors: ${article.authors}
    - Journal/Publisher: ${article.journal}
    - Year: ${article.year}
    - Topic: ${article.topic}
    - Domain: ${article.domain}
    - Short Description: ${article.shortDescription}
    - Key Messages/Focus: ${article.keyMessages}
    - Theory/Framework: ${article.theory}

    Tasks:
    1. Verify bibliographic correctness (Title, Authors, Journal, Year).
    2. Find evidence links (e.g., Google Scholar, DOI, Publisher page).
    3. Analyze the "Short Description" and "Key Messages" against the actual content/abstract of the article.
    4. Provide a confidence score (0-100) for the overall entry.
    5. Flag if human review is needed (confidence < 80 or significant discrepancies).
    6. Suggest corrections if any part is incorrect.

    Return the result in JSON format.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isBibliographicallyCorrect: { type: Type.BOOLEAN },
            bibliographicEvidence: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            contentAccuracyScore: { type: Type.NUMBER },
            contentAnalysis: { type: Type.STRING },
            confidenceScore: { type: Type.NUMBER },
            reasoning: { type: Type.STRING },
            needsHumanReview: { type: Type.BOOLEAN },
            suggestedCorrections: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                authors: { type: Type.STRING },
                journal: { type: Type.STRING },
                year: { type: Type.STRING },
                shortDescription: { type: Type.STRING },
                keyMessages: { type: Type.STRING }
              }
            }
          },
          required: [
            "isBibliographicallyCorrect",
            "bibliographicEvidence",
            "contentAccuracyScore",
            "contentAnalysis",
            "confidenceScore",
            "reasoning",
            "needsHumanReview"
          ]
        },
        tools: [{ googleSearch: {} }],
        toolConfig: { includeServerSideToolInvocations: true }
      }
    });

    let result;
    try {
      result = JSON.parse(response.text || "{}");
    } catch (parseError) {
      console.error("Failed to parse AI response:", response.text);
      throw new Error("Invalid AI response format");
    }

    return {
      ...result,
      articleId: article.id
    };
  } catch (error) {
    console.error("Error verifying article:", error);
    return {
      articleId: article.id,
      isBibliographicallyCorrect: false,
      bibliographicEvidence: [],
      contentAccuracyScore: 0,
      contentAnalysis: "Error during verification.",
      confidenceScore: 0,
      reasoning: "The AI service failed to process this request.",
      needsHumanReview: true
    };
  }
}

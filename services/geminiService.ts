import { GoogleGenAI, Type } from "@google/genai";
import { GeminiRuleSuggestion } from '../types';

export const suggestRules = async (filenames: string[]): Promise<GeminiRuleSuggestion[]> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing");
  }

  const ai = new GoogleGenAI({ apiKey });

  // Limit filenames to prevent token overflow if folder is massive, 
  // taking a representative sample of up to 200 files usually suffices for pattern recognition.
  const sampleFiles = filenames.slice(0, 200);

  const prompt = `
    我有一个 Windows 文件夹中的文件名列表。
    请分析它们并建议一套分类规则，将它们整理到子文件夹中。
    
    标准：
    1. 识别常见的关键词、扩展名或模式（例如 "invoice", "report", "jpg", "2024"）。
    2. 为每个模式创建一个合逻辑的文件夹名称（建议使用中文命名文件夹，例如 "图片", "财务报表", "备份"）。
    3. 关键词应该是区分大小写的子字符串匹配。
    4. 返回规则列表。
    
    文件名列表:
    ${JSON.stringify(sampleFiles)}
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              keyword: { type: Type.STRING, description: "文件名中包含的子字符串" },
              folderName: { type: Type.STRING, description: "目标文件夹名称" },
              reasoning: { type: Type.STRING, description: "分类理由简述" }
            },
            required: ["keyword", "folderName"]
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as GeminiRuleSuggestion[];
    }
    return [];
  } catch (error) {
    console.error("Gemini Service Error:", error);
    throw error;
  }
};
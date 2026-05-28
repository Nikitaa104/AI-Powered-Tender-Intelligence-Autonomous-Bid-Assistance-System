import Groq from 'groq-sdk';
import dotenv from 'dotenv';

dotenv.config();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export const analyzeWithGroq = async (prompt, systemMessage = "You are a helpful AI assistant specializing in tender analysis.") => {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: systemMessage,
        },
        {
          role: "user",
          content: prompt,
        }
      ],
      model: "llama3-70b-8192",
      temperature: 0.1, // Low temperature for factual analysis
      max_tokens: 2048,
    });

    return chatCompletion.choices[0]?.message?.content || "";
  } catch (error) {
    console.error("Groq API Error:", error);
    throw new Error("Failed to analyze with AI");
  }
};

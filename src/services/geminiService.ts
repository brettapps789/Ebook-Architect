import { GoogleGenAI } from "@google/genai";
import { EbookMetadata, Chapter } from "../types";

const apiKey = process.env.GEMINI_API_KEY || "";
const ai = new GoogleGenAI({ apiKey });

export const generateEbookOutline = async (topic: string, metadata: EbookMetadata) => {
  const prompt = `You are an expert KDP Formatting Specialist. Create a detailed outline for an ebook titled "${metadata.title}" about "${topic}". 
  The outline should include at least 5 chapters. 
  For each chapter, provide a title and a brief summary of what it will cover.
  Format the response as JSON with the following structure:
  {
    "chapters": [
      { "title": "Chapter 1: Title", "summary": "Summary..." },
      ...
    ]
  }`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
    },
  });

  return JSON.parse(response.text || "{}");
};

export const generateChapterContent = async (
  chapterNumber: number,
  chapterTitle: string,
  projectContext: string,
  metadata: EbookMetadata
) => {
  const prompt = `Write Chapter ${chapterNumber}: ${chapterTitle} for the book "${metadata.title}".
  Context: ${projectContext}
  
  Tone: Professional yet accessible.
  
  KDP Compliance Rules (2026):
  - Start with a 'Heading 1' title (# Chapter Title).
  - Use standard paragraphing (no double-spacing between paragraphs).
  - Use bulleted lists (<ul>) for key takeaways to improve readability on Kindle.
  - If an image is needed, insert a placeholder: [IMAGE: 300DPI, Alt-Text: 'Description of image content'].
  - Do not include headers, footers, or page numbers.
  - Accessibility: Ensure all image placeholders include descriptive Alt-Text prompts for screen readers.
  
  Format the output in Markdown.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: "You are an expert KDP Formatting Specialist. Your goal is to generate ebook content that adheres to Amazon's 2026 'Reflowable' standards.",
    }
  });

  return response.text || "";
};

export const generateKDPMetadata = async (topic: string) => {
  const prompt = `Generate KDP-compliant metadata for an ebook about "${topic}".
  Amazon 2026 rules:
  - Title: Must match the cover exactly. No "Free," "Best-seller," or URL mentions.
  - Subtitle: Should be descriptive, not a list of keywords.
  - Description (HTML): Use only allowed HTML tags: <b>, <i>, <p>, <ul>, <li>, and <h3>.
  
  Format the response as JSON:
  {
    "title": "...",
    "subtitle": "...",
    "description": "...",
    "keywords": ["...", "...", "..."],
    "genre": "..."
  }`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
    },
  });

  return JSON.parse(response.text || "{}");
};

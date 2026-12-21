import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";


const responseSchema = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" },
    requests: { type: "INTEGER" },
    inputTokens: { type: "INTEGER" },
    outputTokens: { type: "INTEGER" },
    task: { type: "STRING" },
    quality: {
      type: "STRING",
      enum: [
        "Must stay frontier",
        "Good enough is fine",
        "Cheapest that works",
      ],
    },
    repeatedPrefix: { type: "INTEGER" },
    batchEligible: { type: "INTEGER" },
  },
  required: [
    "name",
    "requests",
    "inputTokens",
    "outputTokens",
    "task",
    "quality",
    "repeatedPrefix",
    "batchEligible",
  ],
};

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API key is not configured." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const description = body.description;

    if (
      typeof description !== "string" ||
      description.trim().length < 10 ||
      description.length > 3000
    ) {
      return NextResponse.json(
        { error: "Enter a description between 10 and 3000 characters." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const result = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `
You are TokenWise, an AI workload information extractor.

Extract workload information from the user's description.

Rules:
- Return only information supported by the description.
- Use 0 for numeric values the user did not specify.
- requests means monthly requests.
- inputTokens means average input tokens per request.
- outputTokens means average output tokens per request.
- repeatedPrefix and batchEligible are percentages from 0 to 100.
- Use only one of these task values: "Chat", "Classication / Extraction", "Summarisation",
  "Code Generation", "RAG / Q&A", "Agentic / Multi-step".  
- Default quality to "Good enough is fine" if unspecified.
- Choose a short meaningful workload name.
- Do not invent usage numbers.

User description:
${description}
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema,
      },
    });

    const extracted = JSON.parse(result.text ?? "{}");

    const data = {
      name: String(extracted.name || "My AI Workload").slice(0, 100),
      requests: Math.max(0, Number(extracted.requests) || 0),
      inputTokens: Math.max(0, Number(extracted.inputTokens) || 0),
      outputTokens: Math.max(0, Number(extracted.outputTokens) || 0),
      task: String(extracted.task || "Other"),
      quality: responseSchema.properties.quality.enum.includes(
        extracted.quality
      )
        ? extracted.quality
        : "Good enough is fine",
      repeatedPrefix: Math.min(
        100,
        Math.max(0, Number(extracted.repeatedPrefix) || 0)
      ),
      batchEligible: Math.min(
        100,
        Math.max(0, Number(extracted.batchEligible) || 0)
      ),
    };

    return NextResponse.json({ success: true, data });

} catch (error) {
  console.error("Gemini workload extraction error:", error);

  const message =
    error instanceof Error
      ? error.message
      : String(error);

  return NextResponse.json(
    { error: message },
    { status: 500 }
  );
}
}
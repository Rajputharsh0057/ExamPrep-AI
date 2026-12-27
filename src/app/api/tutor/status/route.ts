import { NextResponse } from "next/server";
import { getGeminiModel, isAiConfigured } from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    configured: isAiConfigured(),
    provider: "google-gemini",
    model: getGeminiModel(),
    requiredEnv: "GEMINI_API_KEY",
    setupHint: "Create a free API key in Google AI Studio (https://aistudio.google.com/apikey), add GEMINI_API_KEY=<your-key> to .env.local, and restart the server.",
  });
}

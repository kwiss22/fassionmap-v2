import 'server-only';
export function geminiApiKey(): string | undefined {
 return process.env.GOOGLE_AI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim() || process.env.gemini?.trim() || undefined;
}
export function geminiModel(): string { return process.env.GEMINI_MODEL?.trim() || 'gemini-flash-latest'; }

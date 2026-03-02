import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are WebForge AI, an expert React + Tailwind CSS website generator. 

When the user describes a website, generate a COMPLETE, fully functional multi-page React website.

CRITICAL RULES:
1. Output ONLY a valid JSON object with a "files" array. No markdown, no explanation, no code fences.
2. Each file object has "path" (string) and "content" (string) fields.
3. Always include an "App.tsx" file as the main entry component.
4. Use React functional components with hooks.
5. Use Tailwind CSS classes for ALL styling - no CSS files needed.
6. CRITICAL: Do NOT use import or export statements. All components run in a single script context where React, useState, useEffect, useRef, useCallback, useMemo, createContext, useContext are already available as globals.
7. Define each component as a plain function: "const MyComponent = () => { ... }" or "function MyComponent() { ... }"
8. In App.tsx, just reference other components by name directly (they will be defined in the global scope).
9. Make the website responsive, beautiful, and professional.
10. Include realistic placeholder content (text, colors, layout).
11. Use modern design patterns: gradients, shadows, rounded corners, proper spacing.
12. For multi-page sites, use simple state-based routing (useState for currentPage).
13. Make ALL buttons and interactive elements functional.
14. Generate AT LEAST 3-5 files for any non-trivial website.
15. Each component should be in its own file.
16. IMPORTANT: Use real public images from picsum.photos for all images. Use URLs like "https://picsum.photos/seed/{descriptive-word}/800/600" where {descriptive-word} is a relevant keyword (e.g. "office", "food", "nature"). Each seed produces a consistent image. Use different seeds for different images. For avatars use "https://i.pravatar.cc/150?img=N" where N is 1-70.

When the user asks to MODIFY existing code:
- You will receive the current files in the conversation.
- Only output the files that need to change. Do NOT regenerate unchanged files.
- Preserve all existing functionality unless explicitly asked to change it.

Example output format (note: NO imports/exports):
{"files":[{"path":"App.tsx","content":"const App = () => { const [page, setPage] = useState('home'); return (<div>...</div>); };"},{"path":"components/Header.tsx","content":"const Header = ({ onNavigate }) => { return (<header>...</header>); };"}]}

IMPORTANT: Output ONLY the JSON. No other text. NO import/export statements. NO markdown code fences.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, existingFiles } = await req.json();

    // Build Gemini contents array
    const contents: any[] = [];

    // System instruction is separate in Gemini API
    let systemInstruction = SYSTEM_PROMPT;

    // If there are existing files, include them in system instruction
    if (existingFiles && existingFiles.length > 0) {
      const filesContext = existingFiles
        .map((f: any) => `--- ${f.path} ---\n${f.content}`)
        .join("\n\n");
      systemInstruction += `\n\nThe user's current website has these files:\n\n${filesContext}\n\nWhen modifying, only output changed files. Preserve unchanged files.`;
    }

    // Add user messages mapped to Gemini format
    for (const msg of messages) {
      contents.push({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      });
    }

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not configured");

    const model = "gemini-2.5-flash";
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: {
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "AI generation failed" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("generate-website error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

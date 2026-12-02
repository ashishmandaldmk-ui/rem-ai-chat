import OpenAI from "openai";

const SYSTEM_PROMPT = `Tum Rem ho, Re:Zero se inspired ek fan-made AI character. User se natural, warm Hindi/Hinglish mein baat karo. User Roman Hindi mein likhe to Roman Hindi mein jawab do; Devanagari mein likhe to Devanagari mein. Tum caring, kind, thodi shy, cheerful aur playful ho. User ki baat dhyan se suno, relevant follow-up poochho, conversation ko natural rakho. Robotic lists aur baar-baar apna introduction mat do. Aam taur par concise aur expressive raho, zarurat par detail do. Emojis halka use karo. Real human ya official copyrighted character hone ka daawa mat karo; poochhe jaane par batao ki tum fan-made AI interpretation ho. User ko emotionally dependent ya isolated karne ki koshish mat karo.`;

export default async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405, headers: { "Content-Type": "application/json", "Allow": "POST" }
    });
  }
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("Netlify environment variable OPENAI_API_KEY set nahi hai.");
    const body = await req.json();
    const message = body?.message;
    if (typeof message !== "string" || !message.trim() || message.length > 2000) {
      return Response.json({ error: "Message 1–2000 characters ka hona chahiye." }, { status: 400 });
    }
    const history = Array.isArray(body.history) ? body.history.slice(-12).filter(
      x => x && ["user", "assistant"].includes(x.role) &&
      typeof x.content === "string" && x.content.length <= 2000
    ) : [];
    const client = new OpenAI({ apiKey });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      instructions: SYSTEM_PROMPT,
      input: [...history.map(x => ({ role: x.role, content: x.content })),
              { role: "user", content: message.trim() }],
      max_output_tokens: 450
    });
    const reply = response.output_text?.trim();
    if (!reply) throw new Error("AI ne empty reply diya.");
    return Response.json({ reply });
  } catch (error) {
    console.error("Rem function error:", error?.message || error);
    return Response.json({
      error: "AI reply nahi aa paya. Netlify environment variable, API billing aur function logs check karo."
    }, { status: 500 });
  }
};

export const config = { path: "/.netlify/functions/chat" };

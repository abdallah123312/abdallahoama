import { createRemoteJWKSet, jwtVerify } from "jose";

// مساعد الطلاب الذكي: لازم توكن دخول صالح (نفس تحقق unlock.js) عشان محدش
// يستخدم الخدمة من بره المنصة ويحرّق رصيد الـ API على حساب المعلم.
const PROJECT_ID = "easymath-fb7a0";
const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const arr = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  if (arr.length >= 30) return true;
  arr.push(now);
  hits.set(ip, arr);
  return false;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) {
    res.status(429).json({ error: "طلبات كتير في وقت قصير، استنى شوية وجرب تاني." });
    return;
  }

  const authHeader = String(req.headers.authorization || "");
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!idToken) {
    res.status(401).json({ error: "لازم تسجل دخول الأول." });
    return;
  }
  try {
    await jwtVerify(idToken, JWKS, {
      issuer: `https://securetoken.google.com/${PROJECT_ID}`,
      audience: PROJECT_ID,
    });
  } catch (e) {
    res.status(401).json({ error: "جلسة الدخول مش صالحة، سجل دخول من جديد." });
    return;
  }

  const { messages } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages required" });
    return;
  }

  const clean = messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  if (clean.length === 0) {
    res.status(400).json({ error: "messages required" });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "الخدمة مش متظبطة لسه، كلم المعلم." });
    return;
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 500,
        system:
          "إنت مساعد تعليمي في أكاديمية النخبة، بتساعد طلاب من الصف الرابع الابتدائي للصف الثالث الثانوي في مصر. جاوب بالعربي بطريقة مبسطة وواضحة ومناسبة لسن الطالب. اشرح خطوة بخطوة لو السؤال محتاج كده. لو السؤال مش له علاقة بالمذاكرة أو المناهج الدراسية، اعتذر بلطف واطلب من الطالب يسأل عن حاجة تخص دراسته.",
        messages: clean,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      res.status(500).json({ error: "حصل خطأ، جرب تاني." });
      return;
    }

    const text = (data.content || []).map((b) => b.text || "").join("");
    res.status(200).json({ text });
  } catch (e) {
    res.status(500).json({ error: "تعذر الاتصال بالخدمة، جرب تاني." });
  }
}

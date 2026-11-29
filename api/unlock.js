import { createRemoteJWKSet, jwtVerify } from "jose";
import { createHmac, timingSafeEqual } from "node:crypto";

// التحقق من أكواد المحاضرات على السيرفر:
// الأكواد وروابط الفيديو محفوظة في alabtal_content_private — عقدة محدش يقدر يقراها
// غير المعلم وحساب الخدمة ده. الطالب يبعت الكود + توكن الدخول بتاعه، والدالة دي
// تتحقق من هويته (jose + مفاتيح جوجل العامة)، تقارن الكود، وترجع رابط الفيديو بس.

const PROJECT_ID = "easymath-fb7a0";
const API_KEY = "AIzaSyD2vwebaFvtxi6BxfaY_grrVrTyGwWps2w";
const DB_URL = "https://easymath-fb7a0-default-rtdb.firebaseio.com";
const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

let svcToken = null;
let svcTokenExp = 0;

async function getServiceToken() {
  if (svcToken && Date.now() < svcTokenExp - 60000) return svcToken;
  const email = process.env.UNLOCK_SERVICE_EMAIL;
  const password = process.env.UNLOCK_SERVICE_PASSWORD;
  if (!email || !password) throw new Error("service account not configured");
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const data = await res.json();
  if (!res.ok || !data.idToken) throw new Error("service sign-in failed");
  svcToken = data.idToken;
  svcTokenExp = Date.now() + Number(data.expiresIn || 3600) * 1000;
  return svcToken;
}

async function dbRead(path, token) {
  const res = await fetch(`${DB_URL}/${path}.json?auth=${token}`);
  if (!res.ok) return null;
  return res.json();
}

// ختم إثبات الفتح: السيرفر بيصدره بعد ما يتأكد من الكود، والطالب بيخزنه ويرجعه
// لما يفتح نفس المحاضرة بعد كده. الختم متوقع بـ HMAC بمفتاح سري على السيرفر بس،
// فمحدش يقدر يزوّره — وده بديل آمن عن علامة unlocked اللي الطالب يقدر يكتبها بنفسه.
function proofFor(uid, teacherId, lectureId) {
  const secret = process.env.UNLOCK_SERVICE_PASSWORD || "";
  return createHmac("sha256", secret).update(`${uid}|${teacherId}|${lectureId}`).digest("hex");
}

function proofValid(given, uid, teacherId, lectureId) {
  if (!given || typeof given !== "string") return false;
  const expected = proofFor(uid, teacherId, lectureId);
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const hits = new Map();
function rateLimited(key) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= 60) return true;
  arr.push(now);
  hits.set(key, arr);
  return false;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const authHeader = String(req.headers.authorization || "");
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!idToken) {
    res.status(401).json({ error: "لازم تسجل دخول الأول." });
    return;
  }

  let uid;
  try {
    const { payload } = await jwtVerify(idToken, JWKS, {
      issuer: `https://securetoken.google.com/${PROJECT_ID}`,
      audience: PROJECT_ID,
    });
    uid = payload.sub;
  } catch (e) {
    res.status(401).json({ error: "جلسة الدخول مش صالحة، سجل دخول من جديد." });
    return;
  }

  if (rateLimited(uid)) {
    res.status(429).json({ error: "محاولات كتير، استنى شوية وجرب تاني." });
    return;
  }

  const { teacherId, lectureId, code, proof } = req.body || {};
  const idOk = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(v);
  if (!idOk(lectureId) || !idOk(teacherId)) {
    res.status(400).json({ error: "teacherId and lectureId required" });
    return;
  }

  try {
    const serviceToken = await getServiceToken();
    const priv = await dbRead(`alabtal_content_private/${encodeURIComponent(teacherId)}/${encodeURIComponent(lectureId)}`, serviceToken);
    if (!priv || !priv.link) {
      res.status(404).json({ error: "المحاضرة مش موجودة." });
      return;
    }

    if (code !== undefined && code !== null && String(code).trim() !== "") {
      // فتح جديد: قارن الكود على السيرفر، ولو صح اديله الرابط + ختم إثبات
      if (String(code).trim() === String(priv.code || "").trim()) {
        res.status(200).json({ link: priv.link, proof: proofFor(uid, teacherId, lectureId) });
      } else {
        res.status(403).json({ error: "الكود مش صح" });
      }
      return;
    }

    // من غير كود: لازم ختم إثبات صالح من فتح سابق (العلامة اللي الطالب بيكتبها
    // بنفسه في حسابه مش كفاية، لأن أي حد يقدر يزوّرها)
    if (proofValid(proof, uid, teacherId, lectureId)) {
      res.status(200).json({ link: priv.link });
    } else {
      res.status(403).json({ error: "المحاضرة دي مقفولة، اكتب الكود عشان تفتحها." });
    }
  } catch (e) {
    res.status(500).json({ error: "حصل خطأ، جرب تاني." });
  }
}

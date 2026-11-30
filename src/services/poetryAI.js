import { improveDraft, suggestRhymes, wordBank } from "../data/content"

const API_KEY = (import.meta.env.VITE_GEMINI_API_KEY || "").trim()
const BASE_URL = "https://generativelanguage.googleapis.com/v1beta"
const CANDIDATE_MODELS = [
  "gemini-2.5-flash-lite",
  "gemini-3-flash-preview",
  "gemini-2.0-flash",
]

const DAILY_LIMIT = 20
const QUOTA_STORAGE_KEY = "asmar_ai_daily_quota_v1"

let resolvedModel = null

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

export function getAIQuotaStatus() {
  try {
    const raw = localStorage.getItem(QUOTA_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (!parsed || parsed.date !== todayKey()) {
      const fresh = { date: todayKey(), used: 0, limit: DAILY_LIMIT }
      localStorage.setItem(QUOTA_STORAGE_KEY, JSON.stringify(fresh))
      return {
        used: 0,
        limit: DAILY_LIMIT,
        remaining: DAILY_LIMIT,
        lowWarning: false,
        exhausted: false,
      }
    }
    const used = Math.max(0, Number(parsed.used) || 0)
    const remaining = Math.max(0, DAILY_LIMIT - used)
    return {
      used,
      limit: DAILY_LIMIT,
      remaining,
      lowWarning: remaining > 0 && remaining <= 3,
      exhausted: remaining === 0,
    }
  } catch {
    return {
      used: 0,
      limit: DAILY_LIMIT,
      remaining: DAILY_LIMIT,
      lowWarning: false,
      exhausted: false,
    }
  }
}

function recordAIUsage(forceExhausted = false) {
  const current = getAIQuotaStatus()
  const nextUsed = forceExhausted ? DAILY_LIMIT : Math.min(DAILY_LIMIT, current.used + 1)
  try {
    localStorage.setItem(
      QUOTA_STORAGE_KEY,
      JSON.stringify({ date: todayKey(), used: nextUsed, limit: DAILY_LIMIT }),
    )
  } catch {
    // ignore storage errors
  }
  return getAIQuotaStatus()
}

export function resetAIQuotaCounter() {
  try {
    localStorage.setItem(
      QUOTA_STORAGE_KEY,
      JSON.stringify({ date: todayKey(), used: 0, limit: DAILY_LIMIT }),
    )
  } catch {
    // ignore
  }
  return getAIQuotaStatus()
}

async function discoverAvailableModel() {
  const res = await fetch(`${BASE_URL}/models`, {
    headers: { "x-goog-api-key": API_KEY },
  })
  if (!res.ok) return null
  const data = await res.json()
  const models = (data.models || []).filter((m) =>
    (m.supportedGenerationMethods || []).includes("generateContent"),
  )
  const flash = models.find((m) => m.name.includes("flash") && !m.name.includes("image"))
  const chosen = flash || models[0]
  return chosen ? chosen.name.replace(/^models\//, "") : null
}

async function callModel(modelName, prompt) {
  const response = await fetch(`${BASE_URL}/models/${modelName}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": API_KEY,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.6,
        responseMimeType: "application/json",
      },
    }),
  })

  if (!response.ok) {
    if (response.status === 429) {
      recordAIUsage(true)
    }
    const errBody = await response.text().catch(() => "")
    const err = new Error(`HTTP ${response.status}: ${errBody.slice(0, 120)}`)
    err.status = response.status
    throw err
  }

  const data = await response.json()
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!rawText) throw new Error("رد فارغ من النموذج")

  recordAIUsage(false)
  return JSON.parse(rawText)
}

async function askGemini(prompt) {
  if (!API_KEY) {
    throw new Error("المفتاح غير مقروء من ملف .env.local")
  }

  const modelsToTry = resolvedModel ? [resolvedModel] : [...CANDIDATE_MODELS]

  let lastError = null
  for (const model of modelsToTry) {
    try {
      const result = await callModel(model, prompt)
      resolvedModel = model
      return result
    } catch (err) {
      lastError = err
      if (err.status !== 404) throw err
    }
  }

  const discovered = await discoverAvailableModel()
  if (discovered && !modelsToTry.includes(discovered)) {
    const result = await callModel(discovered, prompt)
    resolvedModel = discovered
    return result
  }

  throw lastError || new Error("لا يوجد نموذج متاح")
}

export async function analyzeFullPoem(title, body, targetFocus = "") {
  const focusText = (targetFocus || body || "").trim()
  const localRhyme = suggestRhymes(focusText)
  const trimmedBody = (body || "").trim()
  const trimmedTitle = (title || "").trim()
  const combined = `${trimmedTitle} ${trimmedBody}`.trim()

  if (!combined) {
    return {
      theme: "",
      letter: localRhyme.letter,
      rhymes: localRhyme.rhymes,
      words: wordBank,
      note: "اكتب عنواناً أو بيتاً ليحلل المساعد القصيدة كاملة ويقترح مفردات وقوافي تناسب سياقها.",
      source: "local",
      quota: getAIQuotaStatus(),
    }
  }

  try {
    const prompt = `أنت ناقد وشاعر عربي فصيح في منصة "أسمار".
ادرس النص الشعري التالي دراسة كاملة من حيث المعنى، العاطفة، الصور الشعرية، وحرف الروي.
إذا تم تحديد كلمة أو عبارة مستهدفة للقافية، فاجعل القوافي متوافقة مع الكلمة المحددة ومع سياق القصيدة بالكامل.

أعد كائن JSON فقط بالحقول التالية:
- "theme": وصف قصير جداً (كلمتين إلى ثلاث) لجو القصيدة المستنتج من النص كامل.
- "letter": حرف الروي المناسب للقافية المطلوبة (حرف عربي واحد فقط).
- "rhymes": مصفوفة من 5 كلمات عربية فصيحة مشكولة تصلح قافيةً منسجمة مع الكلمة المستهدفة وسياق النص.
- "words": مصفوفة من 8 إلى 10 كلمات عربية فصيحة مشكولة تخدم معنى النص كاملاً وصوره الشعرية.
- "note": ملاحظة نقدية موجزة جداً (أقل من 18 كلمة).

العنوان: ${trimmedTitle || "بلا عنوان"}
الكلمة أو المقطع المحدد للقافية: ${targetFocus ? targetFocus.trim() : "غير محدد (استخدم سياق النص)"}
نص القصيدة الكامل:
${trimmedBody}`

    const parsed = await askGemini(prompt)
    if (
      parsed &&
      Array.isArray(parsed.rhymes) &&
      parsed.rhymes.length > 0 &&
      Array.isArray(parsed.words) &&
      parsed.words.length > 0
    ) {
      return {
        theme: String(parsed.theme || "").trim(),
        letter:
          String(parsed.letter || localRhyme.letter)
            .replace(/[^\u0621-\u064A]/g, "")
            .slice(0, 1) || localRhyme.letter,
        rhymes: parsed.rhymes.map((w) => String(w).trim()).filter(Boolean).slice(0, 6),
        words: parsed.words.map((w) => String(w).trim()).filter(Boolean).slice(0, 10),
        note: String(parsed.note || "").trim() || "تم تحليل النص واقتراح قوافٍ ومفردات مناسبة.",
        source: "ai",
        quota: getAIQuotaStatus(),
      }
    }
  } catch (err) {
    console.warn("Gemini fallback reason:", err.message)
    return {
      theme: "",
      letter: localRhyme.letter,
      rhymes: localRhyme.rhymes,
      words: wordBank,
      note: `تعذر التحليل الذكي (${err.message}) — تم استخدام المعجم المحلي.`,
      source: "local",
      quota: getAIQuotaStatus(),
    }
  }

  return {
    theme: "",
    letter: localRhyme.letter,
    rhymes: localRhyme.rhymes,
    words: wordBank,
    note: "اقتراحات من المعجم المحلي.",
    source: "local",
    quota: getAIQuotaStatus(),
  }
}

export async function diacritizePoetryWithAI(title, body) {
  const trimmedBody = (body || "").trim()
  const trimmedTitle = (title || "").trim()
  if (!trimmedBody && !trimmedTitle) {
    return {
      title: trimmedTitle,
      body: trimmedBody,
      options: [],
      note: "اكتب نصاً أولاً ليقوم المساعد بتشكيله واقتراح بدائل التشكيل.",
      quota: getAIQuotaStatus(),
    }
  }

  try {
    const prompt = `أنت لغوي وعروضي متخصص في تشكيل الشعر العربي الفصيح في منصة "أسمار".
شكّل النص الشعري التالي تشكيلاً دقيقاً يراعي الإعراب والمعنى والوزن.
وبما أن بعض الكلمات في الشعر قد تحتمل أكثر من تشكيل صحيح أو قراءة، استخرج حتى 4 كلمات تحتمل أكثر من تشكيل وقدّم لكل منها بديلين مشكولين مختلفين (\`choices\`).

أعد كائن JSON فقط بهذا الشكل:
{
  "title": "العنوان مشكولاً",
  "body": "النص مشكولاً كاملاً مع الحفاظ على الأسطر",
  "options": [
    {
      "base": "الكلمة بدون تشكيل",
      "current": "التشكيل المختار حالياً في النص",
      "choices": ["بديل تشكيل أول", "بديل تشكيل ثانٍ"]
    }
  ],
  "note": "ملاحظة قصيرة جداً (أقل من 16 كلمة)"
}

العنوان: ${trimmedTitle || "بلا عنوان"}
النص:
${trimmedBody}`

    const parsed = await askGemini(prompt)
    if (parsed && typeof parsed.body === "string" && parsed.body.trim()) {
      const options = Array.isArray(parsed.options)
        ? parsed.options
            .filter((item) => item && item.current && Array.isArray(item.choices) && item.choices.length > 0)
            .slice(0, 4)
            .map((item) => ({
              base: String(item.base || "").trim(),
              current: String(item.current).trim(),
              choices: item.choices.map((c) => String(c).trim()).filter(Boolean).slice(0, 3),
            }))
        : []

      return {
        title: (parsed.title || trimmedTitle).trim(),
        body: parsed.body.trim(),
        options,
        note: String(parsed.note || "").trim() || "تم تشكيل النص؛ راجع خيارات التشكيل البديلة إن احتجت.",
        quota: getAIQuotaStatus(),
      }
    }
  } catch (err) {
    console.warn("Diacritize fallback reason:", err.message)
  }

  return {
    title: trimmedTitle,
    body: trimmedBody,
    options: [],
    note: "تعذر التشكيل الآلي حالياً؛ يمكنكِ مراجعة النص أو المحاولة لاحقاً.",
    quota: getAIQuotaStatus(),
  }
}

export async function improvePoetryWithAI(title, body) {
  const trimmedBody = (body || "").trim()
  const trimmedTitle = (title || "").trim()

  try {
    const prompt = `أنت شاعر وناقد عربي فصيح في منصة "أسمار".
ادرس القصيدة التالية كاملة، ثم حسّن صياغتها أو أضف بيتاً ختامياً يكمّل معناها العام ويحافظ على نبرة الكاتب وحرف الروي.
أعد كائن JSON فقط بالحقول التالية:
- "title": عنوان مناسب للقصيدة.
- "body": النص الشعري المحسّن مشكولاً ومقسماً إلى أبيات واضحة.
- "note": توضيح موجز جداً لنتيجة التحسين.

العنوان: ${trimmedTitle || "بلا عنوان"}
النص الكامل:
${trimmedBody}`

    const parsed = await askGemini(prompt)
    if (parsed && typeof parsed.body === "string" && parsed.body.trim()) {
      return {
        title: (parsed.title || trimmedTitle || "بلا عنوان").trim(),
        body: parsed.body.trim(),
        note: (parsed.note || "").trim() || "تم تحسين النص بالاعتماد على سياق القصيدة كاملاً.",
        quota: getAIQuotaStatus(),
      }
    }
  } catch (err) {
    console.warn("Improve fallback reason:", err.message)
  }

  return {
    ...improveDraft(title, body),
    quota: getAIQuotaStatus(),
  }
}
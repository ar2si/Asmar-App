import { improveDraft, suggestRhymes, wordBank } from "../data/content"

const API_KEY = (import.meta.env.VITE_GEMINI_API_KEY || "").trim()
const BASE_URL = "https://generativelanguage.googleapis.com/v1beta"

const CANDIDATE_MODELS = [
  "gemini-3.8-flash",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
]

const DAILY_LIMIT = 20
const QUOTA_STORAGE_KEY = "asmar_ai_daily_quota_v1"

let resolvedModel = null

function todayKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

function emptyQuota() {
  return {
    used: 0,
    limit: DAILY_LIMIT,
    remaining: DAILY_LIMIT,
    lowWarning: false,
    exhausted: false,
  }
}

export function getAIQuotaStatus() {
  try {
    const raw = window.localStorage.getItem(QUOTA_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    const today = todayKey()

    if (!parsed || parsed.date !== today) {
      window.localStorage.setItem(
        QUOTA_STORAGE_KEY,
        JSON.stringify({ date: today, used: 0, limit: DAILY_LIMIT }),
      )
      return emptyQuota()
    }

    const used = Math.max(0, Math.min(DAILY_LIMIT, Number(parsed.used) || 0))
    const remaining = Math.max(0, DAILY_LIMIT - used)

    return {
      used,
      limit: DAILY_LIMIT,
      remaining,
      lowWarning: remaining > 0 && remaining <= 3,
      exhausted: remaining === 0,
    }
  } catch {
    return emptyQuota()
  }
}

function recordSuccessfulAIUsage() {
  const current = getAIQuotaStatus()
  const nextUsed = Math.min(DAILY_LIMIT, current.used + 1)

  try {
    window.localStorage.setItem(
      QUOTA_STORAGE_KEY,
      JSON.stringify({
        date: todayKey(),
        used: nextUsed,
        limit: DAILY_LIMIT,
      }),
    )
  } catch {
    // استمرار عمل الخدمة حتى لو تعذر تحديث localStorage.
  }

  return getAIQuotaStatus()
}

function parseJsonLoose(rawText = "") {
  const cleaned = String(rawText)
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim()

  try {
    return JSON.parse(cleaned)
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/)
    if (!match) return null

    try {
      return JSON.parse(match[0])
    } catch {
      return null
    }
  }
}

function unwrapPayload(parsed) {
  if (!parsed || typeof parsed !== "object") return null
  if (Array.isArray(parsed)) {
    return parsed.find((item) => item && typeof item === "object") || null
  }
  const nestedKeys = ["data", "result", "analysis", "response", "poem"]
  for (const key of nestedKeys) {
    if (
      parsed[key] &&
      typeof parsed[key] === "object" &&
      !Array.isArray(parsed[key])
    ) {
      return { ...parsed, ...parsed[key] }
    }
  }
  return parsed
}

function normalizeStringList(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") return item.trim()
        if (item && typeof item === "object") {
          return String(item.word || item.text || item.value || "").trim()
        }
        return ""
      })
      .filter(Boolean)
  }

  if (typeof value === "string") {
    return value
      .split(/[،,\n|/]+/)
      .map((item) => item.trim())
      .filter(Boolean)
  }

  return []
}

function createApiError(status, message, detail = "") {
  const error = new Error(message)
  error.status = status
  error.detail = detail
  return error
}

async function callModel(
  modelName,
  prompt,
  { expectJson = true, responseSchema = null } = {},
) {
  const cleanModel = modelName.replace(/^models\//, "")

  const generationConfig = {
    temperature: 0.6,
    ...(expectJson ? { responseMimeType: "application/json" } : {}),
    ...(expectJson && responseSchema ? { responseSchema } : {}),
  }

  const response = await fetch(
    `${BASE_URL}/models/${cleanModel}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig,
      }),
    },
  )

  if (!response.ok) {
    const detail = await response.text().catch(() => "")

    let message = `تعذر إتمام الطلب (HTTP ${response.status}).`

    if (response.status === 401) {
      message = "مفتاح Gemini غير صالح أو غير مقبول."
    } else if (response.status === 403) {
      message = "ليس لدى المفتاح صلاحية استخدام هذا النموذج."
    } else if (response.status === 404) {
      message = "النموذج المطلوب غير متاح."
    } else if (response.status === 429) {
      message = "رفضت خدمة Gemini الطلب بسبب تجاوز حد الاستخدام."
    }

    throw createApiError(response.status, message, detail)
  }

  const data = await response.json()

  const rawText =
    data?.candidates?.[0]?.content?.parts
      ?.map((part) => part?.text || "")
      .join("")
      .trim() || ""

  if (!rawText) {
    throw createApiError("empty", "وصل رد فارغ من النموذج.")
  }

  let parsed = null

  if (expectJson) {
    parsed = unwrapPayload(parseJsonLoose(rawText))

    if (!parsed || typeof parsed !== "object") {
      throw createApiError(
        "invalid_json",
        "تعذر قراءة رد النموذج بصيغة JSON.",
      )
    }
  }

  const quota = recordSuccessfulAIUsage()

  return {
    text: rawText,
    parsed,
    quota,
  }
}

async function discoverAvailableModel() {
  const response = await fetch(`${BASE_URL}/models`, {
    headers: {
      "x-goog-api-key": API_KEY,
    },
  })

  if (!response.ok) return null

  const data = await response.json()

  const models = (data.models || []).filter((model) =>
    (model.supportedGenerationMethods || []).includes("generateContent"),
  )

  const preferred = CANDIDATE_MODELS
    .map((name) => models.find((model) => model.name === `models/${name}`))
    .find(Boolean)

  const fallback = models.find(
    (model) =>
      model.name.toLowerCase().includes("flash") &&
      !model.name.toLowerCase().includes("image"),
  )

  return (preferred || fallback)?.name?.replace(/^models\//, "") || null
}

async function askGemini(prompt, options = {}) {
  if (!API_KEY) {
    throw createApiError(
      "missing_key",
      "مفتاح Gemini غير مضبوط في ملف .env.local.",
    )
  }

  const modelsToTry = resolvedModel
    ? [resolvedModel, ...CANDIDATE_MODELS.filter((m) => m !== resolvedModel)]
    : [...CANDIDATE_MODELS]

  let lastError = null

  for (const model of modelsToTry) {
    try {
      const result = await callModel(model, prompt, options)
      resolvedModel = model
      return result
    } catch (error) {
      lastError = error
      if (error.status !== 404) throw error
    }
  }

  try {
    const discovered = await discoverAvailableModel()

    if (discovered && !modelsToTry.includes(discovered)) {
      const result = await callModel(discovered, prompt, options)
      resolvedModel = discovered
      return result
    }
  } catch (error) {
    lastError = error
  }

  throw lastError || new Error("لم يتم العثور على نموذج متاح.")
}

function localAnalysis(title, body, targetFocus, note) {
  const focusText = (targetFocus || body || "").trim()
  const localRhyme = suggestRhymes(focusText)

  return {
    theme: "",
    letter: localRhyme.letter,
    rhymes: localRhyme.rhymes,
    words: wordBank,
    note,
    source: "local",
    quota: getAIQuotaStatus(),
  }
}

const ANALYZE_SCHEMA = {
  type: "OBJECT",
  properties: {
    theme: { type: "STRING" },
    letter: { type: "STRING" },
    rhymes: { type: "ARRAY", items: { type: "STRING" } },
    words: { type: "ARRAY", items: { type: "STRING" } },
    note: { type: "STRING" },
  },
  required: ["theme", "letter", "rhymes", "words", "note"],
}

export async function analyzeFullPoem(title, body, targetFocus = "") {
  const trimmedTitle = (title || "").trim()
  const trimmedBody = (body || "").trim()

  if (!trimmedTitle && !trimmedBody) {
    return localAnalysis(
      title,
      body,
      targetFocus,
      "اكتب عنواناً أو بيتاً ليحلل المساعد القصيدة.",
    )
  }

  const localRhyme = suggestRhymes((targetFocus || trimmedBody).trim())

  try {
    const prompt = `أنت ناقد وشاعر عربي فصيح في منصة "أسمار".
حلل القصيدة التالية وأعد كائن JSON فقط بالمفاتيح التالية بالضبط:
- theme: جو القصيدة وغرضها في كلمتين أو ثلاث (مثل: شوق وحنين).
- letter: حرف الروي الواحد فقط (مثل: ل أو م).
- rhymes: مصفوفة من 6 كلمات عربية فصيحة تصلح قوافي مناسبة للسياق وحرف الروي.
- words: مصفوفة من 8 إلى 10 مفردات فصيحة تناسب معجم القصيدة وجوها.
- note: ملاحظة نقدية موجزة في جملة واحدة.

العنوان: ${trimmedTitle || "بلا عنوان"}
الكلمة المحددة للقافية: ${targetFocus || "غير محددة"}
النص:
${trimmedBody}`

    const { parsed, quota } = await askGemini(prompt, {
      expectJson: true,
      responseSchema: ANALYZE_SCHEMA,
    })

    const rawRhymes = normalizeStringList(
      parsed.rhymes ?? parsed.suggestedRhymes ?? parsed.rhymeWords,
    )
    const rawWords = normalizeStringList(
      parsed.words ?? parsed.suggestedWords ?? parsed.vocabulary ?? parsed.keywords,
    )

    const rhymes = (rawRhymes.length > 0 ? rawRhymes : localRhyme.rhymes).slice(0, 6)
    const words = (rawWords.length > 0 ? rawWords : wordBank).slice(0, 10)

    const rawLetter = String(parsed.letter || parsed.rhymeLetter || "")
      .replace(/[^\u0621-\u064A]/g, "")
      .slice(-1)

    return {
      theme: String(parsed.theme || parsed.mood || "").trim(),
      letter: rawLetter || localRhyme.letter,
      rhymes,
      words,
      note:
        String(parsed.note || parsed.summary || "").trim() ||
        "تم تحليل القصيدة واقتراح الكلمات والقوافي المناسبة.",
      source: "ai",
      quota,
    }
  } catch (error) {
    return {
      ...localAnalysis(
        title,
        body,
        targetFocus,
        `${error.message} — يعمل المساعد بالمعجم المحلي.`,
      ),
      quota: getAIQuotaStatus(),
    }
  }
}

const DIACRITIZE_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    body: { type: "STRING" },
    options: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          current: { type: "STRING" },
          choices: { type: "ARRAY", items: { type: "STRING" } },
        },
        required: ["current", "choices"],
      },
    },
    note: { type: "STRING" },
  },
  required: ["title", "body", "options", "note"],
}

export async function diacritizePoetryWithAI(title, body) {
  const trimmedTitle = (title || "").trim()
  const trimmedBody = (body || "").trim()

  if (!trimmedTitle && !trimmedBody) {
    return {
      title: trimmedTitle,
      body: trimmedBody,
      options: [],
      note: "اكتب نصاً أولاً.",
      quota: getAIQuotaStatus(),
    }
  }

  try {
    const prompt = `شكّل النص الشعري التالي تشكيلاً صحيحاً مع المحافظة على كلماته ومعناه. اكتب كل بيت في سطر مستقل، ولا تجمع الأبيات في سطر واحد.
أعد JSON فقط بالحقول: title, body, options, note.
اجعل options مصفوفة من كائنات { current, choices } للكلمات التي تحتمل أكثر من وجه في التشكيل.

العنوان: ${trimmedTitle || "بلا عنوان"}
النص:
${trimmedBody}`

    const { parsed, quota } = await askGemini(prompt, {
      expectJson: true,
      responseSchema: DIACRITIZE_SCHEMA,
    })

    const nextBody = String(parsed.body || parsed.text || "").trim()
    if (!nextBody) {
      throw new Error("لم يُرجع النموذج نصاً مشكولاً صالحاً.")
    }

    const safeOptions = Array.isArray(parsed.options)
      ? parsed.options
          .filter(
            (opt) =>
              opt &&
              typeof opt.current === "string" &&
              Array.isArray(opt.choices) &&
              opt.choices.length > 0,
          )
          .slice(0, 4)
      : []

    return {
      title: String(parsed.title || trimmedTitle).trim(),
      body: nextBody,
      options: safeOptions,
      note: String(parsed.note || "").trim() || "تم تشكيل النص.",
      quota,
    }
  } catch (error) {
    return {
      title: trimmedTitle,
      body: trimmedBody,
      options: [],
      note: `${error.message} — يمكنك التعديل يدوياً.`,
      quota: getAIQuotaStatus(),
    }
  }
}

const IMPROVE_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    body: { type: "STRING" },
    note: { type: "STRING" },
  },
  required: ["title", "body", "note"],
}

export async function improvePoetryWithAI(title, body) {
  const trimmedTitle = (title || "").trim()
  const trimmedBody = (body || "").trim()

  try {
    const prompt = `حسّن صياغة القصيدة التالية وبلاغتها مع المحافظة على فكرتها وصوت الشاعر. اكتب كل بيت في سطر مستقل، ولا تجمع الأبيات في سطر واحد.
أعد JSON فقط بالحقول: title, body, note.

العنوان: ${trimmedTitle || "بلا عنوان"}
النص:
${trimmedBody}`

    const { parsed, quota } = await askGemini(prompt, {
      expectJson: true,
      responseSchema: IMPROVE_SCHEMA,
    })

    const nextBody = String(parsed.body || parsed.text || "").trim()
    if (!nextBody) {
      throw new Error("لم يُرجع النموذج نصاً محسناً صالحاً.")
    }

    return {
      title: String(parsed.title || trimmedTitle || "بلا عنوان").trim(),
      body: nextBody,
      note: String(parsed.note || "").trim() || "تم تحسين النص.",
      quota,
    }
  } catch (error) {
    return {
      ...improveDraft(title, body),
      note: `${error.message} — أُبقي النص كما هو.`,
      quota: getAIQuotaStatus(),
    }
  }
}

export async function explainBaytWithAI({
  poemTitle,
  poetName,
  eraName,
  genreName,
  baytNumber,
  sadr,
  ajuz,
  fallbackExplanation,
}) {
  const verseText = [sadr, ajuz].filter(Boolean).join(" / ")

  const safeFallback =
    fallbackExplanation ||
    `شرح هذا البيت من قصيدة «${poemTitle || ""}» للشاعر «${poetName || ""}».`

  try {
    const prompt = `اشرح البيت الشعري التالي باختصار (2 إلى 3 جمل) بالعربية الفصيحة.
وضح المعنى العام والصورة البلاغية إن وجدت، دون اختلاق معلومات.

القصيدة: ${poemTitle || ""}
الشاعر: ${poetName || ""}
العصر: ${eraName || ""}
الغرض: ${genreName || ""}
رقم البيت: ${baytNumber}
البيت: ${verseText}`

    const { text, quota } = await askGemini(prompt, {
      expectJson: false,
    })

    return {
      explanation: text,
      source: "ai",
      quota,
      notice: "",
    }
  } catch (error) {
    return {
      explanation: safeFallback,
      source: "fallback",
      quotaExceeded: error.status === 429,
      quota: getAIQuotaStatus(),
      notice: `تعذر الشرح بالذكاء الاصطناعي؛ ${error.message}`,
    }
  }
}
// Rebuild with updated Gemini key.

// Rebuild with Asmar App Gemini key.

// Rebuild with fresh Asmar Gemini key.

// Rebuild with standard Asmar Gemini key.

// Rebuild with working Gemini key.

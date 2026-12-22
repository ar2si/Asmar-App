import { useEffect, useMemo, useRef, useState } from "react"
import { suggestRhymes, wordBank } from "../data/content"
import {
  analyzeFullPoem,
  diacritizePoetryWithAI,
  getAIQuotaStatus,
  improvePoetryWithAI,
} from "../services/poetryAI"
import { useApp } from "../context/AppContext"
import { Button } from "../components/ui"
import { addDoc, collection, serverTimestamp } from "firebase/firestore"
import { db } from "../firebase"

function stripDiacritics(str = "") {
  return str.replace(/[\u064B-\u065F\u0670]/g, "").trim()
}

export default function WritePoem() {
  const {
    draft,
    setDraft,
    saveUserPoem,
    askDelete,
    flash,
    go,
    leaveTarget,
    setLeaveTarget,
    reportError,
    simplified,
  } = useApp()

  const bodyRef = useRef(null)
  const titleRef = useRef(null)
  const analysisCacheRef = useRef(new Map())
  const analysisRequestRef = useRef(0)

  const [quota, setQuota] = useState(() => getAIQuotaStatus())
  const [note, setNote] = useState(
    "حدّدي كلمة لتوجيه القافية بالذكاء الاصطناعي، أو اطلبي تحسين النص / تشكيله.",
  )
  const [themeLabel, setThemeLabel] = useState("")
  const [selectedWord, setSelectedWord] = useState("")
  const [selectionRange, setSelectionRange] = useState(null)
  const [diacriticOptions, setDiacriticOptions] = useState([])
  const [aiWords, setAiWords] = useState(null)
  const [aiRhymes, setAiRhymes] = useState(null)
  const [aiLetter, setAiLetter] = useState(null)
  const [statusMsg, setStatusMsg] = useState("")
  const [errorMsg, setErrorMsg] = useState("")
  const [fieldErrors, setFieldErrors] = useState({})
  const [publishedNotice, setPublishedNotice] = useState("")
  const [history, setHistory] = useState([])
  const [future, setFuture] = useState([])
  const [analyzing, setAnalyzing] = useState(false)
  const [improving, setImproving] = useState(false)
  const [diacritizing, setDiacritizing] = useState(false)

  const localSuggestion = useMemo(
    () => suggestRhymes(selectedWord || draft.body),
    [selectedWord, draft.body],
  )

  const activeLetter = aiLetter || localSuggestion.letter
  const activeRhymes = aiRhymes || localSuggestion.rhymes
  const activeWords = aiWords || wordBank

  useEffect(() => {
    const requestId = ++analysisRequestRef.current
    let cancelled = false

    const focus = selectedWord.trim()
    const fullText = `${draft.title} ${draft.body}`.trim()

    if (!focus || !fullText) {
      setAiLetter(null)
      setAiRhymes(null)
      setAiWords(null)
      setThemeLabel("")
      return
    }

    const cacheKey = `${focus}::${fullText}`
    const cached = analysisCacheRef.current.get(cacheKey)

    if (cached) {
      setAiLetter(cached.letter)
      setAiRhymes(cached.rhymes)
      setAiWords(cached.words)
      setThemeLabel(cached.theme || "")
      setNote(cached.note)
      return
    }

    const timer = setTimeout(async () => {
      setAnalyzing(true)

      try {
        const result = await analyzeFullPoem(draft.title, draft.body, focus)

        if (cancelled || requestId !== analysisRequestRef.current) return

        if (result.quota) setQuota(result.quota)

        if (result.source === "ai") {
          analysisCacheRef.current.set(cacheKey, result)
          setAiLetter(result.letter)
          setAiRhymes(result.rhymes)
          setAiWords(result.words)
          setThemeLabel(result.theme || "")
        } else {
          setAiLetter(null)
          setAiRhymes(null)
          setAiWords(null)
          setThemeLabel("")
        }

        setNote(result.note)
      } catch (error) {
        if (!cancelled && requestId === analysisRequestRef.current) {
          setNote(`تعذر تحليل السياق: ${error.message}`)
        }
      } finally {
        if (!cancelled && requestId === analysisRequestRef.current) {
          setAnalyzing(false)
        }
      }
    }, 600)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [selectedWord, draft.title, draft.body])

  const updateSelectionFromTextarea = (el) => {
    if (!el) return
    const start = el.selectionStart ?? 0
    const end = el.selectionEnd ?? 0
    if (end > start) {
      const picked = el.value.slice(start, end).trim()
      if (picked && picked.length <= 40) {
        setSelectedWord(picked)
        setSelectionRange({ start, end })
        return
      }
    }
    setSelectedWord("")
    setSelectionRange(null)
  }

  const commitDraft = (updater, announcement = "") => {
    const nextDraft =
      typeof updater === "function" ? updater(draft) : { ...draft, ...updater }

    if (nextDraft.title !== draft.title || nextDraft.body !== draft.body) {
      setHistory((h) => [...h.slice(-29), { title: draft.title, body: draft.body }])
      setFuture([])
      if (publishedNotice) setPublishedNotice("")
      if (nextDraft.title.trim() && fieldErrors.title) {
        setFieldErrors((f) => ({ ...f, title: false }))
      }
      if (nextDraft.body.trim() && fieldErrors.body) {
        setFieldErrors((f) => ({ ...f, body: false }))
      }
      if (errorMsg) setErrorMsg("")
      setDraft(nextDraft)
    }

    if (announcement) setStatusMsg(announcement)
  }

  const navigateAfterAction = (target) => {
    if (target?.name) {
      go(target.name, target.extra, true)
    } else {
      go("profile")
    }
  }

  const handleSaveOrPublish = (mode, targetAfter = null) => {
    const missingTitle = !draft.title.trim()
    const missingBody = !draft.body.trim()

    if (missingTitle || missingBody) {
      setFieldErrors({ title: missingTitle, body: missingBody })
      const msg =
        missingTitle && missingBody
          ? mode === "public"
            ? "لا يمكن نشر قصيدة فارغة؛ يرجى كتابة العنوان ونص القصيدة أولاً."
            : "يرجى كتابة عنوان أو نص قبل حفظ المسودة."
          : missingTitle
            ? "يرجى إدخال عنوان للقصيدة قبل المتابعة."
            : "يرجى كتابة أبيات أو نص القصيدة قبل المتابعة."

      setErrorMsg(msg)
      setStatusMsg("")
      reportError({
        type: "empty-poem-submit",
        field: "editor",
        detail: `${mode === "public" ? "محاولة نشر" : "محاولة حفظ مسودة"} قصيدة ناقصة (${missingTitle ? "بدون عنوان" : ""}${missingTitle && missingBody ? " و" : ""}${missingBody ? "بدون نص" : ""})`,
      })

      if (missingTitle) titleRef.current?.focus()
      else if (missingBody) bodyRef.current?.focus()
      return false
    }

    const poemTitle = draft.title.trim()
    const poemBody = draft.body.trim()
    setErrorMsg("")
    setFieldErrors({})
    saveUserPoem(mode)

    // حفظ نسخة في Firebase Firestore
    addDoc(collection(db, "poems"), {
      title: poemTitle,
      body: poemBody,
      status: mode,
      commentLevel: draft.commentLevel || "الكل",
      createdAt: serverTimestamp(),
    }).catch((err) => console.error("Firebase save error:", err))

    if (targetAfter?.name) {
      navigateAfterAction(targetAfter)
      return true
    }

    if (mode === "public") {
      setPublishedNotice(
        `تم نشر قصيدة «${poemTitle}» في صفحة «مجلسي» ضمن قسم «المنشورات العامة».`,
      )
      setStatusMsg("")
      setHistory([])
      setFuture([])
      setDiacriticOptions([])
      return true
    }

    navigateAfterAction(null)
    return true
  }

  const handleUndo = () => {
    if (history.length === 0) return
    const previous = history[history.length - 1]
    setHistory((h) => h.slice(0, -1))
    setFuture((f) => [{ title: draft.title, body: draft.body }, ...f])
    setDraft((prev) => ({ ...prev, title: previous.title, body: previous.body }))
    setErrorMsg("")
    setStatusMsg("تم التراجع إلى الخطوة السابقة.")
  }

  const handleRedo = () => {
    if (future.length === 0) return
    const nextItem = future[0]
    setFuture((f) => f.slice(1))
    setHistory((h) => [...h, { title: draft.title, body: draft.body }])
    setDraft((prev) => ({ ...prev, title: nextItem.title, body: nextItem.body }))
    setErrorMsg("")
    setStatusMsg("تمت إعادة النص بعد التراجع.")
  }

  const applyRhymeOrSnippet = (snippet, isRhyme = false) => {
    if (
      isRhyme &&
      selectionRange &&
      selectionRange.end > selectionRange.start &&
      selectionRange.end <= draft.body.length
    ) {
      const { start, end } = selectionRange
      commitDraft(
        (prev) => ({
          ...prev,
          body: `${prev.body.slice(0, start)}${snippet}${prev.body.slice(end)}`,
        }),
        `تم استبدال التحديد بالقافية «${snippet}».`,
      )
      setSelectedWord("")
      setSelectionRange(null)
      return
    }

    commitDraft(
      (prev) => ({
        ...prev,
        body: prev.body.trim() ? `${prev.body.trim()} ${snippet}` : snippet,
      }),
      `أُضيفت «${snippet}» إلى نص القصيدة.`,
    )
  }

  const applyDiacriticChoice = (currentForm, chosenForm) => {
    const cleanCurrent = stripDiacritics(currentForm)
    commitDraft((prev) => {
      const replaceInText = (text) => {
        if (currentForm && text.includes(currentForm)) {
          return text.replace(currentForm, chosenForm)
        }
        if (!cleanCurrent) return text
        const tokens = text.split(/(\s+)/)
        const idx = tokens.findIndex(
          (tok) => stripDiacritics(tok) === cleanCurrent,
        )
        if (idx !== -1) {
          tokens[idx] = chosenForm
          return tokens.join("")
        }
        return text
      }
      return {
        ...prev,
        body: replaceInText(prev.body),
      }
    }, `تم تحديث تشكيل الكلمة إلى «${chosenForm}».`)
  }

  const ensureEditorNotEmptyForAI = (actionLabel) => {
    if (!draft.title.trim() && !draft.body.trim()) {
      setFieldErrors({ title: true, body: true })
      setErrorMsg(`اكتب بيتاً أو عنواناً أولاً قبل استخدام «${actionLabel}».`)
      reportError({
        type: "empty-ai-action",
        field: "editor",
        detail: `محاولة تشغيل «${actionLabel}» والمحرر فارغ`,
      })
      bodyRef.current?.focus()
      return false
    }
    return true
  }

  const analyzeContextNow = async () => {
    if (analyzing) return
    if (!ensureEditorNotEmptyForAI("تحليل السياق")) return
    setAnalyzing(true)
    setStatusMsg("جارٍ دراسة النص كامل...")
    try {
      const result = await analyzeFullPoem(draft.title, draft.body, selectedWord)
      if (result.quota) setQuota(result.quota)
      if (result.source === "ai") {
        const focus = selectedWord.trim()
        const fullText = `${draft.title} ${draft.body}`.trim()
        if (focus && fullText) {
          analysisCacheRef.current.set(`${focus}::${fullText}`, result)
        }
        setAiLetter(result.letter)
        setAiRhymes(result.rhymes)
        setAiWords(result.words)
        setThemeLabel(result.theme || "")
        setNote(result.note)
        setStatusMsg("تم تحديث الكلمات والقوافي حسب سياق القصيدة.")
      } else {
        setNote(result.note)
        setStatusMsg("تم الاعتماد على المعجم المحلي.")
      }
    } finally {
      setAnalyzing(false)
    }
  }

  const diacritize = async () => {
    if (diacritizing) return
    if (!ensureEditorNotEmptyForAI("تشكيل النص")) return
    setDiacritizing(true)
    setStatusMsg("جارٍ تشكيل النص واقتراح بدائل التشكيل...")
    try {
      const res = await diacritizePoetryWithAI(draft.title, draft.body)
      if (res.quota) setQuota(res.quota)
      if (res.body !== draft.body || res.title !== draft.title) {
        commitDraft(
          (prev) => ({
            ...prev,
            title: res.title || prev.title,
            body: res.body || prev.body,
          }),
          "تم تشكيل النص؛ يمكنكِ اختيار بديل تشكيل أو التراجع.",
        )
      } else {
        setStatusMsg("لم يتغير النص.")
      }
      setDiacriticOptions(res.options || [])
      setNote(res.note)
    } finally {
      setDiacritizing(false)
    }
  }

  const improve = async () => {
    if (improving) return
    if (!ensureEditorNotEmptyForAI("تحسين النص")) return
    setImproving(true)
    setStatusMsg("جارٍ دراسة القصيدة كاملة وتحسينها...")
    try {
      const next = await improvePoetryWithAI(draft.title, draft.body)
      if (next.quota) setQuota(next.quota)
      commitDraft(
        (prev) => ({ ...prev, title: next.title, body: next.body }),
        "تم تحسين النص؛ يمكنك التراجع أو الإعادة في أي وقت.",
      )
      setNote(next.note)
    } finally {
      setImproving(false)
    }
  }

  const handleLeaveSaveDraft = () => {
    const target = leaveTarget
    const saved = handleSaveOrPublish("draft", target)
    if (saved) setLeaveTarget(null)
  }

  const handleLeavePublish = () => {
    const target = leaveTarget
    const published = handleSaveOrPublish("public", target)
    if (published) setLeaveTarget(null)
  }

  const handleLeaveDiscard = () => {
    const target = leaveTarget
    setDraft({ title: "", body: "", editingId: null })
    setHistory([])
    setFuture([])
    setLeaveTarget(null)
    navigateAfterAction(target)
  }

  const handleLeaveCancel = () => {
    setLeaveTarget(null)
    reportError({
      type: "leave-cancelled",
      field: "editor",
      detail: "تراجع المستخدم عن مغادرة محرر القصيدة",
    })
    setStatusMsg("تم البقاء في محرر القصيدة.")
  }

  return (
    <div
      data-testid="write"
      className={`grid min-h-[calc(100vh-72px)] ${simplified ? "grid-cols-1" : "lg:grid-cols-[1fr_340px]"}`}
    >
      <section aria-label="محرر كتابة القصيدة" className="bg-cream px-4 py-6 md:px-8">
        <p className="text-[15px] text-sage-dark">اكتب قصيدتك</p>

        {publishedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-olive/40 bg-cream-light px-4 py-3 text-[14.5px] text-olive-dark"
          >
            <span>{publishedNotice}</span>
            <button
              type="button"
              onClick={() => go("profile")}
              className="rounded-full bg-olive px-3.5 py-1.5 text-[13px] font-medium text-cream-light transition hover:bg-olive-hover"
            >
              عرض في مجلسي
            </button>
          </div>
        )}

        <label className="mt-2 block" htmlFor="poem-title">
          <span className="sr-only">عنوان القصيدة</span>
          <input
            ref={titleRef}
            id="poem-title"
            aria-label="عنوان القصيدة"
            aria-invalid={Boolean(fieldErrors.title)}
            value={draft.title}
            onChange={(event) => commitDraft({ title: event.target.value })}
            placeholder="عنوان القصيدة"
            className={`min-h-[48px] w-full rounded-2xl border bg-cream-light px-4 font-poetry text-2xl outline-none ${
              fieldErrors.title ? "border-[#991B1B]" : "border-cream-dark"
            }`}
          />
        </label>

        <label className="mt-4 block" htmlFor="poem-body">
          <span className="sr-only">نص القصيدة</span>
          <textarea
            ref={bodyRef}
            id="poem-body"
            aria-label="نص القصيدة"
            aria-invalid={Boolean(fieldErrors.body)}
            data-dwell="editor"
            data-primary="true"
            value={draft.body}
            onChange={(event) => commitDraft({ body: event.target.value })}
            onSelect={(event) => updateSelectionFromTextarea(event.target)}
            onMouseUp={(event) => updateSelectionFromTextarea(event.target)}
            onKeyUp={(event) => updateSelectionFromTextarea(event.target)}
            placeholder="اكتب البيت هنا، صدراً فعجزاً…"
            className={`min-h-[320px] w-full rounded-[28px] border bg-cream-light p-5 font-poetry text-2xl leading-loose outline-none ${
              fieldErrors.body ? "border-[#991B1B]" : "border-cream-dark"
            }`}
          />
        </label>

        {selectedWord && (
          <p className="mt-2 text-[14px] text-olive-dark">
            القافية موجّهة للكلمة المحددة: <strong>«{selectedWord}»</strong>
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="التراجع والإعادة">
          <Button
            variant="outline"
            onClick={handleUndo}
            disabled={history.length === 0}
            aria-label="تراجع عن آخر تعديل أو تحسين"
          >
            ↩ تراجع
          </Button>
          <Button
            variant="outline"
            onClick={handleRedo}
            disabled={future.length === 0}
            aria-label="إعادة النص بعد التراجع"
          >
            ↪ إعادة
          </Button>
        </div>

        {diacriticOptions.length > 0 && (
          <div
            className="mt-3 rounded-2xl border border-cream-dark bg-cream-light p-3"
            aria-label="بدائل التشكيل"
          >
            <p className="text-[14px] font-medium text-olive">
              خيارات تشكيل بديلة (اضغطي لاختيار التشكيل الأنسب):
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              {diacriticOptions.map((opt, idx) => (
                <div
                  key={`${opt.base || opt.current}-${idx}`}
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <span className="text-[13px] text-sage-dark">{opt.current}:</span>
                  {opt.choices.map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => applyDiacriticChoice(opt.current, choice)}
                      className="rounded-full border border-olive bg-cream px-2.5 py-1 text-[14px] text-olive-dark transition hover:bg-olive-light"
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        <div
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
          className="mt-2 min-h-[20px]"
        >
          {errorMsg && (
            <p className="text-[14px] font-medium text-[#991B1B]">{errorMsg}</p>
          )}
        </div>

        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="mt-1 min-h-[22px]"
        >
          {(statusMsg || flash) && (
            <p className="text-[15px] text-olive-dark">{statusMsg || flash}</p>
          )}
        </div>

        <fieldset className="mt-4">
          <legend className="mb-2 text-[15px] text-olive-dark">من يقدر يعلق على قصيدتك؟</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="مستوى من يقدر يعلق">
            {["الكل", "قارئ مبتدئ", "باحث", "متذوق أدبي"].map((level) => (
              <button key={level} type="button" role="radio" aria-checked={(draft.commentLevel || "الكل") === level}
                onClick={() => setDraft((prev) => ({ ...prev, commentLevel: level }))}
                className={`min-h-[40px] rounded-full border px-4 text-[14px] transition ${(draft.commentLevel || "الكل") === level ? "border-olive bg-olive text-cream-light" : "border-cream-dark text-olive hover:bg-cream-hover"}`}>
                {level}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => handleSaveOrPublish("draft", null)}>
            حفظ مسودة
          </Button>
          <Button data-primary="true" onClick={() => handleSaveOrPublish("public", null)}>
            نشر القصيدة
          </Button>
          <Button
            variant="danger"
            onClick={() =>
              askDelete({
                source: "editor",
                returnTo: leaveTarget || { name: "profile" },
              })
            }
          >
            حذف
          </Button>
        </div>
      </section>

      <aside
        aria-label="مساعد الذكاء الاصطناعي والقوافي"
        className="border-s border-cream-dark bg-sage-light px-5 py-6"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-poetry text-3xl text-olive">مساعد ذكاء اصطناعي</h2>
          {analyzing && (
            <span className="text-[12px] text-sage-dark" aria-live="polite">
              يدرس النص...
            </span>
          )}
        </div>

        {(quota.lowWarning || quota.exhausted) && (
          <div
            role="alert"
            aria-live="assertive"
            className="mt-3 rounded-2xl border border-amber-700/40 bg-amber-100/90 px-3.5 py-2.5 text-[13.5px] leading-6 text-amber-950"
          >
            {quota.exhausted ? (
              <span>
                <strong>
                  انتهت الحصة اليومية للذكاء الاصطناعي (0 / {quota.limit}).
                </strong>{" "}
                يعمل المساعد الآن بالمعجم المحلي.
              </span>
            ) : (
              <span>
                <strong>تنبيه قرب نفاد الحصة:</strong> تبقّت{" "}
                <strong>
                  {quota.remaining === 1
                    ? "استخدام واحد فقط"
                    : quota.remaining === 2
                      ? "استخدامان فقط"
                      : `${quota.remaining} استخدامات فقط`}
                </strong>{" "}
                من أصل {quota.limit} لليوم.
              </span>
            )}
          </div>
        )}

        {themeLabel && (
          <p className="mt-2 inline-block rounded-full bg-cream-light px-3 py-1 text-[13px] font-medium text-olive">
            جو النص: {themeLabel}
          </p>
        )}

        <p
          role="status"
          aria-live="polite"
          className="mt-2 text-[15px] leading-7 text-sage-dark"
        >
          {note}
        </p>

        <section className="mt-5" aria-label="القوافي المقترحة">
          <h3 className="text-[16px] font-medium">
            قوافي مقترحة{" "}
            {selectedWord ? `على «${selectedWord}»` : `على «${activeLetter}»`}
          </h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {activeRhymes.map((rhyme) => (
              <button
                key={rhyme}
                type="button"
                aria-label={`إدراج القافية ${rhyme}`}
                className="min-h-[40px] rounded-full bg-olive px-3 text-[15px] text-cream-light transition hover:bg-olive-hover"
                onClick={() => applyRhymeOrSnippet(rhyme, true)}
              >
                {rhyme}
              </button>
            ))}
          </div>
        </section>

        {!simplified && (
          <section className="mt-5" aria-label="كلمات مناسبة للقصيدة">
            <h3 className="text-[16px] font-medium">كلمات مناسبة لقصيدتك</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {activeWords.map((word) => (
                <button
                  key={word}
                  type="button"
                  aria-label={`إدراج الكلمة ${word}`}
                  className="min-h-[40px] rounded-full border border-olive bg-cream-light px-3 text-[15px] transition hover:bg-olive-light"
                  onClick={() => applyRhymeOrSnippet(word, false)}
                >
                  {word}
                </button>
              ))}
            </div>
          </section>
        )}

        <div className="mt-6 flex flex-col gap-2">
          <Button
            variant="outline"
            className="w-full"
            onClick={analyzeContextNow}
            disabled={analyzing || improving || diacritizing}
            aria-label="تحليل السياق واستخراج كلمات وقوافي"
          >
            {analyzing ? "جارٍ تحليل السياق..." : "تحليل السياق"}
          </Button>
          <Button
            className="w-full"
            onClick={improve}
            disabled={improving || diacritizing || analyzing}
            aria-label="تحسين نص القصيدة"
          >
            {improving ? "جارٍ تحسين النص..." : "تحسين النص"}
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={diacritize}
            disabled={diacritizing || improving || analyzing}
            aria-label="تشكيل نص القصيدة"
          >
            {diacritizing ? "جارٍ تشكيل النص..." : "تشكيل النص"}
          </Button>
        </div>
      </aside>

      {leaveTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-olive-dark/55 p-4"
          onClick={handleLeaveCancel}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-editor-title"
            aria-describedby="leave-editor-desc"
            className="w-full max-w-md rounded-3xl border border-cream-dark bg-cream-light p-6 text-olive shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2
              id="leave-editor-title"
              className="font-poetry text-2xl text-olive-dark"
            >
              قبل مغادرة المحرر
            </h2>
            <p id="leave-editor-desc" className="mt-2 text-[15px] leading-7">
              لديك كتابات غير محفوظة. ماذا تريد أن تفعل بالقصيدة؟
            </p>
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              <Button
                variant="outline"
                onClick={handleLeaveSaveDraft}
                aria-label="حفظ القصيدة في المسودة ثم المغادرة"
              >
                حفظ في المسودة
              </Button>
              <Button
                variant="solid"
                onClick={handleLeavePublish}
                aria-label="نشر القصيدة ثم المغادرة"
              >
                نشر القصيدة
              </Button>
              <Button
                variant="danger"
                onClick={handleLeaveDiscard}
                aria-label="التخلي عن النص والغلق بدون حفظ"
              >
                التخلي عن النص
              </Button>
              <Button
                variant="light"
                onClick={handleLeaveCancel}
                aria-label="إلغاء المغادرة والبقاء في المحرر"
              >
                إلغاء
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

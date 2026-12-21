import { useCallback, useEffect, useRef, useState } from "react"

const DWELL_MS = 30000
const DWELL_SECONDS_LABEL = Math.round(DWELL_MS / 1000)

const FIELD_LABELS = {
  search: "شريط البحث",
  signup: "إنشاء الحساب",
  login: "تسجيل الدخول",
  "poem-title": "عنوان القصيدة",
  editor: "محرر القصيدة",
}

function currentMode(simplified, highContrast) {
  if (highContrast) return "تباين عالٍ"
  if (simplified) return "تبسيط الواجهة"
  return "لا شيء"
}

export function useAdaptiveUX() {
  const [log, setLog] = useState([])
  const [errorCount, setErrorCount] = useState(0)
  const [hesitationCount, setHesitationCount] = useState(0)
  const [simplified, setSimplified] = useState(false)
  const [highContrast, setHighContrast] = useState(false)
  const [notice, setNotice] = useState(null)
  const [logOpen, setLogOpen] = useState(false)
  const [activeField, setActiveField] = useState("")
  const [dwellSeconds, setDwellSeconds] = useState(0)

  const errorRef = useRef(0)
  const hesitationRef = useRef(0)
  const simplifiedRef = useRef(false)
  const contrastRef = useRef(false)

  const pushLog = useCallback((entry) => {
    console.log("[AdaptiveUX]", entry);
    setLog((prev) =>
      [
        {
          id: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          field: "—",
          dwellDuration: 0,
          adaptation: "لا شيء",
          ...entry,
        },
        ...prev,
      ].slice(0, 80),
    )
  }, [])

  const applyAdaptations = useCallback((kind, duration) => {
    const errors = errorRef.current
    const hesitations = hesitationRef.current
    const highHesitation = hesitations >= 3 || duration >= 60000
    const notes = []

    if ((hesitations >= 2 || errors >= 3) && !simplifiedRef.current) {
      simplifiedRef.current = true
      setSimplified(true)
      notes.push("تبسيط الواجهة")
    }

    if ((errors >= 5 || highHesitation) && !contrastRef.current) {
      contrastRef.current = true
      setHighContrast(true)
      notes.push("التباين العالي")
    }

    if (notes.includes("التباين العالي")) {
      setNotice({
        tone: "contrast",
        title: "تفعيل وضع التباين العالي",
        text: "رصدنا أخطاءً متكررة أو تردداً طويلاً، فانتقلت أسمار تلقائياً إلى وضع التباين العالي: خلفية بيضاء، نص أسود، وحدود أوضح لتحسين القراءة.",
      })
    } else if (notes.includes("تبسيط الواجهة")) {
      setNotice({
        tone: "simplify",
        title: "تكيّف الواجهة حسب سلوكك",
        text: kind === "hesitation"
          ? `توقفت عن الكتابة أكثر من ${DWELL_SECONDS_LABEL} ثانية. أخفينا البطاقات الزخرفية وأبرزنا الحقل الأساسي بحلقة تركيز واضحة.`
          : "تكررت المحاولات غير الناجحة. بسّطنا الخيارات الثانوية وأبرزنا الإجراء الأساسي.",
      })
    }

    if (notes.length) return notes.join(" + ")
    return currentMode(simplifiedRef.current, contrastRef.current)
  }, [])

  const reportError = useCallback(
    (info) => {
      errorRef.current += 1
      setErrorCount(errorRef.current)
      const adaptation = applyAdaptations("error", info.dwellDuration || 0)
      pushLog({
        eventType: info.type || "error",
        field: info.field || "—",
        dwellDuration: info.dwellDuration || 0,
        adaptation,
        detail: info.detail || "خطأ في التفاعل",
      })
    },
    [applyAdaptations, pushLog],
  )

  const dismissNotice = useCallback(() => setNotice(null), [])

  const clearLog = useCallback(() => setLog([]), [])

  const resetAdaptations = useCallback(() => {
    errorRef.current = 0
    hesitationRef.current = 0
    simplifiedRef.current = false
    contrastRef.current = false
    setErrorCount(0)
    setHesitationCount(0)
    setSimplified(false)
    setHighContrast(false)
    setNotice(null)
    pushLog({
      eventType: "reset",
      detail: "أُعيد الوضع الافتراضي للواجهة",
      adaptation: "لا شيء",
    })
  }, [pushLog])

  useEffect(() => {
    document.documentElement.classList.toggle("simplified", simplified)
    document.documentElement.classList.toggle("high-contrast", highContrast)
  }, [simplified, highContrast])

  useEffect(() => {
    const session = {
      armed: false,
      field: "",
      lastType: 0,
      dwellTimer: 0,
      tickTimer: 0,
      moveStamp: 0,
    }

    const clearDwell = () => {
      if (session.dwellTimer) window.clearTimeout(session.dwellTimer)
      session.dwellTimer = 0
    }

    const onDwell = () => {
      if (!session.armed) return
      const duration = Date.now() - session.lastType
      if (duration < DWELL_MS - 250) {
        armTimer()
        return
      }
      hesitationRef.current += 1
      setHesitationCount(hesitationRef.current)
      const adaptation = applyAdaptations("hesitation", duration)
      pushLog({
        eventType: "hesitation",
        field: session.field,
        dwellDuration: duration,
        adaptation,
        detail: `تركيز على الحقل دون كتابة لأكثر من ${DWELL_SECONDS_LABEL} ثانية`,
      })
      session.lastType = Date.now()
      setDwellSeconds(0)
      armTimer()
    }

    const armTimer = () => {
      clearDwell()
      session.dwellTimer = window.setTimeout(onDwell, DWELL_MS)
    }

    const watched = (target) => target?.closest?.("[data-dwell]")

    const onFocusIn = (event) => {
      const node = watched(event.target)
      if (!node) return
      const field = node.dataset.dwell || "field"
      if (session.armed && session.field === field) return
      session.armed = true
      session.field = field
      session.lastType = Date.now()
      setActiveField(field)
      setDwellSeconds(0)
      pushLog({
        eventType: "focus",
        field,
        dwellDuration: 0,
        adaptation: currentMode(simplifiedRef.current, contrastRef.current),
        detail: "بدء مراقبة زمن التوقف",
      })
      if (session.tickTimer) window.clearInterval(session.tickTimer)
      session.tickTimer = window.setInterval(() => {
        if (!session.armed) return
        setDwellSeconds(Math.floor((Date.now() - session.lastType) / 1000))
      }, 400)
      armTimer()
    }

    const onFocusOut = (event) => {
      if (!watched(event.target)) return
      if (watched(event.relatedTarget)) return
      session.armed = false
      clearDwell()
      if (session.tickTimer) window.clearInterval(session.tickTimer)
      session.tickTimer = 0
      setActiveField("")
      setDwellSeconds(0)
    }

    const bumpTyping = (target) => {
      if (!session.armed || !watched(target)) return
      session.lastType = Date.now()
      setDwellSeconds(0)
      armTimer()
    }

    const onKeyDown = (event) => {
      if (["Shift", "Tab", "Alt", "Control", "Meta"].includes(event.key)) return
      bumpTyping(event.target)
    }

    const onInput = (event) => {
      bumpTyping(event.target)
    }

    const onMouseMove = () => {
      if (!session.armed) return
      const now = Date.now()
      if (now - session.moveStamp < 8000) return
      session.moveStamp = now
      pushLog({
        eventType: "mousemove",
        field: session.field,
        dwellDuration: now - session.lastType,
        adaptation: currentMode(simplifiedRef.current, contrastRef.current),
        detail: "حركة مؤشر أثناء التركيز على الحقل",
      })
    }

    document.addEventListener("focusin", onFocusIn)
    document.addEventListener("focusout", onFocusOut)
    document.addEventListener("keydown", onKeyDown)
    document.addEventListener("input", onInput)
    document.addEventListener("mousemove", onMouseMove)

    return () => {
      document.removeEventListener("focusin", onFocusIn)
      document.removeEventListener("focusout", onFocusOut)
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("input", onInput)
      document.removeEventListener("mousemove", onMouseMove)
      clearDwell()
      if (session.tickTimer) window.clearInterval(session.tickTimer)
    }
  }, [applyAdaptations, pushLog])

  return {
    log,
    errorCount,
    hesitationCount,
    simplified,
    highContrast,
    notice,
    dismissNotice,
    logOpen,
    setLogOpen,
    activeField,
    dwellSeconds,
    fieldLabel: FIELD_LABELS[activeField] || "لا يوجد حقل مراقب",
    reportError,
    clearLog,
    resetAdaptations,
  }
}

export { FIELD_LABELS }

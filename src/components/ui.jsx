import { useEffect, useRef } from "react"
import { useApp } from "../context/AppContext"

export function PoetMark({ name, size = 72, tone = 0, variant = "default" }) {
  const tones = ["bg-olive", "bg-sage-dark", "bg-olive-dark", "bg-sage", "bg-olive-hover"]
  const trending = variant === "trending"

  // تحديد ما إذا كانت الشخصية شاعرة لعرض الرسمة النسائية التراثية
  const isFemalePoet = (fullName) => {
    const femaleNames = ["الخنساء", "ولادة", "ليلى", "رابعة", "عائشة", "فاطمة", "سلمى", "بثينة", "عبل"]
    return femaleNames.some((fem) => fullName.includes(fem))
  }

  const female = isFemalePoet(name)

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${
        trending
          ? "h-24 w-24 border-2 border-[#87866A]/80 bg-gradient-to-b from-[#4F4F35] to-[#343422] text-[#F8EFE7] ring-2 ring-[#F8EFE7]/30 ring-offset-2 ring-offset-[#F8EFE7] shadow-md transition-all duration-300 group-hover:scale-105 group-hover:border-[#4F4F35] group-hover:shadow-lg"
          : `border border-cream-dark text-cream-light ${tones[tone % tones.length]}`
      }`}
      style={trending ? undefined : { width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" className="h-full w-full select-none">
        {/* إطار دائري تراثي خفيف */}
        <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />

        {female ? (
          /* رسمة تجريدية بدون ملامح لشاعرة برداء ووشاح عربي تراثي */
          <g>
            {/* الوشاح الخلفي المنسدل */}
            <path
              d="M 34 54 C 34 30, 86 30, 86 54 L 94 106 L 26 106 Z"
              fill="#87866A"
              fillOpacity="0.45"
            />
            {/* الوجه التجريدي بدون ملامح */}
            <ellipse cx="60" cy="52" rx="14" ry="17" fill="#F8EFE7" />
            {/* ثنية الوشاح حول الرأس */}
            <path
              d="M 43 46 Q 60 32 77 46 Q 74 68 60 72 Q 46 68 43 46 Z"
              fill="none"
              stroke="#F8EFE7"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* الرداء والكتفان */}
            <path
              d="M 24 114 C 26 84, 42 75, 60 75 C 78 75, 94 84, 96 114 Z"
              fill="#F8EFE7"
              fillOpacity="0.92"
            />
            {/* تفصيلة عقد/طوق تراثي بسيط */}
            <path
              d="M 48 77 Q 60 86 72 77"
              fill="none"
              stroke="#4F4F35"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
        ) : (
          /* رسمة تجريدية بدون ملامح لشاعر عربي بالعمامة والعباءة */
          <g>
            {/* العمامة العربية بطياتها */}
            <path
              d="M 38 45 C 36 27, 84 27, 82 45 C 82 50, 38 50, 38 45 Z"
              fill="#F8EFE7"
            />
            {/* طيّات العمامة المتقاطعة */}
            <path
              d="M 41 38 Q 60 31 79 41 M 42 43 Q 60 37 78 44"
              fill="none"
              stroke="#4F4F35"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            {/* ذؤابة العمامة المنسدلة */}
            <path
              d="M 79 44 Q 85 56 82 68"
              fill="none"
              stroke="#F8EFE7"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* الوجه التجريدي بدون ملامح */}
            <path
              d="M 46 47 L 46 57 C 46 66, 74 66, 74 57 L 74 47 Z"
              fill="#F8EFE7"
              fillOpacity="0.95"
            />
            {/* العباءة العربية والياقة */}
            <path
              d="M 22 114 C 24 83, 42 73, 60 73 C 78 73, 96 83, 98 114 Z"
              fill="#F8EFE7"
              fillOpacity="0.9"
            />
            {/* فتحة العباءة/البشت في المنتصف */}
            <path
              d="M 52 74 L 60 95 L 68 74"
              fill="none"
              stroke="#4F4F35"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>
    </span>
  )
}

export function Button({ variant = "solid", className = "", children, type = "button", ...props }) {
  const styles = {
    solid: "bg-olive text-cream-light hover:bg-olive-hover",
    sage: "bg-sage text-cream-light hover:bg-sage-hover",
    light: "bg-cream-light text-olive hover:bg-cream-hover",
    outline: "border border-olive bg-transparent text-olive hover:bg-olive-light",
    danger: "bg-danger text-white hover:bg-danger-bright",
    ghost: "bg-transparent text-inherit hover:bg-cream/15",
  }
  return (
    <button
      type={type}
      className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-2 rounded-full px-4 py-2 text-[16px] font-medium transition disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Chip({ active = false, children, className = "", ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-[40px] items-center justify-center rounded-full px-4 text-[15px] transition ${
        active
          ? "bg-olive text-cream-light"
          : "border border-cream-dark bg-cream-light text-olive hover:bg-cream-hover"
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function SearchForm({ className = "", primary = false, placeholder = "ابحث عن شاعر، أو قصيدة، أو بيت..." }) {
  const { query, setQuery, runSearch } = useApp()
  return (
    <form
      data-primary={primary ? "true" : undefined}
      className={`flex w-full items-center gap-2 rounded-full border border-cream-dark bg-cream-light p-1 shadow-sm ${className}`}
      onSubmit={(event) => {
        event.preventDefault()
        runSearch(query)
      }}
    >
      <label className="sr-only" htmlFor="asmar-search">
        ابحث في القصائد والشعراء
      </label>
      <input
        id="asmar-search"
        data-dwell="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        className="min-h-[40px] w-full bg-transparent px-4 text-[16px] text-olive outline-none placeholder:text-sage"
      />
      <Button type="submit" variant="solid" className="px-5">
        بحث
      </Button>
    </form>
  )
}

export function Modal({ title, children, onClose }) {
  const closeRef = useRef(null)

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    closeRef.current?.focus()
    const onKey = (event) => {
      if (event.key === "Escape") onCloseRef.current()
    }
    document.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener("keydown", onKey)
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-olive-dark/55 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl border border-cream-dark bg-cream-light p-6 text-olive shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 id="dialog-title" className="font-poetry text-2xl text-olive-dark">
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-cream-dark text-olive"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function IconX() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r="13" fill="#991B1B" />
      <path d="M9 9l10 10M19 9L9 19" stroke="#fff" strokeWidth="2" />
    </svg>
  )
}

export function SystemModals() {
  const { modal, setModal, go, confirmDelete, moveToDraft, libraryPoem, view } = useApp()
  if (!modal) return null

  if (modal.type === "auth-error") {
    return (
      <Modal title="حدث خطأ ما!!" onClose={() => setModal(null)}>
        <div
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
          aria-label="حدث خطأ ما. البريد الإلكتروني أو كلمة المرور غير صحيحة"
        >
          <div className="mb-4 flex justify-center">
            <IconX />
          </div>
          <p className="rounded-2xl bg-olive px-4 py-3 text-center text-[16px] text-cream-light">
            البريد الإلكتروني أو كلمة المرور غير صحيحة
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Button variant="light" onClick={() => setModal(null)}>
              محاولة مرة أخرى
            </Button>
            <Button
              variant="solid"
              onClick={() => {
                setModal(null)
                go("landing")
              }}
            >
              العودة للصفحة الرئيسية
            </Button>
          </div>
        </div>
      </Modal>
    )
  }

  if (modal.type === "delete") {
    return (
      <Modal title="تأكيد الحذف" onClose={() => setModal(null)}>
        <div
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
          aria-label={`تأكيد حذف قصيدة ${modal.title || ""}`}
        >
          <div className="mb-4 flex justify-center text-danger" aria-hidden="true">
            <span className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-danger text-xl">
              ⌫
            </span>
          </div>
          <p className="text-center text-[16px]">
            هل أنت متأكد من أنك تريد حذف قصيدتك{modal.title ? ` «${modal.title}»` : ""}؟
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <Button
              variant="danger"
              onClick={confirmDelete}
              aria-label="تأكيد حذف القصيدة نهائياً"
            >
              نعم، متأكد
            </Button>
            <Button
              variant="outline"
              onClick={moveToDraft}
              aria-label="نقل القصيدة إلى المسودات الخاصة"
            >
              إلى المسودة
            </Button>
            <Button
              variant="light"
              onClick={() => setModal(null)}
              aria-label="إلغاء الحذف والعودة"
            >
              إلغاء
            </Button>
          </div>
        </div>
      </Modal>
    )
  }

  if (modal.type === "rhetoric") {
    const poem = libraryPoem(modal.id || view.id)
    if (!poem) return null
    return (
      <Modal title="التذوق البلاغي" onClose={() => setModal(null)}>
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          aria-label={`التذوق البلاغي لقصيدة ${poem.title}`}
        >
          <p className="font-poetry text-xl leading-relaxed">{poem.title}</p>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-[15px]">
            <div className="rounded-2xl bg-olive-light p-2">
              <dt className="text-sage-dark">البحر</dt>
              <dd>{poem.rhetoric.bahr}</dd>
            </div>
            <div className="rounded-2xl bg-olive-light p-2">
              <dt className="text-sage-dark">القافية</dt>
              <dd>{poem.rhetoric.qafiya}</dd>
            </div>
            <div className="rounded-2xl bg-olive-light p-2">
              <dt className="text-sage-dark">المقام</dt>
              <dd>{poem.rhetoric.mood}</dd>
            </div>
          </dl>
          <p className="mt-4 text-[16px] leading-8">{poem.rhetoric.summary}</p>
          <ul className="mt-4 space-y-3">
            {poem.rhetoric.devices.map((device) => (
              <li key={device.name} className="rounded-2xl border border-cream-dark bg-cream p-3">
                <p className="font-medium text-olive">{device.name}</p>
                <p className="font-poetry text-[18px]">{device.example}</p>
                <p className="text-[15px] text-sage-dark">{device.note}</p>
              </li>
            ))}
          </ul>
        </div>
      </Modal>
    )
  }

  return null
}

export function NoticeBanner() {
  const { notice, dismissNotice } = useApp()
  if (!notice) return null
  const assertive = notice.tone === "contrast"
  return (
    <div
      role={assertive ? "alert" : "status"}
      aria-live={assertive ? "assertive" : "polite"}
      aria-atomic="true"
      aria-label={notice.title}
      className="border-y-2 border-cream-dark bg-olive px-4 py-3 text-cream-light"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-medium">{notice.title}</p>
          <p className="text-[15px] leading-7">{notice.text}</p>
        </div>
        <Button variant="light" onClick={dismissNotice} aria-label={`إخفاء التنبيه: ${notice.title}`}>
          إخفاء التنبيه
        </Button>
      </div>
    </div>
  )
}

export function FrictionDrawer() {
  const {
    logOpen,
    setLogOpen,
    log,
    errorCount,
    hesitationCount,
    simplified,
    highContrast,
    activeField,
    fieldLabel,
    dwellSeconds,
    clearLog,
    resetAdaptations,
  } = useApp()

  // اختصار لوحة المفاتيح Alt + L لفتح وإغلاق سجل الاحتكاك الخفي
  useEffect(() => {
    const handleShortcut = (event) => {
      if (event.altKey && (event.key === "l" || event.key === "L" || event.key === "م")) {
        event.preventDefault()
        setLogOpen((open) => !open)
      }
    }
    window.addEventListener("keydown", handleShortcut)
    return () => window.removeEventListener("keydown", handleShortcut)
  }, [setLogOpen])

  if (!logOpen) return null

  return (
    <aside
      aria-label="سجل الاحتكاك وحالة التكيّف"
      className="fixed inset-y-0 end-0 z-50 flex w-full max-w-md flex-col border-s border-cream-dark bg-cream-light shadow-2xl"
    >
      <div className="flex items-center justify-between gap-3 border-b border-cream-dark px-4 py-3">
        <h2 className="font-poetry text-2xl">سجل الاحتكاك</h2>
        <button
          type="button"
          aria-label="إغلاق السجل"
          onClick={() => setLogOpen(false)}
          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-cream-dark"
        >
          ✕
        </button>
      </div>
      <p
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        aria-label="آخر خطأ مسجّل في سجل الاحتكاك"
        className="sr-only"
      >
        {errorCount > 0 ? `عدد الأخطاء ${errorCount}` : ""}
      </p>
      <div className="grid grid-cols-2 gap-2 p-4 text-[15px]" aria-label="مؤشرات الاحتكاك والتكيّف">
        <Meter label="الحقل المراقب" value={activeField ? fieldLabel : "لا يوجد"} />
        <Meter label="زمن التوقف" value={`${dwellSeconds} ث`} />
        <Meter label="الأخطاء" value={String(errorCount)} />
        <Meter label="التردد" value={String(hesitationCount)} />
        <Meter label="التبسيط" value={simplified ? "مفعّل" : "متوقف"} />
        <Meter label="التباين العالي" value={highContrast ? "مفعّل" : "متوقف"} />
      </div>
      <div className="flex gap-2 px-4">
        <Button variant="outline" onClick={resetAdaptations} aria-label="استعادة الوضع الافتراضي للواجهة">
          استعادة الوضع
        </Button>
        <Button variant="light" onClick={clearLog} aria-label="مسح سجل الاحتكاك">
          مسح السجل
        </Button>
      </div>
      <ol
        role="status"
        aria-live="polite"
        aria-atomic="false"
        aria-label="أحداث سجل الاحتكاك"
        className="mt-3 flex-1 space-y-2 overflow-y-auto px-4 pb-6"
      >
        {log.length === 0 && (
          <li className="text-[15px] text-sage-dark">
            لا أحداث بعد. ركّز على البحث أو المحرر، أو أرسل بحثاً بلا نتائج.
          </li>
        )}
        {log.map((entry) => (
          <li key={entry.id} className="rounded-2xl border border-cream-dark bg-cream p-3 text-[15px]">
            <p className="font-medium text-olive">{labelFor(entry.eventType)}</p>
            <p>{entry.detail}</p>
            <p className="text-sage-dark">
              {new Date(entry.timestamp).toLocaleTimeString("ar-EG")} · الحقل: {entry.field} · التوقف:{" "}
              {Math.round(entry.dwellDuration / 100) / 10} ث · التكيّف: {entry.adaptation}
            </p>
          </li>
        ))}
      </ol>
    </aside>
  )
}

function Meter({ label, value }) {
  return (
    <div className="rounded-2xl bg-olive-light px-3 py-2" aria-label={`${label}: ${value}`}>
      <p className="text-sage-dark">{label}</p>
      <p className="font-medium text-olive-dark">{value}</p>
    </div>
  )
}

function labelFor(type) {
  const names = {
    focus: "تركيز",
    hesitation: "تردد",
    mousemove: "حركة مؤشر",
    empty_search: "بحث فارغ أو بلا نتائج",
    "empty-search": "بحث فارغ",
    "zero-results": "بحث بلا نتائج",
    "invalid-auth": "دخول غير صالح",
    "invalid-draft": "حفظ ناقص",
    reset: "إعادة ضبط",
    error: "خطأ",
  }
  return names[type] || type
}

export function Navbar() {
  const { go, view, user } = useApp()
  const items = [
    { name: "landing", label: "الرئيسية" },
    { name: "era", label: "العصور", extra: { id: "andalusi" } },
   { name: "genre", label: "الأغراض الشعرية", extra: { id: "madh" } },
    { name: "write", label: "اكتب قصيدتك" },
    { name: "profile", label: "مجلسي" },
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-cream-light/20 bg-olive/80 text-cream-light backdrop-blur-md transition-colors">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-6 py-3">
        {/* أقصى اليمين: شعار أَسْمَار */}
        <div className="flex justify-start">
          <button
            type="button"
            onClick={() => go("landing")}
            className="font-poetry text-3xl leading-none tracking-wide transition hover:opacity-90"
          >
            أَسْمَار
          </button>
        </div>

        {/* المنتصف: روابط التنقل الرئيسية */}
        <nav className="flex flex-wrap items-center justify-center gap-1" aria-label="التنقل الرئيسي">
          {items.map((item) => {
            const active = view.name === item.name
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => go(item.name, item.extra)}
                className={`min-h-[40px] rounded-full px-4 text-[15px] transition ${
                  active ? "bg-cream-light text-olive font-medium" : "hover:bg-cream-light/15"
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* أقصى اليسار: زر انضم إلينا */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => go(user ? "profile" : "signup")}
            className="inline-flex min-h-[40px] items-center rounded-full border border-cream-light/70 px-4 text-[15px] transition hover:bg-cream-light hover:text-olive"
          >
            {user ? user.name : "انضم إلينا"}
          </button>
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  const { go } = useApp()
  return (
    <footer className="mt-16 bg-[#59583D] text-[#F8EFE7]">
      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* الصف العلوي: زر الإضافة + تواصل معنا وأيقونات التواصل بين خطين + عن أسمار ومركز المساعدة */}
        <div className="flex flex-wrap items-center justify-between gap-6 border-b border-[#F8EFE7]/20 pb-8">
          {/* أقصى اليمين: زر الإضافة إلى المصادر المفضلة */}
          <button
            type="button"
            onClick={() => go("signup")}
            className="inline-flex min-h-[42px] items-center gap-2.5 rounded-full bg-[#F8EFE7] px-5 py-2 text-[14px] font-medium text-[#4F4F35] shadow-sm transition hover:bg-white"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M21.35 11.1H12v2.9h5.35c-.45 2.4-2.55 3.9-5.35 3.9-3.25 0-5.9-2.65-5.9-5.9s2.65-5.9 5.9-5.9c1.45 0 2.75.5 3.8 1.45l2.1-2.1C16.35 4.05 14.3 3.2 12 3.2 7.15 3.2 3.2 7.15 3.2 12s3.95 8.8 8.8 8.8c5.1 0 8.5-3.6 8.5-8.6 0-.55-.05-1.1-.15-1.1z" />
            </svg>
            <span>الإضافة إلى "المصادر المفضلة"</span>
          </button>

          {/* المنتصف: أيقونات التواصل الاجتماعي + تواصل معنا محاطة بخطين عموديين */}
          <div className="flex items-center gap-4 border-x border-[#F8EFE7]/30 px-6">
            <div className="flex items-center gap-2.5">
              {/* أيقونة إنستغرام */}
              <a
                href="#instagram"
                onClick={(e) => e.preventDefault()}
                aria-label="إنستغرام"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F8EFE7]/15 text-[#F8EFE7] transition hover:bg-[#F8EFE7] hover:text-[#4F4F35]"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              {/* أيقونة سناب شات / مجتمع */}
              <a
                href="#community"
                onClick={(e) => e.preventDefault()}
                aria-label="مجتمع أسمار"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F8EFE7]/15 text-[#F8EFE7] transition hover:bg-[#F8EFE7] hover:text-[#4F4F35]"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c-3 0-5 2.2-5 5.2 0 1.4.4 2.5.4 2.5s-1.4.5-1.4 1.5c0 .7.8 1.1 1.7 1.2-.3 1.5-1.7 2.8-3.2 3.3.8.6 2.1.8 3.2.8.5 0 .9.8 1.5.8.8 0 1.6-.5 2.8-.5s2 .5 2.8.5c.6 0 1-.8 1.5-.8 1.1 0 2.4-.2 3.2-.8-1.5-.5-2.9-1.8-3.2-3.3.9-.1 1.7-.5 1.7-1.2 0-1-1.4-1.5-1.4-1.5s.4-1.1.4-2.5C17 5.2 15 3 12 3z" />
                </svg>
              </a>
              {/* أيقونة إكس / تويتر */}
              <a
                href="#x"
                onClick={(e) => e.preventDefault()}
                aria-label="منصة إكس"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F8EFE7]/15 text-[#F8EFE7] transition hover:bg-[#F8EFE7] hover:text-[#4F4F35]"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
            <span className="text-[15px] text-[#F8EFE7]/90">تواصل معنا</span>
          </div>

          {/* أقصى اليسار: عن أسمار ومركز المساعدة */}
          <div className="flex items-center gap-8 text-[15px]">
            <button
              type="button"
              onClick={() => go("landing")}
              className="transition hover:text-white hover:underline underline-offset-4"
            >
              عن أسمار
            </button>
            <button
              type="button"
              onClick={() => go("landing")}
              className="transition hover:text-white hover:underline underline-offset-4"
            >
              مركز المساعدة
            </button>
          </div>
        </div>

        {/* الصف السفلي: حقوق الملكية والروابط القانونية */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-[13px] text-[#F8EFE7]/80">
          <span>© 2026 مؤسسة أسمار</span>
          <div className="flex flex-wrap items-center gap-8">
            <a href="#privacy" onClick={(e) => e.preventDefault()} className="hover:text-white">
              سياسة الخصوصية
            </a>
            <a href="#copyright" onClick={(e) => e.preventDefault()} className="hover:text-white">
              إشعار حقوق الطبع والنشر
            </a>
            <a href="#terms" onClick={(e) => e.preventDefault()} className="hover:text-white">
              الشروط والأحكام
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
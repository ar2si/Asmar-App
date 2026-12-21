import { useRef, useState } from "react"
import heroImg from "../assets/hero.png"
import { useApp } from "../context/AppContext"

const LEVELS = ["قارئ مبتدئ", "باحث", "متذوق أدبي"]

const emptyForm = {
  name: "",
  email: "",
  password: "",
  level: "متذوق أدبي",
  agreed: true,
}

export default function SignUp() {
  const { submitAuth, go, simplified, authPrompt } = useApp()
  const [mode, setMode] = useState("signup") // "signup" | "login"
  const [form, setForm] = useState(emptyForm)
  const [localError, setLocalError] = useState("")
  const [fieldErrors, setFieldErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)

  const nameRef = useRef(null)
  const emailRef = useRef(null)
  const passwordRef = useRef(null)

  const setField = (key) => (event) => {
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value
    setForm((prev) => ({ ...prev, [key]: value }))
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: "" }))
    }
    if (localError) setLocalError("")
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (mode === "signup" && !form.name.trim()) {
      nextErrors.name = "يرجى إدخال الاسم الكامل أو اللقب الأدبي."
    }

    const trimmedEmail = form.email.trim()
    if (!trimmedEmail) {
      nextErrors.email = "يرجى إدخال البريد الإلكتروني."
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "صيغة البريد الإلكتروني غير صحيحة (مثال: name@domain.com)."
    }

    const trimmedPass = form.password.trim()
    if (!trimmedPass) {
      nextErrors.password = "يرجى إدخال كلمة المرور."
    } else if (trimmedPass.length < 6) {
      nextErrors.password = "كلمة المرور قصيرة؛ يجب أن تتكون من 6 أحرف على الأقل."
    } else if (trimmedPass === "خطأ") {
      nextErrors.password = "كلمة المرور غير صحيحة؛ حاول مجدداً."
    }

    if (mode === "signup" && !form.level) {
      nextErrors.level = "يرجى اختيار مستواك الأدبي."
    }

    if (mode === "signup" && !form.agreed) {
      nextErrors.agreed = "يجب الموافقة على شروط الاستخدام وسياسة الخصوصية للمتابعة."
    }

    setFieldErrors(nextErrors)

    // تركيز تلقائي على أول حقل يحتوي على خطأ لتسهيل التصحيح
    if (nextErrors.name) nameRef.current?.focus()
    else if (nextErrors.email) emailRef.current?.focus()
    else if (nextErrors.password) passwordRef.current?.focus()

    const ok = submitAuth(form, mode)
    if (!ok) {
      setLocalError(
        mode === "login"
          ? "تعذّر تسجيل الدخول. يرجى تصحيح الحقول المحددة أعلاه."
          : "تعذّر إتمام التسجيل. يرجى مراجعة البيانات المحددة باللون الأحمر.",
      )
    } else {
      setLocalError("")
    }
  }

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setLocalError("")
    setFieldErrors({})
    setShowPassword(false)
  }

  const inputClass = (hasError) =>
    `h-11 w-full rounded-[3px] border px-3.5 text-[15px] text-[#26291E] outline-none transition ${
      hasError
        ? "border-[#991B1B] bg-[#FDECEC] focus:border-[#7F1D1D]"
        : "border-[#D4CFC4] bg-[#DEDAD0] focus:border-[#6A6E56] focus:bg-[#E7E3DA]"
    }`

  return (
    <section
      data-testid="signup"
      aria-label={mode === "login" ? "تسجيل الدخول إلى أسمار" : "انضم إلى مجتمع أسمار"}
      className="grid min-h-[calc(100vh-65px)] bg-[#F6F3EC] lg:grid-cols-2"
    >
      {/* العمود الأيمن في RTL: النموذج */}
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <h1 className="font-poetry text-3xl text-[#2F3324] sm:text-4xl">
            {mode === "login" ? "تسجيل الدخول إلى أسمار" : "انضم الى مجتمع اسمار"}
          </h1>

          {authPrompt && (
            <div
              role="status"
              className="mt-4 rounded-2xl border border-[#83876E]/40 bg-[#EAE5DA] px-4 py-3 text-[14px] font-medium text-[#2F3324]"
            >
              {authPrompt}
            </div>
          )}

          <form
            noValidate
            data-dwell={mode === "login" ? "login" : "signup"}
            aria-label={mode === "login" ? "نموذج تسجيل الدخول" : "نموذج إنشاء حساب"}
            onSubmit={handleSubmit}
            className="mt-6 space-y-4"
          >
            {mode === "signup" && (
              <div>
                <label htmlFor="signup-name" className="mb-1.5 block text-[15px] text-[#3B3F2E]">
                  الاسم
                </label>
                <input
                  ref={nameRef}
                  id="signup-name"
                  type="text"
                  value={form.name}
                  onChange={setField("name")}
                  autoComplete="name"
                  aria-label="الاسم"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? "error-name" : undefined}
                  className={inputClass(Boolean(fieldErrors.name))}
                />
                {fieldErrors.name && (
                  <p id="error-name" role="alert" className="mt-1 text-[13px] text-[#991B1B]">
                    {fieldErrors.name}
                  </p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="signup-email" className="mb-1.5 block text-[15px] text-[#3B3F2E]">
                البريد الإلكتروني
              </label>
              <input
                ref={emailRef}
                id="signup-email"
                type="email"
                value={form.email}
                onChange={setField("email")}
                autoComplete="email"
                aria-label="البريد الإلكتروني"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "error-email" : undefined}
                className={inputClass(Boolean(fieldErrors.email))}
              />
              {fieldErrors.email && (
                <p id="error-email" role="alert" className="mt-1 text-[13px] text-[#991B1B]">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="signup-password" className="text-[15px] text-[#3B3F2E]">
                  كلمة المرور
                </label>
                {mode === "signup" && (
                  <span className="text-[12px] text-[#5C604D]">6 أحرف على الأقل</span>
                )}
              </div>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={setField("password")}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  aria-label="كلمة المرور"
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "error-password" : undefined}
                  className={`${inputClass(Boolean(fieldErrors.password))} pe-16`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="absolute inset-y-0 end-2.5 my-auto h-7 rounded px-2 text-[12px] font-medium text-[#4E5240] hover:bg-[#CFCBC0]"
                >
                  {showPassword ? "إخفاء" : "إظهار"}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="error-password" role="alert" className="mt-1 text-[13px] text-[#991B1B]">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {mode === "signup" && (
              <fieldset
                aria-label="تحديد المستوى"
                aria-invalid={Boolean(fieldErrors.level)}
                className="pt-1"
              >
                <legend className="mb-2 block text-[15px] text-[#3B3F2E]">تحديد المستوى</legend>
                <div role="radiogroup" aria-label="مستوى القراءة والكتابة" className="grid grid-cols-3 gap-2.5">
                  {LEVELS.map((level) => {
                    const selected = form.level === level
                    return (
                      <button
                        key={level}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={`المستوى: ${level}`}
                        onClick={() => {
                          setForm((prev) => ({ ...prev, level }))
                          setFieldErrors((prev) => ({ ...prev, level: "" }))
                        }}
                        className={`min-h-[42px] rounded-[3px] border px-2.5 py-2 text-[14px] transition ${
                          selected
                            ? "border-[#7E8269] bg-[#83876E] font-medium text-[#F8F6F0]"
                            : "border-[#D4CFC4] bg-[#DEDAD0] text-[#2E3224] hover:bg-[#D5D0C5]"
                        }`}
                      >
                        {level}
                      </button>
                    )
                  })}
                </div>
                {fieldErrors.level && (
                  <p role="alert" className="mt-1 text-[13px] text-[#991B1B]">
                    {fieldErrors.level}
                  </p>
                )}
              </fieldset>
            )}

            {mode === "signup" && (
              <div className="pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-[#3B3F2E]">
                  <input
                    type="checkbox"
                    checked={form.agreed}
                    onChange={setField("agreed")}
                    aria-label="قرأت وأوافق على شروط الاستخدام وسياسة الخصوصية"
                    aria-invalid={Boolean(fieldErrors.agreed)}
                    className="h-4 w-4 rounded-[2px] border-[#8A8E77] accent-[#83876E]"
                  />
                  <span>قرأت وأوافق على شروط الاستخدام وسياسة الخصوصية</span>
                </label>
                {fieldErrors.agreed && (
                  <p role="alert" className="mt-1 text-[13px] text-[#991B1B]">
                    {fieldErrors.agreed}
                  </p>
                )}
              </div>
            )}

            <div className="pt-0.5 text-[13px] text-[#4E5240]">
              {mode === "signup" ? (
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="underline-offset-4 hover:underline"
                >
                  لديك حساب بالفعل؟ تسجيل الدخول
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className="underline-offset-4 hover:underline"
                >
                  ليس لديك حساب؟ انضم إلى مجتمع أسمار
                </button>
              )}
            </div>

            <div
              id="signup-error-summary"
              role="alert"
              aria-live="assertive"
              aria-atomic="true"
              className="min-h-[20px]"
            >
              {localError && <p className="text-[14px] font-medium text-[#991B1B]">{localError}</p>}
            </div>

            <button
              type="submit"
              data-primary="true"
              aria-label={mode === "login" ? "تسجيل الدخول" : "سجل الآن"}
              className="mt-1 h-12 w-full rounded-full bg-[#83876E] px-6 text-[16px] font-medium text-[#F8F6F0] transition hover:bg-[#71755D]"
            >
              {mode === "login" ? "تسجيل الدخول" : "سجل الان"}
            </button>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => go("landing")}
                aria-label="عودة إلى الصفحة الرئيسية"
                className="inline-flex items-center gap-1.5 text-[14px] text-[#3B3F2E] transition hover:opacity-75"
              >
                <span aria-hidden="true">‹</span>
                <span>عودة</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* العمود الأيسر في RTL: صورة الشمعة (تختفي تلقائياً في وضع التبسيط) */}
      {!simplified && (
        <aside aria-hidden="true" className="relative hidden min-h-[480px] bg-[#1E1D19] lg:block">
          <img
            src={`${import.meta.env.BASE_URL}auth-candle.jpg`}
            onError={(event) => {
              event.currentTarget.src = heroImg
            }}
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-black/15" />
        </aside>
      )}
    </section>
  )
}

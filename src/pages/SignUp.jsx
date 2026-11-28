import { useState } from "react"
import heroImg from "../assets/hero.png"
import { useApp } from "../context/AppContext"
import { Button } from "../components/ui"

const empty = { name: "", email: "", password: "", confirm: "" }

export default function SignUp() {
  const { submitAuth } = useApp()
  const [form, setForm] = useState(empty)
  const [localError, setLocalError] = useState("")

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }))

  const onSubmit = (event) => {
    event.preventDefault()
    const ok = submitAuth(form)
    setLocalError(ok ? "" : "تعذّر الانضمام. راجع البريد وكلمة المرور ثم أعد المحاولة.")
  }

  return (
    <div data-testid="signup" className="grid min-h-[calc(100vh-72px)] lg:grid-cols-2">
      <form noValidate onSubmit={onSubmit} className="bg-cream-light px-6 py-10 md:px-12">
        <p className="text-[15px] text-sage-dark">مجتمع أسمار</p>
        <h1 className="font-poetry text-4xl text-olive md:text-5xl">انضم إلى مجتمع أسمار</h1>
        <p className="mt-2 max-w-md text-[16px]">مقعدك في المجلس ينتظر بيتاً. أنشئ حساباً لتحفظ المسودات وتنشر ما يُروى.</p>
        <div className="mt-6 space-y-4">
          <Field id="name" label="الاسم" value={form.name} onChange={set("name")} autoComplete="name" />
          <Field id="email" label="البريد الإلكتروني" value={form.email} onChange={set("email")} autoComplete="email" type="email" />
          <Field id="password" label="كلمة المرور" value={form.password} onChange={set("password")} autoComplete="new-password" type="password" />
          <Field id="confirm" label="تأكيد كلمة المرور" value={form.confirm} onChange={set("confirm")} autoComplete="new-password" type="password" />
        </div>
        {localError && <p className="mt-4 text-[15px] text-danger">{localError}</p>}
        <p className="mt-3 text-[15px] text-sage-dark">للتجربة الناجحة: بريد حقيقي الصيغة، وكلمة من ٦ أحرف على الأقل. كلمة «خطأ» تُظهر نافذة الخطأ.</p>
        <Button type="submit" data-primary="true" className="mt-5 w-full">
          انضم إلى مجتمع أسمار
        </Button>
      </form>
      <aside className="relative hidden min-h-[420px] lg:block">
        <img src={heroImg} alt="شمعة في مجلس ليلي" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-olive-dark/45" />
        <p className="on-image absolute bottom-8 start-8 font-poetry text-4xl text-cream-light">حيث يحلو السهر</p>
      </aside>
    </div>
  )
}

function Field({ id, label, ...props }) {
  return (
    <label className="block" htmlFor={id}>
      <span className="mb-1 block text-[15px]">{label}</span>
      <input
        id={id}
        required
        className="min-h-[48px] w-full rounded-2xl border border-cream-dark bg-cream px-4 text-[16px] outline-none"
        {...props}
      />
    </label>
  )
}

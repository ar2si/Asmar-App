import { useState } from "react"
import { useApp } from "../context/AppContext"
import { Button, PoetMark } from "../components/ui"

export default function UserProfile() {
  const { user, userPoems, go, askDelete, editUserPoem, flash } = useApp()
  const [tab, setTab] = useState("public")
  const visible = userPoems.filter((poem) => poem.status === tab)
  const displayName = user?.name || "زائر السمار"

  return (
    <div data-testid="profile" className="mx-auto max-w-5xl px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-olive p-6 text-cream-light">
        <div className="flex items-center gap-4">
          <PoetMark name={displayName} size={84} />
          <div>
            <h1 className="font-poetry text-4xl">{displayName}</h1>
            <p className="text-[15px] text-olive-light">{user ? user.email : "تصفّح المجلس ثم انضم لتحفظ قصائدك"}</p>
          </div>
        </div>
        <Button variant="light" onClick={() => go("write")}>
          اكتب قصيدة
        </Button>
      </header>
      {flash && <p className="mt-4 rounded-2xl bg-olive-light px-4 py-3 text-[16px]">{flash}</p>}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist">
        <TabButton active={tab === "public"} onClick={() => setTab("public")}>المنشورات العامة</TabButton>
        <TabButton active={tab === "draft"} onClick={() => setTab("draft")}>المسودات الخاصة</TabButton>
      </div>
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {visible.map((poem) => (
          <li key={poem.id} className="rounded-3xl border border-cream-dark bg-cream-light p-5">
            <h2 className="font-poetry text-2xl">{poem.title}</h2>
            <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-[16px] leading-8">{poem.body}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => editUserPoem(poem)}>تحرير</Button>
              <Button variant="danger" onClick={() => askDelete({ source: "profile", id: poem.id })}>حذف</Button>
            </div>
          </li>
        ))}
      </ul>
      {visible.length === 0 && (
        <p className="mt-8 text-center text-[16px]">لا شيء في هذا الرف بعد. اكتب أول بيت.</p>
      )}
    </div>
  )
}

function TabButton({ active, children, ...props }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={`min-h-[40px] rounded-full px-4 text-[16px] ${active ? "bg-olive text-cream-light" : "bg-cream-light text-olive"}`}
      {...props}
    >
      {children}
    </button>
  )
}

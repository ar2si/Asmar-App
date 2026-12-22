import { useEffect, useRef, useState } from "react"
import { useApp } from "../context/AppContext"
import { PoetMark } from "../components/ui"

export default function UserProfile() {
  const {
    user,
    userPoems,
    go,
    askDelete,
    editUserPoem,
    flash,
    modal,
    reportError,
    simplified,
    featured,
    openPoem,
  } = useApp()

  const [bio, setBio] = useState("شغوف بالشعر العربي الفصيح، أجمع بين قراءة التراث وكتابة الأبيات الموزونة.")
  const [editingBio, setEditingBio] = useState(false)
  const [bioError, setBioError] = useState("")
  const [shelves, setShelves] = useState(["رثاء", "فخر"])
  const [addingShelf, setAddingShelf] = useState(false)
  const [newShelf, setNewShelf] = useState("")
  const [shelfError, setShelfError] = useState("")

  const hadDeleteModal = useRef(false)
  useEffect(() => {
    if (modal?.type === "delete") {
      hadDeleteModal.current = true
    } else if (hadDeleteModal.current) {
      hadDeleteModal.current = false
      if (!flash) {
        reportError({
          type: "delete-cancelled",
          field: "profile",
          detail: "تم التراجع عن حذف القصيدة من نافذة التأكيد",
        })
      }
    }
  }, [modal, flash, reportError])

  const displayName = user?.name || "زائر السمار"
  const handle = user?.email ? `@${user.email.split("@")[0]}` : "@username"
  const level = user?.level || "متذوق أدبي"

  const publicPoems = userPoems.filter((poem) => poem.status === "public")
  const draftPoems = userPoems.filter((poem) => poem.status === "draft")

  const likedPoems = [
    featured && Array.isArray(featured.lines) ? featured : null,
    {
      id: "liked-sample-2",
      title: "على قدر أهل العزم",
      lines: ["عَلى قَدرِ أَهلِ العَزمِ تَأتي العَزائِمُ", "وَتَأتي عَلى قَدرِ الكِرامِ المَكارِمُ"],
    },
  ].filter(Boolean)

  const handleBioToggle = () => {
    if (editingBio) {
      if (!bio.trim()) {
        setBioError("يرجى كتابة نبذة قصيرة قبل حفظ السيرة الذاتية.")
        reportError({
          type: "empty-bio",
          field: "profile",
          detail: "محاولة حفظ سيرة ذاتية فارغة",
        })
        return
      }
      setBioError("")
      setEditingBio(false)
    } else {
      setBioError("")
      setEditingBio(true)
    }
  }

  const handleAddShelf = (event) => {
    event.preventDefault()
    const clean = newShelf.trim()
    if (!clean) {
      setShelfError("أدخل اسم التصنيف أولاً قبل الإضافة.")
      reportError({
        type: "empty-shelf",
        field: "profile",
        detail: "محاولة إضافة تصنيف فارغ إلى مكتبتي",
      })
      return
    }
    if (shelves.includes(clean)) {
      setShelfError("هذا التصنيف مضاف مسبقاً إلى مكتبتك.")
      return
    }
    setShelves((prev) => [...prev, clean])
    setNewShelf("")
    setShelfError("")
    setAddingShelf(false)
  }

  return (
    <section
      data-testid="profile"
      aria-label="ملف المستخدم ومجلسي"
      className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6"
    >
      <div role="status" aria-live="polite" aria-atomic="true" className="mb-4">
        {flash && (
          <p className="rounded-2xl border border-[#83876E]/40 bg-[#E6E2D8] px-4 py-3 text-[15px] font-medium text-[#2F3324]">
            {flash}
          </p>
        )}
      </div>

      <div className="relative rounded-[18px] border border-[#6C6F58] bg-[#DCD8CE] p-5 shadow-sm sm:p-8">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1px_0.95fr]">
          {/* العمود الأيمن في RTL: المنشورات العامة + المسودات الخاصة */}
          <div className="space-y-8">
            <section aria-labelledby="public-poems-heading">
              <div className="mb-4 flex items-center gap-3">
                <h2 id="public-poems-heading" className="shrink-0 font-poetry text-2xl text-[#3E4230]">
                  المنشورات العامة:
                </h2>
                <div className="h-[1px] flex-1 bg-[#9C9B88]" aria-hidden="true" />
              </div>

              {publicPoems.length === 0 ? (
                <div className="rounded-2xl bg-[#EAE7DF] p-5 text-center text-[15px] text-[#555943]">
                  <p>لا توجد منشورات عامة بعد.</p>
                  <button
                    type="button"
                    onClick={() => go("write")}
                    className="mt-3 rounded-full bg-[#7A7D65] px-4 py-1.5 text-[14px] text-[#F8F6F0] transition hover:bg-[#666953]"
                  >
                    اكتب قصيدتك الأولى
                  </button>
                </div>
              ) : (
                <ul className="grid gap-3.5 sm:grid-cols-2" aria-label="قائمة المنشورات العامة">
                  {publicPoems.map((poem) => (
                    <PoemCard
                      key={poem.id}
                      poem={poem}
                      userLevel={level}
                      onEdit={() => editUserPoem(poem)}
                      onDelete={() =>
                        askDelete({
                          source: "profile",
                          id: poem.id,
                          title: poem.title,
                        })
                      }
                    />
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="draft-poems-heading">
              <div className="mb-4 flex items-center gap-3">
                <h2 id="draft-poems-heading" className="shrink-0 font-poetry text-2xl text-[#3E4230]">
                  المسودات الخاصة:
                </h2>
                <div className="h-[1px] flex-1 bg-[#9C9B88]" aria-hidden="true" />
              </div>

              {draftPoems.length === 0 ? (
                <div className="rounded-2xl bg-[#EAE7DF] p-5 text-center text-[15px] text-[#555943]">
                  <p>لا توجد مسودات خاصة حالياً.</p>
                  <button
                    type="button"
                    onClick={() => go("write")}
                    className="mt-3 rounded-full border border-[#7A7D65] px-4 py-1.5 text-[14px] text-[#3B3F2E] transition hover:bg-[#DCD8CE]"
                  >
                    بدء مسودة جديدة
                  </button>
                </div>
              ) : (
                <ul className="grid gap-3.5 sm:grid-cols-2" aria-label="قائمة المسودات الخاصة">
                  {draftPoems.map((poem) => (
                    <PoemCard
                      key={poem.id}
                      poem={poem}
                      onEdit={() => editUserPoem(poem)}
                      onDelete={() =>
                        askDelete({
                          source: "profile",
                          id: poem.id,
                          title: poem.title,
                        })
                      }
                    />
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="hidden bg-[#9C9B88] lg:block" aria-hidden="true" />

          {/* العمود الأيسر في RTL: بيانات العضو + السيرة الذاتية + مكتبتي + آخر الإعجابات */}
          <aside aria-label="معلومات الحساب والمكتبة" className="space-y-6">
            <div className="flex items-center gap-4">
              <PoetMark name={displayName} size={74} />
              <div className="space-y-0.5 text-[#3E4230]">
                <h1 className="font-poetry text-2xl text-[#2C2F21]">{displayName}</h1>
                <p dir="ltr" className="text-right text-[15px] font-medium text-[#4F533E]">
                  {handle}
                </p>
                <p className="text-[15px] text-[#4F533E]">المستوى: {level}</p>
              </div>
            </div>

            <div className="border-b border-[#9C9B88] pb-4">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[15px] font-medium text-[#3E4230]">السيرة الذاتية</span>
                <button
                  type="button"
                  onClick={handleBioToggle}
                  aria-label={editingBio ? "حفظ السيرة الذاتية" : "تعديل السيرة الذاتية"}
                  className="text-[13px] text-[#5D6149] hover:underline"
                >
                  {editingBio ? "حفظ" : "تعديل"}
                </button>
              </div>
              {editingBio ? (
                <>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => {
                      setBio(e.target.value)
                      if (bioError) setBioError("")
                    }}
                    aria-label="نص السيرة الذاتية"
                    aria-invalid={Boolean(bioError)}
                    className={`w-full rounded-xl border bg-[#EAE7DF] p-2.5 text-[14px] text-[#2F3324] outline-none ${
                      bioError ? "border-[#991B1B]" : "border-[#8E917B]"
                    }`}
                  />
                  {bioError && (
                    <p role="alert" className="mt-1 text-[13px] text-[#991B1B]">
                      {bioError}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-[14px] leading-6 text-[#4D513C]">{bio}</p>
              )}
            </div>

            {!simplified && (
              <>
                <section aria-labelledby="my-library-heading">
                  <h2 id="my-library-heading" className="mb-3 font-poetry text-xl text-[#3E4230]">
                    مكتبتي:
                  </h2>
                  <div className="flex flex-wrap items-stretch gap-3">
                    {shelves.map((shelf) => (
                      <button
                        key={shelf}
                        type="button"
                        onClick={() => go("genre", { id: shelf === "رثاء" ? "ritha" : "fakhr" })}
                        aria-label={`تصنيف مكتبتي: ${shelf}`}
                        className="flex h-24 w-20 flex-col justify-between rounded-[14px] border border-[#7D8068] bg-[#EAE7DF] pt-2 text-center text-[#3E4230] transition hover:bg-[#F4F1EA]"
                      >
                        <span className="flex-1" aria-hidden="true" />
                        <span className="border-t border-[#8E917B] py-1.5 text-[14px] font-medium">
                          {shelf}
                        </span>
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        setAddingShelf((prev) => !prev)
                        setShelfError("")
                      }}
                      aria-label="إضافة تصنيف جديد إلى مكتبتي"
                      className="flex h-24 w-20 flex-col justify-between rounded-[14px] border border-[#7D8068] bg-[#EAE7DF] pt-2 text-center text-[#3E4230] transition hover:bg-[#F4F1EA]"
                    >
                      <span className="flex flex-1 items-center justify-center text-3xl font-light leading-none" aria-hidden="true">
                        +
                      </span>
                      <span className="border-t border-[#8E917B] py-1.5 text-[14px]">
                        إضافة
                      </span>
                    </button>
                  </div>

                  {addingShelf && (
                    <form onSubmit={handleAddShelf} className="mt-3 space-y-1.5">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newShelf}
                          onChange={(e) => {
                            setNewShelf(e.target.value)
                            if (shelfError) setShelfError("")
                          }}
                          placeholder="اسم الرف (مثلاً: غزل)"
                          aria-label="اسم التصنيف الجديد"
                          aria-invalid={Boolean(shelfError)}
                          className={`h-9 flex-1 rounded-xl border bg-[#EAE7DF] px-3 text-[14px] outline-none ${
                            shelfError ? "border-[#991B1B]" : "border-[#8E917B]"
                          }`}
                        />
                        <button
                          type="submit"
                          className="rounded-xl bg-[#7A7D65] px-3 text-[13px] text-[#F8F6F0]"
                        >
                          أضف
                        </button>
                      </div>
                      {shelfError && (
                        <p role="alert" className="text-[13px] text-[#991B1B]">
                          {shelfError}
                        </p>
                      )}
                    </form>
                  )}
                </section>

                <section aria-labelledby="recent-likes-heading">
                  <h2 id="recent-likes-heading" className="mb-3 font-poetry text-xl text-[#6E7259]">
                    اخر الإعجابات:
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {likedPoems.slice(0, 2).map((item, idx) => {
                      const canOpen = Boolean(item.id && !String(item.id).startsWith("liked-"))
                      return (
                        <button
                          key={item.id || idx}
                          type="button"
                          onClick={() => canOpen && openPoem(item.id)}
                          aria-label={`قصيدة معجب بها: ${item.title}`}
                          className="rounded-[12px] border border-[#C7C3B8] bg-[#EAE7DF] p-3 text-right transition hover:bg-[#F4F1EA]"
                        >
                          <div className="space-y-1.5 font-poetry text-[13px] text-[#3E4230]">
                            {item.lines.slice(0, 3).map((line, i) => (
                              <p key={i} className="truncate text-center">
                                {line}
                              </p>
                            ))}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </section>
              </>
            )}
          </aside>
        </div>

        <button
          type="button"
          onClick={() => go("write")}
          aria-label="اكتب قصيدة جديدة"
          title="اكتب قصيدة جديدة"
          className="fixed bottom-8 left-8 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#7A7D65] text-3xl text-[#F8F6F0] shadow-lg transition hover:scale-105 hover:bg-[#666953] sm:absolute sm:-bottom-5 sm:-left-5"
        >
          +
        </button>
      </div>
    </section>
  )
}

function PoemCard({ poem, onEdit, onDelete, userLevel }) {
  const LEVELS = ["قارئ مبتدئ", "باحث", "متذوق أدبي"]
  const required = poem.commentLevel || "الكل"
  const canComment = required === "الكل" || LEVELS.indexOf(userLevel) >= LEVELS.indexOf(required)
  const verses = (poem.body || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 3)

  return (
    <li className="flex flex-col justify-between rounded-2xl border border-[#C7C3B8] bg-[#EAE7DF] p-4 text-[#2F3324] shadow-xs">
      <div>
        <h3 className="mb-2 font-poetry text-lg font-medium text-[#3B3F2E]">{poem.title}</h3>
        <div className="space-y-1.5 font-poetry text-[15px] leading-6 text-[#2C2F21]">
          {verses.map((verse, idx) => {
            const parts = verse.split(/\s{2,}|\t|\.{3}/)
            if (parts.length >= 2) {
              return (
                <div key={idx} className="grid grid-cols-2 gap-2 text-center">
                  <span className="truncate">{parts[0]}</span>
                  <span className="truncate">{parts[1]}</span>
                </div>
              )
            }
            return (
              <p key={idx} className="truncate text-center">
                {verse}
              </p>
            )
          })}
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-end gap-2 border-t border-[#D3CFC4] pt-2.5">
        <button type="button" disabled={!canComment}
          title={canComment ? "إضافة تعليق" : `التعليق متاح لمستوى ${required} فأعلى`}
          aria-label={canComment ? `تعليق على قصيدة ${poem.title}` : `التعليق على قصيدة ${poem.title} متاح لمستوى ${required} فأعلى`}
          className={`rounded-full border px-3 py-1 text-[13px] transition ${canComment ? "border-[#7A7D65] text-[#3B3F2E] hover:bg-[#DCD8CE]" : "cursor-not-allowed border-[#C7C3B8] text-[#9C9B88] opacity-50"}`}>
          تعليق
        </button>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`تحرير قصيدة ${poem.title}`}
          className="rounded-full border border-[#7A7D65] px-3 py-1 text-[13px] text-[#3B3F2E] transition hover:bg-[#DCD8CE]"
        >
          تحرير
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`حذف قصيدة ${poem.title}`}
          className="rounded-full bg-[#991B1B] px-3 py-1 text-[13px] text-white transition hover:bg-[#7F1D1D]"
        >
          حذف
        </button>
      </div>
    </li>
  )
}
import { useState } from "react"
import heroImg from "../assets/hero.jpg"
import { formatCount, poems, poets, poetById, topPoem } from "../data/content"
import { useApp } from "../context/AppContext"
import { PoetMark, SearchForm } from "../components/ui"

export default function Landing({ empty = false }) {
  const { openEra, openGenre, openPoet, openPoem, go, featured, view, user, requireAuth } = useApp()
  const loved = topPoem()
  const lovedPoet = poetById(loved.poetId)
  const missed = view.query
  const topBayt = loved.bayts?.[0]

  const exploreFeed = [
    { ...featured, commentLevel: "متذوق أدبي" },
    ...poems.filter((p) => p.id !== featured.id),
  ]

  const [likedIds, setLikedIds] = useState({})
  const [savedIds, setSavedIds] = useState({})
  const [followedPoets, setFollowedPoets] = useState({})
  const [commentOpenId, setCommentOpenId] = useState(null)
  const [commentInputs, setCommentInputs] = useState({})
  const [commentsMap, setCommentsMap] = useState({})

  const toggleLike = (id) => {
    if (!requireAuth("سجّل دخولك أولاً لتسجيل الإعجاب والعودة إلى القصيدة")) return
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const toggleSave = (id) => {
    if (!requireAuth("سجّل دخولك أولاً لحفظ القصيدة في مجلسك والعودة إلى هنا")) return
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const toggleFollow = (poetId) => {
    if (!requireAuth("سجّل دخولك أولاً لمتابعة الشاعر والعودة إلى هنا")) return
    setFollowedPoets((prev) => ({ ...prev, [poetId]: !prev[poetId] }))
  }

  const submitComment = (id, e) => {
    e.preventDefault()
    const text = (commentInputs[id] || "").trim()
    if (!text) return
    setCommentsMap((prev) => ({
      ...prev,
      [id]: [...(prev[id] || []), text],
    }))
    setCommentInputs((prev) => ({ ...prev, [id]: "" }))
  }

  return (
    <div data-testid="landing">
      {/* قسم الواجهة الرئيسية (Hero) */}
      <section className="relative overflow-hidden">
        <img src={heroImg} alt="" className="hero-photo absolute inset-0 h-full w-full object-cover" />
        <div className="hero-scrim absolute inset-0 bg-gradient-to-b from-olive-dark/45 via-transparent via-65% to-cream" />
        <div className="on-image relative z-10 mx-auto flex min-h-[540px] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center text-cream-light">
          <p className="font-poetry text-5xl md:text-6xl">أَسْمَار</p>
          <p className="mt-3 max-w-xl text-[16px] text-cream">حيث يحلو السهر بين القصائد والأثر</p>
          <SearchForm primary className="mt-6" />
          {empty && (
            <div className="mt-6 w-full rounded-3xl bg-cream-light px-5 py-5 text-olive">
              <p className="font-poetry text-3xl text-danger">لم نجد ما تبحث عنه</p>
              <p className="mt-1 text-[15px] text-sage-dark">
                {missed ? `لا نتائج مطابقة لـ «${missed}».` : "اكتب اسماً أو بيتاً أو غرضاً."} جرّب أحد المسارات السريعة:
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" className="min-h-[40px] rounded-full bg-olive px-4 text-cream-light" onClick={() => openPoem(loved.id)}>
                  الأكثر إعجاباً اليوم
                </button>
                <button type="button" className="min-h-[40px] rounded-full bg-sage px-4 text-cream-light" onClick={() => go("signup")}>
                  مجتمع أسمار
                </button>
                {["المتنبي", "الغزل", "العصر الأندلسي", "الرثاء"].map((tag) => (
                  <QuickTag key={tag} label={tag} />
                ))}
              </div>
            </div>
          )}
          <span data-decorative="true" className="pointer-events-none absolute start-10 top-16 hidden text-4xl md:block" aria-hidden="true">
            ✦
          </span>
          <span data-decorative="true" className="pointer-events-none absolute end-16 bottom-24 hidden text-3xl md:block" aria-hidden="true">
            ✧
          </span>
        </div>
      </section>

      {/* البطاقتان المتوازنتان أسفل الواجهة */}
      <section className="relative z-10 mx-auto -mt-8 grid max-w-4xl gap-4 px-4 md:grid-cols-2">
        <article data-decorative="true" className="flex flex-col justify-between rounded-3xl bg-sage px-6 py-6 text-cream-light shadow">
          <div>
            <p className="text-[15px] text-cream">الأكثر إعجاباً اليوم</p>
            <h2 className="mt-1 font-poetry text-3xl leading-snug">{loved.title}</h2>
            <p className="mt-1 text-[15px] text-cream/90">
              {lovedPoet.name} · {formatCount(loved.likes)} إعجاب
            </p>
            {topBayt && (
              <blockquote className="mt-3 rounded-2xl border border-cream-light/20 bg-olive-dark/20 px-4 py-3 font-poetry text-lg leading-relaxed text-cream-light">
                <p>{topBayt.sadr}</p>
                <p className="mt-0.5">{topBayt.ajuz}</p>
              </blockquote>
            )}
          </div>
          <button type="button" className="mt-4 self-start min-h-[40px] underline-offset-4 hover:underline" onClick={() => openPoem(loved.id)}>
            اقرأ القصيدة
          </button>
        </article>

        <article data-decorative="true" className="flex flex-col justify-between rounded-3xl bg-olive px-6 py-6 text-cream-light shadow">
          <div>
            <p className="text-[15px] text-olive-light">مجتمع أسمار</p>
            <h2 className="mt-1 font-poetry text-3xl leading-snug">سَمَرٌ لا يَنْقَطِع</h2>
            <p className="mt-1 text-[15px] text-cream/90">مجلس الشعراء والذائقة الأدبية</p>
            <blockquote className="mt-3 flex min-h-[76px] items-center justify-center rounded-2xl border border-cream-light/20 bg-olive-dark/25 px-4 py-3 text-center font-poetry text-lg leading-relaxed text-cream-light">
              <p>
                {user
                  ? `أهلاً بك يا ${user.name || "ضيف أسمار"}.. مجلسك الأدبي بانتظارك`
                  : "شَارِكْنَا بَوْحَك.. انْضَمَّ لإِخْوَةِ الحَرْف"}
              </p>
            </blockquote>
          </div>
          <button
            type="button"
            className="mt-4 self-start min-h-[40px] rounded-full bg-cream-light px-5 text-olive transition hover:bg-cream-hover"
            onClick={() => go(user ? "profile" : "signup")}
          >
            {user ? "ادخل إلى مجلسي" : "انضم إلى المجتمع"}
          </button>
        </article>
      </section>

      {/* قسم أكثر الشعراء أنساً ومتابعة */}
      <section className="mx-auto mt-12 max-w-5xl px-4">
        <h2 className="font-poetry text-3xl text-olive">أكثر الشعراء أنساً ومتابعة</h2>
        <ul className="mt-4 flex gap-4 overflow-x-auto pb-2">
          {poets.slice(0, 8).map((poet, index) => (
            <li key={poet.id}>
              <button type="button" onClick={() => openPoet(poet.id)} className="group flex w-24 flex-col items-center gap-2 text-center">
                <PoetMark name={poet.name} tone={index} variant="trending" />
                <span className="text-[15px] leading-6 transition-colors duration-300 group-hover:font-bold group-hover:text-[#4F4F35]">
                  {poet.name}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* قسم رحلة السمار (Explore Feed قابل للتمرير) */}
      <section className="mx-auto mt-12 max-w-5xl px-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-poetry text-3xl text-olive">رحلة السمار</h2>
          <span className="text-[14px] text-sage-dark">مرّر لاستكشاف الأبيات والمقتطفات</span>
        </div>

        <div className="max-h-[540px] space-y-5 overflow-y-auto pe-1">
          {exploreFeed.map((item, idx) => {
            const author = poetById(item.poetId)
            const isLiked = !!likedIds[item.id]
            const isSaved = !!savedIds[item.id]
            const isFollowed = !!followedPoets[author.id]
            const itemComments = commentsMap[item.id] || []
            const handleTag = `@poet_${author.id}`
            const poemsCount = poems.filter((p) => p.poetId === author.id).length * 42 + 112
            const followersCount = ((idx + 3) * 14850).toLocaleString("en-US")

            return (
              <article
                key={item.id}
                className="rounded-[28px] bg-olive p-6 text-cream-light shadow-md transition hover:shadow-lg"
              >
                <div className="grid items-center gap-6 md:grid-cols-[210px_1fr]">
                  {/* بطاقة الشاعر المصغرة */}
                  <div className="flex flex-col items-center rounded-2xl border border-cream-light/15 bg-sage/35 p-4 text-center">
                    <button
                      type="button"
                      onClick={() => openPoet(author.id)}
                      className="flex flex-col items-center transition hover:opacity-90"
                    >
                      <PoetMark name={author.name} size={74} tone={idx} />
                      <span className="mt-2 font-poetry text-xl leading-tight text-cream-light">
                        {author.name}
                      </span>
                      <span dir="ltr" className="mt-0.5 text-[12px] text-cream/75">
                        {handleTag}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFollow(author.id)}
                      className={`mt-2.5 w-full rounded-lg py-1 text-[13px] font-medium transition ${
                        isFollowed
                          ? "bg-cream-light text-olive"
                          : "bg-olive-dark/80 text-cream-light hover:bg-olive-dark"
                      }`}
                    >
                      {isFollowed ? "متابَع ✓" : "متابعة"}
                    </button>

                    <div className="mt-3 grid w-full grid-cols-3 divide-x divide-x-reverse divide-olive/20 rounded-xl bg-cream-light px-1.5 py-1.5 text-olive">
                      <div>
                        <span className="block text-[12px] font-bold">{poemsCount}</span>
                        <span className="block text-[10px] text-sage-dark">قصيدة</span>
                      </div>
                      <div>
                        <span className="block text-[12px] font-bold">{followersCount}</span>
                        <span className="block text-[10px] text-sage-dark">متابع</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openPoet(author.id)}
                        className="flex flex-col items-center justify-center hover:text-olive-dark"
                      >
                        <span className="block text-[11px] font-bold">نبذة</span>
                        <span className="block text-[10px] text-sage-dark">الشاعر</span>
                      </button>
                    </div>
                  </div>

                  {/* الأبيات الشعرية وأزرار التفاعل */}
                  <div className="flex flex-col justify-between">
                    <div className="grid gap-x-8 gap-y-3 font-poetry text-xl leading-loose md:grid-cols-2 md:text-2xl">
                      {item.bayts.slice(0, 4).map((bayt, bIdx) => (
                        <div key={bIdx} className="space-y-0.5">
                          <p>{bayt.sadr}</p>
                          <p className="text-cream/95">{bayt.ajuz}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-cream-light/15 pt-3">
                      <button
                        type="button"
                        onClick={() => openPoem(item.id)}
                        className="text-[15px] text-cream-light underline underline-offset-4 transition hover:text-olive-light"
                      >
                        عرض الأبيات
                      </button>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          aria-label="إضافة تعليق"
                          disabled={Boolean(user) && ["قارئ مبتدئ", "باحث", "متذوق أدبي"].indexOf(user.level) < ["قارئ مبتدئ", "باحث", "متذوق أدبي"].indexOf(item.commentLevel || "قارئ مبتدئ")}
                          title={item.commentLevel ? `التعليق متاح لمستوى ${item.commentLevel} فأعلى` : "إضافة تعليق"}
                          onClick={() => { if (!requireAuth("سجّل دخولك أولاً للتعليق على القصيدة")) return; setCommentOpenId((prev) => (prev === item.id ? null : item.id)) }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 text-[14px] text-cream-light transition hover:bg-cream-light/15 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8M8 14h5m-9 6l2.5-3.5A8.5 8.5 0 1120.5 12a8.5 8.5 0 01-8.5 8.5c-1.4 0-2.7-.3-3.9-.9L4 20z" />
                          </svg>
                          {itemComments.length > 0 && <span>{itemComments.length}</span>}
                        </button>

                        <button
                          type="button"
                          aria-label="حفظ القصيدة"
                          onClick={() => toggleSave(item.id)}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 text-[14px] transition ${
                            isSaved ? "bg-cream-light text-olive" : "text-cream-light hover:bg-cream-light/15"
                          }`}
                        >
                          <svg className="h-5 w-5" fill={isSaved ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 4a2 2 0 012-2h8a2 2 0 012 2v17l-6-4-6 4V4z" />
                          </svg>
                        </button>

                        <button
                          type="button"
                          aria-label="إعجاب"
                          onClick={() => toggleLike(item.id)}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 text-[14px] transition ${
                            isLiked ? "bg-cream-light text-danger" : "text-cream-light hover:bg-cream-light/15"
                          }`}
                        >
                          <svg className="h-5 w-5" fill={isLiked ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.5s-7-4.4-9.2-8.6C1.1 8.6 3.3 5 6.8 5c2 0 3.7 1.1 5.2 2.8C13.5 6.1 15.2 5 17.2 5c3.5 0 5.7 3.6 4 6.9-2.2 4.2-9.2 8.6-9.2 8.6z" />
                          </svg>
                          <span>{formatCount((item.likes || 120) + (isLiked ? 1 : 0))}</span>
                        </button>
                      </div>
                    </div>

                    {commentOpenId === item.id && (
                      <div className="mt-3 rounded-2xl bg-olive-dark/45 p-3">
                        {itemComments.length > 0 && (
                          <ul className="mb-2 space-y-1 text-[14px] text-cream">
                            {itemComments.map((c, cIdx) => (
                              <li key={cIdx} className="rounded-xl bg-olive/60 px-3 py-1.5">
                                {c}
                              </li>
                            ))}
                          </ul>
                        )}
                        <form onSubmit={(e) => submitComment(item.id, e)} className="flex gap-2">
                          <input
                            type="text"
                            value={commentInputs[item.id] || ""}
                            onChange={(e) => setCommentInputs((prev) => ({ ...prev, [item.id]: e.target.value }))}
                            placeholder="اكتب تعليقك أو تأملك في الأبيات..."
                            className="w-full rounded-full bg-cream-light px-3.5 py-1.5 text-[14px] text-olive outline-none placeholder:text-sage"
                          />
                          <button
                            type="submit"
                            className="rounded-full bg-sage px-4 py-1.5 text-[13px] font-medium text-cream-light hover:bg-sage-hover"
                          >
                            إرسال
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* العصور والأغراض الشعرية (مطابقة لتصميم البروتوتايب بالخطوط السفلية) */}
      <section className="mx-auto mt-14 grid max-w-5xl gap-8 px-4 md:grid-cols-2">
        {/* عمود العصور الأدبية */}
        <div className="flex flex-col">
          <h2 className="mb-3 text-center font-poetry text-3xl text-olive">العصور الأدبية</h2>
          <div className="flex-1 rounded-[28px] bg-[#87866A]/85 px-8 py-7 shadow-md">
            <div className="grid grid-cols-2 gap-x-8 gap-y-5">
              {[
                { label: "العصر الجاهلي", targetId: "jahili" },
                { label: "العصر الأموي", targetId: "umayyad" },
                { label: "العصر الفاطمي", targetId: "mamluk" },
                { label: "العصر العثماني", targetId: "mamluk" },
                { label: "العصر الأندلسي", targetId: "andalusi" },
                { label: "العصر الأيوبي", targetId: "mamluk" },
                { label: "العصر العباسي", targetId: "abbasid" },
                { label: "العصر المملوكي", targetId: "mamluk" },
                { label: "صدر الإسلام", targetId: "islamic" },
                { label: "المخضرمون", targetId: "islamic" },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => openEra(item.targetId)}
                  className="border-b border-[#F8EFE7]/65 pb-2 text-center font-poetry text-[19px] text-[#F8EFE7] transition hover:border-[#F8EFE7] hover:text-white"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* عمود الأغراض الشعرية */}
        <div className="flex flex-col">
          <h2 className="mb-3 text-center font-poetry text-3xl text-olive">الأغراض الشعرية</h2>
          <div className="flex-1 rounded-[28px] bg-[#87866A]/85 px-8 py-7 shadow-md">
            <div className="grid grid-cols-2 gap-x-8 gap-y-5">
              {[
                { label: "الفخر والحماسة", targetId: "fakhr" },
                { label: "المدح", targetId: "madh" },
                { label: "الرثاء", targetId: "ritha" },
                { label: "الهجاء", targetId: "hija" },
                { label: "الغزل", targetId: "ghazal" },
                { label: "الحكمة والزهد", targetId: "hikma" },
                { label: "الوصف", targetId: "wasf" },
                { label: "العتاب", targetId: "ghazal" },
                { label: "الاعتذار", targetId: "madh" },
                { label: "الحنين", targetId: "ghazal" },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => openGenre(item.targetId)}
                  className="border-b border-[#F8EFE7]/65 pb-2 text-center font-poetry text-[19px] text-[#F8EFE7] transition hover:border-[#F8EFE7] hover:text-white"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function QuickTag({ label }) {
  const { setQuery, runSearch } = useApp()
  return (
    <button
      type="button"
      className="min-h-[40px] rounded-full border border-olive px-4 text-olive"
      onClick={() => {
        setQuery(label)
        runSearch(label)
      }}
    >
      {label}
    </button>
  )
}

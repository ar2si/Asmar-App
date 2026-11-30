import { useEffect, useState } from "react"
import {
  eraById,
  eras,
  genreById,
  genres,
  poetById,
  poemsByGenre,
  poetsByEra,
  poemsByPoet,
} from "../data/content"
import { useApp } from "../context/AppContext"
import { Chip, PoetMark } from "../components/ui"

const reportedEmptyAttempts = new Set()

const QUICK_SEARCH_SUGGESTIONS = [
  { label: "المتنبي", query: "المتنبي" },
  { label: "غزل", query: "غزل" },
  { label: "رثاء", query: "رثاء" },
]


export function EraView() {
  const { view, openEra, openPoet, openPoem } = useApp()
  const era = eraById(view.id) || eraById("andalusi")
  const people = poetsByEra(era.id)

  return (
    <div
      data-testid="era"
      className="mx-auto max-w-6xl px-4 py-10 md:px-6"
    >
      {/* عنوان الصفحة */}
      <header className="mb-8 text-right">
        <p className="text-base font-medium text-sage-dark">
          مسار العصور
        </p>

        <h1 className="mt-2 font-poetry text-4xl leading-relaxed text-olive md:text-5xl">
          {era.name}
        </h1>

        <p className="mt-2 max-w-2xl text-base leading-8 text-olive-dark">
          {era.blurb}
        </p>
      </header>

      {/* قائمة العصور */}
      <nav
        aria-label="العصور الأدبية"
        className="mb-10 flex flex-wrap justify-start gap-3"
      >
        {eras.map((item) => (
          <Chip
            key={item.id}
            active={item.id === era.id}
            onClick={() => openEra(item.id)}
          >
            {item.name}
          </Chip>
        ))}
      </nav>

      {/* بطاقات الشعراء */}
      <ul className="grid grid-cols-1 gap-5">
        {people.map((poet, index) => {
          const sample = poemsByPoet(poet.id)[0]

          return (
            <li
              key={poet.id}
              className="rounded-[28px] border border-cream-dark bg-cream-light p-6 shadow-sm transition duration-200 hover:shadow-md md:p-7"
            >
              {/* بيانات الشاعر */}
              <button
                type="button"
                onClick={() => openPoet(poet.id)}
                className="flex w-full flex-wrap items-center gap-4 text-right"
              >
                <PoetMark name={poet.name} tone={index} />

                <span className="min-w-0 flex-1 text-right">
                  <span className="block font-poetry text-2xl leading-relaxed text-olive-dark md:text-3xl">
                    {poet.name}
                  </span>

                  <span className="mt-1 block text-sm leading-7 text-sage-dark md:text-base">
                    {poet.title}
                    {poet.years ? ` · ${poet.years}` : ""}
                  </span>
                </span>
              </button>

              {/* نبذة الشاعر */}
              <p className="mt-5 text-base leading-9 text-olive-dark md:text-lg">
                {poet.bio}
              </p>

              {/* القصيدة */}
              {sample && (
                <div className="mt-5 border-t border-cream-dark pt-4">
                  <p className="mb-2 text-sm text-sage-dark">
                    من قصائده
                  </p>

                  <button
                    type="button"
                    className="w-full text-right font-poetry text-xl leading-relaxed text-olive hover:underline md:text-2xl"
                    onClick={() => openPoem(sample.id)}
                  >
                    {sample.title}
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {/* حالة عدم وجود شعراء */}
      {people.length === 0 && (
        <div className="rounded-[28px] border border-cream-dark bg-cream-light px-6 py-12 text-center shadow-sm">
          <p className="font-poetry text-2xl text-olive">
            لا يوجد شعراء مضافون لهذا العصر حاليًا
          </p>

          <p className="mt-3 text-base leading-8 text-sage-dark">
            ستتم إضافة الشعراء والقصائد لهذا العصر قريبًا.
          </p>
        </div>
      )}
    </div>
  )
}



export function GenreView() {
  const { view, openGenre, openPoem, openPoet } = useApp()
  const genre = genreById(view.id) || genreById("madh")
  const list = poemsByGenre(genre.id)

  return (
    <div
      data-testid="genre"
      className="mx-auto max-w-6xl px-4 py-10 md:px-6"
    >
      {/* عنوان الصفحة */}
      <header className="mb-8 text-right">
        <p className="text-base font-medium text-sage-dark">
          مسار الأغراض الشعرية
        </p>

        <h1 className="mt-2 font-poetry text-4xl leading-relaxed text-olive md:text-5xl">
          {genre.label}
        </h1>

        <p className="mt-2 text-base leading-8 text-olive-dark">
          {genre.hint}
        </p>
      </header>

      {/* أزرار الأغراض */}
      <nav
        aria-label="الأغراض الشعرية"
        className="mb-10 flex flex-wrap justify-start gap-3"
      >
        {genres.map((item) => (
          <Chip
            key={item.id}
            active={item.id === genre.id}
            onClick={() => openGenre(item.id)}
          >
            {item.name}
          </Chip>
        ))}
      </nav>

      {/* بطاقات القصائد */}
      <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {list.map((poem) => {
          const poet = poetById(poem.poetId)

          return (
            <li
              key={poem.id}
              className="flex min-h-[190px] flex-col justify-between rounded-[28px] border border-cream-dark bg-cream-light p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md"
            >
              <button
                type="button"
                className="w-full text-right"
                onClick={() => openPoem(poem.id)}
              >
                <span className="block font-poetry text-2xl leading-relaxed text-olive-dark">
                  {poem.title}
                </span>

                <span className="mt-3 block font-poetry text-lg leading-loose text-sage-dark">
                  {poem.bayts?.[0]?.sadr || " "}
                </span>
              </button>

              {poet && (
                <div className="mt-5 flex items-center justify-between border-t border-cream-dark pt-4">
                  <span className="text-sm text-sage-dark">
                    الشاعر
                  </span>

                  <button
                    type="button"
                    className="font-medium text-olive hover:underline"
                    onClick={() => openPoet(poet.id)}
                  >
                    {poet.name}
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {/* حالة عدم وجود قصائد */}
      {list.length === 0 && (
        <div className="rounded-3xl border border-cream-dark bg-cream-light px-6 py-12 text-center">
          <p className="font-poetry text-2xl text-olive">
            لا توجد قصائد لهذا الغرض حاليًا
          </p>
          <p className="mt-3 text-base text-sage-dark">
            اختاري غرضًا شعريًا آخر لاستكشاف القصائد.
          </p>
        </div>
      )}
    </div>
  )
}

export function SearchResults() {
  const {
    view,
    openPoem,
    openPoet,
    go,
    setQuery,
    runSearch,
    submitSearch,
    openEra,
    openGenre,
    reportError,
  } = useApp()

  const [localSearch, setLocalSearch] = useState(view.query || "")
  const hits = view.hits || { poems: [], poets: [] }
  const isEmpty = view.name === "empty" || (hits.poems.length === 0 && hits.poets.length === 0)

  useEffect(() => {
    setLocalSearch(view.query || "")
  }, [view.query])

  useEffect(() => {
    if (!isEmpty) return
    const q = (view.query || "").trim()
    const attempt = view.attempt ?? `empty:${q}`
    if (reportedEmptyAttempts.has(attempt)) return
    reportedEmptyAttempts.add(attempt)
    reportError({
      type: "empty_search",
      field: "search",
      detail: q ? `بحث بلا نتائج عن «${q}»` : "محاولة بحث فارغة",
    })
  }, [isEmpty, view.attempt, view.query, reportError])

  const executeSearch = (term) => {
    const clean = term.trim()
    setLocalSearch(clean)
    setQuery(clean)
    if (typeof runSearch === "function") {
      runSearch(clean)
    } else if (typeof submitSearch === "function") {
      submitSearch(clean)
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    executeSearch(localSearch)
  }

  const searchBar = (
    <form onSubmit={handleSearchSubmit} role="search" aria-label="البحث في أسمار" className="mb-7 flex gap-2">
      <label htmlFor="results-search-input" className="sr-only">
        ابحث عن قصيدة أو شاعر أو غرض
      </label>
      <input
        id="results-search-input"
        type="search"
        data-dwell="search"
        value={localSearch}
        onChange={(e) => setLocalSearch(e.target.value)}
        placeholder="ابحث عن قصيدة، شاعر، أو غرض شعري..."
        className="h-12 flex-1 rounded-2xl border border-cream-dark bg-cream-light px-4 text-[15px] text-olive outline-none focus:border-olive"
      />
      <button
        type="submit"
        className="h-12 shrink-0 rounded-2xl bg-olive px-6 text-[15px] font-medium text-cream-light transition hover:bg-olive-hover"
      >
        بحث
      </button>
    </form>
  )

  if (isEmpty) {
    return (
      <section
        role="status"
        aria-live="polite"
        aria-atomic="true"
        aria-label="بحث فارغ أو بلا نتائج"
        className="mx-auto max-w-5xl px-4 py-10"
      >
        {searchBar}

        <h1 className="font-poetry text-4xl text-olive md:text-5xl">لم نجد ما تبحث عنه</h1>
        <p className="mt-3 max-w-2xl text-[16px] leading-8">
          {view.query?.trim()
            ? `لا نتائج مطابقة لـ «${view.query.trim()}». جرّب كلمة أخرى أو استعرض العصور والأغراض.`
            : "بحث فارغ أو بلا نتائج. اكتب اسماً أو بيتاً أو غرضاً، أو تصفّح العصور والأغراض."}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="اقتراحات بحث سريعة">
          <span className="text-[14px] text-sage-dark">اقتراحات:</span>
          {QUICK_SEARCH_SUGGESTIONS.map((item) => (
            <button
              key={item.query}
              type="button"
              onClick={() => executeSearch(item.query)}
              className="min-h-[34px] rounded-full border border-cream-dark bg-cream-light px-3 text-[13px] text-olive transition hover:bg-olive-light"
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            className="min-h-[40px] rounded-full bg-olive px-4 text-cream-light"
            onClick={() => {
              setLocalSearch("")
              setQuery("")
              go("landing")
            }}
          >
            مسح البحث
          </button>
          <button
            type="button"
            className="min-h-[40px] rounded-full border border-olive px-4 text-olive"
            onClick={() => openEra("andalusi")}
          >
            تصفح العصور
          </button>
          <button
            type="button"
            className="min-h-[40px] rounded-full border border-olive px-4 text-olive"
            onClick={() => openGenre("madh")}
          >
            تصفح الأغراض
          </button>
        </div>
      </section>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {searchBar}

      <h1 className="font-poetry text-4xl">نتائج «{view.query}»</h1>
      <p className="mt-1 text-[15px] text-sage-dark">
        {hits.poems.length} قصيدة · {hits.poets.length} شاعر
      </p>
      {hits.poets.length > 0 && (
        <section className="mt-6">
          <h2 className="font-poetry text-2xl">الشعراء</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {hits.poets.map((poet) => (
              <button key={poet.id} type="button" className="min-h-[40px] rounded-full bg-olive px-4 text-cream-light" onClick={() => openPoet(poet.id)}>
                {poet.name}
              </button>
            ))}
          </div>
        </section>
      )}
      <ul className="mt-6 space-y-3">
        {hits.poems.map((poem) => (
          <li key={poem.id}>
            <button type="button" onClick={() => openPoem(poem.id)} className="w-full rounded-3xl border border-cream-dark bg-cream-light px-4 py-4 text-start">
              <span className="block font-poetry text-2xl">{poem.title}</span>
              <span className="text-[15px] text-sage-dark">{poem.bayts[0].sadr}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
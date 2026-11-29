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
    <div data-testid="era" className="mx-auto max-w-5xl px-4 py-8">
      <p className="text-[15px] text-sage-dark">مسار العصور</p>
      <h1 className="font-poetry text-4xl text-olive md:text-5xl">{era.name}</h1>
      <p className="mt-2 max-w-2xl text-[16px]">{era.blurb}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {eras.map((item) => (
          <Chip key={item.id} active={item.id === era.id} onClick={() => openEra(item.id)}>
            {item.name}
          </Chip>
        ))}
      </div>
      <ul className="mt-8 space-y-4">
        {people.map((poet, index) => {
          const sample = poemsByPoet(poet.id)[0]
          return (
            <li key={poet.id} className="rounded-3xl border border-cream-dark bg-cream-light p-4">
              <div className="flex flex-wrap items-center gap-4">
                <button type="button" onClick={() => openPoet(poet.id)} className="inline-flex items-center gap-3">
                  <PoetMark name={poet.name} tone={index} />
                  <span className="text-start">
                    <span className="block font-poetry text-2xl">{poet.name}</span>
                    <span className="block text-[15px] text-sage-dark">{poet.title} · {poet.years}</span>
                  </span>
                </button>
              </div>
              <p className="mt-3 text-[16px] leading-8">{poet.bio}</p>
              {sample && (
                <button type="button" className="mt-3 text-start font-poetry text-xl text-olive" onClick={() => openPoem(sample.id)}>
                  {sample.title}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function GenreView() {
  const { view, openGenre, openPoem, openPoet } = useApp()
  const genre = genreById(view.id) || genreById("madh")
  const list = poemsByGenre(genre.id)

  return (
    <div data-testid="genre" className="mx-auto max-w-5xl px-4 py-8">
      <p className="text-[15px] text-sage-dark">مسار الأغراض</p>
      <h1 className="font-poetry text-4xl text-olive md:text-5xl">{genre.label}</h1>
      <p className="mt-2 text-[16px]">{genre.hint}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {genres.map((item) => (
          <Chip key={item.id} active={item.id === genre.id} onClick={() => openGenre(item.id)}>
            {item.name}
          </Chip>
        ))}
      </div>
      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        {list.map((poem) => {
          const poet = poetById(poem.poetId)
          return (
            <li key={poem.id} className="rounded-3xl border border-cream-dark bg-cream-light p-5">
              <button type="button" className="text-start" onClick={() => openPoem(poem.id)}>
                <span className="block font-poetry text-2xl leading-relaxed">{poem.title}</span>
                <span className="mt-2 block font-poetry text-lg text-sage-dark">{poem.bayts[0].sadr}</span>
              </button>
              <button type="button" className="mt-3 text-[15px] text-olive underline-offset-4 hover:underline" onClick={() => openPoet(poet.id)}>
                {poet.name}
              </button>
            </li>
          )
        })}
      </ul>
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
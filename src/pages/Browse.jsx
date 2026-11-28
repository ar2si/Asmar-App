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
  const { view, openPoem, openPoet } = useApp()
  const hits = view.hits || { poems: [], poets: [] }
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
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

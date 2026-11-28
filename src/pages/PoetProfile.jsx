import { eraById, poemsByPoet, poetById } from "../data/content"
import { useApp } from "../context/AppContext"
import { PoetMark } from "../components/ui"

export default function PoetProfile() {
  const { view, openPoem, likesOf, toggleLike, formatCount } = useApp()
  const poet = poetById(view.id) || poetById("mutanabbi")
  const era = eraById(poet.eraId)
  const works = poemsByPoet(poet.id)

  return (
    <div data-testid="poet" className="mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[300px_1fr]">
      <aside className="h-fit rounded-[28px] bg-olive p-6 text-cream-light">
        <PoetMark name={poet.name} size={104} />
        <h1 className="mt-4 font-poetry text-4xl">{poet.name}</h1>
        <p className="text-[15px] text-olive-light">{poet.title}</p>
        <p className="mt-3 text-[16px] leading-8">{poet.bio}</p>
        <dl className="mt-4 space-y-1 text-[15px]">
          <div className="flex justify-between gap-3"><dt>العصر</dt><dd>{era.name}</dd></div>
          <div className="flex justify-between gap-3"><dt>الزمن</dt><dd>{poet.years}</dd></div>
          <div className="flex justify-between gap-3"><dt>المتابعون</dt><dd>{formatCount(poet.followers)}</dd></div>
        </dl>
      </aside>
      <section>
        <h2 className="font-poetry text-3xl">قصائد {poet.name}</h2>
        <ul className="mt-4 space-y-4">
          {works.map((poem) => (
            <li key={poem.id} className="rounded-3xl border border-cream-dark bg-cream-light p-5">
              <button type="button" className="text-start" onClick={() => openPoem(poem.id)}>
                <span className="block font-poetry text-2xl">{poem.title}</span>
                <span className="mt-2 block font-poetry text-lg leading-loose text-olive-dark">
                  {poem.bayts[0].sadr}
                  <span className="mx-2 text-sage">✦</span>
                  {poem.bayts[0].ajuz}
                </span>
              </button>
              <button type="button" className="mt-3 min-h-[40px] text-[15px]" onClick={() => toggleLike(poem.id)} aria-pressed={likesOf(poem) > poem.likes}>
                ❤ {formatCount(likesOf(poem))}
              </button>
            </li>
          ))}
          {works.length === 0 && <li className="text-[16px]">لا قصائد محفوظة لهذا الشاعر في المكتبة الحالية.</li>}
        </ul>
      </section>
    </div>
  )
}

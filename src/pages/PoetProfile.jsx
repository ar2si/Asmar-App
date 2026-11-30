import { eraById, poemsByPoet, poetById } from "../data/content"
import { useApp } from "../context/AppContext"
import { PoetMark } from "../components/ui"

export default function PoetProfile() {
  const { view, openPoem, likesOf, toggleLike, formatCount } = useApp()

  // الحصول على بيانات الشاعر
  const poet = poetById(view?.id) || poetById("mutanabbi")

  // معالجة حالة عدم وجود الشاعر
  if (!poet) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="font-poetry text-3xl text-olive">
          لم يتم العثور على الشاعر
        </h2>
        <p className="mt-3 text-olive-dark">
          عذرًا، لا توجد معلومات متاحة عن هذا الشاعر حاليًا.
        </p>
      </div>
    )
  }

  const era = eraById(poet.eraId)
  const works = poemsByPoet(poet.id)

  return (
    <main
      data-testid="poet"
      className="mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[300px_1fr]"
    >
      {/* بطاقة معلومات الشاعر */}
      <aside className="h-fit rounded-[28px] bg-olive p-6 text-cream-light shadow-lg">
        <div className="flex flex-col items-center text-center">
          <PoetMark name={poet.name} size={104} />

          <h1 className="mt-4 font-poetry text-4xl">
            {poet.name}
          </h1>

          <p className="mt-2 text-[15px] text-olive-light">
            {poet.title}
          </p>
        </div>

        <div className="my-5 h-px bg-cream-light/20" />

        <h2 className="font-poetry text-xl">
          نبذة عن الشاعر
        </h2>

        <p className="mt-3 text-[16px] leading-8">
          {poet.bio || "لا تتوفر نبذة عن الشاعر حاليًا."}
        </p>

        {/* المعلومات الشخصية */}
        <dl className="mt-5 space-y-3 text-[15px]">
          <div className="flex justify-between gap-3">
            <dt>العصر الأدبي</dt>
            <dd className="text-end">
              {era?.name || "غير محدد"}
            </dd>
          </div>

          <div className="flex justify-between gap-3">
            <dt>الفترة الزمنية</dt>
            <dd>{poet.years || "غير محدد"}</dd>
          </div>

          <div className="flex justify-between gap-3">
            <dt>المتابعون</dt>
            <dd>{formatCount(poet.followers || 0)}</dd>
          </div>

          <div className="flex justify-between gap-3">
            <dt>عدد القصائد</dt>
            <dd>{formatCount(works.length)}</dd>
          </div>
        </dl>
      </aside>

      {/* قسم قصائد الشاعر */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-poetry text-3xl text-olive">
              قصائد {poet.name}
            </h2>

            <p className="mt-2 text-sm text-olive-dark">
              اكتشف أجمل القصائد والأبيات الشعرية لهذا الشاعر.
            </p>
          </div>

          <span className="rounded-full bg-cream-dark px-4 py-2 text-sm text-olive">
            {formatCount(works.length)} قصيدة
          </span>
        </div>

        {/* عرض القصائد */}
        {works.length > 0 ? (
          <ul className="mt-5 space-y-4">
            {works.map((poem) => {
              const firstBayt = poem.bayts?.[0]
              const currentLikes = likesOf(poem)

              return (
                <li
                  key={poem.id}
                  className="rounded-3xl border border-cream-dark bg-cream-light p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  {/* عنوان القصيدة */}
                  <button
                    type="button"
                    className="w-full text-start"
                    onClick={() => openPoem(poem.id)}
                    aria-label={`قراءة قصيدة ${poem.title}`}
                  >
                    <span className="block font-poetry text-2xl text-olive">
                      {poem.title}
                    </span>

                    {firstBayt ? (
                      <span className="mt-3 block font-poetry text-lg leading-loose text-olive-dark">
                        {firstBayt.sadr}

                        <span className="mx-2 text-sage">
                          ✦
                        </span>

                        {firstBayt.ajuz}
                      </span>
                    ) : (
                      <span className="mt-3 block text-sm text-olive-dark">
                        لا تتوفر أبيات لهذه القصيدة.
                      </span>
                    )}
                  </button>

                  {/* زر الإعجاب */}
                  <div className="mt-4 flex items-center justify-between border-t border-cream-dark pt-3">
                    <button
                      type="button"
                      onClick={() => toggleLike(poem.id)}
                      aria-pressed={currentLikes > (poem.likes || 0)}
                      aria-label={`الإعجاب بقصيدة ${poem.title}`}
                      className="flex min-h-[40px] items-center gap-2 rounded-full px-3 text-[15px] text-olive transition hover:bg-cream-dark"
                    >
                      <span aria-hidden="true">❤</span>
                      <span>{formatCount(currentLikes)}</span>
                    </button>

                    <span className="text-sm text-olive-dark">
                      قصيدة شعرية
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          /* حالة عدم وجود قصائد */
          <div className="mt-6 rounded-3xl border border-dashed border-cream-dark bg-cream-light p-10 text-center">
            <span className="text-4xl" aria-hidden="true">
              📜
            </span>

            <h3 className="mt-4 font-poetry text-2xl text-olive">
              لا توجد قصائد حاليًا
            </h3>

            <p className="mt-2 text-[15px] leading-7 text-olive-dark">
              لم تتم إضافة قصائد لهذا الشاعر في المكتبة حتى الآن.
            </p>
          </div>
        )}
      </section>
    </main>
  )
}
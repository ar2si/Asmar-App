import { useState } from "react"
import datasetPoems from "../data/poems-dataset.json"
import { eraById, genreById, poemById, poetById } from "../data/content"
import { useApp } from "../context/AppContext"
import { PoetMark } from "../components/ui"

const WORD_GLOSSARY = {
  أَرَقٌ: "سهرٌ وطول امتناع عن النوم من الوجد أو الهم.",
  أَرَقٍ: "سهرٌ متواصل لا يهدأ معه الجفن.",
  يَأْرَقُ: "يسهر ولا ينام.",
  وَجًى: "حرقةٌ وألمٌ في القلب من شدة الحزن أو الهوى.",
  عَبْرَةٌ: "دمعةٌ حارة تفيض من العين.",
  تَتَرَقْرَقُ: "تتحرك وتترقرق في العين قبل أن تسيل.",
  الصِّبَابَةُ: "رقة الشوق وحرارته.",
  مُسَهَّدَةٌ: "ممنوعة من النوم، ساهرة.",
  يَخْفِقُ: "يضطرب ويتحرك بشدة من الشوق أو الخوف.",
  فُؤَادٌ: "قلبٌ يمتلئ بالإحساس والشوق.",
  شَيِّقٌ: "مشتاقٌ متطلع إلى اللقاء أو السكن.",
  غَضًى: "شجر من شجر البادية يشتد جمره ويدوم اشتعاله.",
  تَنْطَفِئُ: "تخمد وتزول نارها.",
  عَذَلْتُ: "لمتُ وعاتبتُ.",
  نَأْبَى: "نمتنع ونرفض الذل أو الهوان.",
  البَيْنُ: "الفراق والبعد.",
  تَنْعِقُ: "تصيح وتنادي (يُكنى بها عن الفراق والشؤم عند العرب).",
}

const RECITERS = [
  {
    id: "abu-zubair",
    name: "أبو الزبير",
    role: "إلقاء شعري فصيح على يوتيوب",
  },
  {
    id: "falah-masbahi",
    name: "فلاح المسبحي",
    role: "إنشاد وإلقاء عربي على يوتيوب",
  },
  {
    id: "al-shathri",
    name: "صوت المجلس",
    role: "إلقاء أدبي متأمل على يوتيوب",
  },
]

function normalizeArabic(str) {
  return String(str || "")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[إأآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim()
}

function buildYoutubeEmbedUrl(poem, searchQuery) {
  if (poem?.youtubeId) {
    return `https://www.youtube.com/embed/${poem.youtubeId}`
  }
  if (poem?.youtubeUrl) {
    const match = poem.youtubeUrl.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/)
    if (match?.[1]) {
      return `https://www.youtube.com/embed/${match[1]}`
    }
  }
  return `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(searchQuery)}`
}

function buildYoutubeWatchUrl(poem, searchQuery) {
  if (poem?.youtubeUrl) return poem.youtubeUrl
  if (poem?.youtubeId) return `https://www.youtube.com/watch?v=${poem.youtubeId}`
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`
}

function cleanWord(token) {
  return token.replace(/[.,،؛:!?؟«»"()[\]ـ]/g, "").trim()
}

export default function PoemDetail() {
  const { view, openPoet, setModal, likesOf, toggleLike, formatCount, go } = useApp()
  const poem = poemById(view.id)

  const [selectedBayt, setSelectedBayt] = useState(null)
  const [selectedWord, setSelectedWord] = useState(null)
  const [followed, setFollowed] = useState(false)
  const [saved, setSaved] = useState(false)
  const [reciterIndex, setReciterIndex] = useState(0)
  const [playerOpen, setPlayerOpen] = useState(false)
  const [commentOpen, setCommentOpen] = useState(false)
  const [commentText, setCommentText] = useState("")
  const [comments, setComments] = useState([])

  if (!poem) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-poetry text-3xl">هذه القصيدة غير موجودة في المجلس.</p>
        <button type="button" className="mt-4 min-h-[40px] underline" onClick={() => go("landing")}>
          العودة للصفحة الرئيسية
        </button>
      </div>
    )
  }

  const poet = poetById(poem.poetId)
  const era = eraById(poem.eraId)
  const genre = genreById(poem.genreId)

  const normTitle = normalizeArabic(poem.title)
  const normPoet = normalizeArabic(poet?.name)

  const matchedDatasetPoem = Array.isArray(datasetPoems)
    ? datasetPoems.find((item) => {
        const itemTitle = normalizeArabic(item.title)
        const itemPoet = normalizeArabic(item.poet_name)
        const titleMatch =
          (normTitle && itemTitle && itemTitle === normTitle) ||
          (normTitle &&
            itemTitle &&
            normTitle.length >= 4 &&
            itemTitle.length >= 4 &&
            (itemTitle.includes(normTitle) || normTitle.includes(itemTitle)))
        if (!titleMatch) return false
        if (normPoet && itemPoet) {
          return (
            itemPoet.includes(normPoet) ||
            normPoet.includes(itemPoet) ||
            itemPoet.split(" ")[0] === normPoet.split(" ")[0]
          )
        }
        return true
      })
    : null

  const localBayts = Array.isArray(poem.bayts) ? poem.bayts : []
  const dsBayts =
    matchedDatasetPoem && Array.isArray(matchedDatasetPoem.bayts)
      ? matchedDatasetPoem.bayts
      : []

  const bayts = dsBayts.length > localBayts.length ? dsBayts : localBayts

  const activeReciter = RECITERS[reciterIndex] || RECITERS[0]
  const searchQuery = `${poem.title} ${poet?.name || ""} ${activeReciter.name} إلقاء شعري`
  const embedUrl = buildYoutubeEmbedUrl(poem, searchQuery)
  const watchUrl = buildYoutubeWatchUrl(poem, searchQuery)

  const occasionText =
    poem.occasion ||
    (matchedDatasetPoem?.tags?.length
      ? `تصنيف القصيدة: ${matchedDatasetPoem.tags.join(" · ")} — للشاعر ${poet?.name || ""} في ${era?.name || matchedDatasetPoem.poet_era || "العصر الأدبي"}.`
      : `نُظمت هذه القصيدة في غرض «${genre?.name || "الشعر العربي"}» خلال «${era?.name || "عصور الأدب"}»، معبرةً عن تجربة الشاعر «${poet?.name || ""}» ومعانيه.`)

  const handleWordClick = (event, rawToken) => {
    event.stopPropagation()
    const plain = cleanWord(rawToken)
    if (!plain) return
    const stripped = plain.replace(/[\u064B-\u065F\u0670]/g, "")
    const meaning =
      WORD_GLOSSARY[plain] ||
      WORD_GLOSSARY[stripped] ||
      `لفظة فصيحة («${plain}») في سياق البيت.`
    setSelectedWord({ word: plain, meaning })
    setSelectedBayt(null)
  }

  const handleBaytClick = (bayt, index) => {
    setSelectedBayt({
      number: index + 1,
      sadr: bayt.sadr,
      ajuz: bayt.ajuz,
      explanation:
        bayt.explanation ||
        poem.rhetoric?.summary ||
        `شرح هذا البيت من قصيدة «${poem.title}» للشاعر «${poet?.name || ""}».`,
      mood: bayt.mood || poem.rhetoric?.mood || "شعر فصيح",
    })
    setSelectedWord(null)
  }

  const renderClickableHemistich = (text) => {
    const words = String(text || "").split(/\s+/).filter(Boolean)
    return words.map((w, i) => (
      <span key={`${w}-${i}`}>
        <button
          type="button"
          onClick={(e) => handleWordClick(e, w)}
          className="rounded px-0.5 transition hover:bg-olive/10 hover:underline decoration-olive/50 underline-offset-4"
          title="اضغط لمعرفة معنى الكلمة"
        >
          {w}
        </button>
        {i < words.length - 1 ? " " : ""}
      </span>
    ))
  }

  const addComment = (e) => {
    e.preventDefault()
    const trimmed = commentText.trim()
    if (!trimmed) return
    setComments((prev) => [...prev, trimmed])
    setCommentText("")
  }

  return (
    <div data-testid="poem" className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[310px_1fr]">
      <aside className="h-fit space-y-4">
        <div className="flex flex-col items-center rounded-[28px] bg-olive p-5 text-center text-cream-light shadow-sm">
          <button type="button" className="flex flex-col items-center gap-2" onClick={() => openPoet(poet.id)}>
            <PoetMark name={poet.name} size={74} />
            <span className="font-poetry text-2xl leading-tight">{poet.name}</span>
            <span dir="ltr" className="text-[12px] text-cream/75">
              @poet_{poet.id}
            </span>
            {poet.title && <span className="text-[13px] text-olive-light">{poet.title}</span>}
          </button>

          <button
            type="button"
            onClick={() => setFollowed((f) => !f)}
            className={`mt-3 w-full rounded-xl py-1.5 text-[13px] font-medium transition ${
              followed
                ? "bg-cream-light text-olive"
                : "bg-olive-dark/80 text-cream-light hover:bg-olive-dark"
            }`}
          >
            {followed ? "متابَع ✓" : "متابعة"}
          </button>

          <div className="mt-3 grid w-full grid-cols-3 divide-x divide-x-reverse divide-olive/20 rounded-xl bg-cream-light px-1.5 py-1.5 text-olive">
            <div>
              <span className="block text-[12px] font-bold">322</span>
              <span className="block text-[10px] text-sage-dark">قصيدة</span>
            </div>
            <div>
              <span className="block text-[12px] font-bold">64,870</span>
              <span className="block text-[10px] text-sage-dark">متابع</span>
            </div>
            <button
              type="button"
              onClick={() => openPoet(poet.id)}
              className="flex flex-col items-center justify-center hover:text-olive-dark"
            >
              <span className="block text-[11px] font-bold">نبذة</span>
              <span className="block text-[10px] text-sage-dark">الشاعر</span>
            </button>
          </div>

          {poet.bio && <p className="mt-3.5 text-[14px] leading-6 text-cream/90">{poet.bio}</p>}

          <div className="mt-4 flex w-full flex-wrap gap-2">
            <button
              type="button"
              className="min-h-[40px] flex-1 rounded-full bg-cream-light px-4 text-[14px] font-medium text-olive transition hover:bg-cream-hover"
              onClick={() => toggleLike(poem.id)}
            >
              إعجاب · {formatCount(likesOf(poem))}
            </button>
            <button
              type="button"
              data-primary="true"
              className="min-h-[40px] flex-1 rounded-full border border-cream-light px-4 text-[14px] transition hover:bg-cream-light/15"
              onClick={() => setModal({ type: "rhetoric", id: poem.id })}
            >
              التذوق البلاغي
            </button>
          </div>
        </div>

        <div className="rounded-[28px] bg-[#87866A]/85 p-4 text-cream-light shadow-sm">
          <div className="mb-2 flex items-center justify-between text-[12px] text-cream/85">
            <span>الاستماع (يوتيوب)</span>
            <span>اسحب يمين ويسار للقراء</span>
          </div>

          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {RECITERS.map((rec, idx) => {
              const isActive = idx === reciterIndex
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setReciterIndex(idx)}
                  className={`shrink-0 rounded-full px-3 py-1 text-[13px] transition ${
                    isActive
                      ? "bg-cream-light font-medium text-olive"
                      : "bg-[#4F4F35]/80 text-cream-light hover:bg-[#4F4F35]"
                  }`}
                >
                  {rec.name}
                </button>
              )
            })}
          </div>

          <div className="rounded-2xl bg-[#4F4F35] p-3.5 text-cream-light">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-poetry text-lg leading-tight">{activeReciter.name}</p>
                <p className="text-[12px] text-cream/80">{activeReciter.role}</p>
              </div>
              <button
                type="button"
                onClick={() => setPlayerOpen((p) => !p)}
                className="rounded-full bg-cream-light px-3 py-1.5 text-[12px] font-medium text-olive transition hover:bg-cream-hover"
              >
                {playerOpen ? "إخفاء المشغّل" : "استماع هنا"}
              </button>
            </div>

            {playerOpen && (
              <div className="mt-3 overflow-hidden rounded-xl border border-cream-light/20 bg-black">
                <iframe
                  title={`إلقاء ${poem.title} - ${activeReciter.name}`}
                  src={embedUrl}
                  className="aspect-video w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}

            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-olive-dark/70 px-3 py-1.5 text-[12px] text-cream-light transition hover:bg-olive-dark"
            >
              <span>فتح مقطع الإلقاء في يوتيوب</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        <div className="rounded-[28px] bg-[#87866A]/85 p-5 text-cream-light shadow-sm">
          <h2 className="font-poetry text-2xl">المساعد الذكي</h2>

          {selectedWord ? (
            <div className="mt-2.5 rounded-2xl bg-[#4F4F35] p-3.5 text-start">
              <p className="font-poetry text-xl">معنى «{selectedWord.word}»</p>
              <p className="mt-1 text-[14px] leading-7 text-cream/95">{selectedWord.meaning}</p>
            </div>
          ) : selectedBayt ? (
            <div className="mt-2.5 rounded-2xl bg-[#4F4F35] p-3.5 text-start">
              <div className="mb-1.5 flex items-center justify-between text-[12px] text-cream/80">
                <span>شرح البيت #{selectedBayt.number}</span>
                <span>الجو: {selectedBayt.mood}</span>
              </div>
              <p className="text-[14px] leading-7 text-cream/95">{selectedBayt.explanation}</p>
            </div>
          ) : (
            <p className="mt-2 rounded-2xl bg-[#4F4F35]/60 px-3.5 py-4 text-center text-[14px] leading-6 text-cream/90">
              انقر على مطلع البيت ليظهر شرحه هنا
            </p>
          )}
        </div>

        <div className="rounded-[28px] bg-[#87866A]/85 p-5 text-cream-light shadow-sm">
          <h2 className="font-poetry text-2xl">مناسبة القصيدة</h2>
          <p className="mt-2 rounded-2xl bg-[#4F4F35]/60 px-3.5 py-3.5 text-[14px] leading-7 text-cream/95">
            {occasionText}
          </p>
        </div>
      </aside>

      <article className="h-fit rounded-[28px] border border-cream-dark bg-cream-light p-5 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[15px] text-sage-dark">
            {era?.name || matchedDatasetPoem?.poet_era} · {genre?.name}
          </p>
          <span className="text-[13px] text-sage-dark">اضغط على البيت لشرحه أو على كلمة لمعناها</span>
        </div>

        <h1 className="mt-1 font-poetry text-4xl leading-snug text-olive md:text-5xl">{poem.title}</h1>

        <div className="mt-6 divide-y divide-cream-hover">
          {bayts.map((bayt, index) => {
            const isSelected = selectedBayt?.number === index + 1
            const sadrText = String(bayt?.sadr || "").trim()
            const ajuzText = String(bayt?.ajuz || "").trim()

            return (
              <div
                key={`${sadrText}-${index}`}
                role="button"
                tabIndex={0}
                onClick={() => handleBaytClick(bayt, index)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    handleBaytClick(bayt, index)
                  }
                }}
                className={`cursor-pointer rounded-2xl px-3 py-4 transition ${
                  isSelected ? "bg-olive/10 ring-1 ring-olive/30" : "hover:bg-cream/80"
                }`}
              >
                {ajuzText ? (
                  <div className="grid items-start gap-3 sm:grid-cols-[1fr_auto_1fr]">
                    <p className="font-poetry text-[22px] leading-loose md:text-2xl">
                      {renderClickableHemistich(sadrText)}
                    </p>
                    <span className="hidden text-sage sm:block" aria-hidden="true">
                      {index + 1}
                    </span>
                    <p className="font-poetry text-[22px] leading-loose sm:text-end md:text-2xl">
                      {renderClickableHemistich(ajuzText)}
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-sage">{index + 1}</span>
                    <p className="flex-1 text-center font-poetry text-[22px] leading-loose md:text-2xl">
                      {renderClickableHemistich(sadrText)}
                    </p>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-cream-hover pt-4">
          <span className="text-[14px] text-sage-dark">
            {selectedBayt
              ? `معروض شرح البيت رقم ${selectedBayt.number} في المساعد الذكي`
              : selectedWord
                ? `معروض معنى «${selectedWord.word}» في المساعد الذكي`
                : `عدد الأبيات: ${bayts.length}`}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCommentOpen((o) => !o)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-cream-dark px-4 text-[14px] text-olive transition hover:bg-cream-hover"
            >
              <span>تعليق</span>
              {comments.length > 0 && <span>({comments.length})</span>}
            </button>

            <button
              type="button"
              onClick={() => setSaved((s) => !s)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 text-[14px] transition ${
                saved
                  ? "border-olive bg-olive text-cream-light"
                  : "border-cream-dark text-olive hover:bg-cream-hover"
              }`}
            >
              <span>{saved ? "محفوظ ✓" : "حفظ"}</span>
            </button>
          </div>
        </div>

        {commentOpen && (
          <div className="mt-4 rounded-2xl border border-cream-dark bg-cream p-4">
            {comments.length > 0 && (
              <ul className="mb-3 space-y-1.5 text-[14px] text-olive">
                {comments.map((c, idx) => (
                  <li key={idx} className="rounded-xl bg-cream-light px-3.5 py-2">
                    {c}
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={addComment} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="اكتب تعليقك أو تأملك على القصيدة..."
                className="w-full rounded-full border border-cream-dark bg-cream-light px-4 py-2 text-[14px] text-olive outline-none placeholder:text-sage"
              />
              <button
                type="submit"
                className="rounded-full bg-olive px-5 py-2 text-[14px] font-medium text-cream-light hover:bg-olive-hover"
              >
                إرسال
              </button>
            </form>
          </div>
        )}
      </article>
    </div>
  )
}
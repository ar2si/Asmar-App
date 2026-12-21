import { useEffect, useRef, useState } from "react"
import { eraById, genreById, poemById, poetById } from "../data/content"
import { useApp } from "../context/AppContext"
import { PoetMark } from "../components/ui"
import { explainBaytWithAI, getAIQuotaStatus } from "../services/poetryAI"

let datasetCache = null
let datasetPromise = null

function loadDatasetPoems() {
  if (datasetCache) return Promise.resolve(datasetCache)
  if (!datasetPromise) {
    datasetPromise = Promise.all(
      ["poems-dataset-1.b64.txt", "poems-dataset-2.b64.txt"].map((name) =>
        fetch(`${import.meta.env.BASE_URL}${name}`).then((res) => {
          if (!res.ok) throw new Error("dataset unavailable")
          return res.text()
        }),
      ),
    )
      .then(async (parts) => {
        const binary = atob(parts.join("").trim())
        const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))
        return new Response(stream).json()
      })
      .then((data) => {
        datasetCache = Array.isArray(data) ? data : []
        return datasetCache
      })
      .catch(() => [])
  }
  return datasetPromise
}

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
    role: "إلقاء فصيح · يوتيوب",
  },
  {
    id: "falah-masbahi",
    name: "فلاح المسبحي",
    role: "إنشاد وإلقاء · يوتيوب",
  },
  {
    id: "al-shathri",
    name: "صوت المجلس",
    role: "إلقاء أدبي · يوتيوب",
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
  const { view, openPoet, setModal, likesOf, toggleLike, formatCount, go, goBack, canGoBack } = useApp()
  const poem = poemById(view.id)

  const explanationRequestRef = useRef(0)

  const [selectedBayt, setSelectedBayt] = useState(null)
  const [selectedWord, setSelectedWord] = useState(null)
  const [aiExplanation, setAiExplanation] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiNotice, setAiNotice] = useState("")
  const [quota, setQuota] = useState(() => getAIQuotaStatus())
  const [followed, setFollowed] = useState(false)
  const [saved, setSaved] = useState(false)
  const [reciterIndex, setReciterIndex] = useState(0)
  const [playerOpen, setPlayerOpen] = useState(false)
  const [commentOpen, setCommentOpen] = useState(false)
  const [commentText, setCommentText] = useState("")
  const [comments, setComments] = useState([])
  const [datasetPoems, setDatasetPoems] = useState(() => datasetCache || [])

  useEffect(() => {
    let alive = true
    loadDatasetPoems().then((data) => {
      if (alive && data.length) setDatasetPoems(data)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    setQuota(getAIQuotaStatus())
  }, [selectedBayt])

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

  const runBaytExplanation = async (baytObj) => {
    if (!baytObj) return

    const requestId = ++explanationRequestRef.current

    setAiLoading(true)
    setAiNotice("")
    setAiExplanation("")

    try {
      const result = await explainBaytWithAI({
        poemTitle: poem.title,
        poetName: poet?.name,
        eraName: era?.name || matchedDatasetPoem?.poet_era,
        genreName: genre?.name,
        baytNumber: baytObj.number,
        sadr: baytObj.sadr,
        ajuz: baytObj.ajuz,
        fallbackExplanation: baytObj.explanation,
      })

      if (requestId !== explanationRequestRef.current) return

      if (result.quota) setQuota(result.quota)
      setAiExplanation(result.explanation)
      setAiNotice(result.notice || "")
    } catch (error) {
      if (requestId !== explanationRequestRef.current) return

      setAiExplanation(baytObj.explanation || "")
      setAiNotice(`تعذر الشرح الآلي: ${error.message}`)
    } finally {
      if (requestId === explanationRequestRef.current) {
        setAiLoading(false)
      }
    }
  }

  const handleWordClick = (event, rawToken) => {
    event.stopPropagation()
    const plain = cleanWord(rawToken)
    if (!plain) return
    const stripped = plain.replace(/[\u064B-\u065F\u0670]/g, "")
    const meaning =
      WORD_GLOSSARY[plain] ||
      WORD_GLOSSARY[stripped] ||
      `لفظة فصيحة («${plain}») في سياق البيت.`
    explanationRequestRef.current += 1
    setAiLoading(false)
    setSelectedWord({ word: plain, meaning })
    setSelectedBayt(null)
    setAiExplanation("")
    setAiNotice("")
  }

  const handleBaytClick = (bayt, index) => {
    const nextBayt = {
      number: index + 1,
      sadr: bayt.sadr,
      ajuz: bayt.ajuz,
      explanation:
        bayt.explanation ||
        poem.rhetoric?.summary ||
        `شرح هذا البيت من قصيدة «${poem.title}» للشاعر «${poet?.name || ""}».`,
      mood: bayt.mood || poem.rhetoric?.mood || "شعر فصيح",
    }
    setSelectedBayt(nextBayt)
    setSelectedWord(null)
    runBaytExplanation(nextBayt)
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
    <div
      data-testid="poem"
      className="mx-auto grid max-w-6xl items-start gap-5 px-4 py-6 lg:grid-cols-[320px_1fr]"
    >
      <aside className="space-y-2.5 lg:sticky lg:top-4">
        <div className="flex flex-col items-center rounded-[24px] bg-olive p-3 text-center text-cream-light shadow-sm">
          <button
            type="button"
            className="flex items-center gap-2 text-start"
            onClick={() => openPoet(poet.id)}
          >
            <PoetMark name={poet.name} size={42} />
            <div>
              <span className="block font-poetry text-lg leading-tight">{poet.name}</span>
              <span dir="ltr" className="block text-[10.5px] text-cream/75">
                @poet_{poet.id}
              </span>
              {poet.title && <span className="block text-[10.5px] text-olive-light">{poet.title}</span>}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFollowed((f) => !f)}
            className={`mt-2 w-full rounded-xl py-1 text-[11.5px] font-medium transition ${
              followed
                ? "bg-cream-light text-olive"
                : "bg-olive-dark/80 text-cream-light hover:bg-olive-dark"
            }`}
          >
            {followed ? "متابَع ✓" : "متابعة"}
          </button>

          <div className="mt-2 grid w-full grid-cols-3 divide-x divide-x-reverse divide-olive/20 rounded-xl bg-cream-light px-1 py-1 text-olive">
            <div>
              <span className="block text-[11px] font-bold">322</span>
              <span className="block text-[9px] text-sage-dark">قصيدة</span>
            </div>
            <div>
              <span className="block text-[11px] font-bold">64,870</span>
              <span className="block text-[9px] text-sage-dark">متابع</span>
            </div>
            <button
              type="button"
              onClick={() => openPoet(poet.id)}
              className="flex flex-col items-center justify-center hover:text-olive-dark"
            >
              <span className="block text-[10px] font-bold">نبذة</span>
              <span className="block text-[9px] text-sage-dark">الشاعر</span>
            </button>
          </div>

          {poet.bio && (
            <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-4 text-cream/90">{poet.bio}</p>
          )}

          <div className="mt-2 flex w-full gap-1.5">
            <button
              type="button"
              className="min-h-[32px] flex-1 rounded-full bg-cream-light px-2.5 text-[11.5px] font-medium text-olive transition hover:bg-cream-hover"
              onClick={() => toggleLike(poem.id)}
            >
              إعجاب · {formatCount(likesOf(poem))}
            </button>
            <button
              type="button"
              data-primary="true"
              className="min-h-[32px] flex-1 rounded-full border border-cream-light px-2.5 text-[11.5px] transition hover:bg-cream-light/15"
              onClick={() => setModal({ type: "rhetoric", id: poem.id })}
            >
              التذوق البلاغي
            </button>
          </div>
        </div>

        <div className="rounded-[22px] bg-[#87866A]/85 px-3 py-2 text-cream-light shadow-sm">
          <div className="mb-1 flex items-center justify-between text-[10.5px] text-cream/85">
            <span>الاستماع (يوتيوب)</span>
            <span>{activeReciter.role}</span>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {RECITERS.map((rec, idx) => {
              const isActive = idx === reciterIndex
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setReciterIndex(idx)}
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] transition ${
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

          <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl bg-[#4F4F35] px-2.5 py-1">
            <button
              type="button"
              onClick={() => setPlayerOpen((p) => !p)}
              className="rounded-full bg-cream-light px-2.5 py-0.5 text-[10.5px] font-medium text-olive transition hover:bg-cream-hover"
            >
              {playerOpen ? "إخفاء" : "استماع هنا"}
            </button>
            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[10.5px] text-cream/90 hover:underline"
            >
              <span>يوتيوب</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>

          {playerOpen && (
            <div className="mt-1.5 overflow-hidden rounded-xl border border-cream-light/20 bg-black">
              <iframe
                title={`إلقاء ${poem.title} - ${activeReciter.name}`}
                src={embedUrl}
                className="aspect-video w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
        </div>

        <div className="rounded-[22px] bg-[#87866A]/85 p-3 text-cream-light shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-poetry text-lg leading-none">المساعد الذكي</h2>
            {(quota.lowWarning || quota.exhausted) && (
              <span className="rounded-full bg-[#4F4F35] px-2 py-0.5 text-[10px] text-cream/95">
                {quota.exhausted
                  ? `0 / ${quota.limit}`
                  : `متبقي ${quota.remaining} / ${quota.limit}`}
              </span>
            )}
          </div>

          {selectedWord ? (
            <div className="mt-1.5 rounded-2xl bg-[#4F4F35] p-2.5 text-start">
              <p className="font-poetry text-base">معنى «{selectedWord.word}»</p>
              <p className="mt-1 max-h-36 overflow-y-auto text-[12.5px] leading-5 text-cream/95">
                {selectedWord.meaning}
              </p>
            </div>
          ) : selectedBayt ? (
            <div className="mt-1.5 rounded-2xl bg-[#4F4F35] p-2.5 text-start">
              <div className="mb-1 flex items-center justify-between gap-2 text-[10.5px] text-cream/80">
                <span>شرح البيت #{selectedBayt.number}</span>
                <span>الجو: {selectedBayt.mood}</span>
              </div>
              <p className="max-h-40 overflow-y-auto pe-0.5 text-[12.5px] leading-5 text-cream/95">
                {aiLoading
                  ? "جارٍ شرح البيت بالذكاء الاصطناعي..."
                  : aiExplanation || selectedBayt.explanation}
              </p>
              {aiNotice && (
                <p className="mt-1.5 text-[10px] leading-4 text-cream/75">{aiNotice}</p>
              )}
            </div>
          ) : (
            <p className="mt-1.5 rounded-2xl bg-[#4F4F35]/60 px-2.5 py-2 text-center text-[12px] leading-5 text-cream/90">
              انقر على أي بيت ليظهر شرحه تلقائياً هنا
            </p>
          )}
        </div>

        <div className="rounded-[22px] bg-[#87866A]/85 p-3 text-cream-light shadow-sm">
          <h2 className="font-poetry text-lg leading-none">مناسبة القصيدة</h2>
          <p className="mt-1.5 line-clamp-2 rounded-2xl bg-[#4F4F35]/60 px-2.5 py-1.5 text-[11.5px] leading-4 text-cream/95">
            {occasionText}
          </p>
        </div>
      </aside>

      <article className="h-fit rounded-[28px] border border-cream-dark bg-cream-light p-5 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => goBack("browse")}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-cream-dark bg-cream px-3.5 text-[13px] font-medium text-olive transition hover:bg-cream-hover"
          >
            <span aria-hidden="true">→</span>
            <span>{canGoBack ? "عودة" : "تصفح القصائد"}</span>
          </button>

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
                  <div className="mx-auto grid max-w-[40rem] items-start gap-x-8 gap-y-1 sm:grid-cols-[1fr_2rem_1fr]">
                    <p className="min-w-0 whitespace-nowrap text-justify font-poetry text-[clamp(15px,1.9vw,20px)] leading-loose [text-align-last:justify] [text-justify:kashida] [word-spacing:-0.08em]">
                      {renderClickableHemistich(sadrText)}
                    </p>
                    <span
                      className="hidden pt-2 text-center text-sm text-sage sm:block"
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                    <p className="min-w-0 whitespace-nowrap text-justify font-poetry text-[clamp(15px,1.9vw,20px)] leading-loose [text-align-last:justify] [text-justify:kashida] [word-spacing:-0.08em]">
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

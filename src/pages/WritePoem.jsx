import { useMemo, useState } from "react"
import { improveDraft, suggestRhymes, wordBank } from "../data/content"
import { useApp } from "../context/AppContext"
import { Button } from "../components/ui"

export default function WritePoem() {
  const { draft, setDraft, saveUserPoem, askDelete, flash } = useApp()
  const [note, setNote] = useState("اقترح قافية، أو كلمات تليق بالمجلس، أو حسّن الخاتمة.")
  const suggestion = useMemo(() => suggestRhymes(draft.body), [draft.body])

  const insert = (snippet) => {
    setDraft((prev) => ({
      ...prev,
      body: prev.body.trim() ? `${prev.body.trim()} ${snippet}` : snippet,
    }))
  }

  const improve = () => {
    const next = improveDraft(draft.title, draft.body)
    setDraft((prev) => ({ ...prev, title: next.title, body: next.body }))
    setNote(next.note)
  }

  return (
    <div data-testid="write" className="grid min-h-[calc(100vh-72px)] lg:grid-cols-[1fr_340px]">
      <section className="bg-cream px-4 py-6 md:px-8">
        <p className="text-[15px] text-sage-dark">اكتب قصيدتك</p>
        <label className="mt-2 block" htmlFor="poem-title">
          <span className="sr-only">عنوان القصيدة</span>
          <input
            id="poem-title"
            value={draft.title}
            onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
            placeholder="عنوان القصيدة"
            className="min-h-[48px] w-full rounded-2xl border border-cream-dark bg-cream-light px-4 font-poetry text-2xl outline-none"
          />
        </label>
        <label className="mt-4 block" htmlFor="poem-body">
          <span className="sr-only">نص القصيدة</span>
          <textarea
            id="poem-body"
            data-dwell="editor"
            data-primary="true"
            value={draft.body}
            onChange={(event) => setDraft((prev) => ({ ...prev, body: event.target.value }))}
            placeholder="اكتب البيت هنا، صدراً فعجزاً…"
            className="min-h-[320px] w-full rounded-[28px] border border-cream-dark bg-cream-light p-5 font-poetry text-2xl leading-loose outline-none"
          />
        </label>
        {flash && <p className="mt-3 text-[15px]">{flash}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => saveUserPoem("draft")}>حفظ مسودة</Button>
          <Button data-primary="true" onClick={() => saveUserPoem("public")}>نشر القصيدة</Button>
          <Button variant="danger" onClick={() => askDelete({ source: "editor" })}>حذف</Button>
        </div>
      </section>
      <aside className="border-s border-cream-dark bg-sage-light px-5 py-6">
        <h2 className="font-poetry text-3xl text-olive">مساعد ذكاء اصطناعي</h2>
        <p className="mt-2 text-[15px] leading-7 text-sage-dark">{note}</p>
        <section className="mt-5">
          <h3 className="text-[16px] font-medium">قوافي مقترحة على «{suggestion.letter}»</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestion.rhymes.map((rhyme) => (
              <button key={rhyme} type="button" className="min-h-[40px] rounded-full bg-olive px-3 text-[15px] text-cream-light" onClick={() => insert(rhyme)}>
                {rhyme}
              </button>
            ))}
          </div>
        </section>
        <section className="mt-5">
          <h3 className="text-[16px] font-medium">كلمات مناسبة لقصيدتك</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {wordBank.map((word) => (
              <button key={word} type="button" className="min-h-[40px] rounded-full border border-olive bg-cream-light px-3 text-[15px]" onClick={() => insert(word)}>
                {word}
              </button>
            ))}
          </div>
        </section>
        <Button className="mt-6 w-full" onClick={improve}>
          تحسين النص
        </Button>
      </aside>
    </div>
  )
}

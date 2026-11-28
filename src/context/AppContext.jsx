import { createContext, useContext, useMemo, useState } from "react"
import {
  featuredPoem,
  formatCount,
  initialUserPoems,
  poemById,
  searchLibrary,
} from "../data/content"
import { useAdaptiveUX } from "../hooks/useAdaptiveUX"

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const adaptive = useAdaptiveUX()
  const [view, setView] = useState({ name: "landing" })
  const [user, setUser] = useState(null)
  const [modal, setModal] = useState(null)
  const [userPoems, setUserPoems] = useState(initialUserPoems)
  const [likes, setLikes] = useState({})
  const [draft, setDraft] = useState({ title: "", body: "", editingId: null })
  const [flash, setFlash] = useState("")
  const [query, setQuery] = useState("")

  const go = (name, extra = {}) => {
    setFlash("")
    setView({ name, ...extra })
  }

  const likesOf = (poem) => poem.likes + (likes[poem.id] || 0)

  const toggleLike = (id) => {
    setLikes((prev) => ({ ...prev, [id]: prev[id] ? 0 : 1 }))
  }

  const runSearch = (raw) => {
    const next = raw.trim()
    setQuery(next)
    if (!next) {
      adaptive.reportError({
        type: "empty-search",
        field: "search",
        detail: "بحث فارغ من غير عبارة",
      })
      go("empty", { query: "" })
      return
    }
    const hits = searchLibrary(next)
    if (hits.poems.length === 0 && hits.poets.length === 0) {
      adaptive.reportError({
        type: "zero-results",
        field: "search",
        detail: `لا نتائج للبحث: ${next}`,
      })
      go("empty", { query: next })
      return
    }
    go("results", { query: next, hits })
  }

  const submitAuth = (form) => {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    const passwordOk = form.password.trim().length >= 6 && form.password.trim() !== "خطأ"
    const confirmOk = form.password === form.confirm
    if (!emailOk || !passwordOk || !confirmOk || !form.name.trim()) {
      adaptive.reportError({
        type: "invalid-auth",
        field: "signup",
        detail: "فشل إنشاء الحساب: بريد أو كلمة مرور غير صالحة",
      })
      setModal({ type: "auth-error" })
      return false
    }
    setUser({ name: form.name.trim(), email: form.email.trim() })
    go("profile")
    return true
  }

  const askDelete = (payload) => setModal({ type: "delete", ...payload })

  const confirmDelete = () => {
    if (modal?.source === "profile" && modal.id) {
      setUserPoems((prev) => prev.filter((poem) => poem.id !== modal.id))
      setFlash("حُذفت القصيدة من مجلسك.")
    } else {
      setDraft({ title: "", body: "", editingId: null })
      setFlash("حُذف نص المحرر.")
    }
    setModal(null)
  }

  const moveToDraft = () => {
    if (modal?.source === "profile" && modal.id) {
      setUserPoems((prev) =>
        prev.map((poem) => (poem.id === modal.id ? { ...poem, status: "draft" } : poem)),
      )
      setFlash("نُقلت القصيدة إلى المسودات الخاصة.")
    } else if (draft.title.trim() || draft.body.trim()) {
      const poem = {
        id: draft.editingId || `user-${Date.now()}`,
        title: draft.title.trim() || "مسودة بلا عنوان",
        body: draft.body.trim(),
        status: "draft",
        likes: 0,
      }
      setUserPoems((prev) => {
        const exists = prev.some((item) => item.id === poem.id)
        return exists ? prev.map((item) => (item.id === poem.id ? poem : item)) : [poem, ...prev]
      })
      setFlash("أُضيف النص إلى المسودات الخاصة.")
    }
    setModal(null)
    if (modal?.source === "editor") go("profile")
  }

  const saveUserPoem = (status) => {
    const title = draft.title.trim()
    const body = draft.body.trim()
    if (!title || !body) {
      adaptive.reportError({
        type: "invalid-draft",
        field: "editor",
        detail: "تعذّر الحفظ لأن العنوان أو النص فارغ",
      })
      setFlash("أضف عنواناً ونصاً قبل الحفظ.")
      return
    }
    const poem = {
      id: draft.editingId || `user-${Date.now()}`,
      title,
      body,
      status,
      likes: 0,
    }
    setUserPoems((prev) => {
      const exists = prev.some((item) => item.id === poem.id)
      if (!exists) return [poem, ...prev]
      return prev.map((item) => (item.id === poem.id ? { ...item, ...poem, likes: item.likes } : item))
    })
    setDraft({ title: "", body: "", editingId: null })
    setFlash(status === "public" ? "نُشرت القصيدة في المنشورات العامة." : "حُفظت القصيدة في المسودات.")
    go("profile")
  }

  const editUserPoem = (poem) => {
    setDraft({ title: poem.title, body: poem.body, editingId: poem.id })
    go("write")
  }

  const openPoem = (id) => go("poem", { id })
  const openPoet = (id) => go("poet", { id })
  const openEra = (id) => go("era", { id })
  const openGenre = (id) => go("genre", { id })

  const value = useMemo(
    () => ({
      ...adaptive,
      view,
      go,
      user,
      modal,
      setModal,
      userPoems,
      flash,
      query,
      setQuery,
      runSearch,
      submitAuth,
      askDelete,
      confirmDelete,
      moveToDraft,
      saveUserPoem,
      editUserPoem,
      openPoem,
      openPoet,
      openEra,
      openGenre,
      likesOf,
      toggleLike,
      draft,
      setDraft,
      formatCount,
      featured: featuredPoem(),
      libraryPoem: poemById,
    }),
    [
      adaptive,
      view,
      user,
      modal,
      userPoems,
      flash,
      query,
      draft,
      likes,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error("useApp must be used within AppProvider")
  return context
}

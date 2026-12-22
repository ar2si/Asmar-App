import { createContext, useContext, useEffect, useMemo, useState } from "react"
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query as fsQuery,
} from "firebase/firestore"
import { db } from "../firebase"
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
  const {
    reportError,
    simplified,
    highContrast,
    notice,
    dismissNotice,
    log,
    activeField,
    dwellSeconds,
  } = adaptive
  const [view, setView] = useState({ name: "landing" })
  const [historyStack, setHistoryStack] = useState([])
  const [returnTo, setReturnTo] = useState(null)
  const [authPrompt, setAuthPrompt] = useState("")
  const [user, setUser] = useState(null)
  const [modal, setModal] = useState(null)
  const [userPoems, setUserPoems] = useState(initialUserPoems)
  const [likes, setLikes] = useState({})
  const [draft, setDraft] = useState({ title: "", body: "", editingId: null, commentLevel: "الكل" })
  const [flash, setFlash] = useState("")
  const [query, setQuery] = useState("")
  const [leaveTarget, setLeaveTarget] = useState(null)

  useEffect(() => {
    const loadCloudPoems = async () => {
      try {
        const q = fsQuery(collection(db, "poems"), orderBy("createdAt", "desc"))
        const snapshot = await getDocs(q)
        const cloudPoems = snapshot.docs.map((d) => ({
          id: d.id,
          title: d.data().title || "",
          body: d.data().body || "",
          status: d.data().status || "public",
          likes: d.data().likes || 0,
          commentLevel: d.data().commentLevel || "الكل",
        }))
        if (cloudPoems.length > 0) {
          setUserPoems((prev) => {
            const existingIds = new Set(cloudPoems.map((p) => p.id))
            const localOnly = prev.filter((p) => !existingIds.has(p.id))
            return [...cloudPoems, ...localOnly]
          })
        }
      } catch (err) {
        console.error("Error loading poems from Firestore:", err)
      }
    }
    loadCloudPoems()
  }, [])

  const go = (name, extra = {}, force = false, recordHistory = true) => {
    const hasUnsaved = Boolean(draft.title.trim() || draft.body.trim())
    if (!force && view.name === "write" && name !== "write" && hasUnsaved) {
      setLeaveTarget({ name, extra })
      return
    }
    if (recordHistory && view?.name) {
      setHistoryStack((prev) => [...prev, view])
    }
    if (name !== "signup") {
      setAuthPrompt("")
    }
    setLeaveTarget(null)
    setFlash("")
    setView({ name, ...extra })
  }

  const goBack = (fallbackName = "browse", fallbackExtra = {}) => {
    const hasUnsaved = Boolean(draft.title.trim() || draft.body.trim())
    if (view.name === "write" && hasUnsaved) {
      setLeaveTarget({ name: fallbackName, extra: fallbackExtra })
      return
    }
    setLeaveTarget(null)
    setFlash("")
    setAuthPrompt("")
    setHistoryStack((prev) => {
      if (prev.length === 0) {
        setView({ name: fallbackName, ...fallbackExtra })
        return prev
      }
      const nextStack = [...prev]
      const previousView = nextStack.pop()
      setView(previousView)
      return nextStack
    })
  }

  const requireAuth = (message = "سجّل دخولك أولاً لحفظ التفاعل والعودة إلى هنا") => {
    if (user) return true
    if (view?.name && view.name !== "signup") {
      setReturnTo(view)
    }
    setAuthPrompt(message)
    go("signup")
    return false
  }

  const finishAuthRedirect = () => {
    setAuthPrompt("")
    if (returnTo && returnTo.name && returnTo.name !== "signup") {
      const target = returnTo
      setReturnTo(null)
      go(target.name, target)
      return
    }
    go("profile")
  }

  const likesOf = (poem) => poem.likes + (likes[poem.id] || 0)

  const toggleLike = (id) => {
    setLikes((prev) => ({ ...prev, [id]: prev[id] ? 0 : 1 }))
  }

  const runSearch = (raw) => {
    const next = raw.trim()
    setQuery(next)
    if (!next) {
      reportError({
        type: "empty_search",
        field: "search",
        detail: "محاولة بحث بنص فارغ",
      })
      go("empty", { query: "", attempt: Date.now() })
      return
    }
    const hits = searchLibrary(next)
    if (hits.poems.length === 0 && hits.poets.length === 0) {
      reportError({
        type: "empty_search",
        field: "search",
        detail: `لا توجد نتائج للبحث عن «${next}»`,
      })
      go("empty", { query: next, attempt: Date.now() })
      return
    }
    go("results", { query: next, hits })
  }

  const submitAuth = (form, mode = "signup") => {
    const email = (form.email || "").trim()
    const password = (form.password || "").trim()
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    const passwordOk = password.length >= 6 && password !== "خطأ"

    if (mode === "login") {
      if (!emailOk || !passwordOk) {
        reportError({
          type: "invalid-auth",
          field: "login",
          detail: "فشل تسجيل الدخول: تحقق من البريد الإلكتروني وكلمة المرور",
        })
        setModal({ type: "auth-error" })
        return false
      }
      setUser((prev) => ({
        name: prev?.name || email.split("@")[0] || "أديب أسمار",
        email,
        level: prev?.level || "متذوق أدبي",
      }))
      finishAuthRedirect()
      return true
    }

    const name = (form.name || "").trim()
    const confirmOk = form.confirm === undefined ? true : form.password === form.confirm
    const levelOk = Boolean(form.level)
    const agreedOk = form.agreed !== false

    if (!name || !emailOk || !passwordOk || !confirmOk || !levelOk || !agreedOk) {
      reportError({
        type: "invalid-auth",
        field: "signup",
        detail: "فشل إنشاء الحساب: تأكد من الحقول، المستوى، والموافقة على الشروط",
      })
      setModal({ type: "auth-error" })
      return false
    }

    setUser({ name, email, level: form.level })
    finishAuthRedirect()
    return true
  }

  const askDelete = (payload) => setModal({ type: "delete", ...payload })

  const confirmDelete = () => {
    if (modal?.source === "profile" && modal.id) {
      deleteDoc(doc(db, "poems", modal.id)).catch((err) =>
        console.error("Firebase delete error:", err),
      )
      setUserPoems((prev) => prev.filter((poem) => poem.id !== modal.id))
      setFlash("حُذفت القصيدة من مجلسك ومن قاعدة البيانات.")
    } else {
      setDraft({ title: "", body: "", editingId: null, commentLevel: "الكل" })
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
      reportError({
        type: "invalid-draft",
        field: "editor",
        detail: "تعذّر الحفظ لأن العنوان أو النص فارغ",
      })
      setFlash("أضف عنواناً ونصاً قبل الحفظ.")
      return false
    }
    const poem = {
      id: draft.editingId || `user-${Date.now()}`,
      title,
      body,
      status,
      likes: 0,
      commentLevel: draft.commentLevel || "الكل",
    }
    setUserPoems((prev) => {
      const exists = prev.some((item) => item.id === poem.id)
      if (!exists) return [poem, ...prev]
      return prev.map((item) => (item.id === poem.id ? { ...item, ...poem, likes: item.likes } : item))
    })
    setDraft({ title: "", body: "", editingId: null, commentLevel: "الكل" })
    setFlash(status === "public" ? "نُشرت القصيدة في المنشورات العامة." : "حُفظت القصيدة في المسودات.")
    go("profile", {}, true)
    return true
  }

  const editUserPoem = (poem) => {
    setDraft({ title: poem.title, body: poem.body, editingId: poem.id, commentLevel: poem.commentLevel || "الكل" })
    go("write")
  }

  const openPoem = (id) => go("poem", { id })
  const openPoet = (id) => go("poet", { id })
  const openEra = (id) => go("era", { id })
  const openGenre = (id) => go("genre", { id })

  const value = useMemo(
    () => ({
      ...adaptive,
      reportError,
      simplified,
      highContrast,
      notice,
      dismissNotice,
      log,
      activeField,
      dwellSeconds,
      view,
      go,
      goBack,
      canGoBack: historyStack.length > 0,
      requireAuth,
      authPrompt,
      setAuthPrompt,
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
      leaveTarget,
      setLeaveTarget,
      formatCount,
      featured: featuredPoem(),
      libraryPoem: poemById,
    }),
    [
      adaptive,
      reportError,
      simplified,
      highContrast,
      notice,
      dismissNotice,
      log,
      activeField,
      dwellSeconds,
      view,
      historyStack,
      returnTo,
      authPrompt,
      user,
      modal,
      userPoems,
      flash,
      query,
      draft,
      leaveTarget,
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

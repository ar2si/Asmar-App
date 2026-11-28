import { useEffect } from "react"
import { AppProvider, useApp } from "./context/AppContext"
import { Footer, FrictionDrawer, Navbar, NoticeBanner, SystemModals } from "./components/ui"
import Landing from "./pages/Landing"
import { EraView, GenreView, SearchResults } from "./pages/Browse"
import PoetProfile from "./pages/PoetProfile"
import PoemDetail from "./pages/PoemDetail"
import SignUp from "./pages/SignUp"
import UserProfile from "./pages/UserProfile"
import WritePoem from "./pages/WritePoem"

const titles = {
  landing: "أَسْمَار",
  empty: "لم نجد ما تبحث عنه — أَسْمَار",
  results: "نتائج البحث — أَسْمَار",
  era: "العصور الأدبية — أَسْمَار",
  genre: "الأغراض الشعرية — أَسْمَار",
  poet: "ملف الشاعر — أَسْمَار",
  poem: "القصيدة — أَسْمَار",
  signup: "انضم إلى مجتمع أسمار",
  profile: "مجلسي — أَسْمَار",
  write: "اكتب قصيدتك — أَسْمَار",
}

function Shell() {
  const { view } = useApp()

  useEffect(() => {
    document.title = titles[view.name] || "أَسْمَار"
    window.scrollTo(0, 0)
  }, [view])

  let page = <Landing />
  if (view.name === "empty") page = <Landing empty />
  else if (view.name === "results") page = <SearchResults />
  else if (view.name === "era") page = <EraView />
  else if (view.name === "genre") page = <GenreView />
  else if (view.name === "poet") page = <PoetProfile />
  else if (view.name === "poem") page = <PoemDetail />
  else if (view.name === "signup") page = <SignUp />
  else if (view.name === "profile") page = <UserProfile />
  else if (view.name === "write") page = <WritePoem />

  const bare = view.name === "signup" || view.name === "write"

  return (
    <div className="min-h-screen bg-cream font-ui text-olive-dark">
      <Navbar />
      <NoticeBanner />
      <main>{page}</main>
      {!bare && <Footer />}
      <SystemModals />
      <FrictionDrawer />
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}

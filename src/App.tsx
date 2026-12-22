import { HashRouter, Route, Routes } from "react-router";
import { LoginDialog } from "./components/LoginDialog";
import { AppShell } from "./components/layout/AppShell";
import { Home } from "./pages/Home";
import { CoursesPage } from "./pages/CoursesPage";
import { NotesPage } from "./pages/NotesPage";
import { ReviewPage } from "./pages/ReviewPage";
import { CoursePage } from "./pages/CoursePage";
import { Settings } from "./pages/Settings";

export function App() {
  return (
    <HashRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cursos" element={<CoursesPage />} />
          <Route path="/revisao" element={<ReviewPage />} />
          <Route path="/caderno" element={<NotesPage />} />
          <Route path="/curso/:courseId" element={<CoursePage />} />
          <Route path="/curso/:courseId/aula/:lessonId" element={<CoursePage />} />
          <Route path="/configuracoes" element={<Settings />} />
        </Routes>
      </AppShell>
      <LoginDialog />
    </HashRouter>
  );
}

import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/lib/auth";
import Layout from "@/components/Layout";
import Landing from "@/pages/Landing";
import AuthCallback from "@/pages/AuthCallback";
import Dashboard from "@/pages/Dashboard";
import Library from "@/pages/Library";
import WordPage from "@/pages/WordPage";
import Listening from "@/pages/Listening";
import AccentLab from "@/pages/AccentLab";
import Review from "@/pages/Review";
import Connected from "@/pages/Connected";
import Scenes from "@/pages/Scenes";
import Notebook from "@/pages/Notebook";
import Exam from "@/pages/Exam";
import Practice from "@/pages/Practice";
import Technique from "@/pages/Technique";
import History from "@/pages/History";
import Guide from "@/pages/Guide";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center font-serif text-xl text-muted-foreground">Lexicon Ear…</div>;
  if (!user) return <Navigate to="/" replace />;
  return children;
}

function AppRouter() {
  const location = useLocation();
  if (location.hash?.includes("session_id=")) return <AuthCallback />;
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/library" element={<Library />} />
        <Route path="/word/:id" element={<WordPage />} />
        <Route path="/listening" element={<Listening />} />
        <Route path="/accent" element={<AccentLab />} />
        <Route path="/review" element={<Review />} />
        <Route path="/connected" element={<Connected />} />
        <Route path="/scenes" element={<Scenes />} />
        <Route path="/notebook" element={<Notebook />} />
        <Route path="/exam" element={<Exam />} />
        <Route path="/practice" element={<Practice />} />
        <Route path="/technique" element={<Technique />} />
        <Route path="/history" element={<History />} />
        <Route path="/guide" element={<Guide />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <AppRouter />
          <Toaster position="bottom-right" offset={96} />
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router";
import { LoaderCircle } from "lucide-react";
import { MarketingLayout } from "@/layouts/marketing-layout";
import { AppLayout, RequireAuth } from "@/layouts/app-layout";
import Landing from "@/pages/marketing/landing";

const About = lazy(() => import("@/pages/marketing/about"));
const Help = lazy(() => import("@/pages/marketing/help"));
const Privacy = lazy(() => import("@/pages/marketing/privacy"));
const NotFound = lazy(() => import("@/pages/marketing/not-found"));
const Login = lazy(() => import("@/pages/auth/login"));
const Register = lazy(() => import("@/pages/auth/register"));
const VerifyEmail = lazy(() => import("@/pages/auth/verify-email"));
const ForgotPassword = lazy(() => import("@/pages/auth/forgot-password"));
const Dashboard = lazy(() => import("@/pages/app/dashboard"));
const Explore = lazy(() => import("@/pages/app/explore"));
const ProjectDetail = lazy(() => import("@/pages/app/project-detail"));
const ProjectForm = lazy(() => import("@/pages/app/project-form"));
const Leaderboard = lazy(() => import("@/pages/app/leaderboard"));
const Profile = lazy(() => import("@/pages/app/profile"));
const Settings = lazy(() => import("@/pages/app/settings"));
const Saved = lazy(() => import("@/pages/app/saved"));
const MySubmissions = lazy(() => import("@/pages/app/my-submissions"));
const MyProjects = lazy(() => import("@/pages/app/my-projects"));
const Notifications = lazy(() => import("@/pages/app/notifications"));

function PageFallback() {
  return (
    <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Carregando">
      <LoaderCircle className="size-6 animate-spin text-primary" />
    </div>
  );
}

/** Rola para o topo (ou para a âncora) a cada troca de página. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
      return () => clearTimeout(t);
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);
  return null;
}

const page = (node: ReactNode) => <Suspense fallback={<PageFallback />}>{node}</Suspense>;
const priv = (node: ReactNode, role?: "dev" | "org") => page(<RequireAuth role={role}>{node}</RequireAuth>);

export function App() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <Routes>
        <Route element={<MarketingLayout />}>
          <Route index element={<Landing />} />
          <Route path="sobre" element={page(<About />)} />
          <Route path="ajuda" element={page(<Help />)} />
          <Route path="privacidade" element={page(<Privacy />)} />
        </Route>

        <Route path="entrar" element={page(<Login />)} />
        <Route path="cadastro" element={page(<Register />)} />
        <Route path="verificar-email" element={page(<VerifyEmail />)} />
        <Route path="esqueci-senha" element={page(<ForgotPassword />)} />

        <Route element={<AppLayout />}>
          <Route path="inicio" element={priv(<Dashboard />)} />
          <Route path="desafios" element={page(<Explore />)} />
          <Route path="desafios/novo" element={priv(<ProjectForm />, "org")} />
          <Route path="desafios/:id" element={page(<ProjectDetail />)} />
          <Route path="desafios/:id/editar" element={priv(<ProjectForm />, "org")} />
          <Route path="ranking" element={page(<Leaderboard />)} />
          <Route path="u/:username" element={page(<Profile />)} />
          <Route path="configuracoes" element={priv(<Settings />)} />
          <Route path="salvos" element={priv(<Saved />)} />
          <Route path="minhas-solucoes" element={priv(<MySubmissions />, "dev")} />
          <Route path="meus-desafios" element={priv(<MyProjects />, "org")} />
          <Route path="notificacoes" element={priv(<Notifications />)} />
          <Route path="*" element={page(<NotFound />)} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

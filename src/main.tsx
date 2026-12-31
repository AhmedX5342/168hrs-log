import { StrictMode, useEffect, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { BarChart3, House, ListTodo, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  logSleep,
  skipSleep,
  sleepAnswered,
  trackAppUse,
  useData,
} from "@/lib/store";
import { useSwipe } from "@/lib/swipe";
import { TimeRangeDialog } from "@/components/TimeRangeDialog";
import {
  LOADER_REVOLUTION_MS,
  LoadingScreen,
} from "@/components/LoadingScreen";
import Onboarding from "@/pages/Onboarding";
import Home from "@/pages/Home";
import Tasks from "@/pages/Tasks";
import Analytics from "@/pages/Analytics";
import SettingsPage from "@/pages/Settings";
import "./styles.css";

const NAV = [
  { to: "/", label: "Home", icon: House },
  { to: "/tasks", label: "Tasks", icon: ListTodo },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: Settings },
];

function App() {
  const data = useData();
  const { settings } = data;
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  // Swiping left goes to the next page in the nav, right to the previous one
  const swipe = useSwipe((step) => {
    const next = NAV[NAV.findIndex((n) => n.to === pathname) + step];
    if (next) navigate(next.to, { state: { swiped: step } });
  });
  const [ready, setReady] = useState(false);
  // Layout effect: the theme must be applied before the loader is first painted
  useLayoutEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      settings.theme === "dark",
    );
  }, [settings.theme]);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), LOADER_REVOLUTION_MS);
    return () => clearTimeout(t);
  }, []);

  if (!ready) return <LoadingScreen />;
  if (!settings.onboarded) return <Onboarding />;

  return (
    <div className="flex min-h-screen">
      {!sleepAnswered(data) && (
        <TimeRangeDialog
          title="How did you sleep last night?"
          labels={["Went to bed", "Woke up"]}
          cancel="Skip"
          onSave={logSleep}
          onClose={skipSleep}
        />
      )}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-5 py-8 md:flex">
        <NavLink to="/" className="mb-10 flex items-baseline gap-1 px-2">
          <span className="font-display text-4xl text-gradient-primary">
            168
          </span>
          <span className="text-sm font-semibold tracking-[0.2em] text-muted-foreground">
            hrs log
          </span>
        </NavLink>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground",
                  isActive &&
                    "bg-sidebar-primary text-sidebar-primary-foreground",
                )
              }
            >
              <Icon className="size-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <p className="mt-auto px-2 text-xs text-muted-foreground">
          Making the hours count,{" "}
          <span className="text-foreground">{settings.name}</span>.
        </p>
      </aside>
      <main
        {...swipe}
        className="min-w-0 flex-1 overflow-x-clip px-4 pb-28 pt-6 sm:px-8 md:pb-12 md:pt-10"
      >
        <div
          key={pathname}
          className={cn(
            "mx-auto max-w-6xl",
            "animate-in fade-in-0 duration-300 motion-reduce:animate-none",
            state?.swiped === 1
              ? "slide-in-from-right-8"
              : state?.swiped === -1
                ? "slide-in-from-left-8"
                : "slide-in-from-bottom-3",
          )}
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </div>
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground",
                isActive && "text-primary",
              )
            }
          >
            <Icon className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

trackAppUse();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);

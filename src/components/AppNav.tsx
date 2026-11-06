import { Link } from "@tanstack/react-router";
import { Moon, ShieldCheck, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export function AppNav() {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("spa-theme", next ? "dark" : "light");
  };
  const link = "rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const active = { className: "text-foreground bg-secondary" };
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/70 backdrop-blur-xl">
      <nav className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <Link to="/" className="mr-auto flex items-center gap-2 font-display text-lg font-bold">
          <ShieldCheck className="h-6 w-6 text-primary" aria-hidden />
          <span>CyberShield <span className="hidden sm:inline">Analyst</span></span>
        </Link>
        <div className="order-last flex w-full items-center gap-1 overflow-x-auto sm:order-none sm:w-auto">
        <Link to="/" className={link} activeProps={active} activeOptions={{ exact: true }}>Home</Link>
        <Link to="/link-checker" className={`${link} whitespace-nowrap`} activeProps={active}>Link Checker</Link>
        <Link to="/email-checker" className={`${link} whitespace-nowrap`} activeProps={active}>Email Checker</Link>
        <Link to="/dashboard" className={link} activeProps={active}>Dashboard</Link>
        <Link to="/docs" className={link} activeProps={active}>Docs</Link>
        </div>
        <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme" title="Toggle theme" className="ml-1 text-muted-foreground">
          {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>
      </nav>
    </header>
  );
}

"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { List, Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <button
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="p-2 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 transition-all font-bold"
      title="Toggle Theme"
      aria-label="Toggle Theme"
    >
        {theme === 'dark' ? <Moon className="w-5 h-5"/> : <Sun className="w-5 h-5"/> }
    </button>
  );
}

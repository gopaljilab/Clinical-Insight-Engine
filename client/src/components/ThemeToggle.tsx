import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/ThemeProvider";

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
  const label = `Switch to ${nextTheme} mode`;

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => setTheme(nextTheme)}
      className="theme-toggle relative cursor-pointer rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
    >
      <Sun
        aria-hidden="true"
        className="rotate-0 scale-100 dark:-rotate-90 dark:scale-0 motion-safe:transition-transform motion-safe:duration-300"
      />
      <Moon
        aria-hidden="true"
        className="absolute rotate-90 scale-0 dark:rotate-0 dark:scale-100 motion-safe:transition-transform motion-safe:duration-300"
      />
    </Button>
  );
}

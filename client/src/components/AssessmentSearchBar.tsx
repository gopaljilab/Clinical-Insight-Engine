import React from 'react';
import { useState, useEffect } from "react";
import { Search, X, ShieldAlert, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { validateSearchInput } from "@/validation/filterValidation";
import { ApiClient } from "@/lib/apiClient";

interface AssessmentSearchBarProps {
  value: string;
  onSearch: (value: string) => void;
  onClear: () => void;
}

export function AssessmentSearchBar({ value, onSearch, onClear }: AssessmentSearchBarProps) {
  const [rejected, setRejected] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!rejected) return;
    const timer = window.setTimeout(() => setRejected(false), 3000);
    return () => window.clearTimeout(timer);
  }, [rejected]);

  useEffect(() => {
    const query = value.trim();
    if (!showDropdown || query.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const data = await ApiClient.get<string[]>(`/api/assessments/autocomplete?q=${encodeURIComponent(query)}`, { signal });
        if (!signal.aborted) setSuggestions(Array.isArray(data) ? data : []);
      } catch {
        if (!signal.aborted) setSuggestions([]);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [showDropdown, value]);

  const handleChange = (raw: string) => {
    setRejected(false);
    onSearch(validateSearchInput(raw, () => setRejected(true)));
    setSuggestions([]);
    setShowDropdown(true);
  };

  const selectSuggestion = (name: string) => {
    onSearch(name);
    setShowDropdown(false);
    setSuggestions([]);
  };

  const handleClear = () => {
    onClear();
    setSuggestions([]);
    setShowDropdown(false);
  };

  return (
    <div className="relative space-y-2" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setShowDropdown(false);
    }}>
      <label className="sr-only" htmlFor="assessment-search">
        Search assessments
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="assessment-search"
          value={value}
          onChange={(event) => handleChange(event.target.value)}
          onFocus={() => setShowDropdown(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setShowDropdown(false);
          }}
          placeholder="Search by patient name..."
          className="pl-10 pr-10"
          aria-invalid={rejected}
          aria-describedby={rejected ? "assessment-search-warning" : undefined}
          autoComplete="off"
        />
        {loading && (
          <Loader2 className="absolute right-10 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground animate-spin" />
        )}
        {value && !loading && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {showDropdown && suggestions.length > 0 && (
        <ul className="absolute z-50 w-full bg-card border border-border rounded-xl shadow-lg mt-1 max-h-60 overflow-y-auto">
          {suggestions.map((name) => (
            <li key={name} className="border-b border-border last:border-b-0">
              <button
                type="button"
                onClick={() => selectSuggestion(name)}
                className="w-full break-words px-4 py-2.5 text-left text-sm font-medium text-foreground hover:bg-muted focus-visible:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {rejected && (
        <div
          id="assessment-search-warning"
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <ShieldAlert className="h-4 w-4" />
          Invalid search value detected.
        </div>
      )}
    </div>
  );
}


import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import {
  CURRENCIES,
  CURRENCY_ORDER,
  detectCurrency,
  saveCurrency,
  type CurrencyCode,
} from "@/lib/currency";

type CurrencyCtx = {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
};

const CurrencyContext = createContext<CurrencyCtx | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("USD");

  useEffect(() => {
    setCurrencyState(detectCurrency());
  }, []);

  const value = useMemo<CurrencyCtx>(
    () => ({
      currency,
      setCurrency: (c) => {
        saveCurrency(c);
        setCurrencyState(c);
      },
    }),
    [currency],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyCtx {
  const ctx = useContext(CurrencyContext);
  if (!ctx) return { currency: "USD", setCurrency: () => {} };
  return ctx;
}

/** Sleek currency switcher pill for the navbar. */
export function CurrencySwitcher() {
  const { currency, setCurrency } = useCurrency();
  const [open, setOpen] = useState(false);
  const c = CURRENCIES[currency];

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card/60 px-3 py-1.5 text-sm font-medium backdrop-blur-md transition hover:border-primary/50 hover:bg-card"
      >
        <span className="text-base leading-none">{c.flag}</span>
        <span className="text-foreground">{c.symbol}</span>
        <span className="hidden text-muted-foreground sm:inline">{c.code}</span>
        <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <ul
            role="listbox"
            className="absolute right-0 z-40 mt-2 w-52 overflow-hidden rounded-xl border border-border/60 bg-card/95 p-1.5 shadow-2xl backdrop-blur-xl"
          >
            {CURRENCY_ORDER.map((code) => {
              const cur = CURRENCIES[code];
              const active = code === currency;
              return (
                <li key={code}>
                  <button
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setCurrency(code);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
                      active
                        ? "bg-accent text-accent-foreground"
                        : "text-foreground hover:bg-secondary"
                    }`}
                  >
                    <span className="text-base leading-none">{cur.flag}</span>
                    <span className="flex-1">
                      <span className="font-medium">{cur.code}</span>
                      <span className="ml-2 text-xs text-muted-foreground">{cur.name}</span>
                    </span>
                    <span className="font-semibold">{cur.symbol}</span>
                    {active && <Check className="h-4 w-4 text-primary" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

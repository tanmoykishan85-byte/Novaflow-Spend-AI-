export function Logo({ name = "Novaflow Spend AI" }: { name?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2 font-bold tracking-tight text-foreground">
      <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-pink-500 text-white shadow-[0_0_20px_rgba(59,130,246,0.5)] sm:h-9 sm:w-9">
        <span className="absolute inset-0 rounded-xl bg-white/20 animate-pulse" />
        <svg
          className="relative h-4 w-4 sm:h-5 sm:w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
      </span>
      <span className="truncate bg-gradient-to-r from-foreground via-foreground to-muted-foreground bg-clip-text text-sm text-transparent sm:text-base">
        {name}
      </span>
    </span>
  );
}

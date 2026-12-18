import { ShieldCheck } from "lucide-react";

export function Logo({ name = "Vexora AI" }: { name?: string }) {
  return (
    <span className="flex items-center gap-2 font-bold tracking-tight">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <ShieldCheck className="h-5 w-5" />
      </span>
      {name}
    </span>
  );
}

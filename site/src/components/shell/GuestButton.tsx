import { Button } from "@/components/ui/Button";
import { ArrowRight } from "@/components/ui/icons";

export function GuestButton({ next = "/app", label = "Try the demo", variant = "primary", className = "" }: { next?: string; label?: string; variant?: "primary" | "secondary"; className?: string }) {
  return (
    <form action="/api/guest" method="post" className={className}>
      <input type="hidden" name="next" value={next} />
      <Button type="submit" variant={variant} icon={<ArrowRight />} className="w-full sm:w-auto">
        {label}
      </Button>
    </form>
  );
}

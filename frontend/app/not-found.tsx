import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-2xl gap-4 px-4 py-24 text-center sm:px-6">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">
        The page you are looking for does not exist or has moved. Press{" "}
        <kbd className="rounded border bg-muted px-1.5 font-mono text-xs">/</kbd> to search all
        tools.
      </p>
      <div>
        <Button asChild>
          <Link href="/">Back to all tools</Link>
        </Button>
      </div>
    </div>
  );
}

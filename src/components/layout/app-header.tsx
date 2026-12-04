import { ListChecks } from "lucide-react";
import Link from "next/link";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-10 bg-primary text-primary-foreground">
      <div className="mx-auto flex h-14 w-full max-w-3xl items-center px-4 sm:px-6 lg:px-8">
        <Link
          href="/tasks"
          className="-mx-2 inline-flex h-11 items-center gap-2 rounded-lg px-2 font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
        >
          <ListChecks aria-hidden="true" className="size-5" />
          Task Manager
        </Link>
      </div>
    </header>
  );
}

import Link from "next/link";
import { ArrowRight, CalendarDays, Check, Sparkles } from "lucide-react";

const features = [
  "Check your agenda in plain language",
  "Find open time and schedule meetings",
  "Reschedule or cancel with calendar updates",
];

export default function Home() {
  return (
    <main className="app-shell-bg flex min-h-svh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Sparkles className="size-4" />
          </span>
          Meet Agent
        </Link>
        <Link
          href="/sign-in"
          className="rounded-full border border-border bg-card/70 px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
        >
          Sign in
        </Link>
      </header>

      <section className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-16 md:grid-cols-[1.1fr_0.9fr] md:py-24">
        <div className="max-w-2xl">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-sm font-medium text-primary">
            <CalendarDays className="size-4" /> Your calendar, in conversation
          </p>
          <h1 className="font-heading text-5xl font-semibold tracking-tight sm:text-6xl">
            Make time for what matters.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
            Ask about your schedule, find a free slot, or handle meeting changes
            with a calendar assistant that understands everyday language.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/sign-in"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-5 font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Get started <ArrowRight className="size-4" />
            </Link>
            <span className="text-sm text-muted-foreground">Connect Google Calendar to begin</span>
          </div>
        </div>

        <div className="rounded-3xl border border-border/70 bg-card/80 p-6 shadow-xl shadow-primary/5 sm:p-8">
          <div className="mb-6 flex items-center gap-3 border-b border-border/70 pb-5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Sparkles className="size-5" />
            </div>
            <div>
              <p className="font-semibold">Your meeting assistant</p>
              <p className="text-sm text-muted-foreground">Ready when you are</p>
            </div>
          </div>
          <ul className="space-y-4">
            {features.map((feature) => (
              <li key={feature} className="flex items-start gap-3 text-sm leading-6">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Check className="size-3.5" />
                </span>
                {feature}
              </li>
            ))}
          </ul>
          <p className="mt-7 rounded-2xl bg-muted/70 px-4 py-3 text-sm text-muted-foreground">
            “Find a free half hour tomorrow morning and set up a catch-up.”
          </p>
        </div>
      </section>
    </main>
  );
}

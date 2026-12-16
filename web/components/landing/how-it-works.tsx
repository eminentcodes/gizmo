import { Gamepad2, IdCard, Zap } from "lucide-react";

const STEPS = [
  {
    title: "Sit down once",
    icon: IdCard,
    copy: "Connect Adena and your Arcade Pass lives on the hub. Games played, win rate, XP, and streak travel with your address.",
  },
  {
    title: "Play any cabinet",
    icon: Gamepad2,
    copy: "Every registered realm writes to the same profile. A hot streak in Cards counts toward the same Hall of Fame as the next module.",
  },
  {
    title: "Settle in one transaction",
    icon: Zap,
    copy: "Winning hands return ugnot through Gno's native banker inside the settling call. No withdrawal queue and no custodian.",
  },
] as const;

export function HowItWorks() {
  return (
    <section className="border-y border-ink-700/60 bg-ink-950/40">
      <div className="wrap py-20 sm:py-24">
        <div className="grid gap-5 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="label text-lime">How Gizmo works</p>
            <h2 className="display mt-4 text-3xl text-paper sm:text-4xl">ONE PASS. EVERY CABINET.</h2>
          </div>
          <p className="text-sm leading-relaxed text-muted lg:col-span-5">
            The hub handles identity, progression, and ranking. A game module only has to be fun and
            report honest match results.
          </p>
        </div>

        <div className="mt-11 grid border-y border-ink-700/80 md:grid-cols-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className={`py-7 md:px-7 ${
                  index > 0 ? "border-t border-ink-700/80 md:border-l md:border-t-0" : ""
                } ${index === 0 ? "md:pl-0" : ""} ${index === 2 ? "md:pr-0" : ""}`}
              >
                <span className="grid h-11 w-11 place-items-center rounded-[12px] border border-lime/25 bg-lime/[0.08] text-lime">
                  <Icon size={20} />
                </span>
                <h3 className="display mt-6 text-lg text-paper">{step.title.toUpperCase()}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{step.copy}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

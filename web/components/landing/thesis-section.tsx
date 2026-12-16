const DATA_POINTS = [
  {
    stat: "93%",
    tone: "text-lime",
    copy: "of Web3 gaming projects are effectively dead. Teams keep funding open worlds before proving a fun core loop.",
  },
  {
    stat: "73%",
    tone: "text-gold",
    copy: "of players churn after day one. A shared lobby and cross-game pass give every new cabinet a running start.",
  },
  {
    stat: "90%+",
    tone: "text-sky",
    copy: "of new Web3 games come from small teams. Gizmo hands them profiles, escrow, rankings, and distribution on day one.",
  },
] as const;

export function ThesisSection() {
  return (
    <section className="wrap py-20 sm:py-24">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <p className="label text-lime">Why an arcade</p>
          <h2 className="display mt-4 text-3xl text-paper sm:text-4xl">SMALL GAMES. SHARP ECONOMICS.</h2>
          <p className="mt-5 text-sm leading-relaxed text-muted">
            Gizmo starts from the part of gaming that already works: a quick round, a clear score, and
            a reason to come back. The chain handles the rest.
          </p>
        </div>
        <div className="lg:col-span-8">
          <dl className="divide-y divide-ink-700/70 border-y border-ink-700/70">
            {DATA_POINTS.map((item) => (
              <div
                key={item.stat}
                className="grid gap-3 py-6 sm:grid-cols-[160px_1fr] sm:items-start sm:gap-8"
              >
                <dt className={`display text-4xl sm:text-[2.65rem] ${item.tone}`}>{item.stat}</dt>
                <dd className="max-w-xl text-sm leading-relaxed text-muted sm:pt-1.5 sm:text-base">
                  {item.copy}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 font-mono text-[0.66rem] leading-relaxed text-muted/80">
            Figures from the Gizmo product brief: Web3 gaming post-mortems, casual retention benchmarks,
            and indie launch share.
          </p>
        </div>
      </div>
    </section>
  );
}

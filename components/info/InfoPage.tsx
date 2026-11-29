import type { ReactNode } from "react";

/** Shared frame for the plain help pages (shipping & returns, FAQ). */
export default function InfoPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="bg-ibd-cream py-10 md:py-16">
      <div className="mx-auto max-w-3xl px-6">
        <p className="font-body mb-3 text-xs font-bold uppercase tracking-[0.18em] text-ibd-navy">
          {eyebrow}
        </p>
        <h1 className="font-heading mb-3 text-3xl leading-tight text-ibd-dark md:text-4xl">
          {title}
        </h1>
        <p className="font-body mb-10 text-base leading-relaxed text-gray-600">{intro}</p>
        <div className="space-y-6">{children}</div>
      </div>
    </div>
  );
}

export function InfoCard({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-heading` : undefined}
      className="scroll-mt-24 rounded-3xl bg-white p-6 shadow-sm md:p-8"
    >
      <h2
        id={id ? `${id}-heading` : undefined}
        className="font-heading mb-3 text-xl text-ibd-dark md:text-2xl"
      >
        {title}
      </h2>
      <div className="font-body space-y-3 text-base leading-relaxed text-gray-700 [&_a]:font-semibold [&_a]:text-ibd-navy [&_a]:underline [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

import type { ReactNode } from "react";
import { Notice } from "@/components/ui/feedback";
import { site } from "@/lib/site";

export function Legal({ title, sections }: { title: string; sections: { heading: string; body: ReactNode }[] }) {
  return (
    <article className="wrap py-14 sm:py-20">
      <div className="max-w-2xl">
        <h1 className="text-4xl sm:text-5xl">{title}</h1>
        {!site.legalReviewed && <Notice className="mt-8">This is a draft. It describes how the product works today and is awaiting legal review before launch.</Notice>}
        {sections.map((s) => (
          <section key={s.heading} className="mt-10">
            <h2 className="text-2xl">{s.heading}</h2>
            <div className="mt-3 space-y-4 leading-relaxed text-ink [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">{s.body}</div>
          </section>
        ))}
      </div>
    </article>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/Container";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { VisitForm } from "@/components/visits/VisitForm";
import { photoBodyStyle, photoTitleStyle } from "@/lib/styles/landing";

export const metadata: Metadata = {
  title: "Book a visit",
  description:
    "Ask to meet a puppy. We confirm the time and share the address only after we reach out.",
};

export default function VisitsPage() {
  return (
    <main className="min-h-screen">
      <LandingHeader pupsAnchorId="pups" cta={{ label: "View puppies →", href: "/dogs" }} />
      <Container size="md" className="pb-12 sm:pb-14 lg:pb-16">
        <section className="mt-10 sm:mt-12 lg:mt-14">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl" style={photoTitleStyle}>
            Book a visit
          </h1>
          <p className="mt-3 max-w-[60ch] text-sm leading-relaxed sm:text-base" style={photoBodyStyle}>
            Come meet a puppy. Tell us when you&apos;re free. We&apos;ll reach out to confirm the time
            and share the address — nothing is booked until we say so.
          </p>
          <div className="relative mt-6 rounded-3xl border border-amber-950/12 bg-[rgba(255,252,248,0.96)] p-6 sm:p-7">
            <Suspense fallback={<p className="text-sm text-ink-secondary">Loading visit times…</p>}>
              <VisitForm />
            </Suspense>
          </div>
        </section>
      </Container>
      <SiteFooter />
    </main>
  );
}

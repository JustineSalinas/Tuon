"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion, useInView } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  Clock,
  Globe2,
  GraduationCap,
  Languages,
  Target,
} from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";
import { SmoothScroll } from "@/components/marketing/smooth-scroll";
import { SiteHeader } from "@/components/marketing/site-header";
import { SkipLink } from "@/components/ui/skip-link";
import { siteUrl } from "@/lib/site";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Faq } from "@/components/marketing/faq";
import { Testimonials } from "@/components/marketing/testimonials";
import {
  DeviceLineup,
  NativeAppsNotice,
} from "@/components/marketing/device-showcase";
import { SetupFlow } from "@/components/marketing/setup-flow";
import { HeroDashboard } from "@/components/marketing/hero-dashboard";
import { PaperCreature } from "@/components/brand/paper-creature";
import { ASK_INPUT_ID, AskTuon } from "@/components/marketing/ask-tuon";
import { TalaPerch } from "@/components/marketing/tala";
import { TuonMark } from "@/components/brand/logo";
import { CREATURE_NAME } from "@/lib/brand";
import type { Messages } from "@/lib/i18n/en";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Plan } from "@/lib/types";
import {
  GENERATION_EXPLAINER,
  PLANS,
  PLAN_ORDER,
  annualFreeMonths,
  annualMonthlyEquivalent,
} from "@/lib/ai/config";

/**
 * SoftwareApplication structured data.
 *
 * The one piece of this page search engines cannot infer from prose — that
 * this is a specific, ratable, priced piece of software, not an article
 * about one. Every field is a fact already true elsewhere in the codebase
 * (the name, the free tier's real price from `PLANS`) rather than invented
 * for the schema; there is deliberately no `aggregateRating` or `review`
 * here, for the same reason the landing page itself carries no testimonials
 * — fabricating social proof is worse than shipping without it, and that is
 * exactly as true in JSON a crawler reads as it is in prose a visitor does.
 */
const productJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Tuón",
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  url: siteUrl(),
  description:
    "Paste your class notes. Tuón turns them into flashcards and practice quizzes, then schedules your reviews so things actually stick. Built for Senior High, college and licensure-exam students everywhere.",
  offers: {
    "@type": "Offer",
    price: PLANS.free.usdMonthly,
    priceCurrency: "USD",
  },
};

export default function LandingPage() {
  return (
    <SmoothScroll>
      {/* Locked to light + the brand's own terracotta regardless of the
          visitor's own palette or light/dark preference — those are
          per-student app settings, read from localStorage or their profile,
          and have no business leaking into the one page a signed-out
          visitor sees before they have either.

          `.force-light` redeclares EVERY token :root defines, not just the
          handful this page's own styles reach for. An earlier version of
          this used `data-palette="terracotta"` instead, which only
          overrides the palette-bearing subset (primary, accent, ring…) —
          exactly enough to pass a casual look, and not enough for a
          visitor whose account has dark mode saved: `.dark` on <html>
          still won for every OTHER token (--foreground, --sidebar*…), so
          their own near-white text rendered on this page's cream
          background, nearly invisible except for the handful of colours
          that WERE overridden. See `.force-light`'s own comment in
          globals.css. */}
      <div
        className="force-light bg-background text-foreground flex min-h-dvh flex-col"
      >
        {/* Static, self-authored JSON — the same trusted-content pattern
            layout.tsx already uses for its own pre-paint scripts. next/script
            was tried here and made things worse: its default strategy never
            renders into the server HTML at all, which would have dropped
            this structured data from what crawlers actually see. Back to a
            plain script tag, which does SSR correctly — see the real
            hydration-mismatch investigation this is part of. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
        />
        <SkipLink />
        <SiteHeader />
        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          <Hero />
          <EveryDevice />
          <BuiltForPH />
          <Pricing />
          <TestimonialsSection />
          <FaqSection />
          <AskTuon />
          <FinalCta />
        </main>
        <SiteFooter />
      </div>
    </SmoothScroll>
  );
}

function Hero() {
  const { t } = useI18n();

  return (
    <section className="relative overflow-hidden">
      {/* Two large, very soft blobs in the brand's own sage and terracotta —
          the only colour in an otherwise flat cream field, there so the
          neumorphic cards below have something besides their own shadows to
          sit against. Blurred enough that they read as light rather than
          shape, and placed behind everything else. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div
          className="absolute -top-24 -left-32 size-[32rem] rounded-full opacity-60 blur-3xl"
          style={{ background: "color-mix(in oklch, var(--success) 30%, transparent)" }}
        />
        <div
          className="absolute -top-10 -right-24 size-[28rem] rounded-full opacity-50 blur-3xl"
          style={{ background: "color-mix(in oklch, var(--primary) 26%, transparent)" }}
        />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pt-20 md:px-8 md:pt-28">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto max-w-3xl text-center"
        >
          <Badge className="neu-raised-sm text-foreground gap-2 border-none px-4 py-2">
            <Brain className="text-primary size-4" aria-hidden="true" />
            {t.marketing.hero.badge}
          </Badge>

          {/* Two facts, in the same soft-raised surface as every other card
              on the page — the honest version of a reviewer-avatar cluster:
              what she's called and what the free tier includes, rather than
              invented people. A row in normal flow, not floated against the
              headline: the headline's own wrap point moves with viewport
              width and font load, and an absolutely-positioned chip has no
              way to know where that will land. */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <FloatingFact
              icon={<PaperCreature state="idle" className="size-7" />}
              label={CREATURE_NAME}
              sublabel={t.marketing.hero.askTala(CREATURE_NAME)}
              delay={0.5}
            />
            <FloatingFact
              icon={<Check className="text-success size-4" />}
              label={t.marketing.hero.freeForever(PLANS.free.monthlyGenerations).split("·")[1]?.trim()}
              sublabel={t.marketing.hero.freeForever(PLANS.free.monthlyGenerations).split("·")[0]?.trim()}
              delay={0.65}
            />
          </div>

          <h1 className="font-display mt-6 text-4xl leading-[1.03] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            {t.marketing.hero.headline}
            <span className="text-primary">
              {t.marketing.hero.headlineAccent}
            </span>
          </h1>

          <p className="text-muted-foreground mx-auto mt-6 max-w-xl text-lg leading-relaxed text-balance">
            {t.marketing.hero.body}
          </p>

          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              className="neu-raised-primary text-base shadow-none"
              render={<Link href="/signup" />}
            >
              {t.marketing.hero.startFree}
              <ArrowRight />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="neu-raised-sm border-none text-base"
              render={<Link href="/login" />}
            >
              {t.marketing.hero.haveAccount}
            </Button>
          </div>

          <p className="text-muted-foreground mt-4 text-sm">
            {t.marketing.hero.freeForever(PLANS.free.monthlyGenerations)}
          </p>
        </motion.div>

        {/* The product itself, running, directly under the promise about it —
            in the same soft-raised surface as the rest of the hero. */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto mt-14 w-full md:mt-16"
        >
          <div className="neu-raised rounded-3xl p-2">
            <HeroDashboard />
          </div>
        </motion.div>
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pb-16 md:px-8 md:pb-20">
        {/* Meaning of the name */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-20 flex flex-col gap-6 border-t pt-8 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-4">
            <TuonMark className="text-primary mt-1 size-6 shrink-0" />
            <p className="text-muted-foreground max-w-lg leading-relaxed">
              <span className="text-foreground font-display text-lg font-semibold">
                tuón
              </span>{" "}
              — {t.marketing.hero.meaning}
            </p>
          </div>

          {/* Beside the definition, because that is the one spot in the hero
              about understanding rather than selling. Kept general on purpose:
              naming a single question ("does it cover your subject?") tells
              someone whose question is different that this is not for them. */}
          <Link
            href="#ask"
            // The scroll already worked; this is what makes it arrive IN the
            // chat rather than beside it. `preventScroll` so the caret lands
            // without a second jump fighting the smooth scroll on its way.
            onClick={() =>
              document
                .getElementById(ASK_INPUT_ID)
                ?.focus({ preventScroll: true })
            }
            className="neu-raised-sm group inline-flex shrink-0 items-center gap-3 rounded-full py-2 pr-5 pl-2.5 transition-transform hover:scale-[1.02]"
          >
            <PaperCreature state="idle" className="size-9 shrink-0" />
            <span className="text-sm font-medium">
              {t.marketing.hero.haveAQuestion}
              <span className="text-muted-foreground block text-xs font-normal">
                {t.marketing.hero.askTala(CREATURE_NAME)}
              </span>
            </span>
            <ArrowRight className="text-muted-foreground group-hover:text-primary size-4 shrink-0 transition-colors" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

/**
 * A fact, floating beside the headline in a small raised pill — the honest
 * stand-in for a cluster of reviewer avatars. See its call sites for which
 * two facts.
 */
function FloatingFact({
  icon,
  label,
  sublabel,
  delay,
}: {
  icon: React.ReactNode;
  label?: string;
  sublabel?: string;
  delay: number;
}) {
  if (!label) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className="neu-raised-sm flex items-center gap-2.5 rounded-2xl py-2 pr-4 pl-2.5"
    >
      <span className="bg-background flex size-8 shrink-0 items-center justify-center rounded-full">
        {icon}
      </span>
      <span className="text-left">
        <span className="block text-sm font-medium whitespace-nowrap">{label}</span>
        {sublabel ? (
          <span className="text-muted-foreground block text-xs whitespace-nowrap">
            {sublabel}
          </span>
        ) : null}
      </span>
    </motion.div>
  );
}

function TestimonialsSection() {
  const { t } = useI18n();

  return (
    <Section
      id="testimonials"
      eyebrow={t.marketing.testimonials.eyebrow}
      title={t.marketing.testimonials.title}
      muted
    >
      <Reveal>
        <p className="text-muted-foreground mt-4 max-w-2xl leading-relaxed">
          {t.marketing.testimonials.body}
        </p>
      </Reveal>
      <Reveal delay={0.05}>
        <div className="mt-8">
          <Testimonials />
        </div>
      </Reveal>
    </Section>
  );
}

function FaqSection() {
  const { t } = useI18n();

  return (
    <Section
      id="faq"
      eyebrow={t.marketing.faq.eyebrow}
      title={t.marketing.faq.title}
    >
      <Reveal>
        <Faq />
      </Reveal>
    </Section>
  );
}

function EveryDevice() {
  const { t } = useI18n();

  return (
    <Section
      id="devices"
      eyebrow={t.marketing.devices.eyebrow}
      title={t.marketing.devices.title}
      tint="sage"
    >
      <Reveal>
        <p className="text-muted-foreground mt-4 max-w-2xl leading-relaxed">
          {t.marketing.devices.body}
        </p>
      </Reveal>
      <Reveal delay={0.05}>
        <DeviceLineup />
      </Reveal>
      <Reveal delay={0.1}>
        <NativeAppsNotice />
      </Reveal>
    </Section>
  );
}

/** One icon per point, assigned by position so each row reads as distinct rather than a repeated bullet. */
const POINT_ICONS = [GraduationCap, BookOpen, Target, Globe2, Languages];

function PointGroup({
  label,
  items,
  iconOffset,
}: {
  label: string;
  items: string[];
  /** Where this group's items start in the shared icon sequence. */
  iconOffset: number;
}) {
  return (
    <div>
      <p className="text-muted-foreground text-xs font-medium tracking-widest uppercase">
        {label}
      </p>
      <ul className="mt-3 space-y-2">
        {items.map((item, i) => {
          const Icon = POINT_ICONS[(iconOffset + i) % POINT_ICONS.length];
          return (
            <li
              key={item}
              tabIndex={0}
              className="neu-raised-sm neu-interactive group flex gap-3 rounded-xl p-3.5 outline-none"
            >
              <span className="bg-accent group-hover:bg-primary grid size-7 shrink-0 place-items-center rounded-full transition-colors">
                <Icon
                  className="text-primary group-hover:text-primary-foreground size-4 transition-colors"
                  aria-hidden="true"
                />
              </span>
              <span className="text-sm leading-relaxed">{item}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function BuiltForPH() {
  const { t } = useI18n();
  const points = t.marketing.local.points;
  const ph = points.filter((p) => p.ph).map((p) => p.text);
  const everywhere = points.filter((p) => !p.ph).map((p) => p.text);

  return (
    <Section
      id="local"
      eyebrow={t.marketing.local.eyebrow}
      title={t.marketing.local.title}
      muted
      perch={
        // Inside the section, not straddling its top border: the header is
        // sticky, so anything perched on that border gets sliced in half the
        // moment the section scrolls up under it.
        <TalaPerch
          state="thinking"
          studying
          className="top-6 right-8 size-24 lg:right-16 lg:size-28"
        />
      }
    >
      {/* Upfront: what Tuón actually is, before this section narrows to the
          one thing it's about — curriculum fit. A reader who lands here
          first, from a search result or a shared link, should not need the
          hero to know what the product does. */}
      <Reveal>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed font-medium">
          {t.marketing.local.lede}
        </p>
      </Reveal>

      <Reveal delay={0.03}>
        <p className="text-muted-foreground mt-4 max-w-2xl leading-relaxed">
          {t.marketing.local.body}
        </p>
      </Reveal>

      <div className="mt-10 grid gap-8 sm:grid-cols-2 sm:gap-10">
        <Reveal delay={0.05}>
          <PointGroup label={t.marketing.local.phLabel} items={ph} iconOffset={0} />
        </Reveal>
        <Reveal delay={0.1}>
          <PointGroup
            label={t.marketing.local.everywhereLabel}
            items={everywhere}
            iconOffset={ph.length}
          />
        </Reveal>
      </div>

      {/* The payoff, stated plainly rather than left for the reader to
          infer from the feature list above it. */}
      <Reveal delay={0.12}>
        <p className="border-primary/30 bg-background/60 mt-8 max-w-2xl rounded-xl border border-dashed p-4 text-sm leading-relaxed">
          {t.marketing.local.impact}
        </p>
      </Reveal>

      <Reveal delay={0.15}>
        <SetupFlow />
      </Reveal>
    </Section>
  );
}

function Pricing() {
  const { t } = useI18n();
  const [annual, setAnnual] = useState(false);
  const freeMonths = annualFreeMonths("plus");

  return (
    <Section
      id="pricing"
      eyebrow={t.marketing.pricing.eyebrow}
      title={t.marketing.pricing.title}
      tint="primary"
    >
      <Reveal>
        <p className="text-muted-foreground mt-4 max-w-xl leading-relaxed">
          {t.marketing.pricing.bodyBefore}{" "}
          <span className="text-foreground font-medium">
            {t.marketing.pricing.studySet}
          </span>{" "}
          {t.marketing.pricing.bodyAfter(GENERATION_EXPLAINER)}
        </p>
      </Reveal>

      {/* Billing period */}
      <Reveal delay={0.05}>
        <div
          role="group"
          aria-label={t.marketing.pricing.billingPeriod}
          className="bg-secondary mt-8 inline-flex rounded-full p-1"
        >
          {[
            { label: t.marketing.pricing.monthly, value: false },
            { label: t.marketing.pricing.yearly(freeMonths), value: true },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              onClick={() => setAnnual(option.value)}
              aria-pressed={annual === option.value}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm transition-colors",
                annual === option.value
                  ? "bg-background text-foreground font-medium shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </Reveal>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {PLAN_ORDER.map((planId, index) => (
          <Reveal key={planId} delay={index * 0.08}>
            <PlanCard planId={planId} annual={annual} t={t} />
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.2}>
        <p className="text-muted-foreground mt-6 text-xs leading-relaxed">
          {t.marketing.pricing.footnote}
        </p>
      </Reveal>
    </Section>
  );
}

function PlanCard({
  planId,
  annual,
  t,
}: {
  planId: Plan;
  annual: boolean;
  t: Messages;
}) {
  const plan = PLANS[planId];
  const isFree = plan.phpMonthly === 0;
  const perMonth = annual ? annualMonthlyEquivalent(planId) : plan.phpMonthly;

  return (
    <div
      className={cn(
        "neu-raised-sm flex h-full flex-col rounded-2xl p-7",
        plan.highlighted && "ring-primary/40 ring-2 lg:-my-2 lg:py-9",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-xl font-semibold tracking-tight">
          {plan.name}
        </h3>
        {plan.highlighted ? (
          <Badge>{t.marketing.pricing.mostPopular}</Badge>
        ) : null}
      </div>

      <div className="font-display mt-3 text-4xl font-semibold">
        ₱{perMonth}
        {isFree ? null : (
          <span className="text-muted-foreground text-lg font-normal">
            {t.marketing.pricing.perMonth}
          </span>
        )}
      </div>

      <p className="text-muted-foreground mt-2 min-h-10 text-sm leading-relaxed">
        {annual && plan.phpAnnual
          ? t.marketing.pricing.billedAnnually(
              plan.phpAnnual.toLocaleString(t.common.dateLocale),
            )
          : t.plans[planId].tagline}
      </p>

      <ul className="mt-6 space-y-3 text-sm">
        {t.plans[planId].features.map((feature) => (
          <PricingRow key={feature}>{feature}</PricingRow>
        ))}
        {plan.plannedFeatures.map((feature) => (
          <PricingRow
            key={feature}
            planned
            soonLabel={t.marketing.pricing.soon}
          >
            {feature}
          </PricingRow>
        ))}
      </ul>

      <div className="mt-8 pt-2 [&>*]:w-full">
        {isFree ? (
          <Button variant="outline" size="lg" render={<Link href="/signup" />}>
            {t.marketing.pricing.startFree}
          </Button>
        ) : (
          <Button
            size="lg"
            variant="outline"
            disabled
            // The default Button's disabled state is a 50%-opacity fade,
            // which blends a coloured variant toward the page background
            // and quietly drops it below readable contrast — exactly what
            // happened to the highlighted plan's "Coming soon" button here.
            // A solid muted surface stays legible regardless of variant.
            className="disabled:bg-secondary disabled:text-muted-foreground disabled:opacity-100"
          >
            {t.marketing.pricing.comingSoon}
          </Button>
        )}
      </div>
    </div>
  );
}

function PricingRow({
  children,
  planned,
  soonLabel,
}: {
  children: React.ReactNode;
  planned?: boolean;
  soonLabel?: string;
}) {
  return (
    <li className={cn("flex gap-2.5", planned && "text-muted-foreground")}>
      {planned ? (
        <Clock className="mt-0.5 size-4 shrink-0" />
      ) : (
        <Check
          className="text-primary mt-0.5 size-4 shrink-0"
          strokeWidth={3}
        />
      )}
      <span>
        {children}
        {planned ? <span className="ml-1 text-xs">{soonLabel}</span> : null}
      </span>
    </li>
  );
}

function FinalCta() {
  const { t } = useI18n();

  return (
    // The one place on the page that inverts to ink-on-paper instead of
    // paper-on-ink — "cream paper, warm charcoal ink" is literally how the
    // brand's own colour system describes itself (globals.css), and the
    // close is the one moment that earns being the dark side of that pair
    // rather than another pale section like everything above it.
    <section className="bg-foreground text-background">
      <div className="mx-auto max-w-6xl px-4 py-24 text-center md:px-8 md:py-32">
        <Reveal>
          {/* No mark here. The Ask section directly above already shows Tala,
              and a second owl one screen later reads as a stutter — the closing
              line is stronger arriving on its own than under a logo the reader
              has already seen twice on the way down. */}
          <h2 className="font-display mx-auto max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            {t.marketing.finalCta.title}
          </h2>
          <p
            className="mx-auto mt-5 max-w-md leading-relaxed"
            style={{ color: "color-mix(in oklch, var(--background) 65%, transparent)" }}
          >
            {t.marketing.finalCta.body}
          </p>
          <Button
            size="lg"
            className="neu-raised-primary mt-9 text-base shadow-none"
            render={<Link href="/signup" />}
          >
            {t.marketing.finalCta.action}
            <ArrowRight />
          </Button>
          <p
            className="mt-4 text-sm"
            style={{ color: "color-mix(in oklch, var(--background) 55%, transparent)" }}
          >
            {t.marketing.finalCta.note}
          </p>
        </Reveal>
      </div>
    </section>
  );
}

function Section({
  id,
  eyebrow,
  title,
  children,
  muted,
  tint,
  perch,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  children: React.ReactNode;
  muted?: boolean;
  /** A faint colour wash in one corner — the hero's blobs, dialled down,
   * so the page reads as more than one long cream field without every
   * section competing for the same attention. Used sparingly. */
  tint?: "sage" | "primary";
  /** Optional <TalaPerch>, positioned against this section's own box. */
  perch?: React.ReactNode;
}) {
  return (
    <section
      id={id}
      // Clears the sticky header, so an anchor does not land under it. No
      // hard border between sections — the soft-UI hero set the rule that
      // surfaces separate by shadow and colour wash, not a ruled line.
      className={cn(
        "relative scroll-mt-16 overflow-hidden",
        muted ? "bg-secondary/40" : "",
      )}
    >
      {tint ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-32 -z-10 size-[30rem] rounded-full opacity-50 blur-3xl"
          style={{
            background: `color-mix(in oklch, var(--${tint === "sage" ? "success" : "primary"}) 22%, transparent)`,
          }}
        />
      ) : null}
      {perch}
      <div className="mx-auto max-w-6xl px-4 py-20 md:px-8 md:py-28">
        <Reveal>
          <div className="text-primary text-xs font-medium tracking-widest uppercase">
            {eyebrow}
          </div>
          <h2 className="font-display mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {title}
          </h2>
        </Reveal>
        {children}
      </div>
    </section>
  );
}

/** Fades content in as it scrolls into view. */
function Reveal({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <motion.div
      ref={ref}
      data-reveal=""
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

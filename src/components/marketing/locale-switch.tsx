"use client";

import { Languages } from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";
import { isReady, offeredLocales } from "@/lib/i18n/locales";
import { setStoredLocale } from "@/lib/i18n/locale-store";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

/**
 * Language, in the footer.
 *
 * A dropdown defaulting to the visitor's current language (English unless
 * they have already chosen otherwise), rather than every offered language
 * shown as its own button — the toggle-pill version stopped scaling the
 * moment a third language joined the two it was built for, and a footer is
 * not the place for a growing row of buttons.
 *
 * Writes straight to the mirror rather than going through the profile,
 * because the visitor reading this has no account yet — that is the whole
 * point of it being on the landing page. Once they sign in, the profile wins
 * and this choice is carried up into it by the provider.
 *
 * Each language is named IN ITSELF. Nobody scanning for their own language
 * looks for the English word for it, and a picker that says "Filipino" to
 * someone who reads Filipino is a picker written for the person who built it.
 *
 * An unreviewed draft is shown and MARKED rather than hidden, which is the
 * rule `locales.ts` sets and the reason it can be reviewed at all: the person
 * checking the Filipino has to read it inside the running app, on the screens
 * the words actually appear on. The marker is what stops anyone mistaking a
 * draft for finished.
 */
export function LocaleSwitch({ className }: { className?: string }) {
  const { t, locale } = useI18n();
  const options = offeredLocales();

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Languages className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
      <span className="sr-only" id="locale-switch-label">
        {t.marketing.footer.language}
      </span>

      <Select
        value={locale}
        onValueChange={(next) => next && setStoredLocale(next as (typeof options)[number]["id"])}
      >
        <SelectTrigger
          aria-labelledby="locale-switch-label"
          className="h-8 w-auto gap-1.5 rounded-full border-none px-3 text-xs"
        >
          <SelectValue>
            {(value: string | null) =>
              options.find((o) => o.id === value)?.label ?? value ?? ""
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              <span className="flex items-center gap-2">
                {option.label}
                {isReady(option.id) ? null : (
                  <span className="bg-secondary text-muted-foreground rounded-sm px-1 py-px text-[10px] tracking-wide uppercase">
                    {t.marketing.footer.draft}
                  </span>
                )}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

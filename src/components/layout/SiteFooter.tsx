import Link from "next/link";
import { PrivacySettingsButton } from "@/components/analytics/PrivacySettingsButton";
import { footerNav, site } from "@/content/site";
import { Arrow, LinkButton } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { getSettings } from "@/lib/server/settings";

/** Contact details: environment variables, then CRM settings, then the company portfolio PDF (cached). */
export async function SiteFooter() {
  const contact = await getSettings();
  return (
    <footer id="site-footer" className="relative border-t border-white/10 bg-navy-950">
      {/* a single electric practical along the top edge */}
      <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-electric-400/70 to-transparent" />
      <Container className="grid gap-14 py-20 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr] lg:gap-10">
        <div>
          <p className="heading-headline max-w-[22ch] text-white">{site.tagline}</p>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-cream-100/60">
            Engineering, content and growth under one roof, so the product, the story and the acquisition engine are built together.
          </p>
          <LinkButton href="/contact" className="mt-8">
            Start a project <Arrow />
          </LinkButton>
        </div>
        {footerNav.map((group) => (
          <nav key={group.heading} aria-label={`Footer: ${group.heading}`}>
            <p className="eyebrow text-cream-100/55">{group.heading}</p>
            <ul className="mt-5 space-y-3.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="tap-link text-[0.95rem] text-cream-100/80 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div>
          <p className="eyebrow text-cream-100/55">Contact</p>
          <ul className="mt-5 space-y-3.5 text-[0.95rem] text-cream-100/80">
            {contact.contactEmail && (
              <li>
                <a href={`mailto:${contact.contactEmail}`} className="tap-link transition-colors hover:text-white">
                  {contact.contactEmail}
                </a>
              </li>
            )}
            {contact.phones.map((ph) => (
              <li key={ph}>
                <a href={`tel:${ph.replace(/[^\d+]/g, "")}`} className="tap-link transition-colors hover:text-white">
                  {ph}
                </a>
              </li>
            ))}
            {contact.instagramUrl && (
              <li>
                <a href={contact.instagramUrl} target="_blank" rel="noopener noreferrer" className="tap-link transition-colors hover:text-white">
                  Instagram <span aria-hidden>↗</span>
                </a>
              </li>
            )}
            {contact.address && <li className="text-sm text-cream-100/60">{contact.address}</li>}
          </ul>
        </div>
      </Container>
      <Container className="flex flex-col gap-3 border-t border-white/10 py-6 text-xs text-cream-100/55 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <p>© {site.name}. All rights reserved.</p>
          <Link href="/privacy" className="tap-link hover:text-white">
            Privacy notice
          </Link>
          <PrivacySettingsButton />
        </div>
        <Link href="/contact" className="tap-link hover:text-white">
          Start a project
        </Link>
      </Container>
    </footer>
  );
}

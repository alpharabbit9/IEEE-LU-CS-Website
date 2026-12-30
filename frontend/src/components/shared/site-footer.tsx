import Image from 'next/image';
import { NavLink } from '@/components/navigation/nav-link';
import { chapterContact } from '@/features/settings/chapter-contact';
import type { NavItem } from '@/features/settings/types';

interface SiteFooterProps {
  chapterName: string;
  /** Public settings (`chapter.*`, `footer.copyright`); missing keys are simply not shown. */
  settings: Record<string, string | null>;
  /** FOOTER navigation: each top-level heading is a column (prd.md §5.2, FOOT-01). */
  items: NavItem[];
}

const LINK =
  'inline-flex min-h-11 items-center type-body text-secondary underline-offset-4 lg:min-h-8 hover:text-primary hover:underline';

/**
 * Columns from the FOOTER navigation, then Contact from the settings, then the base row. Columns
 * and Contact appear only with content, so an unconfigured footer is just the base row. Privacy
 * Policy and Terms are not linked: those pages do not exist (NC-14).
 */
export function SiteFooter({ chapterName, settings, items }: SiteFooterProps) {
  const columns = items.filter((item) => item.children.length > 0);
  const looseLinks = items.filter(
    (item) => item.children.length === 0 && item.url !== null,
  );
  const { email, place, social } = chapterContact(settings);
  const hasContact = Boolean(email || place || social.length > 0);
  const hasLinks = columns.length > 0 || looseLinks.length > 0;
  const copyright =
    settings['footer.copyright'] ??
    `© ${new Date().getFullYear()} ${chapterName}`;

  return (
    <footer className="border-t border-border">
      {(hasLinks || hasContact) && (
        <div className="page-container quiet grid grid-cols-2 gap-x-md gap-y-lg py-2xl lg:grid-cols-4 lg:gap-xl [--quiet-x:0px]">
          {hasLinks && (
            <nav
              aria-label="Footer"
              className="max-lg:contents lg:col-span-3 lg:grid lg:grid-cols-3 lg:gap-xl"
            >
              {looseLinks.length > 0 && (
                <ul className="flex flex-col">
                  {looseLinks.map((item) => (
                    <li key={item.id}>
                      <NavLink url={item.url ?? '/'} className={LINK}>
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
              {columns.map((column) => (
                <section key={column.id} className="flex flex-col gap-sm">
                  <h2 className="type-h4 text-primary">
                    {column.url ? (
                      <NavLink url={column.url} className="hover:underline">
                        {column.label}
                      </NavLink>
                    ) : (
                      column.label
                    )}
                  </h2>
                  <ul className="flex flex-col">
                    {column.children.map((child) => (
                      <li key={child.id}>
                        <NavLink url={child.url ?? '/'} className={LINK}>
                          {child.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </nav>
          )}
          {hasContact && (
            <section className="flex min-w-0 flex-col gap-sm break-words">
              <h2 className="type-h4 text-primary">Contact</h2>
              <ul className="flex flex-col">
                {email && (
                  <li>
                    <a href={`mailto:${email}`} className={LINK}>
                      {email}
                    </a>
                  </li>
                )}
                {social.map(({ url, label }) => (
                  <li key={label}>
                    <a href={url} rel="noopener noreferrer" className={LINK}>
                      {label}
                    </a>
                  </li>
                ))}
                {place && (
                  <li>
                    <address className="py-sm type-body lg:py-xs text-secondary not-italic">
                      {place}
                    </address>
                  </li>
                )}
              </ul>
            </section>
          )}
        </div>
      )}
      <div className="inverse-surface">
        <div className="page-container flex flex-col items-start gap-md py-lg sm:flex-row sm:items-center sm:justify-between">
          <Image
            src="/assets/brand/ieeelogo.png"
            alt={chapterName}
            width={500}
            height={175}
            className="h-2xl w-auto"
          />
          <p className="type-small text-inverse">{copyright}</p>
        </div>
      </div>
    </footer>
  );
}

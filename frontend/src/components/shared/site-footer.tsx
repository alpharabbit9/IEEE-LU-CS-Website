import Image from 'next/image';
import { NavLink } from '@/components/navigation/nav-link';
import type { NavItem } from '@/features/settings/types';

interface SiteFooterProps {
  chapterName: string;
  /** Public settings (`chapter.*`, `footer.copyright`); missing keys are simply not shown. */
  settings: Record<string, string | null>;
  /** FOOTER navigation: each top-level heading is a column (prd.md §5.2, FOOT-01). */
  items: NavItem[];
}

const SOCIAL = [
  { key: 'chapter.facebook', label: 'Facebook' },
  { key: 'chapter.linkedin', label: 'LinkedIn' },
  { key: 'chapter.github', label: 'GitHub' },
] as const;

const LINK =
  'type-body text-secondary underline-offset-4 hover:text-primary hover:underline';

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
  const email = settings['chapter.email'];
  const place = [settings['chapter.address'], settings['chapter.location']]
    .filter(Boolean)
    .join(', ');
  const social = SOCIAL.flatMap(({ key, label }) => {
    const url = settings[key];
    return url ? [{ url, label }] : [];
  });
  const hasContact = Boolean(email || place || social.length > 0);
  const hasLinks = columns.length > 0 || looseLinks.length > 0;
  const copyright =
    settings['footer.copyright'] ??
    `© ${new Date().getFullYear()} ${chapterName}`;

  return (
    <footer className="border-t border-border">
      {(hasLinks || hasContact) && (
        <div className="page-container grid gap-xl py-2xl lg:grid-cols-4">
          {hasLinks && (
            <nav
              aria-label="Footer"
              className="grid gap-xl sm:grid-cols-2 lg:col-span-3 lg:grid-cols-3"
            >
              {looseLinks.length > 0 && (
                <ul className="flex flex-col gap-sm">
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
                  <ul className="flex flex-col gap-sm">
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
            <section className="flex flex-col gap-sm">
              <h2 className="type-h4 text-primary">Contact</h2>
              <ul className="flex flex-col gap-sm">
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
                    <address className="type-body text-secondary not-italic">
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

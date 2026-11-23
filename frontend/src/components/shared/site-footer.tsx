import { CHAPTER_NAME } from '@/lib/site';

// No links yet; Phase 09 builds the real footer from settings and navigation.
export function SiteFooter() {
  return (
    <footer className="border-border border-t">
      <div className="page-container py-lg">
        <p className="type-small text-secondary">
          &copy; {new Date().getFullYear()} {CHAPTER_NAME}
        </p>
      </div>
    </footer>
  );
}

import { AsciiCity } from './AsciiCity';
import { Wordmark } from './marks';

const REPO = 'https://github.com/BRGOVIND/REDFORGE';
const BLOB = `${REPO}/blob/main`;

interface Link {
  label: string;
  href: string;
  external?: boolean;
}

interface Column {
  title: string;
  links: Link[];
}

const COLUMNS: Column[] = [
  {
    title: 'Platform',
    links: [
      { label: 'Features', href: '#product-tour' },
      { label: 'Workflow', href: '#how' },
      { label: 'Downloads', href: '#download' },
      { label: 'Roadmap', href: `${BLOB}/docs/release-readiness-audit.md`, external: true },
      { label: 'Release Notes', href: `${BLOB}/RELEASE_NOTES.md`, external: true },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Installation Guide', href: `${BLOB}/docs/installation.md`, external: true },
      { label: 'Getting Started', href: `${BLOB}/docs/quickstart.md`, external: true },
      { label: 'FAQ', href: `${BLOB}/docs/faq.md`, external: true },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '/privacy.html' },
      { label: 'Terms of Service', href: '/terms.html' },
      { label: 'License', href: '/license.html' },
    ],
  },
  {
    title: 'Community',
    links: [
      { label: 'GitHub', href: REPO, external: true },
      { label: 'Issues', href: `${REPO}/issues`, external: true },
      { label: 'Discussions', href: `${REPO}/discussions`, external: true },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '#local' },
      { label: 'Contact', href: 'mailto:brgovind2005@gmail.com' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="site-footer relative isolate overflow-hidden border-t border-steel-800">
      <AsciiCity />
      <div className="mx-auto max-w-editorial px-6 py-12 sm:px-10">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 lg:grid-cols-7">
          <div className="col-span-2">
            <Wordmark />
            <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-steel-500">
              Build locally. Compare models, evaluate runs, and test security in one desktop
              workspace.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-4 text-sm font-medium text-bone">{col.title}</h2>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      {...(l.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                      className="focus-ring rounded text-[13px] text-steel-300 transition-colors hover:text-bone"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="site-credits flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <span className="text-[13px] text-steel-500">© 2026 RedForge</span>
          <span className="text-[12px] text-steel-600">Built in the open.</span>
        </div>
      </div>
    </footer>
  );
}

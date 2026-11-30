import localFont from 'next/font/local';

// General Sans variable font (RD-15). The file is fetched by scripts/fetch-fonts.mjs and is not
// committed; see src/fonts/README.md. design.md §3 uses weights 400, 500 and 600 only.
export const generalSans = localFont({
  src: '../fonts/GeneralSans-Variable.woff2',
  weight: '200 700',
  variable: '--font-general-sans',
  display: 'swap',
});

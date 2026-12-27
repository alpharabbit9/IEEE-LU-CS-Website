# Lighthouse

2026-12-27, Lighthouse 13, its simulated phone (slow 4G, four times slower processor), production build and
example data on the development computer. Targets: performance and accessibility at least 90, SEO at least 90,
main picture (LCP) under 2.5 s.

| Page | Performance | Accessibility | SEO | LCP |
|---|---|---|---|---|
| `/` | 92, median of 7 (87–96) | 100 | 100 | 1.2 s |
| `/events` | 98 and 99 | 100 | 100 | 1.3 s |
| `/members` | 93 | 100 | 100 | 1.2 s |
| `/gallery` | 96 | 100 | 100 | 1.2 s |
| `/posts` | 99 | 100 | 100 | 1.1 s |

Single runs of Home differ by almost ten points with whatever else the computer is doing. Two earlier runs
fell to 88 and 76 while it was busy. Members, Gallery and Posts were measured before the last two changes
below, which only take work away. Measure again on the deployed site.

## What was changed for it

| Finding | Before | Change |
|---|---|---|
| Events: the first picture waited for scripts (`loading="lazy"`) | LCP 2.8 s | It is loaded first |
| Home: 72 line animations on the main thread, most of them unseen | 84–88 | Only the visible drawing draws itself; 30 left |
| Home: each scroll reveal measured the page again | | The browser's observer reports the position |
| Home: a prefetch for each category in the moving strip | 13 prefetches | Loaded when followed |

The editor and the error reporter are not among the scripts Home downloads (checked in the build).

## After the upgrade to Next.js 16.5.3

The table was measured with Next.js 16.3.7. Afterwards the computer mostly ran at half speed or less, and Home
scored 69–78 there. In the one run at normal speed it scored 94 (blocking time 300 ms). That speaks against a
slowdown by the new version but does not prove it. Measure again on the deployed site, where it counts.
Accessibility and SEO stayed at 100 throughout.

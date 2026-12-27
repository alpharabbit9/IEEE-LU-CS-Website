'use client';

import { ExternalLink, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Button, buttonClassName } from '@/components/ui/button';

/**
 * The map is loaded only when asked for: until then no request, and no visitor address, goes to
 * Google (CON-03, ADR 0015 §5).
 */
export function PlaceMap({ place }: { place: string }) {
  const [shown, setShown] = useState(false);
  const query = encodeURIComponent(place);

  return (
    <div className="inverse-surface relative isolate flex aspect-square flex-col items-center justify-center gap-md overflow-hidden rounded-lg p-lg text-center sm:aspect-21/9">
      {shown ? (
        <iframe
          src={`https://www.google.com/maps?q=${query}&output=embed`}
          title={`Map of ${place}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <>
          <MapPin aria-hidden strokeWidth={1.5} className="size-6" />
          <p className="max-w-[40ch] type-body-lg text-balance">{place}</p>
          <div className="flex flex-wrap justify-center gap-sm">
            <Button onClick={() => setShown(true)}>Show the map</Button>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${query}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClassName('secondary')}
            >
              Open in Google Maps
              <ExternalLink aria-hidden strokeWidth={1.5} className="size-5" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
          <p className="type-small">Both load content from Google.</p>
        </>
      )}
    </div>
  );
}

/**
 * Named rate-limit profiles for `@Throttle()`, counted per visitor and per route.
 * `public-write`: a person sends a form once or twice; ten minutes stops a script without locking
 * anyone out for long (NFR-07, ADR 0015 §2).
 */
export const PUBLIC_WRITE_THROTTLE = {
  default: { limit: 5, ttl: 10 * 60_000 },
};

/**
 * `event-registration`: more generous, because a whole class registers through the one address of the
 * campus network in the same few minutes (ADR 0024 §5).
 */
export const EVENT_REGISTRATION_THROTTLE = {
  default: { limit: 40, ttl: 10 * 60_000 },
};

/**
 * `verify`: enough for someone who checks a pile of certificates by hand, far too little to guess a
 * code of 130 random bits (CER-10, ADR 0030 §5).
 */
export const VERIFY_THROTTLE = {
  default: { limit: 30, ttl: 60_000 },
};

/** `gallery-upload`: every photo of a bulk upload is one request, sent by a signed-in admin. */
export const GALLERY_UPLOAD_THROTTLE = {
  default: { limit: 300, ttl: 60_000 },
};

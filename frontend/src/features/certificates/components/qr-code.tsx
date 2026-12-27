import Image from 'next/image';

/** Always dark on white, or a phone could not read it. */
export function QrCode({ src, title }: { src: string; title: string }) {
  return (
    <Image
      src={src}
      alt={`QR code that opens the verification page of “${title}”`}
      width={128}
      height={128}
      unoptimized
      className="size-32 shrink-0 rounded-sm border border-border"
    />
  );
}

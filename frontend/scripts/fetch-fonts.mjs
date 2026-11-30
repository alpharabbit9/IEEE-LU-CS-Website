// Downloads the General Sans variable webfont from Fontshare into src/fonts when it is missing.
//
// The file is deliberately not committed. The ITF Free Font License allows self-hosting on our own
// website but forbids redistributing the font through a repository, and this repository is public
// (docs/decisions/0003-phase-01-design-system.md). Every dev and build run calls this script first,
// so a fresh clone works without any manual step.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

const ARCHIVE_URL = 'https://api.fontshare.com/v2/fonts/download/general-sans';
const ARCHIVE_ENTRY =
  'GeneralSans_Complete/Fonts/WEB/fonts/GeneralSans-Variable.woff2';
// Pinned so every build ships byte-identical files. If Fontshare publishes a new version this
// check fails loudly: re-read the licence, then update the hash.
const EXPECTED_SHA256 =
  '49d3fbd2f1bcc9850d8d939cabf107d6ade508ce08419fca466b06879e4a0a8e';

const target = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../src/fonts/GeneralSans-Variable.woff2',
);

const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');

// Reads one entry out of a zip held in memory, so no unzip tool or extra dependency is needed.
function extractZipEntry(zip, wanted) {
  const endOfCentralDirectory = 0x06054b50;
  const centralDirectoryEntry = 0x02014b50;

  let eocd = -1;
  const lowest = Math.max(0, zip.length - 22 - 0xffff);
  for (let i = zip.length - 22; i >= lowest; i--) {
    if (zip.readUInt32LE(i) === endOfCentralDirectory) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('the download is not a zip archive');

  const entryCount = zip.readUInt16LE(eocd + 10);
  let offset = zip.readUInt32LE(eocd + 16);
  for (let n = 0; n < entryCount; n++) {
    if (zip.readUInt32LE(offset) !== centralDirectoryEntry) {
      throw new Error('the zip central directory is corrupt');
    }
    const method = zip.readUInt16LE(offset + 10);
    const compressedSize = zip.readUInt32LE(offset + 20);
    const nameLength = zip.readUInt16LE(offset + 28);
    const extraLength = zip.readUInt16LE(offset + 30);
    const commentLength = zip.readUInt16LE(offset + 32);
    const localHeaderOffset = zip.readUInt32LE(offset + 42);
    const name = zip.toString('utf8', offset + 46, offset + 46 + nameLength);

    if (name === wanted) {
      const dataStart =
        localHeaderOffset +
        30 +
        zip.readUInt16LE(localHeaderOffset + 26) +
        zip.readUInt16LE(localHeaderOffset + 28);
      const data = zip.subarray(dataStart, dataStart + compressedSize);
      if (method === 0) return data;
      if (method === 8) return inflateRawSync(data);
      throw new Error(`unsupported zip compression method ${method}`);
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error(`${wanted} is not in the archive`);
}

async function main() {
  const existing = await readFile(target).catch(() => null);
  if (existing && sha256(existing) === EXPECTED_SHA256) return;

  process.stdout.write('Fetching General Sans from Fontshare...\n');
  const response = await fetch(ARCHIVE_URL);
  if (!response.ok) {
    throw new Error(`Fontshare answered HTTP ${response.status}`);
  }
  const font = extractZipEntry(
    Buffer.from(await response.arrayBuffer()),
    ARCHIVE_ENTRY,
  );
  if (sha256(font) !== EXPECTED_SHA256) {
    throw new Error(
      'the downloaded font does not match the pinned checksum; Fontshare may have published a new version',
    );
  }

  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, font);
  process.stdout.write(`Saved ${path.relative(process.cwd(), target)}\n`);
}

main().catch((error) => {
  process.stderr.write(
    `Could not prepare the General Sans font: ${error.message}\nDownload GeneralSans-Variable.woff2 from https://www.fontshare.com/fonts/general-sans and place it at ${path.relative(process.cwd(), target)}.\n`,
  );
  process.exitCode = 1;
});

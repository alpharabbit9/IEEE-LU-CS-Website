import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { EnvironmentVariables } from '../common/config/env.validation.js';
import { createServiceClient } from '../common/supabase/service-client.js';
import { cleanImage } from './image.js';
import { isPdf } from './pdf.js';
import {
  FileTooLargeException,
  StorageUnavailableException,
  UnsupportedDocumentException,
} from './storage.errors.js';

export const PUBLIC_BUCKET = 'public-assets';
/** Nothing in it has an address of its own; a file is read through a link that expires (ACH-04). */
export const PRIVATE_BUCKET = 'private-files';

const REQUEST_TIMEOUT_MS = 20_000;
/** Paths are never reused, so a file can be cached for a year. */
const CACHE_SECONDS = '31536000';

/** Top-level folders of the bucket. A closed list, so no caller can build a path from user input. */
export type StorageFolder =
  | 'partners'
  | 'members'
  | 'events'
  | 'posts'
  | 'projects'
  | 'gallery'
  | 'history';

export type PrivateFolder = 'achievement-proofs' | 'publications';

/** Where a browser puts a file that still has to be checked. */
const UPLOADS = 'uploads';

export interface StoredPicture extends StoredFile {
  width: number;
  height: number;
}

export interface StoredFile {
  /** Path inside the bucket. */
  path: string;
  url: string;
}

/**
 * Supabase Storage behind the service-role key (NFR-06, RD-08). The only way files are written:
 * the server checks the content, re-encodes it and chooses the path. Logs carry the provider's
 * status only.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: SupabaseClient;

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    this.client = createServiceClient(config, REQUEST_TIMEOUT_MS);
  }

  /** Validates and cleans a picture, then stores it under a new random name. */
  async uploadImage(
    folder: StorageFolder,
    input: Buffer,
    maxBytes: number,
    maxSide?: number,
  ): Promise<StoredPicture> {
    if (input.byteLength > maxBytes) throw new FileTooLargeException(maxBytes);
    const picture = await cleanImage(input, maxSide);
    const { width, height } = picture;
    return { ...(await this.store(folder, picture)), width, height };
  }

  /** Stores a PDF as it is, under a new random name, once its content proves to be one. */
  async uploadPdf(
    folder: StorageFolder,
    input: Buffer,
    maxBytes: number,
  ): Promise<StoredFile> {
    if (input.byteLength > maxBytes) throw new FileTooLargeException(maxBytes);
    if (!isPdf(input)) throw new UnsupportedDocumentException();
    return this.store(folder, {
      data: input,
      extension: 'pdf',
      contentType: 'application/pdf',
    });
  }

  /** Stores a picture (cleaned) or a PDF where nobody can reach it without a signed link. */
  async uploadPrivate(
    folder: PrivateFolder,
    input: Buffer,
    maxBytes: number,
  ): Promise<string> {
    if (input.byteLength > maxBytes) throw new FileTooLargeException(maxBytes);
    const file = isPdf(input)
      ? { data: input, extension: 'pdf', contentType: 'application/pdf' }
      : await cleanImage(input);
    const path = `${folder}/${randomUUID()}.${file.extension}`;
    const { error } = await this.privateBucket.upload(path, file.data, {
      contentType: file.contentType,
      upsert: false,
    });
    if (error) {
      this.logger.error(`Upload failed: ${describe(error)}`);
      throw new StorageUnavailableException();
    }
    return path;
  }

  /** As `uploadPrivate`, for places where only a PDF makes sense. */
  uploadPrivatePdf(
    folder: PrivateFolder,
    input: Buffer,
    maxBytes: number,
  ): Promise<string> {
    if (!isPdf(input)) throw new UnsupportedDocumentException();
    return this.uploadPrivate(folder, input, maxBytes);
  }

  /** Best effort, as `deleteByUrl`. */
  async deletePrivate(path: string): Promise<void> {
    const { error } = await this.privateBucket
      .remove([path])
      .catch((reason: unknown) => ({ error: reason }));
    if (error) this.logger.warn(`Unused file kept: ${describe(error)}`);
  }

  private async store(
    folder: StorageFolder,
    file: { data: Buffer; extension: string; contentType: string },
  ): Promise<StoredFile> {
    const path = `${folder}/${randomUUID()}.${file.extension}`;
    const { error } = await this.bucket.upload(path, file.data, {
      contentType: file.contentType,
      cacheControl: CACHE_SECONDS,
      upsert: false,
    });
    if (error) {
      this.logger.error(`Upload failed: ${describe(error)}`);
      throw new StorageUnavailableException();
    }
    return { path, url: this.bucket.getPublicUrl(path).data.publicUrl };
  }

  /**
   * An address a browser may send one file to, once, within two hours. The file lands in the private
   * bucket, so nobody can see it before the server has checked it (ADR 0035 §2).
   */
  async createUploadUrl(name: string): Promise<string> {
    const { data, error } = await this.privateBucket.createSignedUploadUrl(
      `${UPLOADS}/${name}`,
    );
    if (error) {
      this.logger.error(`Signing failed: ${describe(error)}`);
      throw new StorageUnavailableException();
    }
    return data.signedUrl;
  }

  /** What arrived there. Null when nothing did. Its size is read before its content. */
  async readUpload(name: string, maxBytes: number): Promise<Buffer | null> {
    const path = `${UPLOADS}/${name}`;
    const { data: info, error } = await this.privateBucket.info(path);
    if (error) {
      const { status, statusCode } = error as {
        status?: number;
        statusCode?: string;
      };
      // Storage answers 400 with `statusCode` 404 for an object that does not exist.
      if (status === 404 || String(statusCode) === '404') return null;
      this.logger.error(`Reading failed: ${describe(error)}`);
      throw new StorageUnavailableException();
    }
    if ((info.size ?? 0) > maxBytes) throw new FileTooLargeException(maxBytes);
    const file = await this.privateBucket.download(path);
    if (file.error) {
      this.logger.error(`Reading failed: ${describe(file.error)}`);
      throw new StorageUnavailableException();
    }
    return Buffer.from(await file.data.arrayBuffer());
  }

  deleteUpload(name: string): Promise<void> {
    return this.deletePrivate(`${UPLOADS}/${name}`);
  }

  /** A link to a private file that stops working after `expiresInSeconds`. */
  async getSignedUrl(path: string, expiresInSeconds: number): Promise<string> {
    const { data, error } = await this.privateBucket.createSignedUrl(
      path,
      expiresInSeconds,
    );
    if (error) {
      this.logger.error(`Signing failed: ${describe(error)}`);
      throw new StorageUnavailableException();
    }
    return data.signedUrl;
  }

  /** What the address of every file in a folder starts with: how our own pictures are recognised. */
  publicPrefix(folder: StorageFolder): string {
    return `${this.bucket.getPublicUrl(folder).data.publicUrl}/`;
  }

  /**
   * Best effort: by the time a file is deleted nothing points to it any more, so a failure leaves
   * an unused file behind, never a broken page.
   */
  async deleteByUrl(url: string): Promise<void> {
    const prefix = this.bucket.getPublicUrl('').data.publicUrl;
    if (!url.startsWith(prefix)) return;
    const path = url.slice(prefix.length).replace(/^\/+/, '');
    const { error } = await this.bucket
      .remove([path])
      .catch((reason: unknown) => ({ error: reason }));
    if (error) this.logger.warn(`Unused file kept: ${describe(error)}`);
  }

  private get privateBucket() {
    return this.client.storage.from(PRIVATE_BUCKET);
  }

  private get bucket() {
    return this.client.storage.from(PUBLIC_BUCKET);
  }
}

function describe(error: unknown): string {
  const { status, name } = error as { status?: number; name?: string };
  return `${name ?? 'error'} (${status ?? 'no status'})`;
}

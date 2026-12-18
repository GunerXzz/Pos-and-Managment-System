import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg']);
const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

function resolveProductsUploadDir(): string {
  // Works both in local dev (`back-end/src/...`) and Docker runner (`/app/dist/...`)
  return path.resolve(process.cwd(), 'uploads', 'products');
}

@Controller('uploads/products')
export class UploadsController {
  private cachedFiles: string[] = [];
  private cacheExpiresAt = 0;

  private getAvailableFiles(): string[] {
    const now = Date.now();
    if (now < this.cacheExpiresAt) {
      return this.cachedFiles;
    }

    const dir = resolveProductsUploadDir();
    try {
      if (!fs.existsSync(dir)) {
        this.cachedFiles = [];
      } else {
        this.cachedFiles = fs
          .readdirSync(dir, { withFileTypes: true })
          .filter((entry) => {
            if (!entry.isFile()) return false;
            const ext = path.extname(entry.name).toLowerCase();
            return ALLOWED_EXTENSIONS.has(ext);
          })
          .map((entry) => entry.name);
      }
    } catch {
      this.cachedFiles = [];
    }

    this.cacheExpiresAt = now + 15_000;
    return this.cachedFiles;
  }

  @Get()
  listAvailableProductImages() {
    return { files: this.getAvailableFiles() };
  }

  @Get(':filename')
  serveProductImage(@Param('filename') filename: string, @Res() res: Response) {
    const clean = path.basename(filename || '');
    if (!clean || clean !== filename || clean.includes('..') || clean.startsWith('.')) {
      throw new NotFoundException('Image not found');
    }

    const ext = path.extname(clean).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new NotFoundException('Unsupported image type');
    }

    const dir = resolveProductsUploadDir();
    const fullPath = path.join(dir, clean);
    if (!fullPath.startsWith(dir) || !fs.existsSync(fullPath)) {
      throw new NotFoundException('Image not found');
    }

    res.setHeader('Content-Type', MIME_BY_EXT[ext] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    return res.sendFile(fullPath);
  }
}

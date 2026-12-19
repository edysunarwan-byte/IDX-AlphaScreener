import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';

export type CodeFileCategory = 'config' | 'frontend' | 'backend' | 'android' | 'public';

export interface ExportableFile {
  path: string;
  size: number;
  category: CodeFileCategory;
  isBinary: boolean;
}

const PROJECT_ROOT = fs.realpathSync(process.cwd());

const EXCLUDED_DIRS = new Set([
  'node_modules',
  'dist',
  'dev-dist',
  '.git',
  '.aistudio',
  '.vite',
  '.gradle',
  'build',
  '.kotlin',
  '.idea',
]);

const EXCLUDED_REL_PREFIXES = ['android/app/src/main/assets/public'];

const EXCLUDED_FILE_NAMES = new Set([
  '.env',
  '.env.local',
  '.env.production',
  '.env.development',
  '.env.test',
  '.idx-screener-state.json',
  '.DS_Store',
  'Thumbs.db',
]);

const EXCLUDED_EXTENSIONS = new Set([
  '.pem',
  '.key',
  '.keystore',
  '.jks',
  '.p12',
  '.log',
]);

const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.ico',
  '.jar',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
]);

const MAX_TEXT_PREVIEW_BYTES = 512 * 1024; // 512 KB

function toPosix(relPath: string): string {
  return relPath.split(path.sep).join('/');
}

function classifyCategory(relPosix: string): CodeFileCategory {
  if (relPosix.startsWith('android/') || relPosix.startsWith('.github/') || relPosix === 'capacitor.config.json') {
    return 'android';
  }
  if (relPosix.startsWith('src/server/') || relPosix === 'server.ts') {
    return 'backend';
  }
  if (relPosix.startsWith('public/')) {
    return 'public';
  }
  if (relPosix.startsWith('src/') || relPosix === 'index.html') {
    return 'frontend';
  }
  return 'config';
}

function isInsideProjectRoot(candidatePath: string): boolean {
  return candidatePath === PROJECT_ROOT || candidatePath.startsWith(PROJECT_ROOT + path.sep);
}

function walkDirectory(currentDir: string, collected: ExportableFile[]): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (entry.isSymbolicLink()) {
      continue;
    }

    const fullPath = path.resolve(currentDir, entry.name);
    if (!isInsideProjectRoot(fullPath)) {
      continue;
    }

    const relPosix = toPosix(path.relative(PROJECT_ROOT, fullPath));
    if (!relPosix || relPosix.startsWith('..')) {
      continue;
    }

    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) {
        continue;
      }
      if (EXCLUDED_REL_PREFIXES.some((prefix) => relPosix === prefix || relPosix.startsWith(`${prefix}/`))) {
        continue;
      }
      walkDirectory(fullPath, collected);
      continue;
    }

    if (!entry.isFile()) {
      continue;
    }

    if (EXCLUDED_FILE_NAMES.has(entry.name) || entry.name.startsWith('.env.') && entry.name !== '.env.example') {
      continue;
    }

    const ext = path.extname(entry.name).toLowerCase();
    if (EXCLUDED_EXTENSIONS.has(ext)) {
      continue;
    }

    let stats: fs.Stats;
    try {
      const realFile = fs.realpathSync(fullPath);
      if (!isInsideProjectRoot(realFile)) {
        continue;
      }
      stats = fs.statSync(realFile);
    } catch {
      continue;
    }

    collected.push({
      path: relPosix,
      size: stats.size,
      category: classifyCategory(relPosix),
      isBinary: BINARY_EXTENSIONS.has(ext),
    });
  }
}

export function listExportableFiles(): ExportableFile[] {
  const files: ExportableFile[] = [];
  walkDirectory(PROJECT_ROOT, files);
  const categoryOrder: Record<CodeFileCategory, number> = {
    config: 0,
    backend: 1,
    frontend: 2,
    android: 3,
    public: 4,
  };
  files.sort((a, b) => {
    const catDiff = categoryOrder[a.category] - categoryOrder[b.category];
    if (catDiff !== 0) return catDiff;
    return a.path.localeCompare(b.path);
  });
  return files;
}

function resolveAllowlistedFile(requestedPath: string): { meta: ExportableFile; fullPath: string } | null {
  if (!requestedPath || requestedPath.includes('\0')) {
    return null;
  }
  const normalizedRequest = requestedPath.replace(/^\/+/, '').replace(/\\/g, '/');
  const files = listExportableFiles();
  const matched = files.find((f) => f.path === normalizedRequest);
  if (!matched) {
    return null;
  }

  const candidate = path.resolve(PROJECT_ROOT, matched.path);
  if (!candidate.startsWith(PROJECT_ROOT + path.sep)) {
    return null;
  }

  const realFile = fs.realpathSync(candidate);
  if (!realFile.startsWith(PROJECT_ROOT + path.sep)) {
    return null;
  }

  return { meta: matched, fullPath: realFile };
}

export function readExportableTextFile(requestedPath: string): {
  path: string;
  size: number;
  category: CodeFileCategory;
  isBinary: boolean;
  truncated: boolean;
  content: string | null;
} | null {
  const resolved = resolveAllowlistedFile(requestedPath);
  if (!resolved) {
    return null;
  }

  if (resolved.meta.isBinary) {
    return {
      path: resolved.meta.path,
      size: resolved.meta.size,
      category: resolved.meta.category,
      isBinary: true,
      truncated: false,
      content: null,
    };
  }

  const truncated = resolved.meta.size > MAX_TEXT_PREVIEW_BYTES;
  const buffer = fs.readFileSync(resolved.fullPath);
  const content = (truncated ? buffer.subarray(0, MAX_TEXT_PREVIEW_BYTES) : buffer).toString('utf-8');

  return {
    path: resolved.meta.path,
    size: resolved.meta.size,
    category: resolved.meta.category,
    isBinary: false,
    truncated,
    content,
  };
}

export function readExportableRawFile(requestedPath: string): {
  fileName: string;
  buffer: Buffer;
} | null {
  const resolved = resolveAllowlistedFile(requestedPath);
  if (!resolved) {
    return null;
  }
  return {
    fileName: path.basename(resolved.meta.path),
    buffer: fs.readFileSync(resolved.fullPath),
  };
}

function isAndroidScopeFile(relPath: string): boolean {
  return (
    relPath.startsWith('android/') ||
    relPath.startsWith('.github/') ||
    relPath.startsWith('public/') ||
    relPath === 'capacitor.config.json' ||
    relPath === 'package.json' ||
    relPath === '.env.example' ||
    relPath === '.gitignore' ||
    relPath === 'vite.config.ts' ||
    relPath === 'index.html'
  );
}

export async function buildProjectZipBuffer(scope: 'all' | 'android'): Promise<Buffer> {
  const files = listExportableFiles().filter((f) => (scope === 'android' ? isAndroidScopeFile(f.path) : true));
  const zip = new JSZip();

  for (const file of files) {
    const resolved = resolveAllowlistedFile(file.path);
    if (!resolved) continue;
    const data = fs.readFileSync(resolved.fullPath);
    const isExecutable = file.path === 'android/gradlew';
    zip.file(file.path, data, {
      unixPermissions: isExecutable ? '755' : '644',
    });
  }

  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

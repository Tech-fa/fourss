import 'reflect-metadata';
import { PATH_METADATA, METHOD_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, dirname } from 'path';

function isFixedGetPath(routePath: string | undefined): boolean {
  if (routePath === undefined || routePath === '') {
    return false;
  }
  return !routePath.split('/').some((segment) => segment.startsWith(':'));
}

function listGetPaths(controllerClass: Function): string[] {
  const paths: string[] = [];
  for (const name of Object.getOwnPropertyNames(controllerClass.prototype)) {
    if (name === 'constructor') {
      continue;
    }
    const handler = (controllerClass.prototype as Record<string, unknown>)[name] as object;
    if (typeof handler !== 'function') {
      continue;
    }
    const method = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod | undefined;
    if (method !== RequestMethod.GET) {
      continue;
    }
    const path = Reflect.getMetadata(PATH_METADATA, handler) as string | undefined;
    paths.push(path ?? '');
  }
  return paths;
}

function controllerBasePath(controllerClass: Function): string {
  return (Reflect.getMetadata(PATH_METADATA, controllerClass) as string | undefined) ?? '';
}

type ImportMap = Map<string, string>;

function parseModuleFile(modulePath: string): {
  controllers: string[];
  imports: ImportMap;
} {
  const source = readFileSync(modulePath, 'utf8');
  const dir = dirname(modulePath);
  const imports: ImportMap = new Map();
  const importRe = /import\s*\{\s*([^}]+)\s*\}\s*from\s*['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null;
  while ((match = importRe.exec(source))) {
    const names = match[1].split(',').map((n) => n.trim().split(/\s+as\s+/)[0].trim());
    const rel = match[2];
    for (const name of names) {
      if (name.endsWith('Controller')) {
        const resolved = rel.startsWith('.') ? join(dir, rel.replace(/^\.\//, '')) : rel;
        imports.set(name, resolved.endsWith('.ts') ? resolved : `${resolved}.ts`);
      }
    }
  }
  const controllersMatch = source.match(/controllers\s*:\s*\[([\s\S]*?)\]/);
  const controllers: string[] = [];
  if (controllersMatch) {
    for (const part of controllersMatch[1].split(',')) {
      const name = part.trim().split(/\s+/)[0];
      if (name && name.endsWith('Controller')) {
        controllers.push(name);
      }
    }
  }
  return { controllers, imports };
}

function loadControllerClass(importPath: string): Function {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require(importPath.replace(/\.ts$/, ''));
  const exportName = Object.keys(mod).find((k) => k.endsWith('Controller'));
  if (!exportName) {
    throw new Error(`No controller export in ${importPath}`);
  }
  return mod[exportName] as Function;
}

function walkModules(srcRoot: string): string[] {
  const files: string[] = [];
  const visit = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      const st = statSync(full);
      if (st.isDirectory() && entry !== 'node_modules') {
        visit(full);
      } else if (entry.endsWith('.module.ts')) {
        files.push(full);
      }
    }
  };
  visit(srcRoot);
  return files;
}

export type ShadowIssue = {
  basePath: string;
  literalPath: string;
  controllerFile: string;
  caughtBy: string;
};

export function findShadowedFixedGets(srcRoot: string): ShadowIssue[] {
  const issues: ShadowIssue[] = [];

  for (const modulePath of walkModules(srcRoot)) {
    const { controllers, imports } = parseModuleFile(modulePath);
    const routesByBase = new Map<
      string,
      { path: string; file: string }[]
    >();

    for (const className of controllers) {
      const importPath = imports.get(className);
      if (!importPath) {
        continue;
      }
      let controllerClass: Function;
      try {
        controllerClass = loadControllerClass(importPath);
      } catch {
        continue;
      }
      const base = controllerBasePath(controllerClass);
      const getPaths = listGetPaths(controllerClass);
      if (!routesByBase.has(base)) {
        routesByBase.set(base, []);
      }
      const bucket = routesByBase.get(base)!;
      for (const routePath of getPaths) {
        bucket.push({ path: routePath, file: importPath });
      }
    }

    for (const [basePath, routes] of routesByBase) {
      let seenIdCatchAll = false;
      let idCatcher = '';
      for (const route of routes) {
        if (route.path === ':id') {
          seenIdCatchAll = true;
          idCatcher = route.file;
        } else if (seenIdCatchAll && isFixedGetPath(route.path)) {
          issues.push({
            basePath,
            literalPath: route.path,
            controllerFile: route.file,
            caughtBy: idCatcher,
          });
        }
      }
    }
  }

  return issues;
}

describe('fixed GET routes are not shadowed by GET :id', () => {
  const srcRoot = join(__dirname, '..');

  it('registers no fixed GET after GET :id on the same controller base path', () => {
    expect(findShadowedFixedGets(srcRoot)).toEqual([]);
  });

  it('covers known WI-2034 and WI-2017 list endpoints', () => {
    const protectedLiterals = [
      { base: 'gap-assessments', path: 'scales' },
      { base: 'gap-assessments', path: 'templates' },
      { base: 'documents', path: 'review-report' },
      { base: 'documents', path: 'ohsa-policies' },
    ];
    for (const { base, path } of protectedLiterals) {
      const issues = findShadowedFixedGets(srcRoot);
      const shadowed = issues.some(
        (i) => i.basePath === base && i.literalPath === path,
      );
      expect(shadowed).toBe(false);
    }
  });
});
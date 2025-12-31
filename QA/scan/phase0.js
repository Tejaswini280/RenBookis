#!/usr/bin/env node
/*
  RenBooks QA Scanner - PHASE 0
  Generates:
    - v1_0_1_qa/artifacts/implemented_api.json
    - v1_0_1_qa/artifacts/implemented_pages.json
    - v1_0_1_qa/artifacts/documented_capabilities.json
    - v1_0_1_qa/artifacts/impl_vs_doc.csv

  Usage:
    node qa/scan/phase0.js --env=dev 
      --base_url_fe=http://localhost:5173 
      --base_url_api=http://localhost:4000 
      --seed_strategy=dev
*/

import fs from 'fs';
import path from 'path';

const args = Object.fromEntries(process.argv.slice(2).map(arg => {
  const [k,v] = arg.replace(/^--/, '').split('=');
  return [k, v ?? 'true'];
}));

const repoRoot = process.cwd();
const env = args.env || 'dev';
const baseUrlFe = args.base_url_fe || 'http://localhost:5173';
const baseUrlApi = args.base_url_api || 'http://localhost:4000';
const seedStrategy = args.seed_strategy || 'dev seed';
const artifactDir = path.join(repoRoot, 'v1_0_1_qa', 'artifacts');

fs.mkdirSync(artifactDir, { recursive: true });

function readFileSafe(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf-8');
  } catch {
    return '';
  }
}

function listFilesRecursive(dir, exts) {
  const out = [];
  const entries = fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : [];
  for (const entry of entries) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listFilesRecursive(p, exts));
    } else if (!exts || exts.some(ext => entry.name.endsWith(ext))) {
      out.push(p);
    }
  }
  return out;
}

function extractRoutesFromFile(filePath) {
  const code = readFileSafe(filePath);
  if (!code) return [];
  const routes = [];
  const methodRegex = /(router|app)\.(get|post|put|patch|delete)\s*\((['"])(.*?)\3\s*,([\s\S]*?)\)\s*;/g;
  let match;
  while ((match = methodRegex.exec(code)) !== null) {
    const method = match[2].toUpperCase();
    const pathStr = match[4];
    const middlewaresBlock = match[5] || '';
    const hasAuth = /authMiddleware\s*\(/.test(middlewaresBlock) || /authMiddleware\s*\(/.test(code);
    const rbacActions = Array.from(middlewaresBlock.matchAll(/authorizeAction\s*\(\s*([^\)]+)\)/g)).map(m => m[1].trim());
    const companyScopeHeuristic = /companyId/.test(code) || /req\.user\s*\.\s*companyId/.test(code) || /where\s*:\s*\{[^\}]*companyId/.test(code);
    const emitsSocket = /req\.io\.emit\(/.test(code) || /io\.emit\(/.test(code);
    routes.push({
      method,
      path: pathStr,
      file: path.relative(repoRoot, filePath),
      auth_mw: hasAuth,
      rbac_check: rbacActions.length ? rbacActions : false,
      company_scope_check: companyScopeHeuristic,
      emits_socket: emitsSocket
    });
  }
  return routes;
}

function scanApi() {
  const routesDir = path.join(repoRoot, 'server', 'src', 'routes');
  const files = listFilesRecursive(routesDir, ['.ts', '.js']);
  const allRoutes = files.flatMap(extractRoutesFromFile);
  const outPath = path.join(artifactDir, 'implemented_api.json');
  fs.writeFileSync(outPath, JSON.stringify({
    meta: { repo_root: repoRoot, env, baseUrlFe, baseUrlApi, seedStrategy },
    routes: allRoutes
  }, null, 2));
  return allRoutes;
}

function parseProtectedRoutesFromApp() {
  const appFile = path.join(repoRoot, 'src', 'App.tsx');
  const code = readFileSafe(appFile);
  const result = [];
  const routeBlockRegex = /<Route\s+path=\{?['\"]([^'\"]+)['\"]\}?\s+element=\{[\s\S]*?<ProtectedRoute([\s\S]*?)\/>[\s\S]*?\}[^>]*\}/g;
  let m;
  while ((m = routeBlockRegex.exec(code)) !== null) {
    const url = m[1];
    const attrs = m[2] || '';
    const pageKeyMatch = attrs.match(/pageKey=\{?['\"]([^'\"]+)['\"]\}?/);
    const requiredMatch = attrs.match(/required=\{([^\}]+)\}/);
    const pageKey = pageKeyMatch ? pageKeyMatch[1] : null;
    let required = [];
    if (requiredMatch) {
      const val = requiredMatch[1];
      if (/\[/.test(val)) {
        required = Array.from(val.matchAll(/['\"]([^'\"]+)['\"]/g)).map(x => x[1]);
      } else {
        const s = val.match(/['\"]([^'\"]+)['\"]/);
        if (s) required = [s[1]];
      }
    }
    result.push({ url, pageKey, required });
  }
  return result;
}

function inferPageComponentFile(url) {
  // Map based on src/App.tsx imports by convention
  const mapping = {
    '/dashboard': 'Dashboard',
    '/expenses': 'Expenses',
    '/employees': 'Employees',
    '/projects': 'Projects',
    '/time-tracking': 'TimeTracking',
    '/reports': 'Reports',
    '/billing': 'Billing',
    '/analytics': 'Analytics',
    '/recurring': 'RecurringExpenses',
    '/documents': 'Documents',
    '/settings': 'Settings'
  };
  const name = mapping[url];
  if (!name) return null;
  const p = path.join(repoRoot, 'src', 'pages', `${name}.tsx`);
  return fs.existsSync(p) ? p : null;
}

function extractPageComponents(filePath) {
  const code = readFileSafe(filePath);
  if (!code) return [];
  const imports = Array.from(code.matchAll(/import\s+\{?\s*([^}]+)\s*\}?\s+from\s+['\"]([^'\"]+)['\"]/g)).map(m => ({ names: m[1].split(',').map(s => s.trim()).filter(Boolean), from: m[2] }));
  const usedComponents = imports
    .filter(i => i.from.startsWith('../') || i.from.startsWith('./') || i.from.includes('/components/'))
    .flatMap(i => i.names.map(n => `${n}::${i.from}`));
  return Array.from(new Set(usedComponents));
}

function scanPages() {
  const routes = parseProtectedRoutesFromApp();
  const pages = routes.map(r => {
    const file = inferPageComponentFile(r.url);
    const components = file ? extractPageComponents(file) : [];
    const guarded = Boolean(r.pageKey) || (r.required && r.required.length > 0);
    return {
      url: r.url,
      page_key: r.pageKey || null,
      guarded_by_rbac: guarded,
      required_actions: r.required || [],
      file: file ? path.relative(repoRoot, file) : null,
      components
    };
  });
  const outPath = path.join(artifactDir, 'implemented_pages.json');
  fs.writeFileSync(outPath, JSON.stringify({ pages }, null, 2));
  return pages;
}

function parseDocs() {
  const docFiles = [
    path.join(repoRoot, 'application_summary.md'),
    path.join(repoRoot, 'implemented_vs_documented.md'),
    path.join(repoRoot, 'version2_implementation.md')
  ].filter(p => fs.existsSync(p));

  const capabilities = new Set();
  for (const f of docFiles) {
    const text = readFileSafe(f);
    // Pull headings and list items as candidate capabilities
    const headings = Array.from(text.matchAll(/^#{1,4}\s+(.+)$/gm)).map(m => m[1].trim());
    const bullets = Array.from(text.matchAll(/^[-*+]\s+(.+)$/gm)).map(m => m[1].trim());
    for (const h of headings) capabilities.add(h);
    for (const b of bullets) capabilities.add(b);
  }
  const out = Array.from(capabilities).sort();
  const outPath = path.join(artifactDir, 'documented_capabilities.json');
  fs.writeFileSync(outPath, JSON.stringify({ capabilities: out }, null, 2));
  return out;
}

function computeDiff(apis, pages, docs) {
  const implementedCaps = new Set();
  // Heuristic: add page keys and route groups as caps
  for (const p of pages) {
    if (p.page_key) implementedCaps.add(p.page_key);
    const seg = p.url.replace(/\//g, '').trim();
    if (seg) implementedCaps.add(seg);
  }
  for (const r of apis) {
    const seg = (r.path || '').split('/').filter(Boolean)[1]; // e.g., /api/expenses → expenses
    if (seg) implementedCaps.add(seg);
  }

  const rows = [];
  const normalizedDocs = docs.map(d => d.toLowerCase());
  const all = new Set([...Array.from(implementedCaps), ...normalizedDocs]);
  for (const cap of all) {
    const implemented = implementedCaps.has(cap);
    const documented = normalizedDocs.includes(cap);
    let status = 'Not Implemented';
    if (implemented && documented) status = 'Implemented';
    else if (implemented && !documented) status = 'Deprecated';
    else if (!implemented && documented) status = 'Not Implemented';
    rows.push({ capability: cap, status });
  }
  const csv = ['capability,status'].concat(rows.map(r => `${JSON.stringify(r.capability)},${r.status}`)).join('\n');
  const outPath = path.join(artifactDir, 'impl_vs_doc.csv');
  fs.writeFileSync(outPath, csv);
}

function main() {
  console.log('[QA] PHASE 0 scan starting...');
  console.log(JSON.stringify({ repoRoot, env, baseUrlFe, baseUrlApi, seedStrategy }, null, 2));
  const apis = scanApi();
  const pages = scanPages();
  const docs = parseDocs();
  computeDiff(apis, pages, docs);
  console.log('[QA] PHASE 0 artifacts written to:', artifactDir);
}

main();



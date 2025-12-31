#!/usr/bin/env node
/*
  RenBooks QA Scanner - PHASE 1 (Multitenancy & RBAC Gate)
  Generates:
    - v1_0_1_qa/artifacts/multitenancy_findings.md
    - v1_0_1_qa/artifacts/rbac_holes.csv

  Heuristic static analysis across server routes and frontend guards.
*/

import fs from 'fs';
import path from 'path';

const repoRoot = process.cwd();
const artifactDir = path.join(repoRoot, 'v1_0_1_qa', 'artifacts');
fs.mkdirSync(artifactDir, { recursive: true });

function read(file) { try { return fs.readFileSync(file, 'utf-8'); } catch { return ''; } }
function list(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...list(p, exts));
    else if (!exts || exts.some(e => entry.name.endsWith(e))) out.push(p);
  }
  return out;
}

const serverRoutesDir = path.join(repoRoot, 'server', 'src', 'routes');
const serverIndexFile = path.join(repoRoot, 'server', 'src', 'index.ts');
const authFile = path.join(repoRoot, 'server', 'src', 'routes', 'auth.ts');
const securityFile = path.join(repoRoot, 'server', 'src', 'middleware', 'security.ts');

function extractRouteHandlers(filePath) {
  const code = read(filePath);
  const routeRegex = /(router|app)\.(get|post|put|patch|delete)\s*\(\s*([`'\"])(.*?)\3\s*,([\s\S]*?)\)\s*;/g;
  const handlers = [];
  let m;
  while ((m = routeRegex.exec(code)) !== null) {
    const method = m[2].toUpperCase();
    const routePath = m[4];
    const block = m[5];
    const hasAuth = /authMiddleware\s*\(/.test(block) || /authMiddleware\s*\(/.test(code);
    const hasAuthorize = /authorizeAction\s*\(/.test(block);
    handlers.push({ method, routePath, block, code, filePath });
    handlers[handlers.length - 1].hasAuth = hasAuth;
    handlers[handlers.length - 1].hasAuthorize = hasAuthorize;
  }
  return handlers;
}

function scanPrismaScopes(handler) {
  const issues = [];
  const code = handler.block;
  const queryRegex = /(prisma|req\.prisma)\.[a-zA-Z]+\.(findMany|findFirst|findUnique|create|update|delete|aggregate|count|upsert)\s*\(\s*\{([\s\S]*?)\}\s*\)/g;
  let q;
  while ((q = queryRegex.exec(code)) !== null) {
    const op = q[2];
    const args = q[3];
    const hasWhereCompany = /where\s*:\s*\{[\s\S]*?companyId\s*:/.test(args);
    const hasDataCompany = /data\s*:\s*\{[\s\S]*?companyId\s*:/.test(args);
    const hasReqCompany = /req\.user\s*\.\s*companyId/.test(handler.code);
    const snippet = q[0].slice(0, 200).replace(/\s+/g, ' ').trim();
    if ((op === 'findMany' || op === 'aggregate' || op === 'count') && !hasWhereCompany) {
      issues.push({ type: 'missing_company_scope', severity: 'HIGH', op, snippet });
    }
    if ((op === 'findFirst' || op === 'findUnique' || op === 'update' || op === 'delete' || op === 'upsert') && !hasWhereCompany) {
      issues.push({ type: 'potential_cross_tenant', severity: 'MEDIUM', op, snippet });
    }
    if (op === 'create' && !hasDataCompany) {
      issues.push({ type: 'create_without_companyId', severity: 'HIGH', op, snippet });
    }
    if (!hasReqCompany && (hasWhereCompany || hasDataCompany)) {
      // companyId present but not clearly sourced from req.user
      issues.push({ type: 'company_source_unclear', severity: 'LOW', op, snippet });
    }
  }
  return issues;
}

function scanSocketIo() {
  const code = read(serverIndexFile);
  const hasRooms = /socket\.join\(/.test(code) || /io\.to\(/.test(code);
  const authOnSocket = /socket\.on\(\s*['\"]authenticate['\"]/i.test(code);
  const globalEmits = /io\.emit\(/.test(code) || /req\.io\.emit\(/.test(readDirConcat(serverRoutesDir));
  return { hasRooms, authOnSocket, globalEmits, code };
}

function readDirConcat(dir) {
  return list(dir, ['.ts', '.js']).map(read).join('\n');
}

function scanJWT() {
  const code = read(authFile);
  const signPayloadMatch = code.match(/sign\(\{([\s\S]*?)\}\)/);
  const includesCompanyId = /companyId\s*:/.test(code);
  const includesRolesArray = /roles\s*:\s*\[/.test(code);
  const includesRoleString = /role\s*:/.test(code);
  return { includesCompanyId, includesRolesArray, includesRoleString, code };
}

function scanFrontendGuards() {
  const app = read(path.join(repoRoot, 'src', 'App.tsx'));
  const hasProtectedRoute = /ProtectedRoute/.test(app);
  const pagesDir = path.join(repoRoot, 'src', 'pages');
  const pageFiles = list(pagesDir, ['.tsx']);
  const entries = [];
  for (const file of pageFiles) {
    const code = read(file);
    const usesRBAC = /useRBAC\(/.test(code) || /can(Action|Page)\(/.test(code);
    const makesApiWrites = /fetch\([^)]*\/api\//.test(code) && /(method:\s*['\"](POST|PATCH|PUT|DELETE)['\"])|\.(post|patch|put|delete)\(/i.test(code);
    if (makesApiWrites && !usesRBAC) {
      entries.push({ file: path.relative(repoRoot, file), issue: 'write_without_rbac_check' });
    }
  }
  return { hasProtectedRoute, entries };
}

function buildFindings() {
  const files = list(serverRoutesDir, ['.ts', '.js']);
  const findings = [];
  const rbacHoles = [];
  for (const f of files) {
    const handlers = extractRouteHandlers(f);
    for (const h of handlers) {
      const prismaIssues = scanPrismaScopes(h);
      for (const issue of prismaIssues) {
        findings.push({
          evidence_ref: `${path.relative(repoRoot, f)}:${h.method} ${h.routePath}`,
          severity: issue.severity,
          impact: issue.type === 'missing_company_scope' ? 'Tenant data leakage risk on list/aggregate' : 'Potential cross-tenant access',
          repro_steps: `Call ${h.method} ${h.routePath} as a user from Company A and observe results from other companies if present.`,
          code_location: path.relative(repoRoot, f),
          proposed_fix: 'Add where: { companyId: req.user.companyId } (and id where applicable).',
          test_added: 'qa/e2e/multitenancy-rbac.spec.ts - list isolation and ownership tests'
        });
      }
      if (!h.hasAuth) {
        rbacHoles.push({ file: path.relative(repoRoot, f), method: h.method, path: h.routePath, problem: 'missing_auth_middleware' });
      }
      if (!h.hasAuthorize) {
        rbacHoles.push({ file: path.relative(repoRoot, f), method: h.method, path: h.routePath, problem: 'missing_authorizeAction' });
      }
    }
  }

  // Socket.io assessment
  const sock = scanSocketIo();
  if (!sock.hasRooms && sock.globalEmits) {
    findings.push({
      evidence_ref: 'server/src/index.ts: Socket.IO emits without room scoping',
      severity: 'HIGH',
      impact: 'Realtime events may broadcast to all tenants',
      repro_steps: 'Connect two users from different companies; trigger event; both receive update',
      code_location: 'server/src/index.ts',
      proposed_fix: 'On authenticate, verify JWT and join socket to company room; emit via io.to(companyId).emit(...)',
      test_added: 'qa/e2e/multitenancy-rbac.spec.ts - socket isolation test'
    });
  }

  // JWT assessment
  const jwtInfo = scanJWT();
  if (!jwtInfo.includesCompanyId) {
    findings.push({
      evidence_ref: 'server/src/routes/auth.ts: JWT payload lacks companyId',
      severity: 'HIGH',
      impact: 'Cannot reliably enforce multitenancy on API and sockets',
      repro_steps: 'Login and decode JWT; companyId absent',
      code_location: 'server/src/routes/auth.ts',
      proposed_fix: 'Include companyId in JWT payload',
      test_added: 'qa/e2e/multitenancy-rbac.spec.ts - token payload validation'
    });
  }
  if (!jwtInfo.includesRolesArray) {
    findings.push({
      evidence_ref: 'server/src/routes/auth.ts: JWT roles[] not present (single role only)',
      severity: 'MEDIUM',
      impact: 'RBAC cannot represent multi-role users',
      repro_steps: 'Login and decode JWT; roles[] missing',
      code_location: 'server/src/routes/auth.ts',
      proposed_fix: 'Migrate to roles[] payload and update authMiddleware to handle arrays',
      test_added: 'qa/e2e/multitenancy-rbac.spec.ts - roles array enforcement'
    });
  }

  // FE guards assessment
  const fe = scanFrontendGuards();
  if (!fe.hasProtectedRoute) {
    findings.push({
      evidence_ref: 'src/App.tsx: ProtectedRoute not used',
      severity: 'HIGH',
      impact: 'Pages may be accessible without RBAC gating',
      repro_steps: 'Open restricted pages without required role; observe access',
      code_location: 'src/App.tsx',
      proposed_fix: 'Wrap routes with ProtectedRoute and configure pageKey/required',
      test_added: 'qa/e2e/multitenancy-rbac.spec.ts - navigation guard tests'
    });
  }
  for (const entry of fe.entries) {
    findings.push({
      evidence_ref: entry.file,
      severity: 'MEDIUM',
      impact: 'Client allows triggering writes without local RBAC check',
      repro_steps: 'Open page and trigger write action with insufficient role; client does not prevent',
      code_location: entry.file,
      proposed_fix: 'Gate action buttons with useRBAC().canAction and disable/hide accordingly',
      test_added: 'qa/e2e/multitenancy-rbac.spec.ts - UI RBAC checks'
    });
  }

  // Postgres RLS presence (heuristic: search migrations or docs)
  const hasRls = list(path.join(repoRoot, 'server'), ['.sql', '.ts', '.md']).some(p => /RLS|row level security/i.test(read(p)));
  if (!hasRls) {
    findings.push({
      evidence_ref: 'Database layer: No RLS policy found',
      severity: 'HIGH',
      impact: 'Server-side bugs could expose cross-tenant data; database lacks final guard',
      repro_steps: 'Inspect schema/migrations; no ENABLE ROW LEVEL SECURITY or policies',
      code_location: 'server/prisma/*',
      proposed_fix: 'Implement Postgres RLS with policies on companyId for all tables',
      test_added: 'qa/e2e/multitenancy-rbac.spec.ts - RLS smoke (if enabled)'
    });
  }

  return { findings, rbacHoles };
}

function writeArtifacts() {
  const { findings, rbacHoles } = buildFindings();
  const mdLines = ['# Multitenancy & RBAC Findings', ''];
  for (const f of findings) {
    mdLines.push(`- Evidence: ${f.evidence_ref}`);
    mdLines.push(`  - Severity: ${f.severity}`);
    mdLines.push(`  - Impact: ${f.impact}`);
    mdLines.push(`  - Repro: ${f.repro_steps}`);
    mdLines.push(`  - Code: ${f.code_location}`);
    mdLines.push(`  - Proposed Fix: ${f.proposed_fix}`);
    mdLines.push(`  - Test: ${f.test_added}`);
    mdLines.push('');
  }
  fs.writeFileSync(path.join(artifactDir, 'multitenancy_findings.md'), mdLines.join('\n'));

  const csv = ['file,method,path,problem'].concat(rbacHoles.map(r => `${JSON.stringify(r.file)},${r.method},${JSON.stringify(r.path)},${r.problem}`)).join('\n');
  fs.writeFileSync(path.join(artifactDir, 'rbac_holes.csv'), csv);
}

writeArtifacts();
console.log('[QA] PHASE 1 artifacts written to:', artifactDir);



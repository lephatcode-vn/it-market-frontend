import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/util.mjs';

const jobs = JSON.parse(readFileSync(join(ROOT, 'out', 'jobs.json'), 'utf8'));
const companies = new Map(
  JSON.parse(readFileSync(join(ROOT, 'out', 'companies.json'), 'utf8')).map((c) => [c.id, c]),
);
const cols = [
  'id',
  'slug',
  'title',
  'company',
  'field',
  'level',
  'expMin',
  'expMax',
  'salaryMin',
  'salaryMax',
  'workMode',
  'region',
  'city',
  'district',
  'skills',
  'postedAt',
  'expiresAt',
];
const esc = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const rows = jobs.map((j) =>
  cols
    .map((c) => {
      if (c === 'company') return esc(companies.get(j.companyId).name);
      if (c === 'skills') return esc(j.skills.join('|'));
      return esc(j[c]);
    })
    .join(','),
);
writeFileSync(join(ROOT, 'out', 'jobs.csv'), '﻿' + [cols.join(','), ...rows].join('\n'));
console.log(`export-csv: ${rows.length} dòng → data-gen/out/jobs.csv`);

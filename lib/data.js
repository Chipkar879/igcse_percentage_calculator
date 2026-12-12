export const ADMIN = 'verymystery18@gmail.com';
export const SERIES = {
  'feb-mar-2026': 'Feb/Mar 2026', 'may-jun-2026': 'May/Jun 2026',
  'feb-mar-2027': 'Feb/Mar 2027', 'may-jun-2027': 'May/Jun 2027',
};
// Display order used everywhere (a missing subject is simply skipped)
const ORDER = ['esl', 'maths', 'sci', 'ent', 'hindi', 'gp', 'art'];
// max = max raw mark of the paper, w = weighted marks the paper is worth
const RAW = {
  maths: { name: 'Mathematics (Extended)', code: '0580', hint: 'Extended', def: 'may-jun-2026', only: ['may-jun-2026', 'may-jun-2027'],
    comps: [{ n: 'Paper 22 Non-calculator', max: 100, w: 100 }, { n: 'Paper 42 Calculator', max: 100, w: 100 }] },
  esl: { name: 'English as a Second Language', code: '0510', hint: '', def: 'may-jun-2026', only: ['may-jun-2026', 'may-jun-2027'],
    comps: [{ n: 'Reading and Writing 12', max: 60, w: 105 }, { n: 'Listening 22', max: 40, w: 45 }] },
  hindi: { name: 'Hindi', code: '0549', hint: '', def: 'feb-mar-2026', only: ['feb-mar-2026', 'feb-mar-2027'],
    comps: [{ n: 'Component 01', max: 60, w: 54 }, { n: 'Component 02', max: 40, w: 36 }] },
  art: { name: 'Art and Design', code: '0400', hint: '', def: 'may-jun-2026', only: ['may-jun-2026', 'may-jun-2027'],
    comps: [{ n: '01 Coursework', max: 100, w: 100 }, { n: '02 Externally Set Assignment', max: 100, w: 100 }] },
  gp: { name: 'Global Perspectives', code: '0457', hint: '', def: 'may-jun-2026', only: ['may-jun-2026', 'may-jun-2027'],
    comps: [{ n: '12 Written Exam', max: 70, w: 35 }, { n: '03 Team Project', max: 70, w: 35 }, { n: '02 Individual Report', max: 60, w: 30 }] },
  ent: { name: 'Enterprise', code: '0454', hint: '', def: 'may-jun-2026', only: ['may-jun-2026', 'may-jun-2027'],
    comps: [{ n: '12 Case Study', max: 100, w: 100 }, { n: '02 Coursework', max: 60, w: 100 }] },
  sci: { name: 'Combined Science (Extended)', code: '0653', hint: 'Extended', def: 'may-jun-2026', only: ['may-jun-2026', 'may-jun-2027'],
    comps: [{ n: '22 Multiple Choice', max: 40, w: 60 }, { n: '42 Extended Theory', max: 80, w: 100 }, { n: '52 Practical Test', max: 40, w: 40 }] },
};
export const SUBJECTS = Object.fromEntries(ORDER.filter((k) => RAW[k]).map((k) => [k, RAW[k]]));
const sortSubs = (a) => a.slice().sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y));

// name, optional subjects taken (maths + esl are added for everyone)
const R = [
  ['Allayna Nadar', 'gp ent sci'], ['Ankit Parre', 'gp ent sci'], ['Anuj Bhagat', 'hindi ent sci'],
  ['Arya Kubal', 'art gp sci'], ['Dharmi Got', 'gp ent sci'], ['Janvi Makwana', 'hindi ent sci'],
  ['Neha Das', 'hindi gp ent'], ['Rudransh Singh', 'gp ent sci'], ['Sahil Maurya', 'hindi ent sci'],
  ['Shlok Bhatt', 'gp ent sci'], ['Vikrant Chipkar', 'hindi ent sci'], ['Vrunda Parmar', 'hindi art ent'],
];
const mail = (n) => n.toLowerCase().split(' ').join('.') + '@shikhaacademy.org';
export const ROSTER = [
  { name: 'Aarya Raut', email: mail('Aarya Raut'), removed: 'Removed on 8 Dec 2026, 7:30 pm IST' },
  ...R.map(([n, o]) => ({ name: n, email: mail(n), subjects: sortSubs(['maths', 'esl', ...o.split(' ')]) })),
];
export { sortSubs };
export function buildRoster(cfg) {
  const removed = (cfg && cfg.removed) || {};
  const added = (cfg && cfg.added) || [];
  const map = new Map();
  ROSTER.forEach((p) => map.set(p.email, p));
  added.forEach((p) => map.set(p.email, { name: p.name, email: p.email, subjects: sortSubs(p.subjects) }));
  return [...map.values()].map((p) => {
    const rm = removed[p.email];
    if (!rm) return p;
    return { name: p.name, email: p.email, removed: rm.label };
  });
}

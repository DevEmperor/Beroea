// Checks the plan and the quiz (every chapter exactly once, questions for every reading) and prints a summary.
// Runs before every build, so a slip in data/ never reaches the website.
import { readFileSync, readdirSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../data/' + p, import.meta.url), 'utf8');
const books = JSON.parse(read('books.json'));
const byName = new Map(books.map((b, i) => [b[0], i]));
const problems = [];

// The questions belong to a reading, wherever the plan puts it (see quizPlaces in vite.config.ts).
const quiz = new Map();
const files = readdirSync(new URL('../data/quiz', import.meta.url)).sort();
if (files.length !== 24) problems.push('quiz: not 24 files');
for (const file of files) {
  const readings = JSON.parse(read('quiz/' + file));
  if (readings.length !== 15) problems.push(`quiz: ${file} has ${readings.length} readings`);
  for (const q of readings) {
    if (quiz.has(q.reading)) problems.push(`quiz: "${q.reading}" twice`);
    quiz.set(q.reading, q.questions);
  }
}

const seen = new Map();
const lines = read('plan.txt').trim().split('\n');
if (lines.length !== 24) problems.push(`plan: ${lines.length} months instead of 24`);
let days = 0;
lines.forEach((line, i) => {
  const [number, theme, readings] = line.split('|');
  const ym = `month ${i + 1}`;
  if (number !== String(i + 1)) problems.push(`plan: ${number} instead of ${i + 1}`);
  if (!theme) problems.push(`plan: ${ym} has no theme`);
  const list = readings.split(';');
  if (list.length !== 15) problems.push(`plan: ${ym} has ${list.length} readings`);
  list.forEach((text, d) => {
    days++;
    for (const part of text.split(', ')) {
      const m = /^((?:\d\. )?[^\d]+?)(?: (\d+)(?:–(\d+))?)?$/.exec(part);
      const book = byName.get(m?.[1] === 'Psalmen' ? 'Psalm' : m?.[1]);
      if (book === undefined) {
        problems.push(`plan: ${ym} ${d + 1}: "${part}"`);
        continue;
      }
      const to = Number(m[3] ?? m[2] ?? books[book][3].length);
      for (let c = Number(m[2] ?? 1); c <= to; c++) {
        const key = `${books[book][0]} ${c}`;
        if (c > books[book][3].length) problems.push(`plan: ${key} does not exist`);
        if (seen.has(key)) problems.push(`plan: ${key} twice (${seen.get(key)} and ${ym} ${d + 1})`);
        seen.set(key, `${ym} ${d + 1}`);
      }
    }
    const questions = quiz.get(text) ?? [];
    for (const x of questions) {
      const ok =
        x.q && x.why && (x.type === 'choice' ? x.options.length === 4 && new Set(x.options).size === 4 && x.options[x.answer] : x.type === 'order' ? x.items.length === 4 : x.type === 'truth' && typeof x.answer === 'boolean');
      if (!ok) problems.push(`quiz: ${ym} ${d + 1}: ${x.q}`);
    }
    if (questions.length !== 4) problems.push(`quiz: "${text}" has ${questions.length} questions`);
  });
});
for (const [name, , , words] of books) words.forEach((_, c) => seen.has(`${name} ${c + 1}`) || problems.push(`plan: ${name} ${c + 1} is missing`));

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Plan and quiz: ${days} readings, ${seen.size} chapters, everything exactly once.`);

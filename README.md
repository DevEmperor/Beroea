<p align="center">
  <img src="public/icon.svg" width="96" height="96" alt="Beröa logo: a closed black Bible with a coloured page edge">
</p>

<h1 align="center">Beröa</h1>

<p align="center">
  <strong>The whole Bible in two years, read together with friends.</strong><br>
  Free and open source, without ads. The app speaks German for now.
</p>

<p align="center">
  <a href="https://beroea.app"><strong>Open beroea.app</strong></a> ·
  <a href="https://beroea.app/plan/print">The reading plan</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="CHANGELOG.md">What's new</a>
</p>

<p align="center">
  <img src="docs/screenshots/today-desktop.webp" width="860" alt="The page for today on a computer: the reading Job 1 to 5 with a button to start on the picture of the month, the list of the month, who of the group is reading right now, readings still open and the 24 months of the plan">
</p>

The plan takes two years and begins in the month you choose. From the 1st to the 15th of every month there is one reading a day, about ten minutes long. The rest of the month is free: to catch up, or to read a book you pick yourself. Beröa shows what is next, opens the chapter in the Bible you like, and lets your group see when you are reading, so others can join in.

The name comes from Acts 17:11. In Berea people "examined the Scriptures every day".

<details>
<summary><strong>Auf Deutsch</strong></summary>

Beröa ist ein kostenloser Leseplan für die ganze Bibel in zwei Jahren. Du beginnst, in welchem Monat du möchtest. Vom 1. bis zum 15. jedes Monats gibt es eine Lesung am Tag, etwa zehn Minuten lang. Danach ist Zeit für eigenes Lesen oder für das, was liegen geblieben ist. Du siehst, wer aus deiner Gruppe gerade liest, und kannst mitlesen. Einfach [beroea.app](https://beroea.app) öffnen, ein Konto anlegen und deine Freunde mit einem Link einladen.

</details>

<p align="center">
  <img src="docs/screenshots/today-phone.webp" width="160" alt="The page for today on a phone, with the picture of the month: Orion over a caravan in the desert">
  <img src="docs/screenshots/group-phone.webp" width="160" alt="The group: a path with 15 stations up a mountain, with everyone's face where they are this month">
  <img src="docs/screenshots/plan-phone.webp" width="160" alt="The plan in the dark theme: 24 months at a glance, those that are read show their picture">
  <img src="docs/screenshots/review-phone.webp" width="160" alt="The look back: a shelf with the books of the Bible, those that are read are coloured">
  <img src="docs/screenshots/quiz-phone.webp" width="160" alt="A quiz question about Job 1 to 5 with the right answer and its explanation">
</p>

## What it does

**Reading**

- One reading for today, with a button that opens the chapter in ERF Bibleserver or YouVersion, in the translation you choose. Or read from paper and just tick it off.
- What you missed is kept under "Noch offen" and moves along quietly when a new month begins.
- From the 16th on you read what you like: pick a book of the Bible or write down any other book, and Beröa remembers the chapter.
- Every month has a picture of something you read in it, drawn in your own colour. When its 15 readings are done, the picture moves into your plan, where all 24 months are seen at a glance.
- Search the plan for a book or a chapter, from the first letter on.
- An overview video by the BibleProject at the start of each book (in German).
- The watchwords of the day ("Die Losungen") by the Herrnhuter Brüdergemeine.

**Together**

- Invite friends with a link or a QR code. Whoever joins begins in the same month, so you read the same every day.
- A path with 15 stations leads up a mountain, and everyone stands where they are this month.
- You see who is reading right now, also when they have put the phone away, and join with one tap.
- Everyone has a colour and, if they like, a picture that only their groups can see.
- A notification when somebody starts to read, if you want one. Also a daily reminder at a time you set.
- "Still lesen" (read quietly) keeps a reading to yourself, and you can hide your progress altogether.

**Afterwards**

- Four questions about each of the 360 readings, written to be answerable only if you have read it attentively. Every answer comes with its verse.
- A shelf with all 66 books. What you have read gets its colour, chapter by chapter.
- On which days you read, and a few numbers.

**Everywhere**

- Runs in the browser on phone, tablet and computer, can be put on the home screen like an app, and shows ticks on all your devices at once.
- Works without a connection. What you tick offline is sent later.
- No password needed: a code by e-mail signs you in. Whoever prefers a password can choose one.
- Light and dark, everything larger or smaller, animations that can be switched off, and your own colour, which the app icon takes on as well.
- The whole plan can be printed on two pages.

## The plan

[data/plan.txt](data/plan.txt) contains the 360 readings. The Old and the New Testament run side by side, each in the order in which things happened: Chronicles next to Samuel and Kings, the prophets with the kings of their days, the letters at their place in Acts. The Gospels stay whole and follow one another. The Psalms are spread over both years. Where a date is disputed, as with Job or Joel, the plan takes one of the conservative views. A script checks that every chapter of the Bible appears exactly once.

## Getting started

Beröa is one [Cloudflare Worker](https://workers.cloudflare.com) with a [Svelte](https://svelte.dev) app, a D1 database and a Durable Object for the live connection of each person. You need Node.js 22 or newer.

```bash
git clone https://github.com/DevEmperor/Beroea.git && cd Beroea
npm install
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev
```

The app then runs on <http://localhost:5190>. E-mails are written to the log instead of being sent. How it is built, how to test it and how to run your own copy is described in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Contributing

Mistakes in a quiz question, ideas and bug reports are welcome as an [issue](https://github.com/DevEmperor/Beroea/issues) or by e-mail to contact@devemperor.net.

## Licence and credits

The code is licensed under the [GNU AGPL v3](LICENSE).

- Beröa contains no Bible text. It links to [ERF Bibleserver](https://www.bibleserver.com) and [YouVersion](https://www.bible.com).
- "Die Losungen": © [Evangelische Brüder-Unität – Herrnhuter Brüdergemeine](https://www.herrnhuter.de), more at [losungen.de](https://www.losungen.de). The texts are fetched by the server and are not part of this repository.
- Videos: [BibleProject](https://bibleproject.com/german/), on YouTube.
- Typeface: [Mona Sans](https://github.com/github/mona-sans) (SIL Open Font License). Icons: [Lucide](https://lucide.dev) (ISC).

Beröa is not affiliated with any of them.

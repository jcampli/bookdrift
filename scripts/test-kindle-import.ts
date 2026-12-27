import {
  decodeKindleUpload,
  parseAmazonLibraryCsv,
  parseKindleFile,
  parseMyClippings,
  parseNotebookCsv,
  parseNotebookHtml,
} from "../src/lib/kindle-import";

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(message);
}

const clippings = `\uFEFFCirce (Madeline Miller)
- Your Highlight on page 12 | location 140-142 | Added on Monday, January 1, 2024 8:00:00 AM

But in a solitary life, there are rare moments
==========
Circe (Madeline Miller)
- Your Highlight on page 12 | location 140-144 | Added on Monday, January 1, 2024 8:01:00 AM

But in a solitary life, there are rare moments when another soul dips near
==========
Circe (Madeline Miller)
- Your Note on page 12 | location 140 | Added on Monday, January 1, 2024 8:02:00 AM

Love this line — “solitary”
==========
Piranesi (Susanna Clarke)
- Your Bookmark on page 3 | location 20 | Added on Monday, January 1, 2024 8:03:00 AM

==========
`;

const parsedClips = parseMyClippings(clippings);
assert(parsedClips.books.length === 2, `expected 2 clipping books, got ${parsedClips.books.length}`);
assert(parsedClips.clips.length === 2, `expected overlapping highlights to collapse, got ${parsedClips.clips.length}`);
assert(parsedClips.clips.some((clip) => clip.kind === "highlight" && clip.text.includes("another soul")), "kept the longer overlapping highlight");
assert(parsedClips.clips.some((clip) => clip.kind === "note" && clip.text.includes("solitary")), "kept the unicode note");
assert(parsedClips.books[0]?.authors[0] === "Madeline Miller", "parsed clipping author");

const html = `<html><body>
<div class="bookTitle">The Night Circus</div>
<div class="authors">Erin Morgenstern</div>
<div class="noteHeading">Highlight (yellow) - Page 18 · Location 220</div>
<div class="noteText">The circus arrives without warning.</div>
<div class="noteHeading">Note - Page 18 · Location 220</div>
<div class="noteText">Remember the tickets.</div>
</body></html>`;
const parsedHtml = parseNotebookHtml(html);
assert(parsedHtml.books[0]?.title === "The Night Circus", "parsed notebook html title");
assert(parsedHtml.clips.filter((clip) => clip.kind === "highlight").length === 1, "parsed html highlight");
assert(parsedHtml.clips.filter((clip) => clip.kind === "note").length === 1, "parsed html note");

const notebookCsv = `Title,Author,Highlight,Note,Page,Location
"Piranesi","Susanna Clarke","The Beauty of the House is immeasurable.","",14,"210-212"
"Piranesi","Susanna Clarke","","A quiet kindness.",14,"210"
`;
const parsedNotebook = parseNotebookCsv(notebookCsv);
assert(parsedNotebook.books.length === 1, "notebook csv grouped one book");
assert(parsedNotebook.clips.length === 2, "notebook csv kept highlight and note");

const libraryCsv = `Product Name,Authors,ASIN,Purchase Date
"Circe","Madeline Miller","B01M0FSHIP","2024-02-01"
"Circe","Madeline Miller","B01M0FSHIP","2024-02-01"
"Klara and the Sun","Kazuo Ishiguro","B08BHWYVBT","2024-03-04"
`;
const parsedLibrary = parseAmazonLibraryCsv(libraryCsv);
assert(parsedLibrary.books.length === 2, `library csv deduped ASIN, got ${parsedLibrary.books.length}`);
assert(parsedLibrary.books[0]?.asin === "B01M0FSHIP", "kept ASIN");
assert(parsedLibrary.books[1]?.purchasedAt === "2024-03-04", "kept purchase date");

const altLibrary = parseKindleFile("kindle-library.csv", "Title,Author,ASIN,Order Date\nCirce,Madeline Miller,B01M0FSHIP,2024-02-01\n");
assert(altLibrary.source === "library-csv" && altLibrary.books[0]?.title === "Circe", "detected alternate library columns");

assert(parseKindleFile("My Clippings.txt", clippings).source === "clippings", "detected clippings");
assert(parseKindleFile("notebook.html", html).source === "notebook-html", "detected notebook html");
assert(parseKindleFile("notebook.csv", notebookCsv).source === "notebook-csv", "detected notebook csv");

const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("Circe (Madeline Miller)\n", "utf16le")]);
assert(decodeKindleUpload(utf16).includes("Circe"), "decoded UTF-16 LE clippings");

console.log("kindle import parsers ok");

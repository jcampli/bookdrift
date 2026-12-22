export type CatalogBook = {
  key: string;
  title: string;
  authors: string[];
  subjects: string[];
  description: string;
  year: number;
  isbn13: string;
  pages: number;
  publisher: string;
};

export const CATALOG: CatalogBook[] = [
  { key: "left-hand", title: "The Left Hand of Darkness", authors: ["Ursula K. Le Guin"], subjects: ["Science Fiction", "Classics"], description: "An envoy crosses a world without fixed gender and learns how kinship is made.", year: 1969, isbn13: "9780441478125", pages: 304, publisher: "Ace" },
  { key: "piranesi", title: "Piranesi", authors: ["Susanna Clarke"], subjects: ["Fantasy", "Literary Fiction"], description: "A caretaker maps an infinite house of tides, statues, and forgotten rooms.", year: 2020, isbn13: "9781635575637", pages: 272, publisher: "Bloomsbury" },
  { key: "circe", title: "Circe", authors: ["Madeline Miller"], subjects: ["Fantasy", "Myth"], description: "The witch of Aiaia claims a life of her own among gods and sailors.", year: 2018, isbn13: "9780316556347", pages: 393, publisher: "Little, Brown" },
  { key: "name-wind", title: "The Name of the Wind", authors: ["Patrick Rothfuss"], subjects: ["Fantasy"], description: "A gifted musician recounts the making of a legend, one careful story at a time.", year: 2007, isbn13: "9780756404741", pages: 662, publisher: "DAW" },
  { key: "klara", title: "Klara and the Sun", authors: ["Kazuo Ishiguro"], subjects: ["Literary Fiction", "Science Fiction"], description: "An Artificial Friend watches a family and asks what love is willing to give.", year: 2021, isbn13: "9780593318171", pages: 303, publisher: "Knopf" },
  { key: "hail-mary", title: "Project Hail Mary", authors: ["Andy Weir"], subjects: ["Science Fiction"], description: "A lone astronaut wakes far from Earth with a classroom of science and a friend.", year: 2021, isbn13: "9780593135204", pages: 476, publisher: "Ballantine" },
  { key: "educated", title: "Educated", authors: ["Tara Westover"], subjects: ["Memoir", "Nonfiction"], description: "A daughter leaves a mountain childhood and builds an education from scratch.", year: 2018, isbn13: "9780399590504", pages: 334, publisher: "Random House" },
  { key: "achilles", title: "The Song of Achilles", authors: ["Madeline Miller"], subjects: ["Fantasy", "Myth"], description: "Patroclus tells the Trojan War as a story of devotion and consequence.", year: 2011, isbn13: "9780062060624", pages: 378, publisher: "Ecco" },
  { key: "mexican-gothic", title: "Mexican Gothic", authors: ["Silvia Moreno-Garcia"], subjects: ["Horror", "Gothic"], description: "A stylish heroine enters a decaying house and finds the walls listening.", year: 2020, isbn13: "9780525620785", pages: 301, publisher: "Del Rey" },
  { key: "tomorrow", title: "Tomorrow, and Tomorrow, and Tomorrow", authors: ["Gabrielle Zevin"], subjects: ["Literary Fiction"], description: "Two friends build games, a studio, and a long argument about collaboration.", year: 2022, isbn13: "9780593321201", pages: 401, publisher: "Knopf" },
  { key: "babel", title: "Babel", authors: ["R. F. Kuang"], subjects: ["Fantasy", "Historical Fiction"], description: "Translation, empire, and silver-work collide at a Victorian university.", year: 2022, isbn13: "9780063021426", pages: 545, publisher: "Harper Voyager" },
  { key: "cerulean", title: "The House in the Cerulean Sea", authors: ["TJ Klune"], subjects: ["Fantasy", "Cozy"], description: "A caseworker visits an island orphanage and finds a chosen family.", year: 2020, isbn13: "9781250217288", pages: 393, publisher: "Tor" },
  { key: "sweetgrass", title: "Braiding Sweetgrass", authors: ["Robin Wall Kimmerer"], subjects: ["Nature", "Nonfiction"], description: "Botany and Indigenous knowledge braid into a practice of reciprocity.", year: 2013, isbn13: "9781571313560", pages: 390, publisher: "Milkweed" },
  { key: "dune", title: "Dune", authors: ["Frank Herbert"], subjects: ["Science Fiction", "Classics"], description: "A desert planet, a prophecy, and the politics of spice.", year: 1965, isbn13: "9780441172719", pages: 412, publisher: "Ace" },
  { key: "hobbit", title: "The Hobbit", authors: ["J. R. R. Tolkien"], subjects: ["Fantasy", "Classics"], description: "Bilbo Baggins leaves a comfortable hole for a road of riddles and dragons.", year: 1937, isbn13: "9780547928227", pages: 300, publisher: "Houghton Mifflin" },
  { key: "pride", title: "Pride and Prejudice", authors: ["Jane Austen"], subjects: ["Classics", "Romance"], description: "Elizabeth Bennet measures wit, pride, and the cost of first impressions.", year: 1813, isbn13: "9780141439518", pages: 435, publisher: "Penguin" },
  { key: "beloved", title: "Beloved", authors: ["Toni Morrison"], subjects: ["Literary Fiction", "Classics"], description: "A house in Ohio holds the living and the memory that will not stay buried.", year: 1987, isbn13: "9781400033416", pages: 324, publisher: "Vintage" },
  { key: "night-circus", title: "The Night Circus", authors: ["Erin Morgenstern"], subjects: ["Fantasy"], description: "A black-and-white circus opens only after dusk, and a contest hides inside it.", year: 2011, isbn13: "9780307744432", pages: 387, publisher: "Vintage" },
  { key: "station-eleven", title: "Station Eleven", authors: ["Emily St. John Mandel"], subjects: ["Literary Fiction", "Science Fiction"], description: "A traveling symphony carries Shakespeare through a quieter after-world.", year: 2014, isbn13: "9780804172448", pages: 333, publisher: "Vintage" },
  { key: "moscow", title: "A Gentleman in Moscow", authors: ["Amor Towles"], subjects: ["Historical Fiction", "Literary Fiction"], description: "A count under house arrest builds a life inside a grand hotel.", year: 2016, isbn13: "9780143110439", pages: 462, publisher: "Penguin" },
  { key: "evelyn", title: "The Seven Husbands of Evelyn Hugo", authors: ["Taylor Jenkins Reid"], subjects: ["Historical Fiction", "Romance"], description: "A film star trades her legend for one honest telling.", year: 2017, isbn13: "9781501161933", pages: 389, publisher: "Atria" },
  { key: "chemistry", title: "Lessons in Chemistry", authors: ["Bonnie Garmus"], subjects: ["Historical Fiction", "Literary Fiction"], description: "A chemist turns a 1960s cooking show into a laboratory of nerve.", year: 2022, isbn13: "9780385547345", pages: 390, publisher: "Doubleday" },
  { key: "fourth-wing", title: "Fourth Wing", authors: ["Rebecca Yarros"], subjects: ["Fantasy", "Romance"], description: "A scribe's daughter enters a war college where dragons choose their riders.", year: 2023, isbn13: "9781649374042", pages: 498, publisher: "Red Tower" },
  { key: "midnight-library", title: "The Midnight Library", authors: ["Matt Haig"], subjects: ["Literary Fiction", "Fantasy"], description: "Between life and death, a library offers the lives not lived.", year: 2020, isbn13: "9780525559474", pages: 288, publisher: "Viking" },
  { key: "normal-people", title: "Normal People", authors: ["Sally Rooney"], subjects: ["Literary Fiction", "Romance"], description: "Two students keep finding and losing the same conversation.", year: 2018, isbn13: "9781984822178", pages: 273, publisher: "Hogarth" },
  { key: "goldfinch", title: "The Goldfinch", authors: ["Donna Tartt"], subjects: ["Literary Fiction"], description: "A stolen painting follows a boy through grief, cities, and bad company.", year: 2013, isbn13: "9780316055437", pages: 771, publisher: "Little, Brown" },
  { key: "thursday", title: "The Thursday Murder Club", authors: ["Richard Osman"], subjects: ["Mystery", "Cozy"], description: "Four retirees meet on Thursdays to solve cold cases, then a fresh one.", year: 2020, isbn13: "9781984880963", pages: 382, publisher: "Pamela Dorman" },
  { key: "atomic", title: "Atomic Habits", authors: ["James Clear"], subjects: ["Nonfiction", "Self"], description: "Small systems, repeated, become the shape of a life.", year: 2018, isbn13: "9780735211292", pages: 320, publisher: "Avery" },
  { key: "sapiens", title: "Sapiens", authors: ["Yuval Noah Harari"], subjects: ["Nonfiction", "History"], description: "A brisk history of how stories organized a species.", year: 2011, isbn13: "9780062316097", pages: 443, publisher: "Harper" },
  { key: "kindred", title: "Kindred", authors: ["Octavia E. Butler"], subjects: ["Science Fiction", "Classics"], description: "A writer is pulled into the antebellum past and cannot stay a visitor.", year: 1979, isbn13: "9780807083697", pages: 264, publisher: "Beacon" },
  { key: "parable", title: "Parable of the Sower", authors: ["Octavia E. Butler"], subjects: ["Science Fiction"], description: "A young empath walks a fractured California and founds a new belief.", year: 1993, isbn13: "9780446675505", pages: 299, publisher: "Grand Central" },
  { key: "neverwhere", title: "Neverwhere", authors: ["Neil Gaiman"], subjects: ["Fantasy"], description: "London Below opens under the city for anyone who slips through a door.", year: 1996, isbn13: "9780060557812", pages: 370, publisher: "Harper" },
  { key: "good-omens", title: "Good Omens", authors: ["Neil Gaiman", "Terry Pratchett"], subjects: ["Fantasy", "Humor"], description: "An angel and a demon try to postpone the end of the world.", year: 1990, isbn13: "9780060853983", pages: 491, publisher: "William Morrow" },
  { key: "gatsby", title: "The Great Gatsby", authors: ["F. Scott Fitzgerald"], subjects: ["Classics", "Literary Fiction"], description: "A summer of parties circles a green light and a carefully built past.", year: 1925, isbn13: "9780743273565", pages: 180, publisher: "Scribner" },
  { key: "1984", title: "Nineteen Eighty-Four", authors: ["George Orwell"], subjects: ["Classics", "Science Fiction"], description: "A clerk edits the past while the present watches him.", year: 1949, isbn13: "9780451524935", pages: 328, publisher: "Signet" },
  { key: "handmaid", title: "The Handmaid's Tale", authors: ["Margaret Atwood"], subjects: ["Classics", "Science Fiction"], description: "Offred records a republic that has rewritten women's lives.", year: 1985, isbn13: "9780385490818", pages: 311, publisher: "Anchor" },
  { key: "addie", title: "The Invisible Life of Addie LaRue", authors: ["V. E. Schwab"], subjects: ["Fantasy", "Romance"], description: "A woman bargains for freedom and is forgotten by everyone she meets.", year: 2020, isbn13: "9780765387561", pages: 442, publisher: "Tor" },
  { key: "beach-read", title: "Beach Read", authors: ["Emily Henry"], subjects: ["Romance"], description: "Two rival writers swap genres for a summer and keep the receipts.", year: 2020, isbn13: "9781984806734", pages: 361, publisher: "Berkley" },
  { key: "people-we-meet", title: "People We Meet on Vacation", authors: ["Emily Henry"], subjects: ["Romance"], description: "Best friends take one last trip to repair a silence.", year: 2021, isbn13: "9781984806758", pages: 364, publisher: "Berkley" },
  { key: "hail-wait", title: "The House of the Spirits", authors: ["Isabel Allende"], subjects: ["Literary Fiction", "Magical Realism"], description: "A family saga moves through love, politics, and the voices of the dead.", year: 1982, isbn13: "9781501117015", pages: 448, publisher: "Atria" },
  { key: "pachinko", title: "Pachinko", authors: ["Min Jin Lee"], subjects: ["Historical Fiction", "Literary Fiction"], description: "A Korean family endures generations of work, shame, and stubborn hope in Japan.", year: 2017, isbn13: "9781455563920", pages: 490, publisher: "Grand Central" },
  { key: "cloud-cuckoo", title: "Cloud Cuckoo Land", authors: ["Anthony Doerr"], subjects: ["Literary Fiction", "Historical Fiction"], description: "An ancient story threads a siege, a library, and a future voyage.", year: 2021, isbn13: "9781982168438", pages: 626, publisher: "Scribner" },
  { key: "lincoln", title: "The Lincoln Highway", authors: ["Amor Towles"], subjects: ["Historical Fiction", "Literary Fiction"], description: "Two brothers drive toward California and collect a stranger's unfinished business.", year: 2021, isbn13: "9780735222359", pages: 576, publisher: "Viking" },
  { key: "sea-tranquility", title: "Sea of Tranquility", authors: ["Emily St. John Mandel"], subjects: ["Science Fiction", "Literary Fiction"], description: "A time investigator follows an anomaly across centuries and a pandemic.", year: 2022, isbn13: "9780593321447", pages: 255, publisher: "Knopf" },
];

export function coverForIsbn(isbn13: string): string {
  return `https://covers.openlibrary.org/b/isbn/${isbn13}-L.jpg`;
}

export const UPCOMING: {
  title: string;
  authors: string[];
  series: string;
  date: string;
  isbn13?: string;
}[] = [
  { title: "A Court of Forgotten Melody", authors: ["Sarah J. Maas"], series: "A Court of Thorns and Roses", date: "2027-01-12" },
  { title: "In One Brief Moment All Eternity", authors: ["Elif Shafak"], series: "", date: "2027-01-12" },
  { title: "The Two-Body Problem", authors: ["Ali Hazelwood"], series: "", date: "2027-02-02" },
  { title: "Maria, Maria", authors: ["Jennifer Galvão"], series: "", date: "2027-02-02" },
  { title: "Three Sisters", authors: ["Jojo Moyes"], series: "", date: "2027-02-09" },
  { title: "The Moth Reborn", authors: ["Samantha Shannon"], series: "The Bone Season", date: "2027-02-23" },
  { title: "The Last Days of Vic & Coco", authors: ["Taylor Jenkins Reid"], series: "", date: "2027-03-02" },
  { title: "Serious Music", authors: ["Percival Everett"], series: "", date: "2027-03-02" },
  { title: "Miss Lambert Steps Aboard Danger", authors: ["Kazuo Ishiguro"], series: "", date: "2027-03-09" },
  { title: "Modern Classic", authors: ["Emily Henry"], series: "", date: "2027-04-06" },
  { title: "Grenade", authors: ["Coco Mellors"], series: "", date: "2027-04-08" },
  { title: "Brothers and Sisters", authors: ["Tara Westover"], series: "", date: "2027-04-13" },
  { title: "Only Children", authors: ["Ottessa Moshfegh"], series: "", date: "2027-07-13" },
  { title: "Material", authors: ["Raven Leilani"], series: "", date: "2027-08-24" },
];

export const CURATED: { slug: string; title: string; vibe: string; description: string; keys: string[] }[] = [
  { slug: "quiet-rooms", title: "Quiet Rooms", vibe: "Still, interior, after hours", description: "Books that feel like a lamp left on in an empty gallery.", keys: ["piranesi", "klara", "midnight-library", "station-eleven", "sea-tranquility", "beloved"] },
  { slug: "myth-and-salt", title: "Myth and Salt", vibe: "Old stories, new weather", description: "Retellings and sea-roads for readers who like gods with human tempers.", keys: ["circe", "achilles", "hobbit", "name-wind", "neverwhere", "night-circus"] },
  { slug: "found-family", title: "Found Family", vibe: "Warm, chosen, a little magical", description: "Shelves for people who collect households rather than heroes.", keys: ["cerulean", "good-omens", "thursday", "moscow", "hail-mary", "addie"] },
  { slug: "long-century", title: "The Long Century", vibe: "History with a pulse", description: "Novels that carry a family, a city, or a hotel across decades.", keys: ["pachinko", "moscow", "evelyn", "chemistry", "lincoln", "cloud-cuckoo"] },
  { slug: "sharp-romance", title: "Sharp Romance", vibe: "Wit first, then the feeling", description: "Love stories with sentences you want to read aloud.", keys: ["pride", "normal-people", "beach-read", "people-we-meet", "evelyn", "tomorrow"] },
  { slug: "field-notes", title: "Field Notes", vibe: "Attention as a practice", description: "Nonfiction for readers who like the world explained without being flattened.", keys: ["sweetgrass", "educated", "sapiens", "atomic"] },
];

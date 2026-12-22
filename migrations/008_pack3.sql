ALTER TABLE rooms ADD COLUMN gallery TEXT NOT NULL DEFAULT '[]';
ALTER TABLE rooms ADD COLUMN fairy_lights INTEGER NOT NULL DEFAULT 0;
ALTER TABLE library_items ADD COLUMN edition_tag TEXT NOT NULL DEFAULT 'standard';
ALTER TABLE library_items ADD COLUMN sprayed_edge_color TEXT NOT NULL DEFAULT '';
ALTER TABLE placements ADD COLUMN display_mode TEXT NOT NULL DEFAULT 'spine';

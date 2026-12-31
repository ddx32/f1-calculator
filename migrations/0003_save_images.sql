-- Base64 PNG for link previews. As text, because D1 returns BLOBs as JSON
-- arrays of numbers, which are slow to decode.
ALTER TABLE saves ADD COLUMN image TEXT;

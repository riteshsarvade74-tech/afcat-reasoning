# AFCAT Reasoning practice app (AFCAT only)

## Run on this Mac
    cd ~/AFCAT/app && python3 -m http.server 8765
Then open http://localhost:8765

## Add questions
Add entries to the `questions` list in `questions.json`:

- `id`: unique, e.g. `afcat-2024-1-q12` (changing an id loses its saved progress)
- `topic`: one of analogy, classification, series, coding, direction, blood, venn, syllogism, ranking, math-ops, clock-calendar, figure-series, figure-analogy, odd-figure, mirror, water, embedded, pattern, paper, dot, dice, spatial
- `source`: e.g. `AFCAT 2024 (1) PYQ`
- `image`: `figures/<file>.png` or null
- `answer`: 0 = first option
- `why_wrong`: one entry per option, null for the correct one
- `needs_check`: true when the answer is not certain

Marking: +3 correct, -1 wrong, 0 skipped (AFCAT 01/2027 notification, para 8.1.4).

# Kimmion answer bank

Edit the numbered text files and run `python3 tools/build_kimmion_bank.py`.
Each tier is an editorial estimate of familiarity, from 1 (common) to 6 (rare).
Regional spellings and transliterations vary. Use `|` for alternate spellings.

References used for the Jewish & Israel and Chicago additions include
[My Jewish Learning food vocabulary](https://www.myjewishlearning.com/article/vocabulary-food/),
[Israeli food](https://www.myjewishlearning.com/article/israeli-food/),
[Passover vocabulary](https://www.myjewishlearning.com/article/pesach-vocabulary/),
[Jewish wedding traditions](https://www.myjewishlearning.com/article/updating-the-traditional-jewish-wedding/),
[CTA rail maps](https://www.transitchicago.com/maps/),
[Chicago Park District beaches](https://www.chicagoparkdistrict.com/facilities/beaches),
and [Chicago classic restaurants](https://chicago.eater.com/maps/classic-chicago-restaurants).

## Monthly scheduling

Daily dives use a deterministic calendar-month shuffle. Free and themed dives
draw from a separate monthly reserve of seven prompts per theme, with no
repeats until the next month. Once fewer than seven unused prompts remain,
the game asks the player to choose another theme. Replaying an archive or
resuming an existing dive intentionally keeps its original prompts.

The scheduler pins the first 307 bank entries. Keep their order stable when
adding prompts and update the schedule and tests deliberately when expanding
the pool. Run `node tools/test_kimmion_schedule.cjs` after bank changes.

## Answer coverage in v7.18

City names adapted from [GeoNames cities15000](https://download.geonames.org/export/dump/)
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), filtered by country
and population and grouped into game tiers. Word and rhyme candidates came from
[Datamuse](https://www.datamuse.com/api/). Local references include
[Max & Benny’s](https://www.maxandbennys.com/), [Upper Crust](https://ucbagels.com/deerfield)
and [Time Out Chicago](https://www.timeout.com/chicago/restaurants/best-bagels-in-chicago).

For prompts with fewer than 100 embedded answers, online mode requests up to
150 search titles at a time from Wikipedia or Wiktionary. These are untrusted
spelling candidates. They require a separate check before scoring. Small sets
such as card ranks have fewer than 100 valid answers. Run
`node tools/test_kimmion_matching.cjs` to test the offline index and mock lookup.

An already-seen daily question can be replaced on this device with an unused
question from the end of the month's shuffled deck. Saved dives keep their
original lists. The local log supplies the played version for archive replays.

## Scoring and repeats in v7.20

Only unique, close matches to the first 100 answers by tier can prompt a spelling
confirmation. Exact answers and declared aliases still work at every tier.
Uncharted credit requires a page in the specific approved category or an English
dictionary entry matching a testable word rule. Unverified guesses get a retry.

Daily replacements use unassigned questions first, followed by unused past
slots and the free reserve. If seven fresh questions are unavailable, a new
dive won't start. Resuming or replaying a dive keeps its original questions.
History is local to this browser.

## Creative answers and repeat handling in v7.21

The December 19 daily set has over 200 entries per question before aliases.
The expanded lists include named products, breeds, prepared foods and historical
texts. Tiers are editorial estimates. Reference lists include the
[National Archives milestone documents](https://www.archives.gov/milestone-documents/list),
[Library of Congress Hebrew book exhibition](https://loc.gov/exhibits/words-like-sapphires/people-of-the-book.html)
and [Livestock Conservancy breed directory](https://livestockconservancy.org/heritage-breeds/).

The online search target is now 200 candidates, including local entries.
A candidate still requires verification. This is a target, not a minimum number
of valid answers. Spelling suggestions remain limited to the top 100.
Some charts allow a unique surname, an optional category word, or familiar
descriptors before a complete listed answer.

A resumed dive checks unanswered slots against completed games on this browser.
Future slots also check recently displayed questions. The log records the actual
play date separately from the archive date. When an unused replacement exists,
“Seen this?” switches one question per daily or free dive without resetting the
clock or double-depth selection. The replacement respects the selected theme.
Archive replay and completed results stay unchanged.

### Reviewing a missed answer

Players can choose **Share missed answer** after an unsuccessful lookup. The
share sheet or clipboard includes the version, prompt and guess. No automatic
report is sent, and sharing never gives credit.

1. Reproduce the guess in `tools/test_kimmion_matching.cjs`. Include a wrong
   category as a negative test.
2. For a missing spelling or specific example, update the numbered bank files
   and rebuild. For a whole group that fits, add a one-way link in `RELATED`
   in kimmion.html. Review the source answers and aliases first. A cereal
   qualifies for breakfast, but the reverse would accept waffles as cereal.
3. The direct chart keeps its tiers. Exact matches from a linked chart and
   complete single words satisfying a spelling rule earn the existing Uncharted
   credit. Links don't inherit other links or fuzzy suggestions. For online
   checks, allow only categories specific enough to support the prompt.
4. Run `python3 tools/build_kimmion_bank.py`, then
   `node tools/test_kimmion_matching.cjs` and
   `node tools/test_kimmion_schedule.cjs`. The matching test checks all links
   against the current bank, including new entries, and reports extra forms
   per collection of questions. This count includes aliases and does not
   measure acceptance rates among players.

### Offline category matches in v7.24

The six hand-written tiers take priority. A complete word or phrase can also
match a specific dictionary category for the existing Uncharted credit. No
dictionary entries enter the typo pool or Pearl's suggestions. The dictionary
does not change prompt order. Its categories are a supplement and may include
unusual senses or miss contemporary brands, spellings and local references.

The normal build uses the checked-in wordnet.json. To refresh the extract,
unpack [WordNet 3.0 via NLTK](https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/wordnet.zip)
outside the repo. Run `python3 tools/import_kimmion_wordnet.py /path/to/wordnet`
then `python3 tools/build_kimmion_bank.py`. The importer preserves the license
in the JSON and the page. The roots file maps prompt titles to specific noun
sense offsets from that edition. Review samples and add a counterexample to
the matching tests before adding new senses. A broad root such as paper can
include objects made of paper, including playing cards.

Holiday references include [My Jewish Learning’s Hanukkah guide](https://www.myjewishlearning.com/article/all-about-chanukah/).

## At least 100 answers everywhere in v7.47

`more/*.txt` adds answers to existing prompts without moving them. Repeats merge
and contribute their spellings. Every prompt needs 100 answers unless the true
set is smaller. Those exceptions and their minimum counts are in
`small-sets.json`, and the matching test fails if any prompt falls short.
`node tools/kimmion_coverage.cjs` lists the short ones.

Spelling help now covers the entire chart, not the first 100. Longer words get
more slack, words that sound alike get the most, and near ties offer up to three
choices. The category word is optional ("lime" for lime juice). This replaces
the narrower spelling rules described for v7.20.

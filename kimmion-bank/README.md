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

# BlockFall

A free, ad-free falling-block puzzle game for phones and desktops. Marathon, Sprint 40 and Ultra modes; swipe, button and one-touch controls. Scores stay on the device.

Play: https://mitchliss.github.io/blockfall/ (on a phone, Share, then Add to Home Screen for full-screen play)

## Kimmion

A daily rare-answer game in Kim's Game Center (`kimmion.html`), inspired by krillion.io. Seven prompts a day, the same for everyone; any right answer counts, and rarer ones sink deeper (Splash 100 m up to One in a Kimmion 1,000 m). The whole game is an animated dive: a bathysphere drops from the boat, each answer sinks as a lantern past the depth lines to where it scores, a creature for that depth swims in, and the results zoom out to the whole dive. Pearl, a cartoon octopus, hosts and answers every prompt too.

- Modes: daily dive, unlimited, 11 themed packs (including Chicago), and an archive of past daily dives.
- Answers: typos are corrected automatically, near misses get "Did you mean…?", and answers that aren't in the bank are checked on Wikipedia or Wiktionary (free public APIs). If the check can't confirm one, Kim can vouch for it twice per dive (Uncharted, 500 m). The Log keeps every Uncharted answer so they can be added to the bank.
- Keeping her coming back: streaks with air pockets (one per seven daily dives saves a missed day), a reef of 13 collectible sea creatures, a Kim-vs-Pearl record, a one-per-dive anchor that doubles a prompt, a captain's log with a treasure chest of her deepest answers, a share picture, and a challenge link (`#vs=`) so a friend can play the same dive and compare.
- Settings: timer, Pearl's chatter, sounds, online check, name.

Rarity comes from a built-in answer bank, not from other players: `kimmion-bank/*.txt` (format at the top of `tools/build_kimmion_bank.py`). After editing it, run `python3 tools/build_kimmion_bank.py` to rebuild the bank inside `kimmion.html`.

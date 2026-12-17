# BlockFall

A free, ad-free falling-block puzzle game for phones and desktops. Marathon, Sprint 40 and Ultra modes; swipe, button and one-touch controls. Scores stay on the device.

Play: https://mitchliss.github.io/blockfall/ (on a phone, Share, then Add to Home Screen for full-screen play)

## Kimmion

A daily rare-answer game in Kim's Game Center (`kimmion.html`), inspired by krillion.io. Seven prompts a day, the same for everyone; any right answer counts, and rarer ones dive deeper (Splash 100 m up to One in a Kimmion 1,000 m). Unlimited dives, an optional 25-second timer, and Lily as host. Answers Lily doesn't know can be counted on the honor system (Uncharted, 500 m).

Rarity comes from a built-in answer bank, not from other players: `kimmion-bank/*.txt` (format at the top of `tools/build_kimmion_bank.py`). After editing it, run `python3 tools/build_kimmion_bank.py` to rebuild the bank inside `kimmion.html`.

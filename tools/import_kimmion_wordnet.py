"""Refresh the offline supplement from an unpacked Princeton WordNet 3.0 dict directory."""
import collections
import json
from pathlib import Path
import re
import sys

directory = Path(sys.argv[1])
target = Path(__file__).resolve().parents[1] / 'kimmion-bank'
license_text = (directory / 'LICENSE').read_text()
if 'WordNet Release 3.0' not in license_text:
    sys.exit('Expected WordNet 3.0 (offsets are edition specific)')
terms = {}
children = collections.defaultdict(list)
instances = collections.defaultdict(list)
for line in (directory / 'data.noun').read_text().splitlines():
    if not line[0].isdigit():
        continue
    fields = line.split('|')[0].split()
    key, end = fields[0], 4 + 2 * int(fields[3], 16)
    terms[key] = fields[4:end:2]
    for j in range(end + 1, len(fields), 4):
        if fields[j] == '~':
            children[key].append(fields[j+1])
        if fields[j] == '~i':
            instances[key].append(fields[j+1])

# One named sense per root, never traverse back up through an ambiguous synonym.
proper = set('river mountain mountain_range island desert scientist painter composer writer Greek_deity planet constellation inventor explorer battle war bridge musician film_director'.split())
roots = json.loads((target / 'wordnet-roots.json').read_text())
output = {}
for prompt, seeds in roots.items():
    answers = set()
    for seed in seeds:
        named = bool(proper.intersection(terms[seed]))
        todo, seen = [seed], set()
        while todo:
            key = todo.pop()
            if key in seen:
                continue
            seen.add(key)
            todo.extend(children[key])
            entries = instances[key] if named else ([] if key == seed else [key])
            for entry in entries:
                for word in terms[entry]:
                    if not re.fullmatch("[a-zA-Z][a-zA-Z_' -]{2,45}", word):
                        continue
                    if not named and word.isupper():
                        continue
                    answers.add(word.replace('_',' ').lower())
    if answers:
        output[prompt] = sorted(answers)
data = {'license':license_text, 'categories':output}
(target / 'wordnet.json').write_text(json.dumps(data, separators=(',',':')).replace('],','],\n')+'\n')
print(len(output), 'categories,', sum(map(len, output.values())), 'terms')

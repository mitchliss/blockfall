#!/usr/bin/env python3
"""Builds Kimmion's answer bank into kimmion.html.

The bank lives in kimmion-bank/*.txt. Each prompt is a line starting with "# ", then six lines "1:" to "6:",
one per depth, most common answers first:
    # Name a fruit @food
    1: apple; banana; orange
    ...
    6: mangosteen; cherimoya; salak|snake fruit
The word after "@" is the themed pack. Answers are split by ";". Other ways of writing the same answer go after "|" (the first is the one shown).
An answer written twice in one prompt keeps its first (more common) depth.

kimmion-bank/more/*.txt adds answers to prompts that already exist, in the same format (the "@" word is optional).
They never create a prompt or move an existing answer. A repeat only contributes its new spellings.

Run:  python3 tools/build_kimmion_bank.py
"""
import glob, json, os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def norm(s):
    s = unicodedata.normalize('NFKD', s.lower())
    s = ''.join(c for c in s if not unicodedata.combining(c)).replace('&', ' and ').replace("'", '').replace('\u2019', '')
    s = re.sub(r'[^a-z0-9 ]+', ' ', s).strip()
    s = re.sub(r'\s+', ' ', s)
    return re.sub(r'^(the|a|an) ', '', s)

def load(*where):
    prompts, cur = [], None
    for f in sorted(glob.glob(os.path.join(ROOT, 'kimmion-bank', *where, '*.txt'))):
        for n, line in enumerate(open(f, encoding='utf8'), 1):
            line = line.strip()
            if not line:
                continue
            if line.startswith('# '):
                head = line[2:].strip()
                tag = ''
                m = re.search(r'\s@([a-z]+)$', head)
                if m:
                    tag, head = m.group(1), head[:m.start()].strip()
                cur = [head, [], tag]
                prompts.append(cur)
                continue
            m = re.match(r'([1-6]):\s*(.*)$', line)
            if not m or cur is None:
                sys.exit(f'{os.path.basename(f)}:{n}: cannot read "{line[:40]}"')
            cur[1].append(m.group(2))
    return prompts

def main():
    prompts, out, seen_p, dropped = load(), [], set(), 0
    more = {}
    for text, tiers, _tag in load('more'):
        if len(tiers) != 6:
            sys.exit(f'more: "{text}" has {len(tiers)} depth lines, needs 6')
        more.setdefault(text, []).append(tiers)
    unknown = set(more) - {p[0] for p in prompts}
    if unknown:
        sys.exit('more: no such prompt: ' + str(sorted(unknown)))
    for text, tiers, tag in prompts:
        if len(tiers) != 6:
            sys.exit(f'"{text}" has {len(tiers)} depth lines, needs 6')
        if text in seen_p:
            sys.exit(f'"{text}" appears twice')
        seen_p.add(text)
        seen, clean = {}, [[] for _ in range(6)]
        for ti, t in [x for block in [tiers] + more.get(text, []) for x in enumerate(block)]:
            for ans in (a.strip() for a in t.split(';')):
                forms = [x.strip() for x in ans.split('|') if x.strip() and norm(x)]
                if not forms:
                    continue
                owners = {id(seen[norm(x)]): seen[norm(x)] for x in forms if norm(x) in seen}
                if owners:
                    dropped += 1
                    if len(owners) > 1:
                        continue
                    entry = next(iter(owners.values()))
                else:
                    entry = []
                    clean[ti].append(entry)
                for x in forms:
                    if norm(x) not in seen:
                        seen[norm(x)] = entry
                        entry.append(x)
        clean = [';'.join('|'.join(e) for e in t) for t in clean]
        out.append([text, clean, tag])
    data = json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('],[', '],\n[')
    page = os.path.join(ROOT, 'kimmion.html')
    html = open(page, encoding='utf8').read()
    new, k = re.subn(r'/\*BANK-START\*/.*?/\*BANK-END\*/',
                     lambda _: '/*BANK-START*/\nwindow.KIMMION_BANK=' + data + ';\n/*BANK-END*/', html, flags=re.S)
    if k != 1:
        sys.exit('kimmion.html: BANK markers not found')
    with open(os.path.join(ROOT, 'kimmion-bank', 'wordnet.json'), encoding='utf8') as f:
        lex = json.load(f)
    unknown = set(lex['categories']) - seen_p
    if unknown:
        sys.exit('Unknown dictionary prompts: ' + str(unknown))
    # Keep the complete license in the page with the offline data.
    lex['categories'] = {title: ';'.join(sorted({norm(w) for w in words if norm(w)}))
                         for title, words in lex['categories'].items()}
    js = json.dumps(lex, separators=(',', ':')).replace('</', '<\\/')
    new, count = re.subn(r'/\*LEX-START\*/.*?/\*LEX-END\*/',
                         lambda _: '/*LEX-START*/\nconst dictionary=' + js + ';\n/*LEX-END*/', new, flags=re.S)
    if count != 1:
        sys.exit('LEX markers not found')
    open(page, 'w', encoding='utf8').write(new)
    n = sum(len(t.split(';')) for _, ts, _t in out for t in ts if t)
    print(f'{len(out)} prompts, {n} answers ({dropped} repeats dropped) written to kimmion.html')

main()

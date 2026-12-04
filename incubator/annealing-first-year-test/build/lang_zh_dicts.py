# -*- coding: utf-8 -*-
"""Make the English-to-Chinese phrase lists that turn the English wool and annealing pages back into Chinese
when the London 2100 shell is set to 中文.

    python wool_strings.py && python anneal_strings.py && python lang_zh_dicts.py

The English pages (wool_en.html, anneal_en.html) were made from his Chinese originals by replacing each visible
Chinese literal with its English from *_translation.json, and have been edited by hand since, so they cannot
simply be swapped back for the originals. This reverses the translation instead, phrase by phrase: each English
literal (or, for a template, each fixed piece between ${...}) is paired with the Chinese it was made from.
html support files/js/lc_lang.js puts them back into the page's text at run time; nothing in the HTML changes.
"""
import io, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
V = os.path.abspath(os.path.join(HERE, ".."))
CJK = re.compile(r"[　-〿一-鿿＀-￯]")
EXPR = re.compile(r"\$\{(?:[^{}]|\{[^{}]*\})*\}")

def unquote(s, kind):
    s = s.strip()
    if kind in ("js-string", "js-template") and len(s) >= 2 and s[0] == s[-1] and s[0] in "'\"`":
        s = s[1:-1]
    return s.replace("\\'", "'").replace('\\"', '"').replace("\\n", "\n")

def pairs(name):
    recs = json.load(io.open(os.path.join(HERE, name + "_strings.json"), encoding="utf-8"))
    tr = json.load(io.open(os.path.join(HERE, name + "_translation.json"), encoding="utf-8"))
    keep = set(int(k) for k in tr.get("keep", {}))
    out = {}
    for r in recs:
        if r["id"] in keep: continue
        t = tr["translations"].get(str(r["id"]))
        if t is None: continue
        kind = r["kind"][0]
        zh, en = unquote(r["src"], kind), unquote(t["en"], kind)
        zp, ep = EXPR.split(zh), EXPR.split(en)
        if len(zp) != len(ep): zp, ep = [zh], [en]
        for z, e in zip(zp, ep):
            e2 = re.sub(r"\s+", " ", e).strip(" 　")
            z2 = re.sub(r"\s+", " ", z).strip(" 　")
            if not e2 or not CJK.search(z2) or CJK.search(e2): continue
            if not re.search(r"[A-Za-z]{2}", e2) and len(e2) < 2: continue   # one letter of a logo etc.
            out.setdefault(e2, z2)
    return out

# Labels added to the English pages by hand afterwards, so in no translation file.
EXTRA = {"anneal": {"Total building area": "总建筑面积"}, "wool": {}}

for name, rel in (("wool", "cell/wool/wool_zh_dict.js"), ("anneal", "cell/anneal/anneal_zh_dict.js")):
    d = pairs(name)
    for k, v in EXTRA[name].items(): d.setdefault(k, v)
    path = os.path.join(V, "html support files", rel)
    with io.open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write("/* Built by build/lang_zh_dicts.py from build/%s_translation.json: English -> the Chinese it was made from.\n"
                "   Read by html support files/js/lc_lang.js when the language is 中文. Do not edit here. */\n" % name)
        f.write("window.LC_ZH = " + json.dumps(d, ensure_ascii=False, indent=0, sort_keys=True) + ";\n")
    print("%s: %d phrases -> %s" % (name, len(d), rel))

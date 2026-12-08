import json
from pathlib import Path

d = json.loads((Path(__file__).resolve().parents[1] / "contenu.json").read_text())
G=d["graphemes"]; erreurs=[]
mondes_ids=[g for m in d["mondes"] for g in m["graphemes"]]
for g in mondes_ids:
    if g not in G: erreurs.append(f"monde: graphème inconnu {g}")
for g in G:
    if g not in mondes_ids: erreurs.append(f"graphème absent des mondes: {g}")
def ecrit(gid): return G[gid]["ecrit"]
utilises=set(); vus=set()
for m,dec in d["mots"]:
    if m in vus: erreurs.append(f"doublon {m}")
    vus.add(m)
    rebuilt=""; 
    for syl in dec.split("-"):
        for part in syl.split("."):
            muet=part.startswith("(") and part.endswith(")")
            p=part.strip("()")
            if not p: erreurs.append(f"{m}: partie vide"); continue
            if muet: rebuilt+=p; continue
            if p not in G: erreurs.append(f"{m}: graphème inconnu '{p}' dans {dec}"); continue
            utilises.add(p); rebuilt+=ecrit(p)
    if rebuilt!=m: erreurs.append(f"{m}: décomposition {dec} redonne '{rebuilt}'")
for g in G:
    if g not in utilises and not g.startswith(("er","ez")): print("sans mot:",g)
for p in d["paires_pieges"]:
    for a,b in p["mots"]:
        for w in (a,b):
            if w not in vus: erreurs.append(f"paire: '{w}' absent de la liste")
for g,v in G.items():
    for s in v.get("syllabes",[]):
        pass
print("mots:",len(vus),"erreurs:",len(erreurs))
for e in erreurs[:80]: print(" ",e)

"""Gera livros/*.json e indice.json a partir da Bíblia Livre.

Uso: python3 -I gerar.py <pasta data/canonical/BLIVRE de github.com/damarals/biblias>

livros/gen.json: lista de capítulos; cada capítulo é uma lista de versículos.
  Versículo vazio = não consta nos manuscritos seguidos pela tradução.
indice.json: por livro, as palavras de cada versículo. Número negativo = o
  versículo não termina a frase, então o plano evita parar ali.
"""
import glob, json, os, re, sys

NOMES = {"SNG": "Cântico dos Cânticos", "LAM": "Lamentações", "HOS": "Oseias", "MIC": "Miqueias"}
PRON = r"(?:me|te|se|nos|vos|lhes?|[oa]s?|l[oa]s?|n[oa]s?)\b"
aqui = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


def limpa(t):
    t = re.sub(r"/fn/.*?/\*fn", "", t)
    t = t.replace("tamb\xa0em", "também").replace("\xa0", " ").replace("´", "'")
    t = re.sub(r"«,\s*", ", [", t).replace("«", "[").replace("»", "]")
    t = re.sub(r"\s*A primeira Carta aos Coríntios foi escrita.*", "", t)
    t = re.sub(rf"(\w)(?:- | -)({PRON})", r"\1-\2", t)
    t = re.sub(r"(\w)- (?=\w)", r"\1-", t)
    t = re.sub(r"([.,;:!?])(?=[^\W\d]|\(|“)", r"\1 ", t)
    t = re.sub(r"(?<!\.)\.\.(?!\.)", ".", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t if re.search(r"\w", t) else ""


livros = [json.load(open(f, encoding="utf-8")) for f in glob.glob(sys.argv[1] + "/*.json")]
livros = sorted((b for b in livros if "chapters" in b), key=lambda b: b["id"])
assert len(livros) == 66
indice = []
for b in livros:
    caps = []
    for c in b["chapters"]:
        vs = {v["number"]: limpa(v["text"]) for v in c["verses"]}
        if (b["code"], c["number"]) == ("PSA", 46):  # a fonte traz o 3 colado no 2
            i = vs[2].index("Ainda que suas águas")
            vs[2], vs[3] = vs[2][:i].strip(), vs[2][i:]
        assert sorted(vs) == list(range(1, len(vs) + 1)), (b["code"], c["number"])
        caps.append([vs[n] for n in sorted(vs)])
    cod = b["code"].lower()
    with open(f"{aqui}/livros/{cod}.json", "w", encoding="utf-8") as f:
        f.write("[\n" + ",\n".join(json.dumps(c, ensure_ascii=False) for c in caps) + "\n]\n")
    conta = lambda t: len(t.split()) * (1 if not t or re.search(r"[.!?][”’')\]]*$", t) else -1)
    indice.append({"id": cod, "nome": NOMES.get(b["code"], b["name"]), "caps": [[conta(v) for v in c] for c in caps]})
with open(f"{aqui}/indice.json", "w", encoding="utf-8") as f:
    f.write("[\n" + ",\n".join(json.dumps(b, ensure_ascii=False, separators=(",", ":")) for b in indice) + "\n]\n")
print(sum(len(b["caps"]) for b in indice), "capítulos,", sum(len(c) for b in indice for c in b["caps"]), "versículos,",
      sum(abs(v) for b in indice for c in b["caps"] for v in c), "palavras")

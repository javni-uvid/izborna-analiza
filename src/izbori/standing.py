"""Privacy-preserving evidence for board decisions. Only fixed tokens may leave the OCR process."""
import json
import re
import unicodedata

from izbori import jsonfile
from izbori.boards import pdf_text
from izbori.translit import latin


def fold(text):
    text = latin(text.lower()).replace("đ", "dj")
    return "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))


# Do not keep arbitrary OCR words, names, dates, addresses or identifiers.
WORDS = set("""
predsednik predsednika predsedniku predsednice predsednica predsednikova zamenik zamenika zameniku
clan clana clanovi clanova clanove clanu umesto imenuje imenuju imenovan imenovana razresava razresavaju
prestaje prestanak funkcije funkcija menja menjaju odredjuje odredjuju glasi za
predlog predloga predlogu predlozila predlagac podnosioca predlagaca
poslanicke grupe poslanicka grupa poslanickih poslanika studentska studentske lista liste
srbija pobedjuje nacelnika nacelnik opstinske gradske uprave opstinskog gradskog uprava
savez saveza vojvodjanskih madjara svm sps socijalisticka partija srbije
stalnom stalni stalnog prosirenom prosireni prosirenog sastavu sastava sastav
ovo resenje resenja obrazlozenje obrazlozenja protiv donosi izborna komisija
prvi prvog drugog drugi tacki tacke tacka 1 2 3 4 5 6
""".split())


def evidence(text, station):
    text = fold(text)
    # Match only the station number in the heading. Retain the match status, never the raw number.
    found = re.findall(r"biracko\s+mesto\s+(?:broj|br)\s*[:.]?\s*(\d+)", text)
    match = "different" if any(n.lstrip("0") != station.lstrip("0") for n in found) else "ok" if found else "unknown"
    text = re.split(r"\b(?:ovo\s+resenje|obrazlozenje)\b", text, 1)[0]
    for n, names in enumerate((("bogoljub", "karic"), ("ivica", "dacic"), ("radomir", "saicic")), 1):
        text = re.sub(rf"\b{names[0].removesuffix('a')}[aeu]?\s+{names[1]}[au]?\b", f" candidate{n} ", text)
    text = re.sub(r"\b(?:presednik|predsednik)([au]?)\b", r"predsednik\1", text)
    words = re.findall(r"[a-z0-9]+|[:|\n]", text)
    seq = []
    for w in words:
        token = w if w in WORDS or w in {"candidate1", "candidate2", "candidate3", ":", "|"} else "/" if w == "\n" else "_"
        if not seq or token != seq[-1] or token not in {"_", "/"}:
            seq.append(token)
    return [match, " ".join(seq)[:5000]]


def scan(pdf, station):
    return evidence(pdf_text(pdf, ocr=True, dpi=210, psm=6), station)



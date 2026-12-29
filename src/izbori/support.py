"""Public transfer details from Za ili Protiv, with a project-specific purpose."""
from pathlib import Path

import segno

ACCOUNT = "265000000676858538"
NAME = "Marko Pomorišac"
PLACE = "Novi Sad"
CODE = "289"
PURPOSE = "Podrška projektu Izborni podaci"
AMOUNTS = (200, 500, 1000)


def payload(amount: int) -> str:
    if not (len(ACCOUNT) == 18 and ACCOUNT.isascii() and ACCOUNT.isdigit() and int(ACCOUNT) % 97 == 1):
        raise ValueError("Invalid support account")
    if amount not in AMOUNTS or len(PURPOSE) > 35:
        raise ValueError("Invalid support payment")
    return (f"K:PR|V:01|C:1|R:{ACCOUNT}|N:{NAME}\r\n{PLACE}|I:RSD{amount},00"
            f"|SF:{CODE}|S:{PURPOSE}")


def pictures(out: Path) -> list[str]:
    """Use the same PNG for the on-page code and its download, shared by both scripts."""
    files = []
    for amount in AMOUNTS:
        path = f"podrzi-{amount}.png"
        segno.make(payload(amount), error="m", micro=False, encoding="utf-8").save(
            str(out / path), kind="png", scale=10, border=4)
        files.append(path)
    return files

"""The bank order shown to visitors and encoded for their banking app."""
import pytest

from izbori import support
from izbori.history import Archive
from izbori.site import Site


def test_payment_order(tmp_path, monkeypatch):
    assert support.AMOUNTS == (200, 500, 1000)
    for amount in support.AMOUNTS:
        assert support.payload(amount) == (
            "K:PR|V:01|C:1|R:265000000676858538|N:Marko Pomorišac\r\nNovi Sad"
            f"|I:RSD{amount},00|SF:289|S:Podrška projektu Izborni podaci")
    for path in support.pictures(tmp_path):
        assert (tmp_path / path).read_bytes().startswith(b"\x89PNG")
    with pytest.raises(ValueError):
        support.payload(0)
    monkeypatch.setattr(support, "ACCOUNT", "265000000676858539")
    with pytest.raises(ValueError):
        support.payload(500)


def test_support_both_scripts(tmp_path):
    site = Site(Archive(tmp_path / "data"), tmp_path, None)
    for loc, prefix, up in (("lat", "", ""), ("cyr", "cyr/", "../")):
        site.write(loc, "podrzi.html", "support.html", pay=support)
        page = (tmp_path / prefix / "podrzi.html").read_text(encoding="utf-8")
        assert "265-0000006768585-38" in page and support.PURPOSE in page
        assert "Marko Pomorišac, Novi Sad" in page
        assert ("Копирај рачун" if loc == "cyr" else "Kopiraj račun") in page
        for amount in support.AMOUNTS:
            assert f'src="{up}podrzi-{amount}.png"' in page
            assert f'href="{up}podrzi-{amount}.png" download' in page
            assert f'aria-controls="din-{amount}"' in page

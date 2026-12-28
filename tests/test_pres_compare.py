from pathlib import Path

from izbori.site import Archive, Site


def test_presidential_pair(tmp_path):
    site = Site(Archive(Path("data")), tmp_path, None)
    template = site.env.from_string(
        """{% import "_macros.html" as mx with context %}{% include "_pres_compare.html" %}"""
    )

    def render(*rows):
        return template.render(**site.context("en", "station.html", rows=rows))

    old = dict(rid="42732", s=dict(number=10, registered=100, voted=50, turnout=.5,
                                   invalid=1, invalid_share=.02, counted=True),
               docs=[dict(kind="minutes", repeat=False, url="https://example.org/a.pdf")], flags=[1])
    new = dict(rid="824732", s=dict(number=14, registered=110, counted=False), docs=[], flags=[])
    html = render(new, old)
    assert "No. 10" in html and "No. 14" in html and "Boundaries" in html
    assert "50.0%" in html and "2.0%" in html and 'href="#e-42732">1<' in html
    assert "https://example.org/a.pdf" in html and "No link" in html and "Not counted yet" in html
    assert "No archive match" in render(old) and "Boundaries" not in render(new)
    assert not render().strip()


def test_visits_include_rare_paths(monkeypatch, capsys):
    monkeypatch.syspath_prepend(str(Path("tools").resolve()))
    import visits

    def groups(dim, window, limit):
        paths = ["/town/1/", "/cyr/town/2/index.html", "/town/3/", "/town/4/", "/rare.html"]
        if window["since"].endswith("00Z"):
            paths = paths[:2] if window["until"].endswith("05Z") else paths[:limit]
        else:
            assert window["since"].endswith("05Z")
            paths = paths[2:]
        return [dict(dimensions=dict(requestPath=p), count=1, sum=dict(visits=1)) for p in paths]

    monkeypatch.setattr(visits, "groups", groups)
    visits.by_kind(dict(since="2026-12-28T00:00:00Z", until="2026-12-28T00:00:10Z"), 5, limit=4)
    out = capsys.readouterr().out
    assert "5 grouped views / 5 host views" in out and "4      4  polling station" in out
    assert "other" not in out and "town" not in out and "Warning" not in out

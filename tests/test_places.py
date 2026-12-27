"""The same polling place across elections: manual corrections, then address, then name, then number."""

from izbori.model import Station
from izbori.places import Rules, follow, load_rules, same_before


def st(number: str, name: str = "", code: str = "70092") -> Station:
    return Station(key=f"{code}/{number}", uid=number, number=number, name=name, municipality="Барајево",
                   municipality_code=code, district="", district_code="RS11", registered=100, voted=50, ballots=50,
                   valid=50, invalid=0, entered="", votes=[50])


def chains(places) -> dict[str, list[tuple[str, str, str]]]:
    """place id → [(round, number, how it was joined to the earlier elections)], newest election first"""
    return {p.id: [(r, p.stations[r].number, p.how[r]) for r in p.rounds] for p in places.places}


def test_name_before_number():
    # the gymnasium was 10 and is now 14; 10 is now another school
    old = [st("10", "ЗЕМУНСКА ГИМНАЗИЈА"), st("11", "ОШ ЛАЗА КОСТИЋ")]
    new = [st("10", "ПРАВНО ПОСЛОВНА ШКОЛА"), st("14", "Земунска гимназија"), st("11", "ОШ „ЛАЗА КОСТИЋ“")]
    got = chains(follow([("a", old, {}), ("b", new, {})]))
    assert got["70092-14"] == [("b", "14", "name"), ("a", "10", "")]
    assert got["70092-11"] == [("b", "11", "name"), ("a", "11", "")]
    assert got["70092-10"] == [("b", "10", "")]


def test_number_never_joins_clearly_different_names():
    old = [st("2", "СКУПШТИНА ОПШТИНЕ - ВЕЛИКА САЛА")]
    new = [st("2", "ОШ КНЕЗ СИМА МАРКОВИЋ")]
    got = chains(follow([("a", old, {}), ("b", new, {})]))
    assert got == {"70092-2": [("b", "2", "")], "70092-2-a": [("a", "2", "")]}


def test_number_joins_when_names_share_a_word_or_are_missing():
    old = [st("1", "МК АРНАЈЕВО"), st("7", "МЕСНА ЗАЈЕДНИЦА Г.БРДО - ЛИПОВИЦА"), st("8", "")]
    new = [st("1", "ОШ АРНАЈЕВО"), st("7", "МЕСНА ЗАЈЕДНИЦА ГЛУМЧЕВО БРДО - ЛИПОВИЦА"), st("8", "ДОМ КУЛТУРЕ")]
    got = chains(follow([("a", old, {}), ("b", new, {})]))
    assert got["70092-1"][0] == ("b", "1", "name")  # МК and ОШ are too short to tell; Арнајево is the name
    assert got["70092-7"][0] == ("b", "7", "number")
    assert got["70092-8"][0] == ("b", "8", "number")  # "дом културе" alone says nothing


def test_older_election_without_names_follows_the_nearest_number():
    oldest = [st("10"), st("14")]  # RIK's 2022 table has no names
    old = [st("10", "ЗЕМУНСКА ГИМНАЗИЈА"), st("14", "ОШ СВЕТИ САВА")]
    new = [st("14", "ЗЕМУНСКА ГИМНАЗИЈА"), st("20", "ОШ СВЕТИ САВА")]
    got = chains(follow([("z", oldest, {}), ("a", old, {}), ("b", new, {})]))
    assert got["70092-14"] == [("b", "14", "name"), ("a", "10", "number"), ("z", "10", "")]
    assert got["70092-20"] == [("b", "20", "name"), ("a", "14", "number"), ("z", "14", "")]


def test_shared_venue_pairs_equal_numbers_then_in_order():
    old = [st("5", "ОШ ВЕЉКО ПЕТРОВИЋ"), st("6", "ОШ ВЕЉКО ПЕТРОВИЋ"), st("9", "ОШ ВЕЉКО ПЕТРОВИЋ")]
    new = [st("7", "Основна школа Вељко Петровић"), st("8", "ОШ ВЕЉКО ПЕТРОВИЋ"), st("9", "ОШ ВЕЉКО ПЕТРОВИЋ")]
    got = chains(follow([("a", old, {}), ("b", new, {})]))
    assert got["70092-9"] == [("b", "9", "name"), ("a", "9", "")]
    assert got["70092-7"] == [("b", "7", "name"), ("a", "5", "")]
    assert got["70092-8"] == [("b", "8", "name"), ("a", "6", "")]


def test_a_name_shared_by_several_villages_is_not_paired_by_order():
    # three co-op halls in 2023, two in 2026: 28 stays 28, but 37 isn't guessed to be 22 or 31
    old = [st("22", "ЗАДРУЖНИ ДОМ"), st("28", "ЗАДРУЖНИ ДОМ"), st("31", "ЗАДРУЖНИ ДОМ")]
    new = [st("28", "ЗАДРУЖНИ ДОМ"), st("37", "ЗАДРУЖНИ ДОМ")]
    got = chains(follow([("a", old, {}), ("b", new, {})]))
    assert got["70092-28"] == [("b", "28", "name"), ("a", "28", "")]
    assert got["70092-37"] == [("b", "37", "")]


def test_address_before_name_and_number():
    # one school's two buildings swapped numbers; the address tells them apart
    old = [st("5", "ОСНОВНА ШКОЛА"), st("6", "ОСНОВНА ШКОЛА")]
    new = [st("5", "ОСНОВНА ШКОЛА"), st("6", "ОСНОВНА ШКОЛА")]
    old_addr = {"70092/5": "ОСНОВНА ШКОЛА, ДОЊА ЛОКОШНИЦА", "70092/6": "ОСНОВНА ШКОЛА, БРЕСТОВАЦ"}
    new_addr = {"70092/5": "Основна школа, Брестовац", "70092/6": "ОСНОВНА ШКОЛА, ДОЊА ЛОКОШНИЦА"}
    places = follow([("a", old, old_addr), ("b", new, new_addr)])
    got = chains(places)
    assert got["70092-5"] == [("b", "5", "address"), ("a", "6", "")]
    assert got["70092-6"] == [("b", "6", "address"), ("a", "5", "")]
    assert places.of("a", "70092/6").address == "Основна школа, Брестовац"  # the newest address


def test_clearly_different_addresses_keep_places_apart():
    old = [st("3", "ОСНОВНА ШКОЛА")]
    new = [st("3", "ОСНОВНА ШКОЛА")]
    places = follow([("a", old, {"70092/3": "ОШ, СИНОШЕВИЋ"}), ("b", new, {"70092/3": "ОШ, НАКУЧАНИ"})])
    assert len(places.places) == 2


def test_municipalities_never_mix():
    places = follow([("a", [st("1", "ДОМ", code="1")], {}), ("b", [st("1", "ДОМ", code="2")], {})])
    assert sorted(p.id for p in places.places) == ["1-1", "2-1"]


def test_manual_corrections(tmp_path):
    f = tmp_path / "places.csv"
    f.write_text("action,municipality_code,round,number,other_round,other_number,note\n"
                 "join,70092,b,37,a,22,the co-op hall of Велики Борак got a new number\n"
                 "split,70092,b,5,a,5,the polling area was redrawn\n"
                 "join,70092,b,,a,1,\n", encoding="utf-8")  # incomplete rows are skipped
    rules = load_rules(f)
    old = [st("22", "ЗАДРУЖНИ ДОМ"), st("28", "ЗАДРУЖНИ ДОМ"), st("31", "ЗАДРУЖНИ ДОМ"), st("5", "ОШ МИРА")]
    new = [st("28", "ЗАДРУЖНИ ДОМ"), st("37", "ЗАДРУЖНИ ДОМ"), st("5", "ОШ МИРА")]
    got = chains(follow([("a", old, {}), ("b", new, {})], rules))
    assert got["70092-37"] == [("b", "37", "manual"), ("a", "22", "")]
    assert got["70092-5"] == [("b", "5", "")] and got["70092-5-a"] == [("a", "5", "")]
    assert got["70092-28"][0] == ("b", "28", "name")
    assert ("b", "70092/") not in rules.join  # the incomplete row
    assert load_rules(tmp_path / "missing.csv").join == {} and Rules().split == {}


def test_a_new_election_never_changes_earlier_links():
    a = [st("10"), st("11")]
    b = [st("10", "ЗЕМУНСКА ГИМНАЗИЈА"), st("11", "ОШ ЛАЗА КОСТИЋ")]
    c = [st("11", "ЗЕМУНСКА ГИМНАЗИЈА"), st("12", "ОШ ЛАЗА КОСТИЋ")]

    def links(places):
        return {frozenset((r, p.stations[r].key) for r in p.rounds if r in ("a", "b")) for p in places.places}
    two = follow([("a", a, {}), ("b", b, {})])
    three = follow([("a", a, {}), ("b", b, {}), ("c", c, {})])
    assert links(two) == links(three)


def test_real_archive(archive):
    from izbori.report import links
    places = links(archive, archive.round_ids()[-1])
    rounds = [(r, archive.load(r).stations) for r in archive.round_ids()]
    assert sum(len(p.rounds) for p in places.places) == sum(len(s) for _, s in rounds)  # every station, once
    assert len({p.id for p in places.places}) == len(places.places)
    for rid, stations in rounds:
        assert all(places.of(rid, s.key).stations[rid].key == s.key for s in stations)
    zemun = next(p for p in places.places if p.id == "70157-14")
    # Zemun's local election of 2024 (from its commission's report) is the fifth, on the same day as Belgrade's
    assert [zemun.stations[r].number for r in zemun.rounds if r != "824732"] == ["14", "14", "14", "10", "10"]


def test_same_before_only_where_known_to_be_the_same_station():
    """The change in turnout on a station's page (30 Nov 2026): only from a station followed by a correction, its
    address or its name, never by its number alone, and with its registered voters within registered_redrawn."""
    def at(number, name, registered=100):
        s = st(number, name)
        s.registered = registered
        return s
    old = [at("1", "ОШ АРНАЈЕВО"), at("7", "МЕСНА ЗАЈЕДНИЦА Г.БРДО - ЛИПОВИЦА"), at("9", "ДОМ ЗЛАТАР", 100)]
    mid = [at("1", "ОШ АРНАЈЕВО"), at("7", "МЕСНА ЗАЈЕДНИЦА ГЛУМЧЕВО БРДО - ЛИПОВИЦА"), at("9", "ДОМ ЗЛАТАР", 100)]
    new = [at("1", "ОШ АРНАЈЕВО"), at("7", "МЕСНА ЗАЈЕДНИЦА ГЛУМЧЕВО БРДО - ЛИПОВИЦА"), at("9", "ДОМ ЗЛАТАР", 150)]
    places = follow([("a", old, {}), ("b", mid, {}), ("c", new, {})])
    by = {p.id: p for p in places.places}
    assert same_before(by["70092-1"], "c", "a") is old[0]  # by name at both steps
    assert same_before(by["70092-1"], "c", "b") is mid[0]
    assert same_before(by["70092-7"], "c", "a") is None  # joined by its number from a to b
    assert same_before(by["70092-7"], "c", "b") is mid[1]  # by name from b to c
    assert same_before(by["70092-9"], "c", "b") is None  # 100 to 150 registered: most likely a redrawn area
    assert same_before(by["70092-9"], "b", "a") is old[2]
    assert same_before(by["70092-1"], "a", "c") is None  # only an earlier election


def test_since_when_names_the_kind_and_the_year():
    from izbori.i18n import since_when
    assert since_when("2023", "parliamentary", "cyr") == "Парл.\u00a02023"
    assert since_when("2023", "", "cyr") == "2023"
    assert since_when("2023", "unknown", "cyr") == "2023"

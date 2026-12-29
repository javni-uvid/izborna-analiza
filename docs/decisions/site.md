# The site

Decisions about the site's pages, design and size, moved word for word from AGENTS.md on 20 Nov 2026 (the
maintainer's decision, so that an agent reads the rules and only the decisions of the part it works on: AGENTS.md
had grown to 97 KB). **Keep it current:** a decision made or changed is added here, at the end of the section it
belongs to, in the same commit as the change. The principles and the rules of work are in AGENTS.md.

## Site

- **Static pages in two scripts:** Latin (the default) and Cyrillic (`i18n.BUILT`). Every string also exists in
  English (`i18n.LOCALES`), but the English pages are not built since 8 Nov 2026: they were 291 MB of a 962 MB site
  against GitHub Pages' 1 GB. Putting "en" back into `BUILT` brings them back.
  - Serbian text is written once in Cyrillic; the Latin pages are the whole page transliterated.
  - Links to RIK are percent-encoded, so transliteration can't break them.
  - There is no JavaScript framework. Charts are SVG drawn when the site is built, except on the Explore page:
    its own script (`static/explore.js`, no library) draws in the browser from `api/r/<id>/stations.json` and
    `api/geo/municipalities.json`, with the strings and lists the page carries in its language. The stations'
    names in `api/` are as RIK wrote them, so the script transliterates them as `translit.py` does.
  - **Explore never chooses a list.** A measure that needs one waits for the reader, and picking another election
    clears the choice (ballot numbers belong to one election). Measures and filters are the same for every list.
    Its ready-made analyses are questions grouped by theme (`THEMES` in the script), its measures sit in groups
    (`MGROUPS`), and every measure, view, theme and question has its words in `i18n.py` (`m_desc_*`,
    `view_desc_*`, `preset_theme_*`, `preset_q_*`); a test reads the script and checks that none is missing.
    Unknown is not zero: a station whose board decision wasn't read has no controller value, and an election
    whose observers' records weren't read has none for them.
- **Results by kind of settlement** (`bysettlement.py`, `r/<id>/settlements.html`): every contestant's share and
  controllers by the class of its stations' settlements (type, population, change since 2011), in the order of
  their votes, nothing ranked or flagged. The census's figures are read from the archived tables when the site is
  built (`settlements.load_figures`), so the tables and each round's `settlements.json` are inputs of the round's
  pages. Explore's filters use the same classes (`bysettlement.CLASSES`); for a municipality a census measure counts
  each of its settlements with stations once, and census measures aren't compared between elections. Controllers
  are shown for a class only where at least half of its stations' decisions (and at least 10) were read: Belgrade's
  2024 decisions were mostly never published.
- **Incremental build:** each page's inputs are fingerprinted in `_site.state.json`.
  - **Every input of a page must be in its fingerprint.** On 3 Nov 2026 the place pages missed their board
    decisions, so the 2026 pages kept the old version.
  - The incremental test compares with a full build. When you add an input, extend that test.
- **The languages are built side by side** in forked processes (`Site.side_by_side`). Windows, or
  `IZBORI_SERIAL=1`, builds them one after another. The result is the same file for file.
- **The guide for controllers and observers** (`guide.sr.html`, `guide.en.html`) gives the article or RIK document
  for every rule, and says which month it was checked against. When the law or RIK's instructions change, update
  both languages and that line. Rules come from the law and RIK only; a party's handbook may suggest what to cover,
  never what the rule is, and its partisan advice stays out.
- **Size budget:** GitHub Pages allows 1 GB, and the site is about 660 MB with about 40,000 files (Nov 2026).
  - Keep repeated markup out of per-row HTML: cell labels live in the generated `static/labels.css`, links carry no
    per-link `rel`, and a `title` appears only where it adds something.
  - The municipality's lists keep to the documents of the vote. Decisions on polling boards are listed only on the
    place's page.
- **Hosting:** GitHub Pages through Actions at **izbornipodaci.rs** (since 8 Nov 2026); the previous build is kept
  in the Actions cache. The domain is registered at Loopia. Since 22 Nov 2026 its DNS is at Cloudflare, with
  Cloudflare's proxy in front of the site: the four GitHub Pages A records for the apex and `www` as a CNAME to
  javni-uvid.github.io, all proxied, SSL "Full (strict)", HSTS and the headers of `osnova/security.md`. Until then
  Loopia had one of the four A records and `www` as an A record too. **pages** tells Cloudflare to forget the cached
  files after each publishing (`CLOUDFLARE_API_TOKEN`, which can only purge this zone's cache, and the variable
  `CLOUDFLARE_ZONE_ID`); a failure there is only a warning. The custom domain is set in the repository's Pages
  settings (an Actions deployment needs no CNAME file). `SITE_URL` in config.py is the only place the address
  lives in code: feeds, the 404 page, the mail and the map image's source line all take it from there.
  - The purge asks for the whole zone (22 Nov 2026): the first run's purge by hosts was refused ("Request must
    contain one of purge_everything, files, tags, hosts or prefixes", code 1012) while the zone was still
    pending, and the zone holds only this site, so forgetting all of it costs nothing more. The same refusal came
    with `purge_everything` too: the body never reached Cloudflare, most likely because the token was pasted
    into the secret with a line break that ended curl's headers early. The step now strips spaces and breaks
    from the token and the zone's id first.
  - Cloudflare Pages' free plan doesn't fit, with its limit of 20,000 files. Workers' paid plan (100,000 files) or
    a VPS are the fallback if the site outgrows 1 GB.
  - AI crawlers, agents and assistants are allowed (22 Nov 2026, the maintainer's decision; unlike zailiprotiv,
    which blocks training crawlers): Cloudflare's AI Crawl Control lets all through and the managed robots.txt adds
    nothing.
  - **Search engines** (22 Nov 2026): the site writes its own `robots.txt` (everyone allowed, the sitemap named) and
    `sitemap.xml`, an index of parts of at most 40,000 addresses (the protocol allows 50,000) listing every page but
    the 404 page and the redirects, a folder's `index.html` as the folder, without `lastmod` (the build knows when it
    rendered a page, not when what it shows changed). Search Console's Domain property `izbornipodaci.rs` is the
    maintainer's (verified by a TXT record at Cloudflare); the sitemap is submitted there by hand, since the service
    account **visits** uses is "Restricted" and can't submit. `tools/search.py` (**visits**, `search`; from
    zailiprotiv's) reads Search Console with that account's key in `GSC_KEY`: searches, pages, and the pages summed by
    the kinds of `tools/vitals.py`, without rows seen fewer than three times; `inspect N` asks the URL Inspection API
    about N addresses of each kind in each script, spread over the sitemap.

## Design rules

What the pages keep to (20 Nov 2026, taken at the maintainer's request from javni-uvid/zailiprotiv, whose rules
came from looks at its site against WCAG 2.2, NN/g, GOV.UK, Stanford's credibility guidelines, the Trust Project
and ProPublica's principles for news graphics), adapted to this site's readers (the curious visitor or
controller, the coordinator, the statistician: 7–8 Nov 2026), with zailiprotiv's shapes and this site's own colours. They are working
rules, changed as readers show otherwise, unlike the principles in AGENTS.md. A change to a page is checked
against them.

1. **One scale of letter sizes.** A size is a step of the scale (`--t-1` … `--t-8`, `--t-h1`, `--t-d1` in
   `site.css`, zailiprotiv's own); body text is 16 px, and 18 on a phone (29 Nov 2026, the maintainer: "1 može po
   preporuci", direction A2 of the phone gallery); grey (`--ink-2`) is for what is secondary. A test
   (`tests/test_design.py`) refuses a size outside the scale; an SVG's labels in px are the exception.
2. **A colour means a kind of content, never a list's merit.** Navy ink on a white page (the palette of 8 Nov 2026,
   back since 22 Nov 2026), navy-grey for what is secondary, navy-tinted cards, the data in navy (bars, meters, the
   Explore map's scale), gold for the one thing to look at, a navy header with a gold rule; red only for
   warnings, each group of checks in its colour beside its name and symbol; a list's own colour only on the
   settlement maps (`data/list_colours.csv`, with a key that names it) and the seats (by size). White text only on
   colours dark in both themes. Text 4.5:1 or more against its background, a form control's edge 3:1, in both
   themes: `tests/test_design.py` checks the tokens' pairs.
3. **The most important first.** A page says what it is and gives its main fact in the first screen (the latest
   election first, the result before the details); then the reasons, then the details and the documents.
4. **A number never stands alone.** It says what it is counted of, has something to compare it with (the
   municipality, the country, the election before, similar settlements), and a way to how it is computed. Unknown
   is not zero: a figure the data can't support is left out or said to be unknown.
5. **A trend is drawn, a table is kept.** Where the point is how something changed, bars from zero come first and
   the table follows (folded when long). No chart without its numbers.
6. **The phone first.** Every change is looked at at 320 and 390 px in both scripts; no page is wider than its
   screen; things to press are 44 px high; a long list shows its first rows and a way to the rest.
7. **Everything can be checked.** Each figure leads to its RIK document or its rule; a warning says what to
   check, never what happened (principle 2); nothing is ranked by preference (principle 1).
8. **For every reader.** Keyboard and screen reader reach everything; every page works without its script
   (`site.js` only adds); nothing moves by the clock that the reader can't stop; the reader is not addressed as a
   man or a woman. The keyboard's place is outlined in ink on every element, the first Tab skips to the page
   (`.skip`), and a reader who asked for less motion gets none; a map whose settlements are buttons is a group of
   them, not an image. A change to a template is run through axe-core's WCAG 2.2 AA rules on every kind of page.
9. **Measured, then changed.** The size budget and, once there are any, visit counts from the host or the edge
   (principle 5) are read before a change to how a page is laid out, and after it.

## Decisions log

- **5 Nov 2026:** the observer guide became the guide for controllers and observers, at the maintainer's request:
  written from the law (14/2022 and the 2026 amendments) and RIK's 2026 handbook for polling boards and instruction
  on handovers, with the topics of a controllers' handbook he shared. That handbook's partisan advice is left out,
  and the old guide's objection rule is corrected: a request to annul a station's vote goes to the local commission
  within 72 hours of closing (Art. 148). The same day it gained a section on local elections, from the Law on Local
  Elections (14/2022, 35/2024, 47/2026): that law leaves the procedure at the station to the parliamentary law
  (its Art. 8), so the section lists only what differs, each with its article.
- **5 Nov 2026, home page:** the maintainer chose to add the latest election's state beside the search, the
  archive in numbers, the next election from `data/elections.csv`, and three cards (controllers by list,
  municipalities, data and alerts); he passed on a feed of the latest events and on a card for changes after
  publication. The next election's deadlines are counted back from voting day (N days: that date; 24 and 48
  hours: two days before) and the strip says the commission's calendar is the authority. The municipalities
  page is new, sorted in Serbian alphabetical order per script. On phones the nav says only "Guide".
  - Later that day he removed the latest election's state: the space beside the search shows the next election
    only when one is entered, and stays empty otherwise. The phones' short "Guide" comes from a `data-short`
    attribute through CSS, so the link's text is the whole name everywhere else (copying, reader views, a stale
    stylesheet): two spans in one link showed both names when the CSS didn't apply.
- **5 Nov 2026, Explore page:** the maintainer asked for a tab where visitors run their own analyses and chose,
  for the first version: the election fingerprint (turnout against the largest share of any list), two elections
  compared, municipalities across elections as a heat table, filters with a CSV download, and a map of
  municipalities; ready-made analyses as well as free choice; controllers and observers' records as criteria for
  every list alike; OpenStreetMap's boundaries; Kosovo and Metohija by RIK's municipalities (pending RGZ's data).
  An earlier session had started a "Compare" page (the `geo` command and its data); the work continued as this
  page, and that session's unfinished strings and nav link were replaced.
- **5 Nov 2026, new checks and the commissions:** of the projects proposed for the data already archived, the
  maintainer chose new checks in the numbers and a page on the municipal commissions.
  - **Same votes as another station** (`identical_results`, unusual, weight 2) is a station flag: every contestant
    with the same votes at two stations of one municipality, with at least 50 votes and 3 contestants with votes.
    Two contestants match by chance too often (a two-way race); no archived election has a pair even at 10 votes.
  - **Round percentages and last digits stay statistics, never station flags:** a test over many stations can't say
    which one is unusual. Round percentages are now compared with the count expected from each station's
    denominator, exactly; the old note's "about 10% by chance" was wrong for small ones (of 500 votes, 20%). Per
    municipality both are tested and corrected for the number of municipalities (Bonferroni); none of the
    archived elections has one below 0.05.
  - **The commissions page has no score,** in keeping with "a flag is a question": each column is a fact, and cells
    are highlighted by absolute rules (something missing, a median over 12 hours, minutes after a day, changes), not
    by rank, so no municipality is marked only for being slower than others. A commission with no document isn't
    marked: RIK lists a city commission's documents under the city (Niš's, for its five city municipalities; the
    Belgrade city election of 2024), which the results don't have. At the maintainer's request they are shown with
    the city's municipalities ("+ city's"), apart from their own: the store keeps RIK's name of such a city, after
    one full pass of the register per election, and `commission.city_parts` joins a city to its city
    municipalities by every election's names ("Ниш-Медијана") and districts ("Град Београд"), or, where the city
    has a code, to the city municipality of its district (Kostolac to Požarevac, Sevojno to Užice). Vranjska Banja
    (2023 only, with no district in that file) stays alone. Hours come from the
    upload stamp in each document's link: the register of minutes shows the same time for almost every document,
    but days later for some (Bačka Palanka 2023: register 20 Dec, files 18 Dec). Abroad and prisons are left out
    (RIK runs them). Explore gained the same hours as a measure, a median per municipality.
- **6 Nov 2026, a list's votes on Explore:** the maintainer asked to see how many people voted for a list, not
  only its share, and to compare a list's fall between two elections. A list's votes are a measure like its share
  (a count, added up per municipality); the table shows each beside the other. In two elections a count changes by
  a number and in per cent (a share in percentage points, as before), the largest changes rank by either, and the
  summary gives both elections' totals over every chosen station, matched or not, so a list's national result
  reads directly. The ready-made "a list's votes in two elections" still waits for the reader to choose the lists.
- **6 Nov 2026, the municipality page:** the maintainer chose its order: the result in per cent first (with who
  voted: registered, voted, turnout, invalid ballots, which replace the tiles), then the polling stations (the
  first ten and a full-width button for the rest), then the votes of the three lists with most votes at each
  station as numbers instead of shares (same columns, shaded by share, now with a total row), then every list at
  every station behind a full-width button, and everything else below (controllers by list, the commission's
  documents). The button and the CSV of the whole table are `static/site.js`, which only adds to a page: without
  it every station shows and the CSV button stays hidden. A link to a station further down opens the list, as the
  pages across elections link to `#bm-<number>`. The same day the analyses moved towards the site: the maintainer
  wants what is relevant there, joined with the census where it shows something, not in separate dashboards.
  Phones: `.table-wrap` is positioned, so a visually hidden header label inside a scrolling table no longer
  widens the page (municipality and round pages scrolled sideways at 390 px, by up to 124 px), the
  round page's statistics tables scroll inside their own box, and the vote list's national share has the width
  of the votes and the share.
- **6 Nov 2026, analyses on the site:** of four analyses offered for the site (controllers against votes by list,
  the settlement on the station's page, results and controllers by kind of settlement, the census on Explore), the
  maintainer chose the last two first. Each election has a Settlements page: shares and controllers by the
  settlement's type, population and change since 2011, with the urban-other difference within municipalities,
  which keeps a list strong in rural municipalities from looking strong in villages everywhere, and the other way
  round: in 2026 two lists' controllers covered about as many village stations as town stations in the country's
  totals, yet 10 to 12 points fewer of the village stations than of the town stations within the same
  municipality. Explore gained the census's measures (an
  urban settlement, its people, its change since 2011, its share aged 65 or more) and filters by the same classes.
  The research dashboard of the same day is not kept up: the site is where the analyses go.
- **6 Nov 2026, Explore reorganised:** the maintainer asked for Explore to be conceptually ordered, more relevant
  and easier to use. The twelve ready-made analyses in one row became twenty questions in six themes (turnout,
  lists, voter register, controllers, settlements, minutes and checks), the question titling its answer; the form
  reads election, measure, view; the sixteen measures sit in five groups with a sentence each, and each view has
  one; the filters are grouped, and those in use show as removable chips with one reset; the notes that matter
  for what is shown stand beside it. Nothing new is computed, and every list is still the reader's choice.
- **7–8 Nov 2026, the redesign and its readers:** the maintainer defined three readers and asked for the site to
  serve each: (1) a curious visitor or a controller, who comes through a link to the site, wants their station or
  municipality, how it compares and anything that stands out, with little text and nothing to decode; (2) a
  coordinator of 30–60 controllers (the maintainer counts himself here), who works by municipality or part of one
  and needs the weak spots of its stations, ranked by his order (warnings repeated across elections, near-unanimous
  votes with a high turnout, no controller of his list, a sudden rise in registered voters, a turnout far from the
  surroundings), comparisons with the municipality, similar settlements and the country, and the history of its
  stations; (3) a statistician or a curious reader who wants the long view: data to download and Explore. Of two
  concepts sketched on a design canvas (one page in layers; three entrances), he chose **three entrances**: the
  navigation reads *Moje mesto · Za kontrolore i koordinatore · Analize i podaci · Vodič*, the home page is the
  search, three doors and what stands out. His other decisions: a neutral title ("every polling station in Serbia,
  through every election since 2022"), no example of a station page and no "what you get in three lines" on the
  first door but a short story instead; no "what's new since your last visit" anywhere, since it would look like
  tracking (what the browser keeps is shown as shortcuts only, with a forget button); the strip with the latest
  election's figures dropped; **"upozorenje" replaces "oznaka"** as the word for a flag (clearer, a mildly negative
  connotation accepted) — the pages still say "oznaka" and change in a separate commit; the cards must be clear
  to someone who doesn't yet know what a warning is, so they say "brojke ukazuju na nešto neobično" and name the
  places; lists may be named; the cards are the four in `highlights.py`, in the style of the canvas's fourth
  variant (a big line, a sentence, the figures below), with a palette where a colour means a kind of content and
  never a list: ink, sand, amber, brick (only for unusual numbers), teal, and yellow on dark. Build order he set:
  home → the station's page → the municipality → analyses.
- **8 Nov 2026, the palette for the whole site.** Three schemes were drawn on the canvas over the same home page and
  a table: A ink and sand (what the home page had), B newsprint with one accent, C navy and gold. Marko chose **C**.
  The roles are fixed in the tokens so every page follows: navy for the brand and the data, gold for the one thing
  to look at, red only for warnings, teal for the lists; the header sits on navy with a gold rule; `--gold`,
  `--gold-ink`, `--brand`, `--on-brand` and `--warn-track` were added, and warnings no longer share the data colour
  (`td.warn`, `tr.flagged` use `--critical`). The first tab is *Početna*: a tab that brings you back should say so.
- **8 Nov 2026, replaced minutes are a document, not a warning.** Marko asked why a replaced minutes document
  counted as a warning: it lifted some municipalities' averages without saying anything about the numbers (Bački
  Petrovac stood at 11 of 11 flagged in 2026 only because its commission re-uploaded every set of minutes). The
  `minutes_replaced` check is retired; the earlier minutes stay on the station as a document (*Ранији записник*,
  "Earlier minutes"), so both versions can still be opened and compared, and old feed entries keep the entry but
  drop that line. Remarks on the minutes stay a flag (he accepts that one, with some doubt: it says a document
  exists, not what it says).
- **8 Nov 2026, "upozorenje" on every page.** The Serbian pages now say *upozorenje* for a flag everywhere (the
  strings, the about page, the guide); English keeps "flag". Neuter noun, so the adjectives and verbs around it
  changed with it ("isto upozorenje", "pojavilo").
- **8 Nov 2026, Izbori back in the header.** Marko asked for it: *Početna · Izbori · Za kontrolore i koordinatore ·
  Analize i podaci · Vodič*. Izbori is current on the elections page and every round page; the coordinators' tab
  on the municipalities' pages. Five tabs fit a 390 px phone with the short names; at 360 px the row scrolls.
- **8 Nov 2026, the station's page.** Second step of the build order. Drawn on the canvas ("Strana biračkog mesta")
  and approved as proposed: the latest election first and open, in a block with the result and bars, three tiles
  against the municipality, each flag as a sentence with what to check right under it (the "What to check" list at
  the bottom is gone), controllers with the lists that have none (a coordinator's weak spot), documents; then "In
  short" and the trends; then the earlier elections folded into the same block. The wide history table is gone
  from this page (it stays on the municipality's history page and in the JSON). Rules kept: every contestant alike
  (shown when at least 1% here, the first three always), names shortened by the same rule as in sentences.
- **8 Nov 2026, the coordinator's municipality page, and two checks.** Third step of the build order, drawn on the
  canvas ("Pregled opštine za koordinatora") and approved with the order as drawn, the sixth card kept, and similar
  municipalities by five size classes × town/not. A look at izbori26.rs (notes in the project doc
  `claude/izbori26-analiza.md`) fed two things: the per-list deviation chart against the municipality, and the
  register check. New checks, same for every list: `registered_jump` (register up 15% more than the municipality's
  median change at the same place, under 40%: above that the area was most likely redrawn) and `turnout_apart`
  (20 points from the median of the other stations in the same census settlement, at least two of them). Both
  weight 1, group "unusual". A municipality-wide fallback for `turnout_apart` was measured and dropped: towns differ
  from villages everywhere and it flagged 400 stations in 2026 against 55 for the settlement rule. "My list" lives
  only in the reader's browser (`viewed.lists`), consistent with the no-tracking principle; the page is rendered
  for the leading list so it reads without scripts. The near-unanimity card is the `near_unanimity` rule alone,
  since that rule already requires turnout of 90%.
- **8 Nov 2026, the size budget: English dropped from the build, indentation stripped.** The station page redesign
  took the places' pages from 441 to 674 MB and the site to 962 MB (Cyrillic 332, English 291, Latin 286, API 52).
  Measured options: without English and Cyrillic the site is ~340 MB; stripping the templates' indentation saves
  5.5%. Marko chose: drop English for now, keep Cyrillic, strip the indentation. `i18n.BUILT` lists what is built;
  the English strings, templates and tests of the strings stay. `site.compact` removes indentation only (a line
  break stays a line break), never the space between tags on one line, so inline elements don't run together.
  Expected: ~650 MB.
- **8 Nov 2026, how every settlement voted.** A Reddit post that drew a crowd was a map of one region's villages
  with a list "which list is first in which villages", made by hand from izbori26.rs's data; people answered about
  their own village. The municipality's page now gives that material to anyone: a sentence naming the settlements
  each list is first in, and a table per census settlement. Next: settlement boundaries (OSM `ref:RS:naselje`) for a
  map per municipality, then an image to download and an `og:image`, so a link carries the map.
  Done the same day: `izbori geo --settlements` (4,720 boundaries, 7 without a census match), the map on the page
  (`maps.py`; colour = the list's rank in the whole election, lighter under 5 points, grey without a result), names
  where they fit, and "Download the image (PNG)" drawn on a canvas in the browser. `og:image` still needs a raster
  made at build time; not done. Known gap seen on Novi Sad: Kovilj's stations are not placed in Kovilj
  (settlements.py), so it draws grey.
- **8 Nov 2026, lists' colours on the maps.** Marko asked for the Student list in red and United Serbia in blue
  on the settlement maps. The maps had coloured by rank in the election to keep colour from meaning a list; a
  map people share is read against what they expect, so the two largest lists' colours are now set by hand per
  election in `data/list_colours.csv` (round, number, colour), and every other list still takes the next free
  colour by rank. The rule is the same for every list — any list can be given a colour there — and it stays out
  of the checks, which never look at who gains. The file is in the round pages' fingerprint.
- **8 Nov 2026, charts in the shared map image.** The PNG a reader downloads now has the map on the left and
  two charts on the right: the municipality's result with the country's share as a tick, and turnout by
  settlement with the municipality's turnout as a line. Both are drawn on the canvas from the page's own JSON
  (`#mun-data` carries each list's colour slot and country share, and the municipality's and country's turnout),
  so the image needs no server and no third party, and it is the same for every municipality and every list.
  The page itself does not gain the charts: the image is the thing people pass around, the page has the table.
- **8 Nov 2026, custom domain.** The site moved to izbornipodaci.rs, the name of the GitHub organisation
  spelled as one word; GitHub Pages stays the host and the old github.io address redirects. The address lives in
  `SITE_URL` alone, and the image people download names the new host so a shared picture leads back to the site.
- **9 Nov 2026, the shared map image.** Marko: the numbered settlements looked like a bug (a key with no heading,
  among the facts), the country tick wasn't explained, Vranje's 90 settlements were a crowd, and the no-result grey
  was too close to the blue list. Now: the map is drawn 1.6× with names at their size and cropped to the outline;
  a name that would cover a wider settlement's name becomes a number (`maps.label_box`, judged at that scale),
  numbered row by row; the key sits beside the map under the charts, small, with a heading; the tick is explained
  under the chart's title and labelled on the first bar; `--mp-none` is a neutral grey (light #e6e3de, dark #3b3a38).
  Same day: on Pirot's map the Student list (red, set by hand) and Faktor stabilnosti (orange, by rank) read as one
  colour. `maps.slots` now pushes a hand-set colour's look-alikes (`ALIKE`: red–orange–pink, blue–purple,
  green–dark green, orange–yellow) to the end of the free slots, and with colours set by hand takes yellow and green
  first (`PREFER`), apart from red and blue for most eyes. Without hand-set colours the order stays the seats'.
  Same day: the image's source line names the page (izbornipodaci.rs/pirot, `mun_url`), so a shared image leads back
  to it. The turnout chart beside the map gave way to how the twelve largest settlements voted: a 100% bar each,
  split among the four largest lists in their map colours (Marko chose this of three drafts: the settlements named
  per leading list, which repeated the legend; the two largest lists' difference, one-sided where one list leads
  everywhere). Turnout stays in the facts under the map. The share beside each bar is in the leading list's colour (yellow and pink darkened), so it says whose it is.
- **9 Nov 2026, shades on the settlement map.** Marko asked for gradients showing how strong a settlement is. A
  first version had two modes behind buttons ("who leads", "my list"); Marko wanted one map and one image showing
  everything, no buttons for now. So: the leader's colour by opacity in four fixed steps of the leader's share
  (`maps.LEAD_STEPS`, fixed so maps compare across municipalities), drawn at build time, the legend giving each list
  its four shades and one line with the steps; the numbers per settlement are in the chart beside the map in the
  image. Opacity over the page rather than a mixed colour, so both themes work.
- **8 Nov 2026, the search opens the newest election's municipality page.** Marko: whoever picks their
  municipality or station in the search should land on the page just built, with the map. A municipality in the
  search, in the municipalities index and in a station page's crumbs now opens `r/<newest>/m/<code>.html`; the page
  across elections (`m/<code>.html`) stays one link away, as the station page keeps its earlier elections folded.
  Merged the same evening (next entry).
- **8 Nov 2026, one page per municipality and per place.** Marko: the previous designs go out of use; a municipality
  or a place found by the search shows the new page. `m/<code>.html` is now the coordinator's page for the newest
  election with the municipality's other elections at the end (narrative, trends, the table of elections and the
  places across elections, folded), and `r/<id>/m/<code>.html` is the same page for that election (the history only
  on the newest); `municipality_history.html` is gone. Both come from `Site.municipality_context` (per municipality)
  over `Site.round_shared` (per election and language, cached), so the two addresses can't drift apart. Under the
  title, a table of contents and a strip of the municipality's elections; the station page got the same strip, each
  election leading to its block (a link to a folded block opens it, `site.js`). "My list by station" was redrawn:
  bars of the list's share from zero, strongest first, a line at the municipality's share, six strongest and six
  weakest shown — Marko found the symmetric deviation chart unclear at first sight. The header has six sections
  again: "Places to watch" (`repeat.html`, until now "Station history"; the name says what the list is for without
  calling a place guilty, which "problematic places" would) is back between coordinators and analyses, the guide
  shows as "Vodič", and short names take over below 1150 px.
- **8 Nov 2026, cities split into municipalities.** Marko: Belgrade or Niš should come up in the search even
  though RIK splits them into municipalities, and asked how to treat "urban" against "territorial" Belgrade. The
  city is whatever the results put under it (`commission.city_parts`, from the names and districts of every
  archived election), so Belgrade is its 17 municipalities, as RIK counts; the page adds them up by a
  municipality's arithmetic (`cities.py`) and never computes a second "urban Belgrade" total. The customary split
  into ten central and seven outer municipalities is shown only as two groups with subtotals in the table, and the
  page says so. A city with a code of its own and one city municipality beside it (Požarevac + Kostolac, Užice +
  Sevojno) gets the same page, its own row first and marked. One address per city, `g/<slug>.html`; no per-election
  city pages, the table at the end has every election.
- **8 Nov 2026, three small ones from the principles.** The weak-spot cards say what to check, as the station page
  does (same rule, same sentence). The municipality a reader viewed last is remembered from the canonical address
  too (the script only knew `r/<id>/m/`). "Places to watch" filters by municipality and links back; the
  municipality's first card leads there with `#m-<code>`.
- **8 Nov 2026, addresses by name.** Marko: izbornipodaci.rs/beograd, /novisad. Every municipality and city
  is at `/<name>/` (`cities.name_slug`, `cities.slugs`; `<name>/index.html`, since Pages serves folders);
  `m/<code>.html` and `g/<slug>.html` became one-line pages with a meta refresh, so nothing shared breaks, and the
  run-together spelling (`/novisad/`) leads to the hyphenated one. The template helpers `mun_href(code)` and
  `city_href(slug)` are the only way to link a municipality or a city; `r/<id>/m/<code>.html` stays for earlier
  elections (and the newest, with `#bm-N` anchors from the check page). Size: the newest election's municipality
  page now exists twice (by name, and under r/); making the r/ copy a redirect would save ~30 MB but lose the
  anchors unless a script carries the hash — a lever if the budget tightens.
  The same evening the polling places followed: `/<municipality>/<number>/` (`Site.place_path`), `s/<place>.html`
  a redirect. A redirect page is a bare 300-byte file, not a page on the base template: with 8,000 places in two
  scripts the template cost 60 MB.
- **11 Nov 2026, local elections only where they belong (Marko).** A local election isn't shown where it isn't
  relevant: Novi Sad's page said it "didn't vote in" Lokalni 2024 (Belgrade's), and Places to watch had a column for
  every local round that all other stations were "not part of". A municipality's "didn't vote in" now leaves out
  every local election, and Places to watch compares only the elections of the whole country, the province or
  Belgrade; a local round read from a municipality's documents stays on that municipality's and its stations'
  pages. Places to watch lost its worked example: one lede, and the four terms the table rests on set apart in a
  box (flag, elections flagged k / n, the same flag again, the cells).
- **20 Nov 2026, one scale of letter sizes, as zailiprotiv's.** The maintainer asked for the site's design to be
  closer to zailiprotiv's. Its type scale came first: `site.css` had 36 sizes, now every one is a step of the same
  scale as zailiprotiv's (12.8, 14, 16, 18, 20, 24, 30, 36 px; the page's title `--t-h1` and the big numbers and
  the home's headline `--t-d1` as clamps), each old size taken to the nearest step (0.95rem to 16 px, 0.925rem to
  14 px, 1.6rem to 24 px …), headings set a little tighter (letter-spacing -0.015em), and `tests/test_design.py`
  keeps it so. On phones the tabs stay 14 px so five fit a 390 px row. The palette of 8 Nov (navy header with the
  gold rule) is unchanged: zailiprotiv's white header with a black rule, black ink and grey cards would replace
  it, and that is the maintainer's choice. Checked at 320, 390 and 1280 px, both scripts, light and dark, on a
  site built from round 680072: no page wider than its screen.
- **20 Nov 2026, zailiprotiv's look, and an audit against the design rules.** The maintainer asked for the site to
  look more like zailiprotiv and to follow every UX and UI principle; this replaces the palette of 8 Nov (navy
  header, gold rule, teal for the lists) with zailiprotiv's newspaper look: a white page and black ink (`#111`,
  dark `#f1f1ee` on `#111318`), grey (`#555`) for what is secondary, grey cards (`#f3f3f1`) with a 10 px radius, the
  header white with a 3 px black rule as wide as the text, the name and headings in Literata 700 (served from the
  site, OFL; IBM Plex Sans and Source Serif 4 are gone, the text is the reader's system font), black buttons,
  table headers small and uppercase over a 2 px rule, form controls square with a `--ink-2` edge. The data went
  from navy to grey and black, as zailiprotiv draws a count; "look here" (the big number, the doors' labels) is
  ink; red stays the warnings' only, and the "unusual numbers" card is grey with its words in red. Why: one
  organisation, one look, and the reader of either site knows how to read the other; zailiprotiv's look was
  already held to the rules above. The audit (axe-core 4, WCAG 2.2 AA and best practice, every kind of page at
  320 and 1280 px, light and dark, on a site built from round 567956): no contrast failure before or after; the
  settlement map was an image holding buttons (now a group of them); there was no skip link, no focus style of
  the site's own and no reduced-motion rule (all three added); on phones the sixth tab was cut off at the screen's
  edge (the tabs now wrap to a second row). No page is wider than 320 px. The 404 page's targets look small only
  when it is opened from disk (its stylesheet's address is the site's). Size: the test site grew 0.3% (the skip
  link on every page), the fonts shrank from 14 files to 4.
- **22 Nov 2026, Cloudflare in front, and visits counted.** The maintainer moved the domain's DNS to Cloudflare,
  with its proxy in front of GitHub Pages (as zailiprotiv's), and made principle 5's exception zailiprotiv has:
  Cloudflare Web Analytics counts visits, without cookies and only as totals per page. Its script is on every page
  only when the build has the site token (the repository's variable `CLOUDFLARE_ANALYTICS_SITE_TOKEN`; the token is
  in `code_version`, so setting it rebuilds every page); the footer, the home page's "no tracking" and the about
  page's principle say so, and say otherwise without it. **visits** reads the counts by hand (`tools/visits.py`,
  from zailiprotiv's, asking only for this site's hosts).
- **29 Nov 2026, from which of our pages to which.** **visits** also prints, as sums, which of the site's pages a
  page view came from and which it opened (the maintainer: "Nek doda", as on javni-uvid/zailiprotiv, its #354): only
  what Cloudflare Web Analytics already holds, the browser's referrer on the same site, which a browser sends whole
  (another site's is cut to its host). Nothing on the pages changes, no new counter, no new exception to principle 5;
  no row seen fewer than three times, as in the rest of its log. It says what readers open next, which the analysis
  of the site on a phone needs; it says nothing of any one reader. Measured at once (runs 46319053615 and after, 30
  days): **it finds nothing**, and prints the total to say so. Every page has `<meta name="referrer"
  content="no-referrer">` (since the first site, 2 Nov 2026, with no decision written), so a browser sends no
  referrer even within the site: a click from one of our pages to another is counted under "(none)", with those who
  typed the address or came from an app. Cloudflare's 60 page views "from izbornipodaci.rs" are a page's own address
  (Explore's views changed within the page). Pairs would need the pages to send their address within the site
  (`same-origin`, still nothing to another site): a change of what the pages send, left to the maintainer.
  **Changed the same day** (the maintainer: "Promeni sve što treba"): every page says `<meta name="referrer"
  content="same-origin">`. A link to another of our pages carries the page's address, so **visits** can sum which
  page led to which; a link to RIK, a ministry or any other site carries none, as before (checked in Chromium: the
  same site got `about.html`, another origin nothing; a test keeps the meta). The about page, the footer and the home
  page now say "only sums: visits to each page, and from which of our pages to which" (Cyrillic: "само збирове:
  посете по страници и са које наше странице на коју"); principle 5's exception in AGENTS.md says it with his words.
- **30 Nov 2026, visits reads what Za ili Protiv's reads** (the maintainer: "Želim što detaljniju analizu kao na
  zailiprotiv", 29 Nov). Compared with javni-uvid/zailiprotiv's `tools/visits.py`, `vitals.py` and `blocked.py`: this
  site's `vitals.py` already had all of its (by device, by kind of page, the elements to blame under the line). Added:
  which site sent readers to which page on which day ("Came from, by day"), and, with the input `blocked`,
  `tools/blocked.py`: what Cloudflare stopped (its security events summed, and what search engines' crawlers got),
  and, this site's own, the zone's requests by cache status and kind of file, and by network (a network, not a person:
  GitHub's runners are Microsoft's, AS8075, so our own measuring shows). It asks with the read-only analytics token,
  which reads the account's Web Analytics but not the zone yet: the maintainer adds Zone: Read and Zone → Analytics:
  Read on izbornipodaci.rs to that token by hand (Cloudflare → My Profile → API Tokens), and until then the step says
  so. Nothing on the pages changes.
- **30 Nov 2026, uses counted, in the family's counter** (the maintainer: "Slobodno kači za ovo bez mog odobrenja", 29 Nov, and "Odobravam brojace", 30 Nov;
  the exception in AGENTS.md's principle 5). What Cloudflare Web Analytics can't tell, what is used on a page, is
  counted as a sum per day for a fixed list of 26 uses (`site.js`, `TAPS` and `CHANGES`): the search typed, ended
  with nothing, a result opened; a filter typed, a table sorted, the rest of a list opened; "My list" or the home
  page's municipality chosen; a settlement tapped on a map, a map's picture saved; a document opened, a station
  printed, a table downloaded; each of the six tabs, the page's contents, the row of elections, the path to the page;
  the script or the theme switched, a question in Analyses, what the browser remembered cleared. Each at most once per
  page opened, the use's name only (`{"e": "izbori.<use>"}`, `no-cors`, no cookies; the same-origin policy sends
  the counter no address), never which place, list or words. The counter is Za ili Protiv's Worker
  (`glasovi.zailiprotiv.rs`, `POST /e`), not a Worker of our own: it already keeps only a sum per day and a use's
  name, it is public in its overview (`GET /pregled`), and it needs no new service, secret or address from the
  maintainer. It takes this site's uses once javni-uvid/zailiprotiv's `worker/` lets `https://izbornipodaci.rs` send
  `izbori.` uses (the conductor makes that change there); until then the page's sends are refused there and the
  pages work the same. **visits** prints them by day (`tools/uses.py`). Time in view is not counted: no page here is
  watched over time as Za ili Protiv's live page is.
- **22 Nov 2026, how fast the pages are.** **visits** also prints Core Web Vitals as Cloudflare Web Analytics
  measured them (`tools/vitals.py`, from zailiprotiv's): LCP, INP and CLS as shares of loads good, middling and poor,
  by device and by kind of page in Latin and Cyrillic (home, municipality or city, polling station across elections,
  polling place, a round's pages, Explore, the guide, the lists), since one of the site's 67,000 pages is seldom
  opened often enough to say; for a kind under the line (good for fewer than 75% of loads) the elements Cloudflare
  names. Sums only, no row measured fewer than 20 times; the two readings run as separate steps, so one failing
  doesn't stop the other.
- **22 Nov 2026, Javni uvid's bar and footer block, as zailiprotiv's (the maintainer's request).** Every page begins,
  right after the skip link, with the family's bar (Javni uvid, leading to its page, then its sites, this one
  marked `aria-current` and leading home) and its footer ends with the family's block (the promise, the principles,
  a line on each site), written by `family.py` from `osnova/design/sites.json` in the page's own script, so a
  Cyrillic page links the other sites' Cyrillic editions (pages are rendered once per script, no `data-cir-href`
  needed). The font, the page's base colours in both themes and the scale of sizes come from the family's
  `osnova.css`, copied into `static/` with its fonts by the build and loaded before `site.css`, whose `--page`,
  `--surface`, `--ink`, `--ink-2`, `--border`, `--serif`, `--sans` and `--t-*` are now the `--ju-*` values; they
  were the same values already (20 Nov 2026), so nothing but the bar and the block changed on a page.
  `static/fonts.css` and the site's own copy of the fonts went (osnova's are the same files). `osnova/design/` is
  part of the code's version, so a new site of the family rebuilds every page. One difference from `family.html`:
  the family's mark is a `<span>` that `site.css` draws (a square's outline and a dot in the text's colour) rather
  than the inline SVG, which twice on each of some 20,000 pages would have cost some 9 MB. Size: the test archive's
  site went from 48.2 to 51.7 MB (+7%; its 2,623 pages on the base template, ~1.3 KB each, most of it the footer
  block's text); the whole site, ~20,000 such pages, some +26 MB of 660, well within the budget.
- **22 Nov 2026, the colours as they were before zailiprotiv's look (the maintainer's decision).** Asked whether
  to bring back only the home page's colours or all of them, the maintainer chose "exactly as before #14": the
  palette of 8 Nov 2026 is back on every page, in both themes. That means the navy header with the gold rule
  across the window, the gold kickers and the big number, navy buttons and data, the navy-tinted first door and
  cards, the red card on the home page, and tables on their tinted surface with their edge. The shared map
  image's ink is navy again (`mapimg.js`). Kept from #14 and #22: the shapes (radius 10, uppercase table headers),
  the skip link, the focus outline, reduced motion, the phone's wrapping tabs, the settlement map as a group,
  Javni uvid's bar and footer block, and the family's fonts and scale of sizes from `osnova.css`. This site's
  `--page`, `--surface`, `--ink`, `--ink-2` and `--border` are its own again, not the family's `--ju-*`. On
  purpose this differs from `osnova/design/`, where the family shares its base colours. The bar keeps the
  family's colours, so it is drawn the same on every site of the family. `tests/test_design.py` checks the navy
  values and every contrast pair (all pass AA in both themes, as they did before #14).
- **22 Nov 2026, the site's mark (the maintainer's choice of three drafts).** Three marks were drawn in the navy
  and gold: a ballot box with a slip going in, a pen's circle around a dot, and three rising bars. Each was shown in
  the header at 1280 and 320 px, light and dark, in a browser's tab at 16 and 32 px, and in a search result. The
  maintainer chose the box. It stands left of the name in every page's header, white on the navy, with the slip in
  the theme's gold.
  - **In the header:** a `<span class="brand-mark" aria-hidden="true">` that the stylesheet draws from
    `static/brand-mark.svg` (`-dark.svg` for the dark theme's gold). It is some 50 bytes a page rather than an
    inline SVG, and the link's name stays the site's.
  - **At the root:** the build copies `src/izbori/root/` there, as zailiprotiv wires its own: `favicon.svg` (navy,
    its own colours in a dark scheme), `favicon.ico` (16/32/48, which browsers ask for by themselves) and
    `favicon-96.png` (Google shows no SVG), both on a navy tile so they read on any background;
    `apple-touch-icon.png` (180, opaque); `logo.png` (512); and `og-image.png` (1200×630, the mark, the name and
    the promise), which every page names as `og:image`.
  - **The home page** says who publishes the site, as schema.org WebSite and Organization data with `logo.png` and
    Javni uvid as the parent organization. It is written as plain JSON, so the Latin page transliterates it, with
    its `</` broken.
  - `tools/icons.py` draws every file from the one mark. The files are under `src/izbori/`, so they count in the
    code's version, and the build lists them as produced.
  - No web manifest: the site is not an app to install.
  - **The header's row:** the gap went from 28 to 20 px, so the mark fits at 1280 px. On phones the name is smaller
    (18 px under 380 px, 16 px for the wider Cyrillic name), so the name, the mark, the search and the language
    button stay on one row at 320 and 390 px, with the tabs below. The Cyrillic tabs take their short names under
    1400 px, so the Cyrillic row no longer wraps at 1280 px (it did before).
  - **Size:** the test site went from 51.7 to 53.0 MB, some 470 bytes a page (the icons' links, the `og:image`
    tags, the span). For the whole site that is some +9 MB.
- **25 Nov 2026, the header's row keeps room above it on a phone (zailiprotiv's conductor, with javni-uvid/osnova#10).** At
  600 px and less `.wrap`'s padding took the row's own away, so the search and the language's round switch stood right
  under the family's bar; when osnova takes the bar off a phone's top (its sites stand in the footer's block), they would
  stand at the screen's very edge. 6 px; the same with the bar and without it.
- **29 Nov 2026, the phone rules of zailiprotiv, measured here (the maintainer, through zailiprotiv's conductor:
  "Znajući sve ovo o mobilnom web developmentu pokreni ta poboljšanja na izbornipodaci projektu").** The rulebook is
  zailiprotiv's `docs/decisions/telefon.md` (93 rules, 12 principles, each with its source and how it is checked); it
  is not copied here while it is proposed for javni-uvid/osnova, where a rule every site keeps belongs. Its tool came
  with it: `tools/telefon_emulacija.py` with zailiprotiv's measuring script unchanged (one copy's logic, a change made
  in both until it moves to osnova's tools), this site's pages, and `--static`, which serves a branch's
  `src/izbori/static` on the published pages so a CSS fix is measured before it is merged. The **telefon** workflow
  runs it on a runner with Roboto as the system font, as on Android: on zailiprotiv the runner's wider DejaVu Sans
  made pages look wider than 320 px that were not.
  - **First fixes (29 Nov 2026, rules 78, 82, 83):** every `:hover` style stands under `@media (hover: hover)`, so a
    tap on a phone does not leave a link or a button looking hovered, and a test keeps it so; the body's size is
    `1rem`, not `16px`, so the text follows the size the reader chose in the browser; a word longer than its column
    breaks (`overflow-wrap: break-word` on the body: the home page's "Studentska lista" at the headline's size), the
    check page's cards have a column that shrinks (`minmax(0, 1fr)`), and under `@media (max-width: 19em)` (no phone
    matches it at the usual text size; 320 px is 20em) the table of contents, the documents' links, `.nowrap` and
    the flags' count may wrap. At the browser's text at 2× eleven kinds of page ran past a 390 px screen (to 535 px,
    the Cyrillic round page): none does now. At the usual size the pages are the same pixel for pixel at 320 and
    390 px, but for the check page at 320, whose cards were up to 4 px wider than their column and now fit.
  - **Names whole, targets apart (29 Nov 2026, rules 4 and 22):** the three lists in the tables across elections
    (`.t3-name`) and the polling stations beside the bars of "my list by station" (`.dv .lab`) wrap instead of being
    cut with an ellipsis. On Android's Roboto, wider than Windows' font, "1. ALEKSANDAR VUČIĆ …" and "BM 205 MZ
    "SAJLOVO"" were cut at every width. The stations in the weak spots' lists and the places in Explore's table
    stand 24 px apart (WCAG 2.5.8), where 19 px links in rows close together failed it. The small settlements and
    municipalities on the maps stay under 24 px, as 2.5.8 allows where the same is reached otherwise: each has its
    row in the table under the map. The family's "Javni uvid" in the footer is osnova's (`osnova.css`). Holding a wide table's first column as it scrolls was tried and left out: in some tables
    the first column is a ballot number, and holding it scrolls the list's name away. Which column to hold is a
    choice per table.
  - **Sentences of at most 25 words (29 Nov 2026, rule 72; splitting needs no approval, as on zailiprotiv):** 30 of
    the site's own sentences over 25 words were split where they already broke, at a colon, a semicolon or an "a"
    (About 7, Commissions 7, the guide 11, Settlements 2, Explore 1, Places to watch 2), with their words and
    meaning kept. Left long on purpose: the law's conditions in the guide (the sample check, Art. 112; a member
    proposed for one election only, Art. 95 ZLI), where a split would loosen what the article says; the lines of
    data (controllers by list, addresses, the settlements each list leads in), which are lists and not sentences.
  - **Reading text 18 px on a phone, nothing under 14 (29 Nov 2026, the maintainer: "1 može po preporuci", direction
    A2 of the gallery in `zailiprotiv-dirigent\izborna-telefon\galerija\`; rules 13, 14 and 15; as on
    zailiprotiv).** Up to 600 px the scale's steps are remapped, so every rule keeps its step: 16 becomes 18 (`--t-3`,
    and the body), 12.8 becomes 14 (`--t-1`); 14, the tables' and the side lines', stays, and so do the larger steps.
    The page's title is 30 px on a phone (`--t-7`, 1.7 times the text; it was 24, 1.5 times). The Cyrillic name in
    the header under 380 px stays 16, so the header's row still fits. A document's link may wrap on a phone: at 18 px
    "Zapisnik (ponovno glasanje)" made the check page 326 px wide at 320. Measured on the runner with Roboto (runs
    46304031502 and the last on the branch), eight kinds of page at 320 and 390 px and at 2× text: nothing wider than
    the screen; characters under 14 px from 3–27% of a page to 1–3% (the maps' and charts' own labels, 11–12 px in
    their SVG, are what is left); sizes in a page's content from 4–9 to 3–7; pages 3–10% longer (the guide 25.3 →
    29.3 screens at 390, Novi Sad's page 18.3 → 18.7). What is under 16 is the tables, at 14 as before.
  - **The page's contents in one row on a phone (29 Nov 2026, the maintainer: "1 može po preporuci", direction D2;
    rule 6).** The contents of a municipality's, a city's and a round's page stay at the top while reading, as
    before, but on a phone they are one row that scrolls sideways, its scrollbar hidden: a link cut at the screen's
    edge shows there is more. Each link is 48 px tall to press. In rows they took 103–161 px of an 844 px screen
    (12–19%, Novi Sad's eight links in four rows at 18 px); the row takes 48 (6%) on every such page, in both scripts.
    A heading jumped to from the contents stops under the row (`scroll-padding-top`, WCAG 2.4.11). At the browser's
    text at 2× the row still scrolls rather than wraps on a phone; a window under 19em on a larger screen wraps it as
    before.
  - **The header at the reader's 2× text (29 Nov 2026, the maintainer: "1 može po preporuci", direction C2; rule 6).**
    On a phone with the browser's text at 2×, the site's name is a step smaller, so it stays on one line (18 px of the
    scale, 14 in Cyrillic and under 380 px, both doubled by the reader's text), and the six tabs are one row that
    scrolls sideways, as the round's tabs do; at the usual size nothing changes (the query is in em, `19em`, and no
    phone matches it at 16 px). Measured locally at 844 px: the header took 277–388 px (33–46% of the screen, the name
    in two lines, the tabs in two to four) and takes 152–165 (18–20%) at 320, 360, 390 and 412 px, in both scripts.
    With it, a fix: in Cyrillic the short names of two tabs (Координатори, Праћење) were 18 px on a phone beside the
    others' 14, the wide screen's rule for Cyrillic outranking the phone's; all six are 14.
    And a fix of the 18 px text's: a document's link that wraps on a phone is one box (`inline-block`), a line tall;
    broken over two lines, the station page's links fell under WCAG 2.5.8 (1–2 on the Cyrillic one, 0 now).
  - **A wide table read a row at a time is a block per row on a phone (29 Nov 2026, the maintainer: "1 može po
    preporuci", direction B3; rules 36 and 54).** In a scrolling box, a number scrolled away from its row's name could
    not be told apart. On a phone each row is a block: its name first (a station's number beside it), then every
    number with its column's name, two to a line, and the flags on a line of their own. The tables: the
    municipality's polling stations, settlements and places across elections, a city's municipalities, a round's municipalities, Commissions,
    Municipalities, and both of Places to watch (the stations by group, and the municipalities, where the national
    share is in each election's label). The column names are the page's own: the template writes a short style
    after each table (`mx.blocks_style`), so no cell carries its label, and a cell that shifts after a `colspan` is
    named by what it holds. It stays a table: on a wide screen as before, and for a screen reader `site.js` gives it
    the table's roles, which a block's display takes away in some browsers. Its header row is hidden, but for the
    columns that sort, which stay as a row of buttons. "Show more" and the filters hide rows as before. Left as
    tables, on purpose: a round's results by list and the votes of every list at every station (matrices, read
    across and down), the settlements' comparison (`sx`, read down its columns), the guide's (already blocks), and
    Changes and the file's snapshots, a few columns at most 22 px wider than a phone's box: Changes as blocks
    doubled in length (3,503 to 7,425 px) for nothing that was hidden. The list of elections (`ledger`, 632 px in a
    358 px box) is not done yet: a candidate. A list grows on a phone: Novi Sad's 221 stations
    from 2,046 to about 2,240 px, a round's 191 municipalities from 11,083 to 28,588, Commissions' from 7,175 to
    33,383, Municipalities' from 8,181 to 23,927, measured with the branch's CSS on the published pages.
    On the published pages (runs 46309558022 and 46312848333, Roboto, 390 px) the pages grew in screens: Novi Sad
    18.6 to 20.4, a round's 26.3 to 46.9, Commissions 12.4 to 43.4, Municipalities 11 to 29.6, Places to watch 50 to
    112.6. At the reader's 2× text a block's label stands above its value (#35): beside it a flag's name in Places to
    watch had 112 px and made the page 496 px wide; the columns' widths in rem (15rem, 14rem) hold in no block, and a
    group's heading wraps beside its count. Every page with blocks is 390 px wide at 2× again, in both scripts.
  - **The phone tool and its rules are the family's (29 Nov 2026, the maintainer: "2 da"; javni-uvid/osnova#12).**
    This site's copy of the tool is gone: the **telefon** workflow is osnova's template's, and runs
    `osnova/tools/telefon_emulacija.py` over the pages in `tools/telefon.json` (`sh tools/telefon.sh` locally); the
    rules are `osnova/design/telefon.md`. The earlier round's municipality page in the list was a 404 since the tool
    came (`r/567956/m/89010.html`, measured as the 404 page): it is Barajevo's page of Belgrade's 2024 election now.
- **The search finds a polling station by its village and its street** (30 Nov 2026, proposal 1 of the phone analysis,
  `zailiprotiv-dirigent/izborna-telefon/analiza/ANALIZA.md`; no new words, so no one's pick). A reader knows the village
  or the street, not the school's name: "Begeč" found nothing ("Ništa nije nađeno. Probajte naziv opštine."). Each
  place in `search.json` now carries its newest station's settlement (`settlements.json`; left out where it is the
  municipality's own name) and the words of its address its name and settlement don't already hold, letters only, so a
  number still ranks a station by its own number. The settlement is named first in the result's second line. A city's
  part and the municipality were already told apart there ("gradsko područje po četvrtima · deo: …" against
  "opština · izbori: …"). The message for no result stays. Measured on the published site: `search.json` from 431,532
  to 646,921 bytes (85,080 to 146,976 compressed, +73%); the first result, with the CPU slowed four times, 0.33 to
  0.38 s on a fast network and about 0.35 to 0.54 s on a mobile one (4G emulated; the old index served from memory,
  so its network time is left out: 62 KB more at 9 Mbit/s is some 55 ms).
- **The guide's contents stay at the top on a phone** (30 Nov 2026, proposal 8 of the phone analysis; the same as the
  municipality's contents, D2). The guide is 29 screens, read on election day with one thumb, and its 16 links were a
  list of 480 px (57% of the screen) at the top only: they are now one row of 48 px that scrolls sideways and stays
  while reading, without the list's numbers; a heading jumped to stops under it. Runner 46326250623: both scripts at
  320–412 px, WebKit and 2× text, nothing wider than the screen, nothing clipped.
- **Places to watch's long group is a page of its own, read into its fold when it is opened** (30 Nov 2026, proposal 9
  of the phone analysis). The stations flagged in one election, 1,178 rows folded by default, were 1.37 MB of
  repeat.html's 1.49 MB and 26,000 of its 28,000 elements, parsed by every phone that opened the page: with the CPU
  slowed four times, 1,078 ms to DOMContentLoaded against 448 ms without them. They are now `repeat-1.html`, the same
  rows under the group's title; `site.js` reads them into the fold when it is opened, or when the filter is used (also
  from a municipality's link, `#m-<code>`), and the filter and its count then take them in. Until read, the count
  says the whole page's number, as before; without scripts the fold links to the group's page under its own title, so
  no new words. The rows are written once (`_repeat_rows.html`, for both pages). Measured and left as it is: the
  municipality's table of every list at every station (222 × 19 in Novi Sad, in a closed fold) costs 60–80 ms of
  876 ms on the same slowed CPU (7%), less than a data file and a script would be worth. Measured on the published
  page: 1,078 to 899 ms to DOMContentLoaded (the group with two flags, open, stays in the page), 28,016 to 8,429
  elements at load, 1.49 MB to 0.50 MB of HTML; the count says 1,543 and a municipality's link (#m-89010) 64, as
  before.
- **The family's theme switch, at the foot of every page (29 Nov 2026, the maintainer: "Ujednači prekidače"; he
  named no form, and the form is the conductor's choice: Za ili Protiv's, javni-uvid/osnova#13).** After the family's
  block, "Tema: Svetla · Tamna · Kao na uređaju" (Cyrillic on the Cyrillic pages), the texts from osnova's
  `sites.json`, the buttons from its `tema.js`, the look from `osnova.css`; the one chosen is pressed. The header
  menu's two-state button ("Tamna tema" / "Svetla tema") is gone, and the menu's name with it is "Jezik i pismo"
  for a screen reader. The choice is kept in this browser under `tema`; a reader's earlier choice, under `theme`, is
  moved to it once by the head's line, before the first paint, so it holds and nothing flashes. "Kao na uređaju"
  forgets the choice and the device decides, which the old button could not do. Without the script the switch
  stays hidden and the device decides.
- **A municipality's result right under its title** (30 Nov 2026, the maintainer's pick E2 of the phone analysis: "A2
  B3 C3 (ali ulepsaj tu tabelu) D3 E2"; design rule 3, the result before the details). The coordinator's page of 8 Nov
  put the reader's list, the comparison, the weak spots and the list by station first, and the result fifth: on a
  phone it began 3,970 px down Novi Sad's page (the 4.7th screen). The same parts, in the same words, now begin with
  "Rezultat u opštini", first in the contents too, as the 6 Nov order had it; the rest keeps its order. Measured on
  the pages built from this branch, 390 px: the heading from 3,970 to 585 px on `/novi-sad/` (4,086 to 701 on an
  earlier election's page), 11,254 to 1,220 at the reader's 2× text; the page's length is unchanged (20.3 screens).
- **A station's result right under its title** (30 Nov 2026, the maintainer's pick D3 of the phone analysis; the line
  approved with it: "Begeč, opština Novi Sad · izbora u arhivi: 4 · adresa i dokumenti ispod"). The station's page is
  64% of the site's views, and on a phone who got how many votes there began on the second screen (837 px), after the
  address, a line of counts, two links, the strip of elections and the tiles. Now one line under the title says where
  the place is (its newest station's settlement and its municipality; the municipality alone where the settlement
  bears its name), how many elections the archive has there (a link to the earlier ones) and that the address and
  documents are below (a link to them). The newest election's block always names the address (until then only where
  it differed from the page's), and the link to the municipality's stations and the print button follow it. On a
  phone the result comes before the tiles and the flags, the title is a step smaller (`--t-6`), and the strip of
  elections is left to the line's link. The registered voters the old line gave are the third tile's. Measured on the
  pages built from this branch, 390 px: the first list from 837 to 414 px and the last of the result's lines from
  1,069 to 646, so the whole result is on the first screen (844); at 2× text from 2,101 to 969; on a wide screen
  from 500 to 410. The page from 4.5 to 4.3 screens.
- **On a phone, four doors at the bottom instead of the header's tabs** (30 Nov 2026, the maintainer's pick B3 of the
  phone analysis, not the recommended B2: "A2 B3 C3 (ali ulepsaj tu tabelu) D3 E2"; **it replaces the decision of 20
  Nov 2026** that on a phone the six tabs wrap to a second row, entry "zailiprotiv's look, and an audit" above). The
  header took 141 px of an 844 px screen (17%, rule 6 asks about 15%), "Vodič" alone in its second row. Under 600 px
  the header now holds the name, the search and the menu (53 px), and a bar fixed at the bottom has four doors under
  the thumb: Moje mesto (the home page's search, focused), Izbori, Praćenje, Vodič, each an icon with its word
  (rule 10), 96 × 56 px at 390 (rule 23). Koordinatori and Analize, under their long names, are in the header's
  menu, which then shows "☰ Meni" instead of "Lat" (a new word, the maintainer: "Može"); the languages stay in it. The door of the page one is on is marked
  by weight and a gold pill behind its icon (at 2× text, where the icons give way to the words, by an underline), not
  by colour alone. The bar keeps to the safe area above a phone's home indicator; the page ends above it, so the
  footer and its theme switch are never under it (the switch's bottom 779 px, the bar's top 785), and
  `scroll-padding-bottom` keeps a focused element out from under it (rule 35); while a field has the keyboard the bar
  is hidden. Above 600 px nothing changes. Taps on the doors and the menu's two links count as the tabs' uses
  (`meni-…`). Measured on pages built from this branch, 390 px: the fixed parts 141 to 112 px (header 53 and bar 59,
  13%); 320 px 141 to 125 in one row each (the menu's arrow drops under 380 px so the name, the search and "Meni"
  fit); at the reader's 2× text 165 to 196 (header 121, bar 75): more, as the bar is fixed, but the doors stay
  under the thumb. Nothing wider than the screen at 320–390, in both scripts, light and dark.
- **The home page: the search first** (30 Nov 2026, the maintainer's pick A2, with its words "Nađi svoje biračko
  mesto"; made one page with B3). On a phone the title is a step smaller (`--t-6`) and the lede `--t-2`, and the
  field's name stands above it, visible on every screen (until then hidden, "Opština ili biračko mesto"). The field
  from 409 to 222 px at 390 (475 to 270 at 320, 1,102 to 702 at 2× text); the tabs' row the gallery's A2 showed is
  the bar at the bottom here.
- **The long lists on a phone: the filter, the first 12, then "Prikaži sve"; and a block easier to read** (30 Nov
  2026, the maintainer's pick C3 of the phone analysis: "C3 (ali ulepsaj tu tabelu)"). After B3 the long lists were
  blocks, readable but long: Commissions 43 screens, Municipalities 30, a round's municipalities 47 (the page),
  Places to watch 113. Under 600 px each now shows its filter, the first 12 rows and "Prikaži sve (189)" (the site's
  words, with the count; "Prikaži manje" closes it), as a municipality's stations show their first ten: Commissions,
  Municipalities, a round's municipalities, Places to watch's open groups and its municipalities (the long group
  read in when opened, too). A filter in use shows every row it lets through, a sort counts the first rows again, a
  link to a row further down and printing open the whole list. The filter of Commissions, Municipalities and a
  round's municipalities stays at the top while its list goes by (not at the reader's 2× text, where it would take a
  third of the screen; a focused row is not left under it). Above 600 px nothing is cut. The rows past the first are
  a class the stylesheet hides (`later` in a `cut` table), so the filters' and sorts' `hidden` stay their own.
  "Ulepšaj": in every block the name is bold and a step larger, each number bold in tabular figures at the right of its
  half with a dotted leader from its label, so a label and its number read as a pair across the gap, and a little more
  air between blocks; a long value (two flags in Places to watch) wraps under its label rather than squeezing it.
  No new words. Measured on the pages built from this branch, 390 px: Commissions 43.4 screens to 6.9 (48.9 opened),
  Municipalities 29.7 to 3.4, a round's page 47.1 to 15.9, Places to watch 112.6 to 17.0 (a municipality from its page: 64 places, as before); Novi Sad's page 20.3 to
  20.9 (the blocks' air). At 2× text Commissions 22.8 screens. Nothing wider than the screen.
  The phone workflow on the published pages (run 46348707874) found the blocks' number links (a commission's
  documents, 16 × 22 px) under WCAG 2.5.8 on Municipalities at 360 and 390 px: such a link is a 24 px box now.
- **Lists that lead side by side on a map get colours apart** (30 Nov 2026, the phone analysis's question 12, the
  maintainer: "mozemo sa tvojim preporukama za mala pitanja"; a neutral rule, the same for every list). Simulated
  colour blindness (Machado 2009, CIEDE2000 under 10) found three more pairs that read as one: orange and dark green
  (protanopia), blue and purple, orange and red (deuteranopia, tritanopia); orange and dark green are now look-alikes
  too (`maps.ALIKE`). The colours were given by rank, and only a hand-set colour's look-alikes waited, so two lists
  leading side by side could get a pair: blue and purple on 15 municipalities' maps of 2023, one of 2022; in 2026
  orange and red on two, blue and purple on three, orange and yellow on one. Now the build notes which lists lead
  beside each other on one map (a municipality's settlements, a city's municipalities), and each takes the first free
  colour not alike to such a neighbour's, those that lead beside another choosing first; the lists that get a colour
  are the same as by rank, and the maintainer's own colours stay. Measured over the archive: no such pair on a map of
  2022 or 2023, two of 2026 (blue and purple, where the maintainer's red and blue leave no third distinct colour). Some
  lists' colours change in 2022, 2023 and the provincial 2023; the hand-set ones of 2026 don't.
- **‹ › to the neighbouring stations** (30 Nov 2026, the phone analysis's question 11, the maintainer: "mozemo sa tvojim
  preporukama za mala pitanja"). A controller or coordinator goes through a municipality's stations one by one; the
  way was back to the municipality's list each time. Under the line below a station's title, "‹ BM 1" and "BM 3 ›"
  lead to the stations before and after it by number in the municipality's newest election (as Germany's
  Bundeswahlleiterin's pages do), none at either end, nor on the page of a place the newest election no longer has.
  No new words. Each link at least 48 × 44 px; nothing wider than the screen at 320 or at 2× text.
- **The change in turnout and invalid ballots since the previous election** (30 Nov 2026, the maintainer, through
  zailiprotiv's conductor, answered "1" to: "Prikazati samo promenu izlaznosti i nevažećih listića. Te dve brojke
  postoje na svakim izborima i ne zavise od toga koja je lista koja. Uz liste ne stoji nikakva promena."; the words, asked "Da li odobravaš tekst `2023: 64,3% (+11,7
  poena)` (ćirilicom „поена")?": "1 može"; asked "„2023" ili „Parl. 2023"?": "2 parl. 2023"). A list's share beside the previous election is not shown, as the lists are not the
  same across elections; turnout and invalid ballots are. On a station's and a municipality's page, the turnout and
  invalid tiles end their line with the previous election's figure and the change in percentage points, never a
  percent of a percent: "Парл. 2023: 59,8% (+13,7 поена)", as the registered voters' tile writes "2023: 337.290
  (−0,1%)" (that tile's year alone is left as it is: he has not decided it); the sign says up or down, no colour, no word of judgement. **The previous election** is the newest one of
  the same kind held before it in which the municipality voted (parliamentary with parliamentary, local with local;
  `Site.same_kind_before`), none where there is none: another kind is not compared. **The same station**
  (`places.same_before`): the place's station in that election, followed to this one at every step by a manual
  correction, its address or its name, never by its number alone (a number is reused), with its registered voters
  changed by at most 40% either way (`registered_redrawn`: more is most likely a redrawn area); otherwise no figure.
  A municipality keeps its code and borders; its city settlement's page alone (`/novi-sad/grad/`) is not compared. In
  the archive today only the 2026 parliamentary election has a previous one of its kind (2023): its 189
  municipalities, abroad and the prisons, and 6,416 of its 8,392 stations get the figure; 808 stations had no station then, 981 were followed
  by their number alone somewhere between, 187 changed their registered voters by more than 40% or were not counted.
  The compared election is named by its kind's short word, the one the trend charts already use (`abbr_<kind>`:
  Парл., Покр., Пред., Лок.; `i18n.since_when`), a no-break space before the year; every kind the archive has owns
  one, so no new word was needed, and only parliamentary gets a figure today. Nothing wider than the screen at 320,
  360 and 390 px in both scripts (the pages built from this branch, locally); at 320 px the Cyrillic station tile,
  a third of the width, puts the colon of "Парл. 2023:" on the next line, since the name and year don't break.

## 21 December 2026, the presidential election on the home page

The date and countdown share one line above the title. Documents and downloads have separate rows of at
least 44 px, alongside the heading on wide screens. The disclosure explains the comparison. Until results
arrive, search is explicitly for past elections. The deadlines keep their own heading. The three sections
below the search use rules instead of heavy outlines and the four findings share one quiet surface.
The narrow header has room for the Cyrillic name at 320 px. Checked both scripts and themes at 320, 390,
430, 768 and 1280 px in Edge with the default and doubled root font size.

## 27 December 2026, minutes at the result

Station pages lead search clicks and documents lead measured actions. Repeat the newest election's minutes
directly under its dated heading with a 44 px tap target. Keep the complete document list and repeat labels.
When missing, never substitute an older election's minutes.

## 27 December 2026, presidential results first

Use the detailed results table's ranking and denominator on the home page in both scripts, with the RIK
timestamp, reporting progress and partial status. Keep candidate bars on a common 0 to 100 percent scale.
The presidential percentage uses the same ballots-in-box denominator as RIK (406,854 / 495,749 at 22:05).
The October output fixtures keep their original end date while the live tally has a separate two-script test.

Give progress a navy panel with a gold bar and keep the three shares equally prominent in the adjacent
column. Stack the panel above the results on phones, before search and downloads. Label the fetch time
when the summary is ahead of the CSV.

Replace the home downloads with reporting-station facts. The vote gap and outright station leads answer
different questions. Ties and stations without votes belong to no candidate. Keep files on Elections.

On election night a returning phone showed the name, count and share joined together. The stylesheet
can be cached for four hours. Version its URL by CSS content so live data refreshes reuse it and CSS
changes fetch it again. Put vote counts in their own block even without CSS, leaving space for the share.

## 28 December 2026 · Presidential elections at a polling place

Readers open many individual station histories and minutes. Put the two presidential elections in one
expandable table above the newest result, keeping its direct minutes shortcut. The 2022 records are linked
by number. Show each original number and warn about boundary changes. Do not calculate changes from a
number-only match. Missing matches, pending counts and missing document links are separate states.

The visits report groups paths before applying the publication threshold so that rarely opened stations
count towards their category. Keep the top pages list separate. Use half-open UTC intervals to split capped
queries without double counting, and warn when the grouped sum differs from the host sum or a cap remains.

## 29 December 2026 · Shorter pages on phones

Keep the polling station search above the tally so it is reachable without scrolling past every candidate.
Show the reporting status, time, denominator and every candidate together. Native disclosures hold extra
figures, examples, the municipality picker, analyses and source notes. The tally links to the municipality
filter. A failed search index can be retried and has its own message. Clearing a query clears the previous hit.

Use labeled blocks for the elections archive on phones and fold the candidate PDF and CSVs together.
Put results before checks on the election page and before the historical comparison at a polling station.
Keep the minutes shortcut by the latest result.

## 29 December 2026 · Election archive cards

Show three large links on Elections. Use the archived kind for membership and the existing newest-first
order for each list. Keep provincial elections separately reachable. The fragment selects the list in CSS,
so links are shareable and Back restores the group without scripts. Print all groups.

## 29 December 2026 · Upozorenja

Use the maintainer’s label in both navigation bars and on the page. Lead with the search and collapsed
groups by election count so a reader can see how many places each contains before opening long tables.
Keep the distinction between a flag and proof visible. Put filters, recurring checks, methodology and
municipal comparisons in disclosures. A municipality link opens the filters to show the selected place.

## 29 December 2026 · Signals at each station

List each signal once, recurring signals first, with direct links to that station’s elections. Retain the
number-change marker, distinguish pending results from missing coverage, and keep the election count
independent of the number of signals. The main table and the lazy group share this layout.
The labels describe deviations from a trend. A relative increase can occur during an absolute decline.
The invalid-ballot comparison uses normalized station names, including empty names. An address cannot
be inferred from a matching name.

## 2026-12-29 — Polling station guide

The Serbian guide puts time-sensitive questions and the checklist first. A sticky row keeps the index,
quick reference and statutes within reach on a phone. The original section anchors still work without
JavaScript. Search uses the site's Serbian text normalization locally. Statutory citations link to
article anchors in Paragraf's consolidated laws. Handover instruction citations open the RIK PDF.
Official documents and the original legal review date remain in the sources section.

## 2026-12-29 — Navigation by task and a dedicated analysis layout

The maintainer chose the task-based home page with a separate analysis workspace. Keep search and recent
places first, then direct links to results, warnings, municipalities and analysis. Use the destination names
in both menus. The bottom home link opens the page, while the magnifier still goes to search.
Replace scrolling local menus with native disclosures. A round has one menu with distinct destinations
for the summary and full warning list. Station actions jump to evidence, with valid votes labelled alongside
the bars. Keep election totals and their existing denominators unchanged. Group site information in the footer.
The analysis URL remains the source of filter state. Show municipality beside election and link to the
selected round's pages. Include municipalities with zero warnings in the filter to avoid showing national
results for a municipality link. Clip projected map paths to the chart so zooming cannot obstruct controls.

## 2026-12-29 — Voluntary support

The maintainer requested the donation flow used on Za ili Protiv. Reuse its public beneficiary,
account, payment code, three preset amounts and portraits (zailiprotiv 531e8685). The purpose identifies
Izborni podaci. Keep order fields identical in both scripts. The locally generated PNG shown is also
the download, with all three codes visible without scripts. Payment confirmation stays in the banking app.
The header icon moves into the menu on narrow phones. No donor list or new analytics events.

## 2026-12-29 — Tools for direct arrivals on station pages

Following the traffic review, expose search, comparison and sharing on the station itself. The default
comparison uses adjacent numbers in the latest election shown, with the same municipality and round
fixed. The station data file loads on demand. Both scripts share the search implementation with home.
A separate generated toolbar per script and smaller repeated result rows keep the archive within its
size budget. The HTML retains results, original documents, municipal turnout, history and support links.
RIK minutes can reject framing. The viewer uses only a file selected locally, via a temporary object
URL, with the browser's own PDF viewer or an image. Readers can save or share a locally drawn PNG.
Daily support interactions use the three fixed event names in javni-uvid/zailiprotiv#490.

## 2026-12-29 — Station actions and summary hierarchy

Readers missed search, compare and share among the station links. Give these three actions gold buttons with icons and persistent labels, stacked inside each button on narrow screens. Keep the existing analysis order and show turnout and the leader as distinct metrics. Highlight warnings only for stations with a signal in their history or municipalities with flagged stations in the latest round shown in the summary.

## 2026-12-29 — Compare stations across elections

Use the archive's linked stations, including older numbers, and the selected round's counted municipal results. Prefer the same census settlement, falling back to other stations in the municipality. Number order breaks ties without claiming geographic proximity. Keep the reference percentages in the page so history works without downloading every round. Fold secondary history and methods below the key figures.

Reuse the browser's three recent places in station search with a clear action. The daily counter receives only fixed names for station search, comparison and share panel opens, each at most once per page load. It does not establish a completed share.

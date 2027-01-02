"""Fetch only Nexon's public ETA ranking pages and atomically replace the cache."""
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode, urlparse, parse_qs
from urllib.request import Request, urlopen
from urllib.error import HTTPError
import json
import re
import time
from lxml import html as lxml_html

BASE = "https://tales.nexon.com/Community/Ranking/EtaRank"
SERVERS = {"7":"하이아칸", "16":"네냐플"}
CHARACTERS = ["루시안","보리스","막시민","시벨린","조슈아","란지에","이자크","밀라","티치엘","이스핀","나야트레이","아나이스","클로에","벤야","이솔렛","로아미니","녹턴","리체","예프넨"]
OUTPUT = Path(__file__).resolve().parents[1] / "data" / "eta_lookup.json"

def number(s):
    s = s.strip().replace(",", "")
    if not s.isdecimal(): raise ValueError(f"Invalid ranking number: {s!r}")
    return int(s)

def parse_page(html, server, character, page):
    soup = lxml_html.fromstring(html)
    def clean(el):
        return " ".join(el.text_content().split())
    def css_class(node, name):
        return node.xpath('.//*[contains(concat(" ",normalize-space(@class)," ")," '+name+' ")]')
    def first(node,name):
        found = css_class(node,name)
        return found[0] if found else None
    date = re.search(r"Last\s*Update\s*:\s*(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})", clean(soup), re.I)
    if not date: raise ValueError("Official update timestamp missing")
    stamp = date[1]
    datetime.strptime(stamp, "%Y-%m-%d %H:%M:%S")
    selected = []
    for a in soup.xpath('//a[@href]'):
        if not {"radio","checked"}.issubset(a.get("class","").split()): continue
        query = parse_qs(urlparse(a.get("href")).query)
        if "cc" in query: selected.append((query["cc"][0],query.get("sc", [""])[0]))
    if selected and (str(character),str(server)) not in selected:
        raise ValueError(f"Wrong official filter: {selected}")
    table = None
    for t in soup.xpath("//table"):
        headers=t.xpath(".//tr")
        if headers and "에타레벨" in re.sub(r"\s+","",clean(headers[0])) and "정수" in clean(headers[0]):
            table=t; break
    if table is None: raise ValueError("Official ranking table missing")
    rows = []
    for tr in table.xpath(".//tr"):
        rank = first(tr,"col_rank")
        if rank is None: continue
        name,job,lv,point = (first(tr,x) for x in ("nickname","charname","col_level","col_point"))
        if not all(x is not None for x in (name,job,lv,point)): raise ValueError("Incomplete rank row")
        row = dict(rank=number(clean(rank)), nickname=clean(name), character=clean(job), level=number(clean(lv)), essence=number(clean(point)))
        if not row["nickname"] or row["character"] not in CHARACTERS: raise ValueError("Invalid character row")
        if character != "99" and row["character"] != CHARACTERS[int(character)]: raise ValueError("Wrong character ranking")
        rows.append(row)
    if not rows and not re.search(r"없습니다|없음|No\s*(?:data|result)",clean(table),re.I):
        raise ValueError("Empty page without official empty-result message")
    next_pages = set()
    for a in soup.xpath("//a[@href]"):
        u = urlparse(a.get("href")); q = parse_qs(u.query)
        if u.path.lower()!=urlparse(BASE).path.lower() or q.get("cc")!=[str(character)] or q.get("sc")!=[str(server)]: continue
        v=q.get("page",[""])[0]
        if v.isdigit() and int(v)>page: next_pages.add(int(v))
    next_page=min(next_pages) if next_pages else None
    if next_page is not None and next_page!=page+1: raise ValueError("Unexpected pagination gap")
    return stamp,rows,next_page

def download(server, character, page):
    url=BASE+"?"+urlencode({"sc":server,"cc":character,"page":page,"pagesize":50})
    # A single sequential request, spaced out. Do not retry access denials/rate limits.
    time.sleep(1.2)
    req=Request(url,headers={"User-Agent":"BBIYAK-ETA-Ranking/1.0 (public ranking cache; once daily)","Accept":"text/html"})
    with urlopen(req,timeout=30) as res:
        if urlparse(res.geturl()).hostname!="tales.nexon.com": raise ValueError("Unexpected redirect")
        return res.read().decode(res.headers.get_content_charset() or "utf-8")

def collect_list(server, character):
    rows=[]; stamp=None; page=1
    while page is not None:
        if page>20: raise ValueError("Unexpected pagination limit")
        new, part, next_page = parse_page(download(server,character,page),server,character,page)
        if stamp is not None and new!=stamp: raise ValueError("Official rankings changed during collection")
        stamp=new
        if rows and part and part[0]["rank"]<=rows[-1]["rank"]: raise ValueError("Repeated or out-of-order page")
        if not part and page>1: raise ValueError("Unexpected empty later page")
        rows.extend(part)
        page=next_page
    if any(a["rank"]>=b["rank"] for a,b in zip(rows,rows[1:])): raise ValueError("Invalid rank order")
    if len({r["nickname"] for r in rows})!=len(rows): raise ValueError("Duplicate nickname in same ranking")
    if character=="99" and not rows: raise ValueError("Server ranking unexpectedly empty")
    return stamp,rows

def main():
    result={"format":"bbiyak-eta-v1","collectedAt":datetime.now(timezone.utc).isoformat(),"source":BASE,"coverage":"official","servers":{}}
    for server,name in SERVERS.items():
        lists={}; updated=None
        for char in ["99"]+[str(x) for x in range(19)]:
            stamp,rows=collect_list(server,char)
            if updated is not None and stamp!=updated: raise ValueError("Official ranking timestamp changed during collection")
            updated=stamp; lists[char]=rows
            print(f"{name} / {'전체' if char=='99' else CHARACTERS[int(char)]}: {len(rows)}",flush=True)
        result["servers"][server]={"name":name,"updated":updated,"lists":lists}
    # Never replace a known-good cache on incomplete or denied collection.
    result["collectedAt"]=datetime.now(timezone.utc).isoformat()
    OUTPUT.parent.mkdir(parents=True,exist_ok=True)
    temp=OUTPUT.with_suffix(".tmp")
    temp.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    temp.replace(OUTPUT)
    print(f"Updated {OUTPUT}")

if __name__=="__main__":
    try: main()
    except (HTTPError, OSError, ValueError) as e:
        raise SystemExit(f"Collection stopped: {e}. Existing cache retained.")

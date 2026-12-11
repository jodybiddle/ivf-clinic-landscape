"""Turn the scraped YourIVFSuccess API responses into one compact dataset.

Source: https://server.yourivfsuccess.com.au/api/portal (the public API behind
yourivfsuccess.com.au, run by UNSW's NPESU). Fetched 11 Dec 2026.
Run: python3 -I build_data.py <source-dir> <out.json>
"""
import glob
import json
import os
import sys

src, out = sys.argv[1], sys.argv[2]
national = json.load(open(os.path.join(src, "national.json")))
meta = json.load(open(os.path.join(src, "meta.json")))
clinics = [json.load(open(f)) for f in glob.glob(os.path.join(src, "clinics", "*.json"))]

# Ownership group. Big groups checked against public sources (Dec 2026);
# everything else is listed as independent or small group.
def group_of(c):
    n = c["name"]
    if n.startswith("Monash IVF") or n.startswith("Repromed") or n == "Fertility North":
        return "Monash IVF Group"
    if n.startswith(("IVFAustralia", "Melbourne IVF", "Queensland Fertility Group", "TasIVF", "The Fertility Centre")):
        return "Virtus Health"
    if "Genea" in n:
        return "Genea"
    if n.startswith("City Fertility") or n.startswith("Fertility Specialists of Western Australia"):
        return "City Fertility"
    if n.startswith("Adora"):
        return "Adora Fertility"
    if n.startswith("Fertility and Research Centre, Royal Hospital") or n.startswith("The Royal Women's Hospital"):
        return "Public / university"
    return "Independent"

def model_of(c, g):
    n = c["name"]
    if g == "Public / university":
        return "Public"
    if g == "Adora Fertility" or n.startswith("The Fertility Centre"):
        return "Low-cost"
    return "Full-service private"

SERVICES = [
    ("hasIvf", "IVF"), ("hasIcsi", "ICSI"), ("hasIui", "IUI"), ("hasNonIvf", "Non-IVF (OI)"),
    ("hasIvm", "IVM"), ("hasCryoEggs", "Egg freezing"), ("hasCryoSperm", "Sperm freezing"),
    ("hasCryoEmbryos", "Embryo freezing"), ("hasEggDonation", "Egg donation"),
    ("hasSpermDonation", "Donor sperm"), ("hasSurrogacy", "Surrogacy"),
    ("hasSurgical", "Surgical sperm collection"), ("hasPgtc", "PGT-A (chromosomal)"),
    ("hasPgtsg", "PGT-M (single gene)"), ("hasCounselling", "Counselling"),
]
VOL = {"0-250": 1, "250-500": 2, "500-1000": 3, "1000-2500": 4, ">2500": 5}

def pct(v):
    return None if v is None or v in (-1, -9) else round(v * 100, 1)

def measure(c, k):
    m = c.get(f"measure{k}")
    if not m or not c.get(f"measure{k}Enabled") or not m.get("data"):
        return None
    if any(d.get("value") in (-1, -9, None) for d in m["data"]):
        return None
    nat = national[f"measure{k}"]["data"]
    if len(nat) != len(m["data"]):
        return None
    return {
        "n": int(m.get("numBase") or 0),
        "b": [[pct(d["value"]), pct(d.get("lowerStd")), pct(d.get("upperStd"))] for d in m["data"]],
    }

here = os.path.dirname(os.path.abspath(__file__))
owners = json.load(open(os.path.join(here, "owners.json")))

rows = []
for c in clinics:
    g = group_of(c)
    ov = owners.get(c["rtac"])
    if ov:
        g = ov["g"]
    services_known = "hasIvf" in c and not c.get("hideProvided")
    r = {
        "r": c["rtac"], "name": c["name"].strip(), "st": c["state"], "sub": (c.get("suburb") or "").strip(),
        "pc": c.get("postcode"), "a": ", ".join(x.strip().rstrip(",") for x in (c.get("address1"), c.get("address2")) if x and x.strip()),
        "web": (c.get("website") or "").strip(), "est": c.get("yearEst"), "status": c.get("status"),
        "vol": c.get("numCycles"), "vr": VOL.get(c.get("numCycles")), "g": g, "model": model_of(c, g),
        "lat": c.get("latitude"), "lng": c.get("longitude"),
        "sv": [k for k, _ in SERVICES if c.get(k)] if services_known else None,
        "m": {str(k): measure(c, k) for k in range(1, 6)},
    }
    if ov:
        r["own"] = {k: ov[k] for k in ("conf", "note", "src") if ov.get(k)}
        if ov.get("lowCost") and r["model"] == "Full-service private":
            r["model"] = "Low-cost"
    if "ageUnder30" in c:
        r["mix"] = {k: pct(c.get(k)) for k in (
            "ageUnder30", "age3034", "age3539", "age4044", "ageOver44", "firstTimeIvf",
            "cyclesToPatientPrevBaby", "causeInfertilityFemale", "causeInfertilityMale",
            "causeInfertilityBoth", "causeInfertilityUnexplained", "pgtPercent",
            "singleEmbryoTransfers", "multipleBirthRate", "cancelledCycles")}
    rows.append(r)

nat = {
    "m": {str(k): [pct(d["value"]) for d in national[f"measure{k}"]["data"]] for k in range(1, 6)},
    "mix": {k: pct(national.get(k)) for k in rows[0]["mix"]} if rows and "mix" in rows[0] else {},
}
for r in rows:
    if "mix" in r:
        nat["mix"] = {k: pct(national.get(k)) for k in r["mix"]}
        break

rows.sort(key=lambda r: (r["st"], r["name"]))
OWNERS_NOTE = (
    "<b>Owners.</b> Monash IVF Group (with Repromed and Fertility North), Virtus Health (IVFAustralia, Melbourne IVF, QFG, TasIVF, "
    "The Fertility Centre), Genea (with Fertility First, Fertility SA and, since July 2026, Care Fertility Greenslopes), City Fertility "
    "(with Fertility Specialists of WA) and Adora were checked against public reports. Every other clinic was checked against its own "
    "website and news reports on 11 Dec 2026; open a clinic to see the source and how sure we are. No company-register searches were done. "
    "\"Low-cost\" means Adora, The Fertility Centre, or a clinic its own site or the press describes as bulk-billed or affordable."
)
json.dump({"clinics": rows, "national": nat, "meta": meta, "services": SERVICES, "ownersNote": OWNERS_NOTE,
           "fetched": "2026-12-11"}, open(out, "w"), separators=(",", ":"))
print(len(rows), "clinics;", os.path.getsize(out), "bytes")

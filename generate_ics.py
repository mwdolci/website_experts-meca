"""Génère les abonnements ICS depuis data/calendar.json (Python 3.9+)."""
import json
from pathlib import Path
from datetime import date, datetime, timedelta, timezone, time
from uuid import uuid4
import re

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "data" / "calendar.json"
ROLES = {"candidats":"candidates", "formateurs":"trainers", "experts":"experts",
         "conseil":"council", "management":"management"}
def esc(value):
    return str(value).replace("\\","\\\\").replace("\r\n","\n").replace("\r","\n").replace("\n","\\n").replace(";","\\;").replace(",","\\,")
def fold(line):
    parts = []
    chunk = ""
    for char in line:
        if len((chunk+char).encode("utf-8")) > 75:
            parts.append(chunk)
            chunk = " "
        chunk += char
    return "\r\n".join(parts+[chunk])
def day(d): return d.strftime("%Y%m%d")
def event_lines(e, stamp):
    start = date.fromisoformat(e["startDate"])
    end = date.fromisoformat(e.get("endDate") or e["startDate"])
    if end < start: raise ValueError("Date de fin antérieure au début: "+e["title"])
    lines = ["BEGIN:VEVENT", "UID:"+e["id"]+"@college-experts", "DTSTAMP:"+stamp]
    if e.get("time"):
        t = time.fromisoformat(e["time"])
        lines.append("DTSTART;TZID=Europe/Zurich:"+datetime.combine(start,t).strftime("%Y%m%dT%H%M%S"))
        if end != start:
            raise ValueError("Événement horaire sur plusieurs jours à préciser: "+e["title"])
        # Aucune durée inventée si l'heure de fin n'est pas connue.
        if e.get("endTime"):
            finish = time.fromisoformat(e["endTime"])
            if finish <= t: raise ValueError("Heure de fin invalide: "+e["title"])
            lines.append("DTEND;TZID=Europe/Zurich:"+datetime.combine(end,finish).strftime("%Y%m%dT%H%M%S"))
    else:
        lines += ["DTSTART;VALUE=DATE:"+day(start),"DTEND;VALUE=DATE:"+day(end+timedelta(days=1)), "TRANSP:TRANSPARENT"]
    provisional = e.get("provisional") is True
    lines += ["SUMMARY:"+esc(("[Provisoire] " if provisional else "")+e["title"]),
              "STATUS:"+("TENTATIVE" if provisional else "CONFIRMED")]
    if e.get("location"): lines.append("LOCATION:"+esc(e["location"]))
    if e.get("locationUrl"): lines.append("DESCRIPTION:"+esc("Lieu : "+e["locationUrl"]))
    return lines+["END:VEVENT"]

def main():
    events=json.loads(SOURCE.read_text(encoding="utf-8-sig"))
    changed=False
    seen=set()
    for e in events:
        if not e.get("id"):
            e["id"]=str(uuid4()); changed=True
        if not isinstance(e["id"],str) or not re.fullmatch(r"[A-Za-z0-9_.-]+",e["id"]) or e["id"] in seen:
            raise ValueError("Identifiant invalide ou dupliqué: "+str(e["id"]))
        seen.add(e["id"])
    stamp=datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    # Fuseau suisse : règles actuelles de changement d'heure.
    tz=["BEGIN:VTIMEZONE","TZID:Europe/Zurich","BEGIN:DAYLIGHT","DTSTART:19960331T020000","RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU","TZOFFSETFROM:+0100","TZOFFSETTO:+0200","TZNAME:CEST","END:DAYLIGHT","BEGIN:STANDARD","DTSTART:19961027T030000","RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU","TZOFFSETFROM:+0200","TZOFFSETTO:+0100","TZNAME:CET","END:STANDARD","END:VTIMEZONE"]
    outputs={}
    for name, role in {"tous":None, **ROLES}.items():
        selected=[e for e in events if role is None or e.get(role) is True or (role=="management" and e.get("council") is True)]
        lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//College Experts Meca//Calendrier//FR","CALSCALE:GREGORIAN","X-WR-CALNAME:"+esc("Collège d'experts - "+name.capitalize())]+tz
        for e in sorted(selected,key=lambda e:e["startDate"]): lines+=event_lines(e,stamp)
        outputs[name]=("\r\n".join(map(fold,lines+["END:VCALENDAR"]))+"\r\n",len(selected))
    if changed:
        SOURCE.write_text(json.dumps(events,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print("Identifiants ajoutés au JSON : conserver et publier ce fichier.")
    folder=ROOT/"ics"; folder.mkdir(exist_ok=True)
    for name,(content,count) in outputs.items():
        (folder/(name+".ics")).write_bytes(content.encode("utf-8"))
        print(f"{name}.ics : {count} rendez-vous")
if __name__=="__main__":
    main()

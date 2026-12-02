"""Lesson 45. Read-only offline example that preserves collection failures."""
import csv
import re
from pathlib import Path

samples = Path(__file__).resolve().parent / "inspection-samples"

with (samples / "inventory.csv").open(encoding="utf-8", newline="") as source:
    rows = list(csv.DictReader(source))

print("device,time,status,loopback,protocol")
for row in rows:
    path = samples / row["file"]
    if not path.is_file():
        print(f'{row["device"]},{row["time"]},timeout,,')
        continue
    data = path.read_text(encoding="utf-8")
    match = re.search(r"^LoopBack0\s+(\S+)\s+up\s+(up|down)\s*$", data, re.M)
    if not match:
        print(f'{row["device"]},{row["time"]},parse_error,,')
        continue
    address, state = match.groups()
    print(f'{row["device"]},{row["time"]},success,{address},{state}')

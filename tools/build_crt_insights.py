#!/usr/bin/env python3
"""Build normalized emissions insight data from CRT Excel workbooks."""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import zipfile
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Tuple
from xml.etree import ElementTree as ET


NS = {
    "a": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "p": "http://schemas.openxmlformats.org/package/2006/relationships",
}

NOTATION_CODES = {"NO", "NE", "IE", "NA"}


def normalize_text(value: str) -> str:
    return re.sub(r"\s+", " ", value or "").strip().lower()


def parse_year_from_filename(filename: str) -> Optional[int]:
    match = re.search(r"V1\.0-(\d{4})-", filename)
    if match:
        return int(match.group(1))
    fallback = re.findall(r"(\d{4})", filename)
    if fallback:
        return int(fallback[-1])
    return None


def parse_numeric_or_notation(raw: str) -> Tuple[Optional[float], List[str]]:
    text = (raw or "").strip()
    if not text:
        return None, []

    tokens = [token.strip().upper() for token in text.split(",")]
    notations = [token for token in tokens if token in NOTATION_CODES]
    if notations and len(notations) == len(tokens):
        return None, notations

    try:
        return float(text), []
    except ValueError:
        return None, notations


@dataclass
class WorkbookData:
    year: int
    values: Dict[str, Optional[float]]
    notations: Dict[str, List[str]]
    warnings: List[str]


class WorkbookReader:
    def __init__(self, xlsx_path: Path) -> None:
        self.xlsx_path = xlsx_path
        self._zip = zipfile.ZipFile(xlsx_path)
        self._shared_strings: List[str] = []
        self._sheet_target_map: Dict[str, str] = {}
        self._load_metadata()

    def close(self) -> None:
        self._zip.close()

    def _read_xml(self, inner_path: str) -> ET.Element:
        with self._zip.open(inner_path, "r") as handle:
            return ET.fromstring(handle.read())

    def _load_metadata(self) -> None:
        workbook = self._read_xml("xl/workbook.xml")
        relationships = self._read_xml("xl/_rels/workbook.xml.rels")

        rel_by_id: Dict[str, str] = {}
        for rel in relationships.findall("p:Relationship", NS):
            rel_id = rel.attrib.get("Id")
            rel_target = rel.attrib.get("Target")
            if rel_id and rel_target:
                rel_by_id[rel_id] = rel_target

        for sheet in workbook.findall(".//a:sheet", NS):
            sheet_name = sheet.attrib.get("name")
            rel_id = sheet.attrib.get(f"{{{NS['r']}}}id")
            if not sheet_name or not rel_id:
                continue
            target = rel_by_id.get(rel_id)
            if target:
                self._sheet_target_map[sheet_name] = f"xl/{target}"

        try:
            shared_strings_root = self._read_xml("xl/sharedStrings.xml")
        except KeyError:
            self._shared_strings = []
            return

        strings: List[str] = []
        for entry in shared_strings_root.findall("a:si", NS):
            text_node = entry.find("a:t", NS)
            if text_node is not None:
                strings.append(text_node.text or "")
                continue
            rich_nodes = entry.findall("a:r", NS)
            rich_text = []
            for rich in rich_nodes:
                rich_text_node = rich.find("a:t", NS)
                if rich_text_node is not None and rich_text_node.text:
                    rich_text.append(rich_text_node.text)
            strings.append("".join(rich_text))
        self._shared_strings = strings

    def _read_sheet_rows(self, sheet_name: str) -> Dict[int, Dict[str, str]]:
        sheet_target = self._sheet_target_map.get(sheet_name)
        if not sheet_target:
            raise KeyError(f"Sheet {sheet_name!r} not found in {self.xlsx_path.name}")

        sheet_root = self._read_xml(sheet_target)
        output: Dict[int, Dict[str, str]] = {}
        for row in sheet_root.findall(".//a:sheetData/a:row", NS):
            row_index_raw = row.attrib.get("r")
            if not row_index_raw:
                continue
            row_index = int(row_index_raw)
            row_cells: Dict[str, str] = {}

            for cell in row.findall("a:c", NS):
                cell_ref = cell.attrib.get("r", "")
                col = "".join(ch for ch in cell_ref if ch.isalpha())
                if not col:
                    continue
                cell_type = cell.attrib.get("t")
                value = ""

                if cell_type == "s":
                    v_node = cell.find("a:v", NS)
                    if v_node is not None and v_node.text:
                        value = self._shared_strings[int(v_node.text)]
                elif cell_type == "inlineStr":
                    t_node = cell.find("a:is/a:t", NS)
                    if t_node is not None and t_node.text:
                        value = t_node.text
                else:
                    v_node = cell.find("a:v", NS)
                    if v_node is not None and v_node.text:
                        value = v_node.text

                row_cells[col] = value

            output[row_index] = row_cells
        return output

    def extract_summary1(self) -> Dict[int, Dict[str, str]]:
        return self._read_sheet_rows("Summary1")


def pick_category_values(rows: Dict[int, Dict[str, str]]) -> Tuple[Dict[str, str], List[str]]:
    category_map = {
        "total_ghg": lambda label: label.startswith("total national emissions and removals"),
        "energy": lambda label: label.startswith("1. energy"),
        "ippu": lambda label: label.startswith("2.") and "industrial processes" in label,
        "agriculture": lambda label: label.startswith("3.") and "agriculture" in label,
        "lulucf": lambda label: label.startswith("4.") and "land use" in label,
        "waste": lambda label: label.startswith("5.") and label == "5. waste",
    }
    found: Dict[str, str] = {}

    for _, cells in sorted(rows.items()):
        label = normalize_text(cells.get("B", ""))
        value = (cells.get("O", "") or "").strip()
        if not label:
            continue
        for key, matcher in category_map.items():
            if key in found:
                continue
            if matcher(label):
                found[key] = value

    missing = [key for key in category_map if key not in found]
    return found, missing


def read_workbook(path: Path) -> WorkbookData:
    year = parse_year_from_filename(path.name)
    if year is None:
        raise ValueError(f"Cannot determine year from filename: {path.name}")

    reader = WorkbookReader(path)
    warnings: List[str] = []
    try:
        rows = reader.extract_summary1()
    finally:
        reader.close()

    raw_values, missing = pick_category_values(rows)
    if missing:
        warnings.append(f"Missing categories in {path.name}: {', '.join(missing)}")

    values: Dict[str, Optional[float]] = {}
    notations: Dict[str, List[str]] = {}
    for metric in ("total_ghg", "energy", "ippu", "agriculture", "lulucf", "waste"):
        value, marks = parse_numeric_or_notation(raw_values.get(metric, ""))
        values[metric] = value
        notations[metric] = marks

    return WorkbookData(year=year, values=values, notations=notations, warnings=warnings)


def build_payload(dataset_dir: Path, items: Iterable[WorkbookData], warnings: List[str]) -> Dict:
    ordered = sorted(items, key=lambda item: item.year)
    records = [{"year": item.year, **item.values} for item in ordered]
    baseline = records[0]["total_ghg"] if records else None

    change_vs_1990_pct = []
    yoy_change_abs = []
    yoy_change_pct = []
    previous_total = None
    for record in records:
        total = record["total_ghg"]
        if baseline is not None and total is not None and baseline != 0:
            change_base = (total - baseline) / baseline * 100.0
        else:
            change_base = None
        change_vs_1990_pct.append({"year": record["year"], "value": change_base})

        if previous_total is not None and total is not None:
            delta = total - previous_total
            pct = (delta / previous_total * 100.0) if previous_total != 0 else None
        else:
            delta = None
            pct = None
        yoy_change_abs.append({"year": record["year"], "value": delta})
        yoy_change_pct.append({"year": record["year"], "value": pct})
        previous_total = total if total is not None else previous_total

    notation_counts = {code: 0 for code in sorted(NOTATION_CODES)}
    for item in ordered:
        for metric_notations in item.notations.values():
            for notation in metric_notations:
                notation_counts[notation] = notation_counts.get(notation, 0) + 1

    sectors = ["energy", "ippu", "agriculture", "lulucf", "waste"]
    by_sector = {
        sector: [{"year": item.year, "value": item.values[sector]} for item in ordered]
        for sector in sectors
    }
    total_series = [{"year": item.year, "value": item.values["total_ghg"]} for item in ordered]

    latest = records[-1] if records else {}
    latest_total = latest.get("total_ghg") if latest else None
    latest_sector_share: Dict[str, Optional[float]] = {}
    for sector in sectors:
        sector_value = latest.get(sector)
        if latest_total and sector_value is not None:
            latest_sector_share[sector] = sector_value / latest_total * 100.0
        else:
            latest_sector_share[sector] = None

    return {
        "generated_at": dt.datetime.now(dt.timezone.utc).isoformat(),
        "source": {
            "dataset_path": str(dataset_dir),
            "files": len(ordered),
            "year_range": [ordered[0].year, ordered[-1].year] if ordered else [],
        },
        "years": [item.year for item in ordered],
        "metrics": {
            "total_ghg": total_series,
            "by_sector": by_sector,
            "change_vs_1990_pct": change_vs_1990_pct,
            "yoy_change_abs": yoy_change_abs,
            "yoy_change_pct": yoy_change_pct,
            "latest_sector_share_pct": latest_sector_share,
        },
        "records": records,
        "metadata": {
            "notations": notation_counts,
            "warnings": warnings,
        },
    }


def parse_args(argv: Optional[List[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build CRT dashboard insight JSON")
    parser.add_argument(
        "--input",
        required=True,
        help="Directory containing yearly CRT xlsx files",
    )
    parser.add_argument(
        "--output",
        required=True,
        help="Output JSON path for dashboard data",
    )
    return parser.parse_args(argv)


def main(argv: Optional[List[str]] = None) -> int:
    args = parse_args(argv)
    input_dir = Path(args.input).resolve()
    output_path = Path(args.output).resolve()

    if not input_dir.exists() or not input_dir.is_dir():
        print(f"Input directory does not exist: {input_dir}", file=sys.stderr)
        return 2

    files = sorted(input_dir.glob("*.xlsx"))
    if not files:
        print(f"No .xlsx files found under: {input_dir}", file=sys.stderr)
        return 2

    items: List[WorkbookData] = []
    warnings: List[str] = []

    for file_path in files:
        try:
            item = read_workbook(file_path)
            warnings.extend(item.warnings)
            items.append(item)
        except Exception as exc:  # noqa: BLE001
            warnings.append(f"Failed to parse {file_path.name}: {exc}")

    if not items:
        print("No workbook could be parsed successfully.", file=sys.stderr)
        return 2

    payload = build_payload(input_dir, items, warnings)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    print(f"Wrote insights to {output_path}")
    if warnings:
        print(f"Completed with {len(warnings)} warning(s).", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

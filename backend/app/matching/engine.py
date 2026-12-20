"""Deterministic, offline, explainable technical-specification matching engine.

This engine runs 100% locally in Python with no external or paid API dependencies.
It is designed as an AI-assisted industrial spare-part matching helper — it does
NOT call an LLM and never claims compatibility from similar part names alone.
"""

from dataclasses import dataclass, field
import re
from typing import Literal

MatchClassification = Literal["exact", "potential"]

STOP_WORDS = {
    "the", "and", "for", "with", "need", "want", "find", "part", "spare",
    "unit", "units", "please", "from", "near", "nearby", "looking", "type",
    "size", "specs", "spec", "like", "have", "that", "this", "into", "over",
}

ATTRIBUTE_LABELS = {
    "bearing_type": "Bearing Type",
    "bearing_series": "Bearing Series",
    "inner_diameter_mm": "Inner Diameter (ID)",
    "outer_diameter_mm": "Outer Diameter (OD)",
    "width_mm": "Width",
    "seal_type": "Seal / Shield Type",
    "power_kw": "Power Rating",
    "voltage_v": "Voltage",
    "coil_type": "Current Type",
    "phase": "Phase",
    "rpm": "Speed (RPM)",
    "frame": "Frame Size",
    "mounting": "Mounting Type",
    "poles": "Contact Poles",
    "pin_count": "Pin Count",
    "current_a": "Current Rating",
    "valve_way": "Valve Configuration",
    "port_size": "Port Thread Size",
    "seal_kind": "Seal Type",
    "material": "Material",
    "belt_section": "Belt Section",
    "belt_code": "Belt Code",
}

CATEGORY_CRITICAL_ATTRS: dict[str, list[str]] = {
    "Bearings": ["inner_diameter_mm", "outer_diameter_mm", "width_mm", "seal_type"],
    "Motors & Drives": ["power_kw", "voltage_v", "rpm", "mounting"],
    "Electrical & PLC": ["voltage_v", "coil_type", "poles", "current_a"],
    "Pneumatics & Valves": ["valve_way", "voltage_v", "port_size"],
    "Seals & Gaskets": ["seal_kind", "inner_diameter_mm", "outer_diameter_mm"],
    "Belts & Chains": ["belt_section", "belt_code"],
    "Hydraulics": ["voltage_v", "port_size"],
}

CATEGORY_KEYWORDS: dict[str, tuple[str, ...]] = {
    "Bearings": ("bearing", "bearings", "ball bearing", "roller bearing", "6205", "6206", "6204", "6305", "30205", "ucf"),
    "Motors & Drives": ("motor", "induction", "3-phase", "three phase", "drive", "kw", "rpm", "100l", "b3", "b5"),
    "Pneumatics & Valves": ("solenoid valve", "pneumatic", "5/2", "3/2", "festo", "smc", "g1/4", "rc1/8"),
    "Electrical & PLC": ("relay", "plc", "sensor", "proximity", "contactor", "dpdt", "4pdt", "spdt", "omron", "schneider"),
    "Seals & Gaskets": ("seal", "o-ring", "oring", "gasket", "rod seal", "oil seal", "rotary"),
    "Belts & Chains": ("belt", "v-belt", "vbelt", "chain", "b-52", "b52"),
    "Hydraulics": ("hydraulic", "cetop", "ng6", "directional", "pump", "yuken"),
}


@dataclass
class SpecComparison:
    attribute: str
    label: str
    query_value: str | None
    item_value: str | None
    status: Literal["matched", "conflicting", "missing"]
    reason: str


@dataclass
class MatchResult:
    classification: MatchClassification
    score: int
    explanation: str
    human_verification_required: bool
    verification_warning: str
    matched_specs: list[SpecComparison] = field(default_factory=list)
    conflicting_specs: list[SpecComparison] = field(default_factory=list)
    missing_specs: list[SpecComparison] = field(default_factory=list)


def normalize_part_number(value: str) -> str:
    return re.sub(r"[\s\-_/.]+", "", (value or "").lower())


def _infer_categories(text: str) -> set[str]:
    low = text.lower()
    inferred: set[str] = set()
    # Special disambiguation: "hydraulic seal" -> Seals & Gaskets primarily
    if "seal" in low or "gasket" in low or "o-ring" in low:
        inferred.add("Seals & Gaskets")
    if "bearing" in low or re.search(r"\b(620\d|630\d|3020\d|ucf)\b", low):
        inferred.add("Bearings")
    if "motor" in low or "induction" in low or re.search(r"\b\d+(\.\d+)?\s*kw\b", low):
        inferred.add("Motors & Drives")
    if "relay" in low or "sensor" in low or "proximity" in low or "contactor" in low:
        inferred.add("Electrical & PLC")
    if "solenoid" in low or "pneumatic" in low or re.search(r"\b[345]/2\b", low):
        inferred.add("Pneumatics & Valves")
    if "belt" in low or "v-belt" in low or "chain" in low or re.search(r"\bb-?\d{2,3}\b", low):
        inferred.add("Belts & Chains")
    if ("hydraulic" in low and "valve" in low) or "cetop" in low or "ng6" in low:
        inferred.add("Hydraulics")
    if not inferred:
        for cat, kws in CATEGORY_KEYWORDS.items():
            if any(kw in low for kw in kws):
                inferred.add(cat)
    return inferred


def extract_specs(text: str, category: str | None = None) -> dict[str, str]:
    """Parse technical attributes from free-form text or structured spec string."""
    low = (text or "").lower()
    specs: dict[str, str] = {}

    # Bearing type & series
    if "deep groove" in low:
        specs["bearing_type"] = "deep groove"
    elif "tapered roller" in low:
        specs["bearing_type"] = "tapered roller"
    elif "spherical roller" in low:
        specs["bearing_type"] = "spherical roller"
    elif "flange bearing" in low or "ucf" in low:
        specs["bearing_type"] = "flange"

    m = re.search(r"\b(62\d{2}|63\d{2}|302\d{2}|322\d{2})\b", low)
    if m:
        specs["bearing_series"] = m.group(1)

    # Compact dimensions: 25x52x15 or 50x65
    m_tri = re.search(r"\b(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\b", low)
    if m_tri:
        specs["inner_diameter_mm"] = f"{float(m_tri.group(1)):g} mm"
        specs["outer_diameter_mm"] = f"{float(m_tri.group(2)):g} mm"
        specs["width_mm"] = f"{float(m_tri.group(3)):g} mm"
    else:
        m_pair = re.search(r"\b(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\b", low)
        if m_pair:
            specs["inner_diameter_mm"] = f"{float(m_pair.group(1)):g} mm"
            specs["outer_diameter_mm"] = f"{float(m_pair.group(2)):g} mm"

    # Explicit ID / Bore / Rod
    m = re.search(r"\b(?:id|bore|rod)\s*:?\s*(\d+(?:\.\d+)?)\s*mm\b", low)
    if not m:
        m = re.search(r"\b(\d+(?:\.\d+)?)\s*mm\s*(?:id|bore|rod)\b", low)
    if m:
        specs["inner_diameter_mm"] = f"{float(m.group(1)):g} mm"
    elif (category == "Bearings" or "bearing" in low or "seal" in low) and "inner_diameter_mm" not in specs:
        m_mm = re.search(r"\b(\d+(?:\.\d+)?)\s*mm\b", low)
        if m_mm:
            specs["inner_diameter_mm"] = f"{float(m_mm.group(1)):g} mm"

    # Explicit OD
    m = re.search(r"\b(?:groove\s+)?od\s*:?\s*(\d+(?:\.\d+)?)\s*mm\b", low)
    if not m:
        m = re.search(r"\b(\d+(?:\.\d+)?)\s*mm\s*od\b", low)
    if m:
        specs["outer_diameter_mm"] = f"{float(m.group(1)):g} mm"

    # Explicit Width
    m = re.search(r"\b(?:width|w)\s*:?\s*(\d+(?:\.\d+)?)\s*mm\b", low)
    if m:
        specs["width_mm"] = f"{float(m.group(1)):g} mm"

    # Bearing seal / shield
    if re.search(r"\b(2rsr?|dual\s+rubber\s+seal|rubber\s+seal|sealed)\b", low):
        specs["seal_type"] = "rubber seal (2RS)"
    elif re.search(r"\b(zz|2z|metal\s+shield|shielded)\b", low):
        specs["seal_type"] = "metal shield (ZZ)"
    elif re.search(r"\bopen\s+bearing\b", low):
        specs["seal_type"] = "open"

    # Power kW
    m = re.search(r"\b(\d+(?:\.\d+)?)\s*kw\b", low)
    if m:
        specs["power_kw"] = f"{float(m.group(1)):g} kW"

    # Voltage
    m = re.search(r"\b(\d+(?:\.\d+)?)\s*v(?:\s*(dc|ac))?\b", low)
    if m:
        specs["voltage_v"] = f"{float(m.group(1)):g} V"
        if m.group(2):
            specs["coil_type"] = m.group(2).upper()

    if "coil_type" not in specs:
        if re.search(r"\b\d+\s*v\s*dc\b|\bvdc\b", low):
            specs["coil_type"] = "DC"
        elif re.search(r"\b\d+\s*v\s*ac\b|\bvac\b", low):
            specs["coil_type"] = "AC"

    # Motor phase, RPM, frame, mounting
    if "3-phase" in low or "3 phase" in low or "three phase" in low:
        specs["phase"] = "3-phase"
    elif "1-phase" in low or "single phase" in low:
        specs["phase"] = "single-phase"

    m = re.search(r"\b(\d{3,4})\s*rpm\b", low)
    if m:
        specs["rpm"] = f"{m.group(1)} RPM"

    m = re.search(r"\bframe\s*(\d{2,3}[a-z]?)\b", low)
    if m:
        specs["frame"] = m.group(1).upper()

    if re.search(r"\bb3\b|foot\s*mount", low):
        specs["mounting"] = "B3 foot mount"
    elif re.search(r"\bb5\b|flange\s*mount", low):
        specs["mounting"] = "B5 flange mount"
    elif re.search(r"\bb14\b", low):
        specs["mounting"] = "B14 face mount"

    # Relay poles, pins, current
    for pole in ("spdt", "dpdt", "3pdt", "4pdt"):
        if re.search(rf"\b{pole}\b", low):
            specs["poles"] = pole.upper()
            break

    m = re.search(r"\b(\d{1,2})\s*[-]?\s*(?:pin|blade)\b", low)
    if m:
        specs["pin_count"] = f"{m.group(1)}-pin"

    m = re.search(r"\b(\d+(?:\.\d+)?)\s*a\b(?!\w)", low)
    if m and (category == "Electrical & PLC" or "relay" in low or "contactor" in low or "current" in low):
        specs["current_a"] = f"{float(m.group(1)):g} A"

    # Pneumatic valve way & port
    m = re.search(r"\b([345]/2)\b", low)
    if m:
        specs["valve_way"] = m.group(1)

    m = re.search(r"\b(g\s*1/[248]|rc\s*1/[248]|npt\s*1/[248])\b", low)
    if m:
        specs["port_size"] = re.sub(r"\s+", "", m.group(1)).upper().replace("G", "G").replace("RC", "Rc").replace("NPT", "NPT")

    # Seal kind & material
    if "rod seal" in low:
        specs["seal_kind"] = "rod seal"
    elif "oil seal" in low or "rotary shaft" in low:
        specs["seal_kind"] = "rotary oil seal"
    elif "o-ring" in low or "oring" in low:
        specs["seal_kind"] = "o-ring"
    elif "mechanical seal" in low:
        specs["seal_kind"] = "mechanical seal"

    if "polyurethane" in low or re.search(r"\bpu\b", low):
        specs["material"] = "Polyurethane"
    elif re.search(r"\bnbr\b|nitrile", low):
        specs["material"] = "NBR"
    elif re.search(r"\bviton\b|\bfkm\b", low):
        specs["material"] = "FKM/Viton"

    # V-Belt
    m = re.search(r"\b([abc])[- ]?(\d{2,3})\b", low)
    if m and (category == "Belts & Chains" or "belt" in low):
        specs["belt_section"] = m.group(1).upper()
        specs["belt_code"] = f"{m.group(1).upper()}-{m.group(2)}"

    return specs


def _query_tokens(query: str) -> list[str]:
    raw_tokens = re.split(r"[\s,;|()]+", query.lower())
    return [t for t in raw_tokens if len(t) >= 2 and t not in STOP_WORDS]


def evaluate_match(
    query: str,
    *,
    name: str,
    part_number: str,
    category: str,
    specs_text: str,
    keywords_text: str = "",
    condition: str = "New",
    is_simulated: bool = False,
) -> MatchResult | None:
    """Compare a user query against one inventory item and return an explainable match."""
    trimmed = (query or "").strip()
    if not trimmed:
        return None

    item_full_text = f"{name} {part_number} {category} {specs_text} {keywords_text}"
    item_specs = extract_specs(item_full_text, category=category)
    query_specs = extract_specs(trimmed)

    q_norm = normalize_part_number(trimmed)
    p_norm = normalize_part_number(part_number)

    # 1. Exact Part-Number Match (highest priority)
    if len(q_norm) >= 4 and q_norm == p_norm:
        matched_exact = [
            SpecComparison(
                attribute=attr,
                label=ATTRIBUTE_LABELS.get(attr, attr),
                query_value=val,
                item_value=val,
                status="matched",
                reason="Confirmed from exact part-number listing.",
            )
            for attr, val in item_specs.items()
        ]
        critical_attrs = CATEGORY_CRITICAL_ATTRS.get(category, [])
        missing_exact = [
            SpecComparison(
                attribute=attr,
                label=ATTRIBUTE_LABELS.get(attr, attr),
                query_value=None,
                item_value=None,
                status="missing",
                reason="Not recorded on this inventory listing.",
            )
            for attr in critical_attrs
            if attr not in item_specs
        ]
        notes = [f"Exact part number match ({part_number})."]
        if item_specs:
            notes.append(
                f"Recorded specs: {', '.join(f'{ATTRIBUTE_LABELS.get(k, k)} {v}' for k, v in list(item_specs.items())[:5])}."
            )
        if missing_exact:
            notes.append(
                f"Unrecorded critical spec(s): {', '.join(m.label for m in missing_exact)}."
            )
        warning_bits = ["Confirm stock availability, packaging/seal integrity, and condition before dispatch."]
        if condition != "New":
            warning_bits.append(f"Item condition is {condition}.")
        if is_simulated:
            warning_bits.append("Listed under simulated Auto Nagar demo data.")

        return MatchResult(
            classification="exact",
            score=100,
            explanation=" ".join(notes),
            human_verification_required=bool(missing_exact or condition != "New"),
            verification_warning=" ".join(warning_bits),
            matched_specs=matched_exact,
            conflicting_specs=[],
            missing_specs=missing_exact,
        )

    # 2. Category relevance gate to prevent noisy cross-category matches
    query_categories = _infer_categories(trimmed)
    tokens = _query_tokens(trimmed)
    item_low = item_full_text.lower()
    item_norm = normalize_part_number(item_full_text)

    token_hits = [
        t for t in tokens
        if t in item_low or (len(normalize_part_number(t)) >= 3 and normalize_part_number(t) in item_norm)
    ]

    # Reject unrelated categories unless the exact part number fragment appears strongly
    if query_categories and category not in query_categories:
        strong_part_overlap = len(q_norm) >= 4 and (q_norm in p_norm or p_norm in q_norm)
        if not strong_part_overlap:
            return None

    # Require meaningful overlap (do not return unrelated items)
    if not token_hits and not (set(query_specs.keys()) & set(item_specs.keys())):
        return None

    # If the query specifies NO category and NO specs, avoid returning weak 1-token coincidences
    if not query_categories and not query_specs:
        if len(token_hits) == 0:
            return None

    # 3. Specification-by-specification comparison
    matched_specs: list[SpecComparison] = []
    conflicting_specs: list[SpecComparison] = []
    missing_specs: list[SpecComparison] = []

    critical_for_cat = set(CATEGORY_CRITICAL_ATTRS.get(category, []))
    # Always compare every attribute explicitly asked in the query
    for attr, q_val in query_specs.items():
        label = ATTRIBUTE_LABELS.get(attr, attr)
        if attr not in item_specs:
            missing_specs.append(
                SpecComparison(
                    attribute=attr,
                    label=label,
                    query_value=q_val,
                    item_value=None,
                    status="missing",
                    reason=f"Requested {label} ({q_val}) is not recorded on this item.",
                )
            )
        elif item_specs[attr].lower() == q_val.lower():
            matched_specs.append(
                SpecComparison(
                    attribute=attr,
                    label=label,
                    query_value=q_val,
                    item_value=item_specs[attr],
                    status="matched",
                    reason=f"Matches requested {label} ({item_specs[attr]}).",
                )
            )
        else:
            conflicting_specs.append(
                SpecComparison(
                    attribute=attr,
                    label=label,
                    query_value=q_val,
                    item_value=item_specs[attr],
                    status="conflicting",
                    reason=f"Conflict: requested {q_val}, item has {item_specs[attr]}.",
                )
            )

    # Also check missing category-critical specs even if query didn't mention them
    already_checked = set(query_specs.keys())
    for attr in CATEGORY_CRITICAL_ATTRS.get(category, []):
        if attr not in already_checked and attr not in item_specs:
            missing_specs.append(
                SpecComparison(
                    attribute=attr,
                    label=ATTRIBUTE_LABELS.get(attr, attr),
                    query_value=None,
                    item_value=None,
                    status="missing",
                    reason=f"Critical {ATTRIBUTE_LABELS.get(attr, attr)} specification is missing.",
                )
            )

    # 4. Compute safe, honest compatibility score (never claim 100% or full compatibility for non-exact)
    has_conflict = len(conflicting_specs) > 0
    has_missing_requested = any(m.query_value is not None for m in missing_specs)
    has_missing_critical = any(m.attribute in critical_for_cat for m in missing_specs)

    score = 35  # baseline for same-category / token overlap only (never high from name alone)
    if query_categories and category in query_categories:
        score += 10
    score += min(15, int((len(token_hits) / max(len(tokens), 1)) * 15))
    score += min(30, len(matched_specs) * 10)
    score -= len(conflicting_specs) * 28
    score -= sum(12 if m.query_value is not None else 6 for m in missing_specs)

    # Hard safety caps
    if has_conflict:
        score = min(score, 45)
    elif has_missing_requested or has_missing_critical:
        score = min(score, 70)
    else:
        score = min(score, 88)
    score = max(10, score)

    # 5. Build clear, truthful explanation & warning
    explanation_parts: list[str] = []
    if has_conflict:
        conflicts_txt = ", ".join(f"{c.label} ({c.query_value} vs {c.item_value})" for c in conflicting_specs)
        explanation_parts.append(f"CONFLICT in critical spec(s): {conflicts_txt}.")
    if matched_specs:
        matched_txt = ", ".join(f"{m.label} {m.item_value}" for m in matched_specs)
        explanation_parts.append(f"Matched spec(s): {matched_txt}.")
    if missing_specs:
        missing_txt = ", ".join(m.label for m in missing_specs)
        explanation_parts.append(f"Missing/unrecorded spec(s): {missing_txt}.")
    if not matched_specs and not conflicting_specs:
        explanation_parts.append(
            f"Keyword/name overlap only ({', '.join(token_hits[:4])}); no verified technical spec match yet."
        )

    if has_conflict:
        warning = (
            "Human Verification Required — DO NOT assume compatibility. Critical specification(s) "
            "conflict with your search query. Confirm fitment, ratings, and tolerances with an engineer."
        )
    elif missing_specs:
        warning = (
            "Human Verification Required — Some critical specifications are missing or unverified. "
            "Do not install based on similar part names alone; verify exact specs with the supplier."
        )
    else:
        warning = (
            "Human Verification Required — This is a different part number. Even though listed specs "
            "align, confirm tolerances, clearance, and mounting fitment before installation."
        )

    return MatchResult(
        classification="potential",
        score=score,
        explanation=" ".join(explanation_parts),
        human_verification_required=True,
        verification_warning=warning,
        matched_specs=matched_specs,
        conflicting_specs=conflicting_specs,
        missing_specs=missing_specs,
    )
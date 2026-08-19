import zipfile
from dataclasses import dataclass, field
from io import BytesIO
from xml.etree import ElementTree as ET

from app.models.assessment import Pathway, QuestionType
from app.services import assessment_service
from supabase import Client

# Layout (see ADR-014): a single Word table, header row = "Question" + one column
# per pathway (SMET, Music and Movement, Academia, Creative Art), each data row is
# one LIKERT question. Multiple-choice questions aren't supported via bulk import.
#
# .docx is parsed as plain OOXML (zip of XML) via the stdlib rather than a
# third-party library — this repo's build environment blocks the compiled lxml
# DLL that python-docx depends on, and Vercel's serverless builder has already
# bitten us once on a dependency that only some environments could import (#57's
# root cause via PR #63).
_W_NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

_PATHWAY_LABELS: dict[str, Pathway] = {
    "smet": Pathway.SMET,
    "music and movement": Pathway.MUSIC_AND_MOVEMENT,
    "academia": Pathway.ACADEMIA,
    "creative art": Pathway.CREATIVE_ART,
}


def _normalize_header(text: str) -> str:
    return " ".join(text.strip().lower().replace("_", " ").split())


def _extract_table_rows(file_bytes: bytes) -> list[list[str]] | None:
    try:
        with zipfile.ZipFile(BytesIO(file_bytes)) as archive:
            document_xml = archive.read("word/document.xml")
    except (zipfile.BadZipFile, KeyError) as exc:
        raise ValueError("Could not read the uploaded file as a .docx document.") from exc

    try:
        root = ET.fromstring(document_xml)
    except ET.ParseError as exc:
        raise ValueError("Could not read the uploaded file as a .docx document.") from exc

    table = root.find(f".//{_W_NS}tbl")
    if table is None:
        return None

    rows = []
    for tr in table.findall(f"{_W_NS}tr"):
        cells = []
        for tc in tr.findall(f"{_W_NS}tc"):
            text = "".join(node.text or "" for node in tc.iter(f"{_W_NS}t"))
            cells.append(text.strip())
        rows.append(cells)
    return rows


@dataclass
class RowError:
    row: int
    message: str


@dataclass
class ImportResult:
    created: int = 0
    errors: list[RowError] = field(default_factory=list)


def import_questions_from_docx(client: Client, file_bytes: bytes) -> ImportResult:
    table_rows = _extract_table_rows(file_bytes)
    if table_rows is None:
        raise ValueError("No table found in the document. Questions must be in a Word table.")
    if len(table_rows) < 2:
        raise ValueError("The table has no data rows.")

    header_cells = [_normalize_header(cell) for cell in table_rows[0]]
    if "question" not in header_cells:
        raise ValueError("The table's header row must include a 'Question' column.")
    question_col = header_cells.index("question")

    pathway_columns: dict[int, Pathway] = {
        idx: _PATHWAY_LABELS[header]
        for idx, header in enumerate(header_cells)
        if header in _PATHWAY_LABELS
    }
    if not pathway_columns:
        raise ValueError(
            "The table's header row must include at least one pathway weight column "
            "(SMET, Music and Movement, Academia, Creative Art)."
        )

    result = ImportResult()
    for row_index, cells in enumerate(table_rows[1:], start=2):  # 1-based; row 1 is the header
        text = cells[question_col].strip() if question_col < len(cells) else ""
        if not text:
            result.errors.append(RowError(row_index, "Question text is required."))
            continue

        weights: dict[Pathway, float] = {}
        row_valid = True
        for col_index, pathway in pathway_columns.items():
            raw = cells[col_index].strip() if col_index < len(cells) else ""
            if not raw:
                result.errors.append(RowError(row_index, f"Missing weight for {pathway.value}."))
                row_valid = False
                continue
            try:
                weights[pathway] = float(raw)
            except ValueError:
                result.errors.append(
                    RowError(row_index, f"'{raw}' is not a valid number for {pathway.value}.")
                )
                row_valid = False

        if not row_valid:
            continue

        assessment_service.create_question(client, text, QuestionType.LIKERT, weights, None)
        result.created += 1

    return result

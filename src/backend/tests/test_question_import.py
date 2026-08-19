import zipfile
from io import BytesIO
from xml.sax.saxutils import escape

_CONTENT_TYPES = (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    '<Default Extension="xml" ContentType="application/xml"/>'
    '<Override PartName="/word/document.xml" '
    'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
    "</Types>"
)

_ROOT_RELS = (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    '<Relationship Id="rId1" '
    'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
    'Target="word/document.xml"/>'
    "</Relationships>"
)

_W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'


def _cell_xml(text: str) -> str:
    return f'<w:tc><w:p><w:r><w:t xml:space="preserve">{escape(text)}</w:t></w:r></w:p></w:tc>'


def _row_xml(values: list[str]) -> str:
    return "<w:tr>" + "".join(_cell_xml(value) for value in values) + "</w:tr>"


def _build_docx(header: list[str], rows: list[list[str]]) -> bytes:
    table_rows = "".join(_row_xml(row) for row in [header, *rows])
    document_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        f"<w:document {_W_NS}><w:body><w:tbl>{table_rows}</w:tbl></w:body></w:document>"
    )

    buffer = BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        archive.writestr("[Content_Types].xml", _CONTENT_TYPES)
        archive.writestr("_rels/.rels", _ROOT_RELS)
        archive.writestr("word/document.xml", document_xml)
    return buffer.getvalue()


def _upload(client, admin, file_bytes: bytes):
    return client.post(
        "/api/v1/admin/questions/import",
        headers=admin.headers,
        files={
            "file": (
                "questions.docx",
                file_bytes,
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )


_HEADER = ["Question", "SMET", "Music and Movement", "Academia", "Creative Art"]


def test_admin_imports_valid_questions_from_docx(client, db, admin):
    file_bytes = _build_docx(
        _HEADER,
        [
            ["I like solving puzzles", "1.0", "0", "0.5", "0"],
            ["I enjoy performing on stage", "0", "1.0", "0", "0.5"],
        ],
    )

    response = _upload(client, admin, file_bytes)

    assert response.status_code == 201
    body = response.json()
    assert body["created"] == 2
    assert body["errors"] == []
    assert len(db.rows("questions")) == 2


def test_import_reports_row_errors_without_dropping_valid_rows(client, db, admin):
    file_bytes = _build_docx(
        _HEADER,
        [
            ["Valid question", "1.0", "0", "0", "0"],
            ["", "1.0", "0", "0", "0"],  # missing question text
            ["Bad weight", "not-a-number", "0", "0", "0"],  # invalid weight
            ["Missing weight", "1.0", "", "0", "0"],  # missing weight
        ],
    )

    response = _upload(client, admin, file_bytes)

    assert response.status_code == 201
    body = response.json()
    assert body["created"] == 1
    assert len(db.rows("questions")) == 1
    assert [e["row"] for e in body["errors"]] == [3, 4, 5]
    assert "Question text is required" in body["errors"][0]["message"]
    assert "not-a-number" in body["errors"][1]["message"]
    assert "Missing weight" in body["errors"][2]["message"]


def test_import_docx_with_no_data_rows_returns_400(client, admin):
    file_bytes = _build_docx(_HEADER, [])

    response = _upload(client, admin, file_bytes)

    assert response.status_code == 400
    assert "no data rows" in response.json()["detail"]


def test_import_docx_missing_question_column_returns_400(client, admin):
    file_bytes = _build_docx(
        ["SMET", "Music and Movement", "Academia", "Creative Art"], [["1.0", "0", "0", "0"]]
    )

    response = _upload(client, admin, file_bytes)

    assert response.status_code == 400
    assert "Question" in response.json()["detail"]


def test_import_docx_without_pathway_columns_returns_400(client, admin):
    file_bytes = _build_docx(["Question"], [["I like solving puzzles"]])

    response = _upload(client, admin, file_bytes)

    assert response.status_code == 400
    assert "pathway weight column" in response.json()["detail"]


def test_import_non_docx_file_returns_400(client, admin):
    response = _upload(client, admin, b"not a real docx file")

    assert response.status_code == 400


def test_non_admin_cannot_import_questions(client, mentor):
    file_bytes = _build_docx(_HEADER, [["I like solving puzzles", "1.0", "0", "0", "0"]])

    response = _upload(client, mentor, file_bytes)

    assert response.status_code == 403

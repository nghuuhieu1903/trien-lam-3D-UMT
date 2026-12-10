# -*- coding: utf-8 -*-
"""
Sinh tai lieu Word (.docx) theo chuan huong dan su dung - Truong Dai hoc UMT.
Dung: python scripts/build_umt_doc.py content.json output.docx
"""
import json
import os
import sys
from docx import Document
from docx.enum.table import WD_ALIGN_VERTICAL
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Emu, Pt, RGBColor

FONT = "Times New Roman"
COLORS = {
    "xanh": "0070C0", "blue": "0070C0",
    "cam": "E36C0A", "orange": "E36C0A",
    "luc": "00B050", "green": "00B050",
    "do": "FF0000", "red": "FF0000",
    "tim": "7030A0", "purple": "7030A0",
}
ROMAN = [
    "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X",
    "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX",
]
TW = 635  # 1 twip = 635 EMU


def logo_path():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    return os.path.normpath(os.path.join(script_dir, "..", "assets", "umt_logo.png"))


def set_run(r, size=12, bold=False, italic=False, color=None, underline=False):
    r.font.size = Pt(size)
    r.bold = bold
    r.italic = italic
    r.underline = underline
    if color:
        hex_code = COLORS.get(color, color).lstrip("#").upper()
        r.font.color.rgb = RGBColor.from_string(hex_code)
    rpr = r._element.get_or_add_rPr()
    rf = rpr.find(qn("w:rFonts"))
    if rf is None:
        rf = OxmlElement("w:rFonts")
        rpr.insert(0, rf)
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rf.set(qn(attr), FONT)
    return r


def add_content(p, block, size=12, bold=False, italic=False, prefix=None):
    """prefix: (text, bold) dat truoc; block co the co 'text' hoac 'runs'."""
    if prefix is not None:
        set_run(p.add_run(prefix[0]), size, prefix[1], italic)
    runs = block.get("runs")
    if runs:
        for r in runs:
            set_run(
                p.add_run(r.get("t", "")),
                size,
                r.get("b", bold),
                r.get("i", italic),
                r.get("color"),
                r.get("u", False),
            )
    else:
        set_run(p.add_run(block.get("text", "")), size, bold, italic)


def new_para(doc, align=None, left=0.0, hang=0.0, space_before=0, space_after=0, line=1.0):
    p = doc.add_paragraph()
    if align is not None:
        p.alignment = align
    pf = p.paragraph_format
    pf.left_indent = Cm(left)
    if hang:
        pf.first_line_indent = Cm(-hang)
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line
    return p


def cell_text(cell, text, size=11, bold=False, align=WD_ALIGN_PARAGRAPH.CENTER, valign=WD_ALIGN_VERTICAL.CENTER):
    cell.vertical_alignment = valign
    p = cell.paragraphs[0]
    p.alignment = align
    p.paragraph_format.space_after = Pt(1)
    p.paragraph_format.space_before = Pt(1)
    if text:
        set_run(p.add_run(text), size, bold)
    return p


def set_col_widths(table, widths_cm):
    table.autofit = False
    for row in table.rows:
        for i, w in enumerate(widths_cm):
            if i < len(row.cells):
                row.cells[i].width = Cm(w)


def fixed_layout(table):
    el = OxmlElement("w:tblLayout")
    el.set(qn("w:type"), "fixed")
    table._tbl.tblPr.append(el)


def borders_all(table):
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement("w:" + edge)
        e.set(qn("w:val"), "single")
        e.set(qn("w:sz"), "4")
        e.set(qn("w:space"), "0")
        e.set(qn("w:color"), "000000")
        borders.append(e)
    table._tbl.tblPr.append(borders)


def add_field(p, instr):
    r = p.add_run()
    set_run(r, 12)
    f1 = OxmlElement("w:fldChar")
    f1.set(qn("w:fldCharType"), "begin")
    it = OxmlElement("w:instrText")
    it.set(qn("xml:space"), "preserve")
    it.text = instr
    f2 = OxmlElement("w:fldChar")
    f2.set(qn("w:fldCharType"), "end")
    r._r.append(f1)
    r._r.append(it)
    r._r.append(f2)


def setup_section(sec):
    sec.page_width = Emu(11909 * TW)   # A4
    sec.page_height = Emu(16834 * TW)
    sec.top_margin = Emu(1008 * TW)
    sec.bottom_margin = Emu(1008 * TW)
    sec.left_margin = Emu(1728 * TW)
    sec.right_margin = Emu(835 * TW)
    sec.header_distance = Emu(720 * TW)
    sec.footer_distance = Emu(346 * TW)


def build_header(sec, meta):
    hdr = sec.header
    hdr.is_linked_to_previous = False
    for p in list(hdr.paragraphs):
        p._element.getparent().remove(p._element)
    t = hdr.add_table(rows=5, cols=3, width=Cm(17.3))
    t.style = "Table Grid"
    borders_all(t)
    fixed_layout(t)
    set_col_widths(t, [4.70, 6.70, 5.90])

    c = t.cell(0, 0).merge(t.cell(2, 0))
    c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    p = c.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    lp = logo_path()
    if os.path.exists(lp):
        p.add_run().add_picture(lp, width=Cm(2.75))
    t.cell(3, 0).merge(t.cell(4, 0))

    c = t.cell(0, 1).merge(t.cell(2, 1))
    cell_text(c, meta.get("ten_truong", "TRƯỜNG ĐẠI HỌC QUẢN LÝ & CÔNG NGHỆ TP.HCM"), 12, True)
    c = t.cell(3, 1).merge(t.cell(4, 1))
    cell_text(c, meta.get("ten_tai_lieu_header", "TÀI LIỆU HƯỚNG DẪN SỬ DỤNG"), 12, True)

    fields = [
        ("Mã tài liệu: ", meta.get("ma_tai_lieu", "")),
        ("Phiên bản số: ", meta.get("phien_ban", "")),
        ("Biên soạn: ", meta.get("bien_soan", "")),
        ("Phê duyệt: ", meta.get("phe_duyet", "")),
        ("Ngày duyệt: ", meta.get("ngay_duyet", "")),
    ]
    for i, (k, v) in enumerate(fields):
        cell = t.cell(i, 2)
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_after = Pt(1)
        p.paragraph_format.space_before = Pt(1)
        set_run(p.add_run(k), 11, False)
        if v:
            set_run(p.add_run(str(v)), 11, False)


def build_footer(sec):
    ft = sec.footer
    ft.is_linked_to_previous = False
    for p in list(ft.paragraphs):
        p._element.getparent().remove(p._element)
    p = ft.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    set_run(p.add_run("Trang "), 12)
    add_field(p, " PAGE ")


def build_cover(doc, meta):
    for _ in range(3):
        new_para(doc, space_after=0)
    p = new_para(doc, WD_ALIGN_PARAGRAPH.CENTER, space_after=24)
    set_run(p.add_run(meta.get("ten_truong", "TRƯỜNG ĐẠI HỌC QUẢN LÝ & CÔNG NGHỆ TP.HCM")), 16, True)
    p = new_para(doc, WD_ALIGN_PARAGRAPH.CENTER, space_after=30)
    set_run(p.add_run(meta.get("ten_tai_lieu", "").upper()), 13, True)

    kys = meta.get("ky_duyet", [])
    t = doc.add_table(rows=4, cols=4)
    t.style = "Table Grid"
    borders_all(t)
    set_col_widths(t, [3.0, 4.5, 4.5, 4.5])
    for i, h in enumerate(["Chữ ký", "Người biên soạn", "Người kiểm tra", "Phê duyệt"]):
        cell_text(t.cell(0, i), h, 12, True)
    for r, lab in enumerate(["Chữ ký", "Họ tên", "Chức danh"], start=1):
        cell_text(t.cell(r, 0), lab, 12, True)
    for i in range(1, 4):
        k = kys[i - 1] if len(kys) >= i else {}
        t.cell(1, i).height = Cm(2)
        cell_text(t.cell(2, i), k.get("ho_ten", ""), 12)
        cell_text(t.cell(3, i), k.get("chuc_danh", ""), 12)

    new_para(doc, space_after=12)
    p = new_para(doc, WD_ALIGN_PARAGRAPH.CENTER, space_after=10)
    set_run(p.add_run("PHẦN THEO DÕI SỬA ĐỔI TÀI LIỆU"), 13, True)

    rows = meta.get("sua_doi", [])
    t2 = doc.add_table(rows=1 + max(4, len(rows)), cols=4)
    t2.style = "Table Grid"
    borders_all(t2)
    set_col_widths(t2, [3.5, 3.5, 3.5, 6.0])
    for i, h in enumerate(["Lần ban hành", "Ngày sửa", "Mục sửa", "Nội dung sửa lại"]):
        cell_text(t2.cell(0, i), h, 12, True)
    for r, row in enumerate(rows, start=1):
        for i, key in enumerate(["lan_ban_hanh", "ngay_sua", "muc_sua", "noi_dung"]):
            cell_text(
                t2.cell(r, i),
                str(row.get(key, "")),
                12,
                align=WD_ALIGN_PARAGRAPH.LEFT if i == 3 else WD_ALIGN_PARAGRAPH.CENTER,
            )

    new_para(doc, space_after=10)
    p = new_para(doc, WD_ALIGN_PARAGRAPH.JUSTIFY)
    set_run(
        p.add_run(
            "Tài liệu này chỉ được sử dụng nội bộ Trường. Mọi sự trích dẫn, chuyển giao "
            "ra bên ngoài đều phải được sự cho phép của Người Phê duyệt."
        ),
        12,
        italic=True,
    )
    doc.paragraphs[-1].runs[-1].add_break(WD_BREAK.PAGE)


def render(doc, blocks, base_dir="."):
    c = {"h": 0, "n": 0, "b": 0, "img": 0}
    for blk in blocks:
        typ = blk.get("type", "text")

        if typ == "heading":
            c["h"] += 1
            c["n"] = 0
            p = new_para(doc, left=0.6, hang=0.6, space_before=6, space_after=0)
            add_content(p, blk, 12, bold=True, prefix=("%s. " % ROMAN[min(c["h"], len(ROMAN)) - 1], True))

        elif typ == "step":
            c["b"] += 1
            c["n"] = 0
            so = blk.get("so", c["b"])
            p = new_para(doc, space_before=6, space_after=0)
            add_content(p, blk, 12, bold=True, prefix=("B%s: " % so, True))

        elif typ == "num":
            c["n"] += 1
            p = new_para(doc, left=1.25, hang=0.65, space_after=0)
            add_content(p, blk, 12, prefix=("%d. " % c["n"], False))

        elif typ == "dash":
            p = new_para(doc, left=1.9, hang=0.5, space_after=0)
            add_content(p, blk, 12, prefix=("- ", False))

        elif typ == "text":
            p = new_para(doc, space_after=0)
            add_content(p, blk, 12)

        elif typ == "note":
            p = new_para(doc, WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=6, space_after=6)
            add_content(p, blk, 12, italic=True, prefix=("Lưu ý: ", True))

        elif typ == "image":
            img_path = blk["path"]
            if not os.path.isabs(img_path):
                img_path = os.path.join(base_dir, img_path)
            if os.path.exists(img_path):
                c["img"] += 1
                p = new_para(doc, WD_ALIGN_PARAGRAPH.CENTER, space_before=6, space_after=2)
                p.add_run().add_picture(img_path, width=Cm(blk.get("width_cm", 15.6)))
                cap = blk.get("caption", "HÌNH %d" % c["img"])
                if cap:
                    p = new_para(doc, WD_ALIGN_PARAGRAPH.CENTER, space_after=6)
                    set_run(p.add_run(cap), 12, True)

        elif typ == "table":
            hdrs = blk["headers"]
            data = blk["rows"]
            t = doc.add_table(rows=1 + len(data), cols=len(hdrs))
            t.style = "Table Grid"
            borders_all(t)
            for i, h in enumerate(hdrs):
                cell_text(t.cell(0, i), str(h), 12, True)
            for r, row in enumerate(data, start=1):
                for i, v in enumerate(row):
                    cell_text(t.cell(r, i), str(v), 12, align=WD_ALIGN_PARAGRAPH.LEFT)
            new_para(doc, space_after=6)

        elif typ == "blank":
            new_para(doc, space_after=0)

        elif typ == "pagebreak":
            doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def build(spec, out_path, base_dir="."):
    meta = spec["meta"]
    doc = Document()
    st = doc.styles["Normal"]
    st.font.name = FONT
    st.font.size = Pt(12)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)

    sec = doc.sections[0]
    setup_section(sec)
    build_header(sec, meta)
    build_footer(sec)

    if meta.get("co_trang_bia"):
        build_cover(doc, meta)

    new_para(doc, space_after=0)
    for line in meta.get("tieu_de", []):
        p = new_para(doc, WD_ALIGN_PARAGRAPH.CENTER, space_after=0)
        set_run(p.add_run(line), 16, True)
    new_para(doc, space_after=0)

    render(doc, spec.get("blocks", []), base_dir)

    out_dir = os.path.dirname(os.path.abspath(out_path))
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    doc.save(out_path)
    print("Da tao:", out_path)


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.stderr.write("Cach dung: python build_umt_doc.py <content.json> <output.docx>\n")
        sys.exit(1)
    spec_file = os.path.abspath(sys.argv[1])
    with open(spec_file, encoding="utf-8-sig") as f:
        loaded_spec = json.load(f)
    build(loaded_spec, sys.argv[2], os.path.dirname(spec_file))

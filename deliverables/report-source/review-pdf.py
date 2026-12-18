from pathlib import Path
import pymupdf
from PIL import Image, ImageDraw

base = Path(".run/final-report")
pdf, = Path("deliverables").glob("*.pdf")
doc = pymupdf.open(pdf)
assert len(doc) == 44, len(doc)
assert all(abs(page.rect.width - 595.28) < 1 and abs(page.rect.height - 841.89) < 1 for page in doc)
for page in (doc[0], doc[1]):
    for item in ("Muhammad Haseeb Akhtar", "SP25-BSE-024", "Maaz Ullah Khan", "SP25-BSE-025"):
        assert item in page.get_text(), (page.number, item)
assert 'Muhammad Haseeb Akhtar (SP25-BSE-024)' in doc.metadata['author']
assert 'Maaz Ullah Khan (SP25-BSE-025)' in doc.metadata['author']
assert len(doc[3].get_links()) >= 18, doc[3].get_links()
assert len(doc.get_toc()) >= 19
print(len(doc), 'A4 pages', len(doc[3].get_links()), 'contents links', len(doc.get_toc()), 'bookmarks')
print(doc.metadata['author'])
rendered = base / "pdf-pages"
rendered.mkdir(exist_ok=True)
for index, page in enumerate(doc, 1):
    text = page.get_text()
    assert len(text) > 315, (index, len(text))
    assert "�" not in text
    pix = page.get_pixmap(matrix=pymupdf.Matrix(1.2,1.2), alpha=False)
    pix.save(rendered / f"{index:02}.png")

def sheet(paths, file, w, h, columns=3):
    rows = (len(paths)+columns-1)//columns
    board = Image.new("RGB", (w*columns,(h+24)*rows), "#c3cbda")
    pen = ImageDraw.Draw(board)
    for index, path in enumerate(paths):
        thumb = Image.open(path).convert("RGB")
        thumb.thumbnail((w-9,h-4))
        x=(index%columns)*w+(w-thumb.width)//2
        y=(index//columns)*(h+24)
        pen.text((x+2,y+4), path.stem, fill="#102338")
        board.paste(thumb,(x,y+21))
    board.save(file)
pages = sorted(rendered.glob("*.png"))
for first in range(0, len(pages), 9):
    sheet(pages[first:first+9], base / f"pdf-review-{first+1:02}.jpg", 315, 443)
for width in ('1280','1440','1920'):
    sheet(sorted(Path("artifacts/final-report/layout").glob(f"{width}-*.jpg")),
          base / f"layout-review-{width}.jpg", 360, 222)

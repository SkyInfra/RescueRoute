# Editable report and reproducible PDF

The academic narrative is in [content.py](content.py). [report.css](report.css) defines the A4 print theme. [report.html](report.html) is the generated editable HTML preview with selectable text. Student information, metadata, section numbering and the PDF name are set in [build.py](build.py).

## Build from the repository root

Install the application's frontend packages and Google Chrome first. Create a separate PDF virtual environment.

```sh
python3 -m venv .run/final-report/pdf-env
.run/final-report/pdf-env/bin/pip install -r deliverables/report-source/requirements.txt
.run/final-report/pdf-env/bin/python deliverables/report-source/build.py
```

The builder uses Playwright to print the local HTML, adds metadata and bookmarks, and checks the actual A4 page count against the authored pages. Figures and captured measurements come from the committed final-report evidence. Rebuilding the report requires the local captures and installed fonts, and works without external requests after dependencies are present.

For evidence updates, run the Chrome verification with `RESCUEROUTE_FINAL_EVIDENCE=1`. The evidence collector reads named local QA runs and preserves their output under `artifacts/final-report`. It is optional for rebuilding with the existing committed data.

[Final PDF](../SP25-BSE-024_SP25-BSE-025_RescueRoute_AI_Final_Project_Report.pdf) · [Evidence manifest](../../artifacts/final-report/evidence-manifest.md)

The [review script](review-pdf.py) checks A4 geometry, authorship, selectable page text, bookmarks and contents links. It renders every page and contact sheets into `.run/final-report/` for visual review.

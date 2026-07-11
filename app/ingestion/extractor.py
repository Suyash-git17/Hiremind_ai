from pathlib import Path

import fitz


class PDFTextExtractor:
    """
    Extract text from digital PDF documents.
    """

    def extract(self, pdf_path: Path) -> str:

        document = fitz.open(pdf_path)

        pages = []

        for page in document:
            pages.append(page.get_text())

        document.close()

        return "\n".join(pages)
from pathlib import Path

from app.ingestion.extractor import PDFTextExtractor
from app.ingestion.cleaner import TextCleaner


TEXT_DIR = Path("data/extracted_text")
TEXT_DIR.mkdir(parents=True, exist_ok=True)


class IngestionService:

    def __init__(self):

        self.extractor = PDFTextExtractor()

        self.cleaner = TextCleaner()

    def process(
        self,
        resume_id: str,
        pdf_path: Path,
    ):

        text = self.extractor.extract(pdf_path)

        cleaned_text = self.cleaner.clean(text)

        output_file = TEXT_DIR / f"{resume_id}.txt"

        output_file.write_text(
            cleaned_text,
            encoding="utf-8",
        )


ingestion_service = IngestionService()
from pathlib import Path

from app.chunking.text_chunker import text_chunker
from app.ingestion.cleaner import TextCleaner
from app.ingestion.extractor import PDFTextExtractor
from app.parsers.resume_parser import resume_parser


TEXT_DIR = Path("data/extracted_text")
TEXT_DIR.mkdir(parents=True, exist_ok=True)


class IngestionService:
    """
    Complete document ingestion pipeline.

    PDF
        ↓
    Text Extraction
        ↓
    Text Cleaning
        ↓
    Save TXT
        ↓
    Resume Parsing
        ↓
    Text Chunking
    """

    def __init__(self):

        self.extractor = PDFTextExtractor()
        self.cleaner = TextCleaner()

    def process(
        self,
        resume_id: str,
        pdf_path: Path,
    ):

        # Extract text
        text = self.extractor.extract(pdf_path)

        # Clean text
        cleaned_text = self.cleaner.clean(text)

        # Save extracted text
        output_file = TEXT_DIR / f"{resume_id}.txt"

        output_file.write_text(
            cleaned_text,
            encoding="utf-8",
        )

        # Parse resume
        resume_parser.parse(
            resume_id=resume_id,
            text=cleaned_text,
        )

        # Chunk text
        text_chunker.chunk_text(
            resume_id=resume_id,
            text=cleaned_text,
        )


ingestion_service = IngestionService()
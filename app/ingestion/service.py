from pathlib import Path

from app.chunking.text_chunker import text_chunker
from app.ingestion.cleaner import TextCleaner
from app.ingestion.extractor import PDFTextExtractor
from app.metadata.metadata_generator import metadata_generator
from app.parsers.resume_parser import resume_parser


TEXT_DIR = Path("data/extracted_text")
TEXT_DIR.mkdir(parents=True, exist_ok=True)


class IngestionService:
    """
    Complete ingestion pipeline.

    PDF
      ↓
    Extract Text
      ↓
    Clean Text
      ↓
    Save TXT
      ↓
    Parse Resume
      ↓
    Chunk Text
      ↓
    Generate Metadata
    """

    def __init__(self):
        self.extractor = PDFTextExtractor()
        self.cleaner = TextCleaner()

    def process(
        self,
        resume_id: str,
        pdf_path: Path,
    ):

        # Extract
        text = self.extractor.extract(pdf_path)

        # Clean
        cleaned_text = self.cleaner.clean(text)

        # Save TXT
        output_file = TEXT_DIR / f"{resume_id}.txt"

        output_file.write_text(
            cleaned_text,
            encoding="utf-8",
        )

        # Parse Resume
        parsed_data = resume_parser.parse(
            resume_id=resume_id,
            text=cleaned_text,
        )

        # Chunk Text
        chunks = text_chunker.chunk_text(
            resume_id=resume_id,
            text=cleaned_text,
        )

        # Generate Metadata
        metadata_generator.generate(
            resume_id=resume_id,
            chunks=chunks,
            parsed_data=parsed_data,
        )


ingestion_service = IngestionService()
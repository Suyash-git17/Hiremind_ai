from pathlib import Path

from app.chunking.text_chunker import text_chunker
from app.embeddings.embedding_service import embedding_service
from app.ingestion.cleaner import TextCleaner
from app.ingestion.extractor import PDFTextExtractor
from app.metadata.metadata_generator import metadata_generator
from app.parsers.resume_parser import resume_parser
from app.vectorstore.qdrant_service import qdrant_service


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

        # Extract
        text = self.extractor.extract(pdf_path)

        # Clean
        cleaned_text = self.cleaner.clean(text)

        # Save cleaned text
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

        # Chunk
        chunks = text_chunker.chunk_text(
            resume_id=resume_id,
            text=cleaned_text,
        )

        # Metadata
        metadata_generator.generate(
            resume_id=resume_id,
            chunks=chunks,
            parsed_data=parsed_data,
        )

        # Batch Embeddings
        embeddings = embedding_service.generate_embeddings(
            chunks
        )

        # Store in Qdrant
        qdrant_service.store_chunks(
            resume_id=resume_id,
            chunks=chunks,
            embeddings=embeddings,
            parsed_data=parsed_data,
        )

        print("Ingestion completed successfully.")


ingestion_service = IngestionService()
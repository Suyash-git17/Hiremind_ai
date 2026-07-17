from pathlib import Path

from app.chunking.text_chunker import text_chunker
from app.embeddings.embedding_service import embedding_service
from app.ingestion.cleaner import TextCleaner
from app.ingestion.extractor import PDFTextExtractor
from app.parsers.resume_parser import resume_parser
from app.vectorstore.supabase_service import supabase_service


class IngestionService:

    def __init__(self):

        self.extractor = PDFTextExtractor()
        self.cleaner = TextCleaner()

    def process(
        self,
        resume_id: str,
        pdf_path: Path,
        file_hash: str = "",
    ):

        # Extract text from PDF
        text = self.extractor.extract(pdf_path)

        # Clean text
        cleaned_text = self.cleaner.clean(text)

        # Parse Resume structured info via LLM (Groq)
        parsed_data = resume_parser.parse(
            resume_id=resume_id,
            text=cleaned_text,
        )

        # Chunk text for semantic search embedding
        chunks = text_chunker.chunk_text(
            resume_id=resume_id,
            text=cleaned_text,
        )

        # Generate Embeddings for chunks
        embeddings = embedding_service.generate_embeddings(
            chunks
        )

        # Save PDF, metadata tables, and vector embeddings in Supabase
        supabase_service.store_resume(
            resume_id=resume_id,
            file_hash=file_hash,
            original_name=pdf_path.name,
            pdf_path=pdf_path,
            parsed_data=parsed_data,
            chunks=chunks,
            embeddings=embeddings
        )

        print("Ingestion completed successfully.")


ingestion_service = IngestionService()
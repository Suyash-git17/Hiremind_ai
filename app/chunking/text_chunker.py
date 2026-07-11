from pathlib import Path

from langchain_text_splitters import RecursiveCharacterTextSplitter


CHUNK_DIR = Path("data/chunks")
CHUNK_DIR.mkdir(parents=True, exist_ok=True)


class TextChunker:

    def __init__(self):

        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=500,
            chunk_overlap=100,
            separators=[
                "\n\n",
                "\n",
                ". ",
                " ",
                ""
            ]
        )

    def chunk_text(
        self,
        resume_id: str,
        text: str,
    ):

        chunks = self.splitter.split_text(text)

        for index, chunk in enumerate(chunks):

            output_file = CHUNK_DIR / f"{resume_id}_{index}.txt"

            output_file.write_text(
                chunk,
                encoding="utf-8",
            )

        return chunks


text_chunker = TextChunker()
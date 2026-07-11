import json
from pathlib import Path


METADATA_DIR = Path("data/metadata")
METADATA_DIR.mkdir(parents=True, exist_ok=True)


class MetadataGenerator:

    def generate(
        self,
        resume_id: str,
        chunks: list[str],
        parsed_data: dict,
    ):

        metadata = []

        for index, chunk in enumerate(chunks):

            metadata.append(
                {
                    "resume_id": resume_id,
                    "chunk_id": index,
                    "candidate_name": parsed_data.get("name", ""),
                    "email": parsed_data.get("email", ""),
                    "chunk_text": chunk,
                }
            )

        output = METADATA_DIR / f"{resume_id}.json"

        output.write_text(
            json.dumps(
                metadata,
                indent=4,
                ensure_ascii=False,
            ),
            encoding="utf-8",
        )

        return metadata


metadata_generator = MetadataGenerator()
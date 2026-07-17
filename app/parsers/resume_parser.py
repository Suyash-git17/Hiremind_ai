import json
from pathlib import Path

from app.llm.parser import resume_llm_parser


class ResumeParser:

    def parse(
        self,
        resume_id: str,
        text: str,
    ):

        data = resume_llm_parser.parse(text)

        data["resume_id"] = resume_id

        output = Path("data/parsed")
        output.mkdir(parents=True, exist_ok=True)

        with open(
            output / f"{resume_id}.json",
            "w",
            encoding="utf-8",
        ) as f:

            json.dump(
                data,
                f,
                indent=4,
                ensure_ascii=False,
            )

        return data


resume_parser = ResumeParser()
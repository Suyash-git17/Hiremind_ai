import json
from pathlib import Path


PARSED_DIR = Path("data/parsed")


class ResumeReader:

    def get_all_resumes(self):

        resumes = []

        if not PARSED_DIR.exists():
            return resumes

        for file in PARSED_DIR.glob("*.json"):

            with open(
                file,
                "r",
                encoding="utf-8",
            ) as f:

                data = json.load(f)

                resumes.append(data)

        return resumes

    def get_resume(
        self,
        resume_id: str,
    ):

        file = PARSED_DIR / f"{resume_id}.json"

        if not file.exists():
            return None

        with open(
            file,
            "r",
            encoding="utf-8",
        ) as f:

            return json.load(f)


resume_reader = ResumeReader()
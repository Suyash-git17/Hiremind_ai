import json
import re
from pathlib import Path


EMAIL_PATTERN = r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"

PHONE_PATTERN = r"(?:\+91[- ]?)?[6-9]\d{9}"

LINKEDIN_PATTERN = r"https?://(?:www\.)?linkedin\.com/[^\s]+"

GITHUB_PATTERN = r"https?://(?:www\.)?github\.com/[^\s]+"


class ResumeParser:

    def parse(
        self,
        resume_id: str,
        text: str,
    ):

        email = re.findall(EMAIL_PATTERN, text)

        phone = re.findall(PHONE_PATTERN, text)

        linkedin = re.findall(LINKEDIN_PATTERN, text)

        github = re.findall(GITHUB_PATTERN, text)

        lines = [
            line.strip()
            for line in text.splitlines()
            if line.strip()
        ]

        name = lines[0] if lines else ""

        data = {
            "resume_id": resume_id,
            "name": name,
            "email": email[0] if email else "",
            "phone": phone[0] if phone else "",
            "linkedin": linkedin[0] if linkedin else "",
            "github": github[0] if github else "",
        }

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
            )

        return data


resume_parser = ResumeParser()
import json
import re

from app.llm.client import gemini_client
from app.llm.prompts import RESUME_PARSER_PROMPT


class ResumeLLMParser:

    def _extract_json(self, response: str) -> dict:
        """
        Extract valid JSON from Gemini response.
        """

        response = response.strip()

        # Remove markdown fences
        response = re.sub(r"^```json", "", response, flags=re.IGNORECASE)
        response = re.sub(r"^```", "", response)
        response = re.sub(r"```$", "", response)

        response = response.strip()

        # Find first JSON object
        match = re.search(r"\{.*\}", response, re.DOTALL)

        if not match:
            raise ValueError(
                f"Gemini did not return valid JSON.\n\nResponse:\n{response}"
            )

        json_text = match.group()

        return json.loads(json_text)

    def parse(self, resume_text: str) -> dict:

        prompt = f"""
{RESUME_PARSER_PROMPT}

Resume:

{resume_text}
"""

        response = gemini_client.generate(prompt)

        return self._extract_json(response)


resume_llm_parser = ResumeLLMParser()
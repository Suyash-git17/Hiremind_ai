import os

from dotenv import load_dotenv
from groq import Groq

load_dotenv()


class GroqClient:
    def __init__(self):
        api_key = os.getenv("GROQ_API_KEY")

        if not api_key:
            raise ValueError(
                "GROQ_API_KEY not found in environment variables."
            )

        self.client = Groq(api_key=api_key)

        self.model = "llama-3.3-70b-versatile"

    def generate(self, prompt: str) -> str:

        print(f"Calling Groq ({self.model})...")

        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "user", "content": prompt}
            ],
            temperature=0.1,
        )

        print("Groq Response Received.")

        return response.choices[0].message.content


gemini_client = GroqClient()   # keep old alias so parser.py import still works
import re


class TextCleaner:
    """
    Performs basic cleaning on extracted text.
    """

    def clean(self, text: str) -> str:

        text = re.sub(r"\n{2,}", "\n", text)

        text = re.sub(r"[ \t]+", " ", text)

        return text.strip()
import requests

try:
    url = "http://127.0.0.1:8000/api/v1/resumes/upload"
    files = {"file": ("RAJ(Resume).pdf", open("d:\\Hiremind-AI\\Resume_Data\\RAJ(Resume).pdf", "rb"), "application/pdf")}
    r = requests.post(url, files=files)
    print("STATUS:", r.status_code)
    print("RESPONSE:", r.json())
except Exception as e:
    print("Upload error:", e)

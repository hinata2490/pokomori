"""Gemini画像生成：python gen.py out.png "prompt" [ref1.png ref2.png ...]"""
import base64, json, os, sys, urllib.request

MODEL = os.environ.get("GEN_MODEL", "gemini-3.1-flash-image")
out, prompt, refs = sys.argv[1], sys.argv[2], sys.argv[3:]
parts = []
for r in refs:
    with open(r, "rb") as f:
        parts.append({"inlineData": {"mimeType": "image/png", "data": base64.b64encode(f.read()).decode()}})
parts.append({"text": prompt})
body = {"contents": [{"parts": parts}], "generationConfig": {"responseModalities": ["IMAGE", "TEXT"]}}
req = urllib.request.Request(
    f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent",
    data=json.dumps(body).encode(),
    headers={"Content-Type": "application/json", "x-goog-api-key": os.environ["GEMINI_API_KEY"]},
)
with urllib.request.urlopen(req, timeout=180) as r:
    data = json.load(r)
for c in data.get("candidates", []):
    for p in c.get("content", {}).get("parts", []):
        if "inlineData" in p:
            with open(out, "wb") as f:
                f.write(base64.b64decode(p["inlineData"]["data"]))
            print("saved", out)
            sys.exit(0)
        if "text" in p:
            print("text:", p["text"][:300])
print("NO IMAGE", json.dumps(data)[:600])
sys.exit(1)

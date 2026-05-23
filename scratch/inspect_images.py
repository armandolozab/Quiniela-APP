import os
from PIL import Image

brain_dir = r"C:\Users\Armando Lap\.gemini\antigravity\brain\a6cdc0fa-e254-475d-a90d-944a20a67c4f"

print("Scanning folder...")
for root, dirs, files in os.walk(brain_dir):
    for f in files:
        if f.lower().endswith('.png'):
            fp = os.path.join(root, f)
            try:
                with Image.open(fp) as img:
                    print(f"{fp}: {img.size} {img.mode} {os.path.getsize(fp)} bytes")
            except Exception as e:
                print(f"Error loading {fp}: {e}")

admin_path = r"c:\Users\Armando Lap\Documents\Antigravity\Quiniela APP\src\components\AdminPanel.jsx"

with open(admin_path, "r", encoding="utf-8") as f:
    lines = f.readlines()

found = False
for idx, line in enumerate(lines):
    if "initialMatches = [" in line:
        print(f"Found on line {idx + 1}:")
        for i in range(max(0, idx - 5), min(len(lines), idx + 25)):
            print(f"{i + 1}: {lines[i]}", end="")
        found = True
        break

if not found:
    print("Could not find initialMatches = [")

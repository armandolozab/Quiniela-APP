import re
import json

# English team translation mapping
spanish_to_english = {
    "México": "Mexico",
    "Sudáfrica": "South Africa",
    "Corea del Sur": "South Korea",
    "Rep. Checa": "Czechia",
    "Canadá": "Canada",
    "Bosnia y Herzeg.": "Bosnia",
    "Estados Unidos": "United States",
    "Paraguay": "Paraguay",
    "Catar": "Qatar",
    "Suiza": "Switzerland",
    "Haití": "Haiti",
    "Escocia": "Scotland",
    "Brasil": "Brazil",
    "Marruecos": "Morocco",
    "Australia": "Australia",
    "Turquía": "Turkey",
    "Costa de Marfil": "Ivory Coast",
    "Ecuador": "Ecuador",
    "Alemania": "Germany",
    "Curazao": "Curacao",
    "Países Bajos": "Netherlands",
    "Japón": "Japan",
    "Suecia": "Sweden",
    "Túnez": "Tunisia",
    "Arabia Saudita": "Saudi Arabia",
    "Uruguay": "Uruguay",
    "España": "Spain",
    "Cabo Verde": "Cape Verde",
    "Irán": "Iran",
    "Nueva Zelanda": "New Zealand",
    "Bélgica": "Belgium",
    "Egipto": "Egypt",
    "Francia": "France",
    "Senegal": "Senegal",
    "Irak": "Iraq",
    "Noruega": "Norway",
    "Argentina": "Argentina",
    "Argelia": "Algeria",
    "Austria": "Austria",
    "Jordania": "Jordan",
    "Ghana": "Ghana",
    "Panamá": "Panama",
    "Inglaterra": "England",
    "Croacia": "Croatia",
    "Portugal": "Portugal",
    "Rep. del Congo": "Congo",
    "Uzbekistán": "Uzbekistan",
    "Colombia": "Colombia"
}

groups_map = {
    "Mexico": "Grupo A", "South Korea": "Grupo A", "Czechia": "Grupo A", "South Africa": "Grupo A",
    "Canada": "Grupo B", "Qatar": "Grupo B", "Switzerland": "Grupo B", "Bosnia": "Grupo B",
    "Brazil": "Grupo C", "Haiti": "Grupo C", "Scotland": "Grupo C", "Morocco": "Grupo C",
    "United States": "Grupo D", "Australia": "Grupo D", "Turkey": "Grupo D", "Paraguay": "Grupo D",
    "Germany": "Grupo E", "Ivory Coast": "Grupo E", "Ecuador": "Grupo E", "Curacao": "Grupo E",
    "Netherlands": "Grupo F", "Sweden": "Grupo F", "Japan": "Grupo F", "Tunisia": "Grupo F",
    "Spain": "Grupo G", "Saudi Arabia": "Grupo G", "Uruguay": "Grupo G", "Cape Verde": "Grupo G",
    "Belgium": "Grupo H", "Iran": "Grupo H", "New Zealand": "Grupo H", "Egypt": "Grupo H",
    "France": "Grupo I", "Iraq": "Grupo I", "Norway": "Grupo I", "Senegal": "Grupo I",
    "Argentina": "Grupo J", "Austria": "Grupo J", "Jordan": "Grupo J", "Algeria": "Grupo J",
    "Portugal": "Grupo K", "Uzbekistan": "Grupo K", "Colombia": "Grupo K", "Congo": "Grupo K",
    "England": "Grupo L", "Ghana": "Grupo L", "Panama": "Grupo L", "Croatia": "Grupo L"
}

# 1. Parse calendarData.js
calendar_path = r"c:\Users\Armando Lap\Documents\Antigravity\Quiniela APP\src\utils\calendarData.js"
with open(calendar_path, "r", encoding="utf-8") as f:
    calendar_content = f.read()

# Parse JSON-like match definitions
matches = []
# Match pattern: { id: X, round: "...", local: "...", visitor: "...", date: "...", time: "..." }
pattern = re.compile(r'\{\s*"id":\s*(\d+),\s*"round":\s*"([^"]+)",\s*"local":\s*"([^"]+)",\s*"visitor":\s*"([^"]+)",\s*"date":\s*"([^"]+)",\s*"time":\s*"([^"]+)"')

for match in pattern.finditer(calendar_content):
    matches.append({
        "id": int(match.group(1)),
        "round": match.group(2),
        "local": match.group(3),
        "visitor": match.group(4),
        "date": match.group(5),
        "time": match.group(6)
    })

print(f"Parsed {len(matches)} matches from calendarData.js.")

# Filter only group stage
group_matches = [m for m in matches if m["round"].startswith("Jornada")]
print(f"Filtered {len(group_matches)} group stage matches.")

# Generate the initialMatches JS array content
lines = []
for idx, m in enumerate(group_matches):
    eng_local = spanish_to_english.get(m["local"], m["local"])
    eng_visitor = spanish_to_english.get(m["visitor"], m["visitor"])
    group = groups_map.get(eng_local, "Grupo TBD")
    date_iso = f"{m['date']}T{m['time']}"
    
    comment = ""
    if idx == 0:
        comment = "      // JORNADA 1\n"
    elif idx == 24:
        comment = "\n      // JORNADA 2\n"
    elif idx == 48:
        comment = "\n      // JORNADA 3\n"
        
    lines.append(f"{comment}      M(\"{eng_local}\", \"{eng_visitor}\", \"{m['round']}\", \"{group}\", \"{date_iso}\"),")

seeder_content = "            const initialMatches = [\n" + "\n".join(lines) + "\n    ];"

# 2. Update AdminPanel.jsx
admin_path = r"c:\Users\Armando Lap\Documents\Antigravity\Quiniela APP\src\components\AdminPanel.jsx"
with open(admin_path, "r", encoding="utf-8") as f:
    admin_content = f.read()

# Replace the initialMatches array block
regex = re.compile(r'const\s+initialMatches\s*=\s*\[[\s\S]*?\];', re.DOTALL)
if not regex.search(admin_content):
    print("Error: Could not find initialMatches = [ ... ]; block in AdminPanel.jsx!")
    exit(1)

new_admin_content = regex.sub(seeder_content, admin_content)

with open(admin_path, "w", encoding="utf-8") as f:
    f.write(new_admin_content)

print("Successfully updated AdminPanel.jsx seeder!")

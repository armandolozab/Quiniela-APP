import re
import os

new_times = {
    1: "15:00", 2: "08:00", 3: "15:00", 4: "19:00", 5: "14:00",
    6: "21:00", 7: "16:00", 8: "21:00", 9: "18:00", 10: "22:00",
    11: "15:00", 12: "20:00", 13: "19:00", 14: "22:00", 15: "21:00",
    16: "15:00", 17: "15:00", 18: "18:00", 19: "20:00", 20: "21:00",
    21: "16:00", 22: "14:00", 23: "11:00", 24: "16:00", 25: "22:00",
    26: "14:00", 27: "17:00", 28: "20:00", 29: "18:00", 30: "16:00",
    31: "21:00", 32: "15:00", 33: "14:00", 34: "17:00", 35: "11:00",
    36: "20:00", 37: "17:00", 38: "22:00", 39: "14:00", 40: "20:00",
    41: "17:00", 42: "14:00", 43: "11:00", 44: "20:00", 45: "14:00",
    46: "17:00", 47: "11:00", 48: "20:00", 49: "19:00", 50: "19:00",
    51: "15:00", 52: "15:00", 53: "20:00", 54: "20:00", 55: "15:00",
    56: "15:00", 57: "18:00", 58: "18:00", 59: "20:00", 60: "20:00",
    61: "15:00", 62: "15:00", 63: "21:00", 64: "21:00", 65: "18:00",
    66: "18:00", 67: "17:00", 68: "17:00", 69: "22:00", 70: "22:00",
    71: "19:00", 72: "19:00", 73: "17:00", 74: "19:00", 75: "11:00",
    76: "22:00", 77: "17:00", 78: "19:00", 79: "22:00", 80: "11:00",
    81: "20:00", 82: "20:00", 83: "16:00", 84: "11:00", 85: "20:00",
    86: "16:00", 87: "20:00", 88: "11:00", 89: "17:00", 90: "11:00",
    91: "17:00", 92: "11:00", 93: "11:00", 94: "17:00", 95: "11:00",
    96: "17:00", 97: "15:00", 98: "19:00", 99: "15:00", 100: "19:00",
    101: "17:00", 102: "19:00", 103: "15:00", 104: "14:00"
}

calendar_path = r"c:\Users\Armando Lap\Documents\Antigravity\Quiniela APP\src\utils\calendarData.js"

with open(calendar_path, "r", encoding="utf-8") as f:
    content = f.read()

# We will parse matches using regex and replace their times
# Matches are in format:
# {
#   "id": 1,
#   "round": "...",
#   "local": "...",
#   "visitor": "...",
#   "date": "...",
#   "time": "...",
#   "city": "..."
# }

def replace_time(match_block):
    # match_block has:
    # "id": X,
    # ...
    # "time": "YY:YY"
    m_id_match = re.search(r'"id":\s*(\d+)', match_block)
    if m_id_match:
        m_id = int(m_id_match.group(1))
        if m_id in new_times:
            # Replace the "time": "..." line inside this block
            new_time = new_times[m_id]
            updated_block = re.sub(r'"time":\s*"[^"]*"', f'"time": "{new_time}"', match_block)
            return updated_block
    return match_block

# Find all blocks wrapped in curly braces { ... }
pattern = re.compile(r'\{[^{}]*\}', re.DOTALL)
new_content = pattern.sub(lambda m: replace_time(m.group(0)), content)

with open(calendar_path, "w", encoding="utf-8") as f:
    f.write(new_content)

print("Updated calendarData.js successfully!")

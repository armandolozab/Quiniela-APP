import sys
try:
    import PIL
    print("PIL is installed")
except ImportError:
    print("PIL NOT installed")

try:
    import pytesseract
    print("pytesseract is installed")
except ImportError:
    print("pytesseract NOT installed")

try:
    import easyocr
    print("easyocr is installed")
except ImportError:
    print("easyocr NOT installed")

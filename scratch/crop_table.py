import os
from PIL import Image

image_path = r"C:\Users\Armando Lap\.gemini\antigravity\brain\a6cdc0fa-e254-475d-a90d-944a20a67c4f\media__1779426505479.png"
output_dir = r"C:\Users\Armando Lap\.gemini\antigravity\brain\a6cdc0fa-e254-475d-a90d-944a20a67c4f"

img = Image.open(image_path)
width, height = img.size

# We will slice it horizontally into 4 parts
num_slices = 5
slice_height = height // num_slices

for i in range(num_slices):
    top = i * slice_height
    bottom = (i + 1) * slice_height if i < num_slices - 1 else height
    box = (0, top, width, bottom)
    slice_img = img.crop(box)
    slice_img.save(os.path.join(output_dir, f"table_slice_{i+1}.png"))
    print(f"Saved slice {i+1}: from y={top} to y={bottom}")

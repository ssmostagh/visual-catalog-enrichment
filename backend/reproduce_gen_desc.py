import asyncio
import os
import sys

# Add backend to path
sys.path.append(os.getcwd())

# Mock environment if needed
os.environ["GOOGLE_CLOUD_PROJECT"] = "mostaghim-llm"
os.environ["GOOGLE_CLOUD_REGION"] = "us-central1"

from services.enrichment_service import generate_description_from_image

# Create a small dummy image (1x1 PNG)
import base64
dummy_png = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=")

async def test():
    print("Starting generation test...")
    try:
        desc = await generate_description_from_image(dummy_png, "image/png")
        print(f"Success! Description: {desc}")
    except Exception as e:
        print(f"Failed: {e}")

if __name__ == "__main__":
    asyncio.run(test())

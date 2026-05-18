from google import genai
from google.genai.types import GenerateContentConfig, Modality, Part
import os
import base64

# Config
# Using the model specified in the original repo, or a capable fallback
GLAM_MODEL = "gemini-3.1-flash-image-preview"
PROJECT_ID = os.getenv("GOOGLE_CLOUD_PROJECT")
LOCATION = os.getenv("GOOGLE_PREVIEW_REGION", "global")

def get_client() -> genai.Client:
    return genai.Client(vertexai=True, project=PROJECT_ID, location=LOCATION)

def apply_makeup(image_bytes: bytes, prompt: str, mime_type: str = "image/jpeg") -> bytes:
    """
    Applies virtual makeup to the provided face image using Gemini.
    """
    client = get_client()
    
    print(f"Applying makeup with {GLAM_MODEL}...")
    
    try:
        response = client.models.generate_content(
            model=GLAM_MODEL,
            contents=[
                Part.from_bytes(data=image_bytes, mime_type=mime_type),
                Part.from_text(text=prompt)
            ],
            config=GenerateContentConfig(
                temperature=0.5,
                response_modalities=[Modality.IMAGE],
            )
        )
        
        # Extract image
        if response.candidates:
            for cand in response.candidates:
                if cand.content and cand.content.parts:
                    for part in cand.content.parts:
                        # Try as_image() first (new SDK might return Image object)
                        try:
                            image_obj = part.as_image()
                            if image_obj:
                                import io
                                buffer = io.BytesIO()
                                image_obj.save(buffer, format="JPEG")
                                return buffer.getvalue()
                        except Exception:
                            pass
                            
                        if part.inline_data and part.inline_data.data:
                            return part.inline_data.data
                            
        raise RuntimeError("No image returned from Gemini.")
        
    except Exception as e:
        print(f"Makeup application failed: {e}")
        raise e

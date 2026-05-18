from google import genai
from google.genai.types import GenerateContentConfig, Modality, Part
import os
import time

# Config
# User requested "gemini-2.5-flash-image". 
# We'll use a constant so it's easy to swap.
# Utilizing "gemini-2.0-flash-exp" as the current proxy for high-speed multimodal generation.
BACKGROUND_MODEL = "gemini-3.1-flash-image-preview"
PROJECT_ID = os.getenv("GOOGLE_CLOUD_PROJECT")
LOCATION_GLOBAL = os.getenv("GOOGLE_PREVIEW_REGION", "global")

def get_client() -> genai.Client:
    return genai.Client(vertexai=True, project=PROJECT_ID, location=LOCATION_GLOBAL)

def generate_scene(
    image_bytes: bytes, 
    mime_type: str, 
    vertical: str,
    metadata: dict
) -> bytes:
    """
    Generates a lifestyle scene for the product using Gemini.
    """
    client = get_client()
    
    # Construct a contextual prompt based on metadata
    product_name = metadata.get("brand", "") + " " + metadata.get("category", "product")
    
    # Vertical specific logic
    context_instruction = ""
    if vertical == "furniture":
        style = metadata.get("style", "modern")
        room = "living room"
        if "room" in metadata and isinstance(metadata["room"], list) and metadata["room"]:
             room = metadata["room"][0]
        context_instruction = f"Place this furniture in a stylish {style} {room} with natural lighting."
        
    elif vertical == "beauty":
        context_instruction = "Place this beauty product on a premium marble vanity counter or minimalist studio podium with soft, high-key lighting. Ensure the text on the bottle remains legible."
    
    else:
        context_instruction = "Place this product in a realistic, professional lifestyle setting suitable for a retail catalog."

    prompt = f"""
    Generate a photorealistic lifestyle image of this product.
    
    PRODUCT: {product_name}
    
    INSTRUCTIONS:
    - {context_instruction}
    - Retain the product's appearance (shape, color, label) as accurately as possible.
    - Blend it naturally into the scene (shadows, reflections).
    - Output a high-quality JPEG image.
    """
    
    print(f"Generating scene for {vertical} with {BACKGROUND_MODEL}...")
    
    try:
        response = client.models.generate_content(
            model=BACKGROUND_MODEL,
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
        print(f"Background generation failed: {e}")
        # In case of failure, we might want to return None or let caller handle
        raise e

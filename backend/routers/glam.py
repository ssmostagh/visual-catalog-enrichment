from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from services import glam_service
import base64

router = APIRouter(prefix="/api/glam", tags=["glam"])

@router.post("/apply")
async def apply_makeup(
    image: str = Form(...), # Base64 string expected from frontend
    prompt: str = Form(...)
):
    """
    Apply makeup to an image.
    Expecting 'image' as a base64 Data URI string.
    """
    try:
        # Parse Data URI
        if "," in image:
            header, encoded = image.split(",", 1)
            mime_type = header.split(":")[1].split(";")[0]
        else:
            encoded = image
            mime_type = "image/jpeg"
            
        image_bytes = base64.b64decode(encoded)
        
        # Call Service
        result_bytes = glam_service.apply_makeup(image_bytes, prompt, mime_type)
        
        # Return as Data URI
        b64_img = base64.b64encode(result_bytes).decode('utf-8')
        # Gemini usually returns same mime type or compatible image, typically standardizing on PNG/JPEG
        # We'll assume typically consistent return, but we can verify if needed. 
        # For now, return as image/jpeg or png.
        return {"result": f"data:image/jpeg;base64,{b64_img}"}
        
    except Exception as e:
        print(f"Glam API Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

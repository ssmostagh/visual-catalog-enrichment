from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services import glam_service
import base64

router = APIRouter(tags=["glam"])

class GlamRequest(BaseModel):
    image: str
    prompt: str

@router.post("/apply")
async def apply_makeup(request: GlamRequest):
    """
    Apply makeup to an image.
    Expecting 'image' as a base64 Data URI string inside a JSON body.
    """
    try:
        # Parse Data URI
        if "," in request.image:
            header, encoded = request.image.split(",", 1)
            mime_type = header.split(":")[1].split(";")[0]
        else:
            encoded = request.image
            mime_type = "image/jpeg"
            
        image_bytes = base64.b64decode(encoded)
        
        # Call Service
        result_bytes = glam_service.apply_makeup(image_bytes, request.prompt, mime_type)
        
        # Return as Data URI
        b64_img = base64.b64encode(result_bytes).decode('utf-8')
        # Gemini usually returns same mime type or compatible image, typically standardizing on PNG/JPEG
        # We'll assume typically consistent return, but we can verify if needed. 
        # For now, return as image/jpeg or png.
        return {"result": f"data:image/jpeg;base64,{b64_img}"}
        
    except Exception as e:
        print(f"Glam API Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

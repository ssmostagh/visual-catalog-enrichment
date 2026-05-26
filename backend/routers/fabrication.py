import base64
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional
from services import fabrication_service

router = APIRouter()

@router.get("/leathers")
def list_leathers():
    """
    Retrieves the indexed catalog of premium leather fabrics, finishes, and descriptions.
    """
    try:
        catalog = fabrication_service.load_leather_catalog()
        return {"leathers": catalog}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/generate")
async def generate_leather_fabrication(
    file: UploadFile = File(...),
    leather_id: str = Form(...),
    feedback: Optional[str] = Form(None)
):
    """
    Perform deep re-fabrication texture replacement on a handbag image using Gemini.
    """
    try:
        product_bytes = await file.read()
        mime_type = file.content_type or "image/png"
        
        result_bytes = fabrication_service.generate_refabrication(
            product_bytes=product_bytes,
            leather_id=leather_id,
            feedback=feedback,
            product_mime=mime_type
        )
        
        b64_img = base64.b64encode(result_bytes).decode("utf-8")
        mime_response = "image/jpeg" # Gemini output
        
        return {
            "image": f"data:{mime_response};base64,{b64_img}"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

import base64
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional, List
from services import accessorization_service

router = APIRouter()

@router.post("/generate")
async def generate_accessorized_product(
    base_file: UploadFile = File(...),
    accessory_files: List[UploadFile] = File(...),
    feedback: Optional[str] = Form(None),
    bag_measurements: Optional[str] = Form(None)
):
    """
    Attach accessories (e.g., charms, pillows) to a base product dynamically using Gemini.
    """
    try:
        product_bytes = await base_file.read()
        product_mime = base_file.content_type or "image/png"
        
        accessories = []
        for file in accessory_files:
            file_bytes = await file.read()
            file_mime = file.content_type or "image/png"
            accessories.append((file_bytes, file_mime))
            
        result_bytes = accessorization_service.generate_accessorization(
            product_bytes=product_bytes,
            accessories=accessories,
            feedback=feedback,
            product_mime=product_mime,
            bag_measurements=bag_measurements
        )
        
        b64_img = base64.b64encode(result_bytes).decode("utf-8")
        mime_response = "image/jpeg" # Gemini output is JPEG
        
        return {
            "image": f"data:{mime_response};base64,{b64_img}"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

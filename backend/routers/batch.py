from fastapi import APIRouter, BackgroundTasks, UploadFile, File, Form
import time
import base64
from services.catalog_service import get_all_products, update_product, Product
from services.enrichment_service import process_product_batch

router = APIRouter()

@router.get("/products")
def list_products():
    return get_all_products()

@router.post("/products")
async def create_product(
    file: UploadFile = File(...), 
    name: str = Form(...), 
    description: str = Form(...),
    sku: str = Form(...)
):
    """
    Upload a single product for the demo.
    """
    # In a real app, upload to GCS. Here we'll read bytes and store base64 for demo simplicity (mock url).
    contents = await file.read()
    # Mock URL - in real app this is a GCS link
    # We will just use a placeholder or data URI if small enough, but let's stick to a mock GCS url pattern/placeholder
    # actually, for the frontend to render it, we need real data.
    # Let's return a data URI for the frontend to render immediately.
    encoded = base64.b64encode(contents).decode("utf-8")
    data_uri = f"data:{file.content_type};base64,{encoded}"
    
    new_product = Product(
        id=str(int(time.time())),
        sku=sku,
        name=name,
        description=description,
        image_url=data_uri, # Storing Data URI for local demo rendering
        tags=[],
        status="pending"
    )
    products = get_all_products()
    products.append(new_product)
    return new_product

@router.post("/enrich/{product_id}")
async def enrich_single_product(product_id: str, background_tasks: BackgroundTasks):
    """
    Trigger pipeline for one product.
    """
    print(f"Received enrich request for {product_id}")
    update_product(product_id, {"status": "processing"})
    background_tasks.add_task(process_single_product_task, product_id)
    return {"status": "started"}

def process_single_product_task(product_id: str):
    log_file = "/Users/mostaghim/Documents/Demos/Visual_Catalog_Enrich/backend_debug.log"
    with open(log_file, "a") as f:
        f.write(f"Task started for {product_id}\n")
    try:
        # Re-using the import from services (need to move logic or import it)
        from services.enrichment_service import process_product_batch
        # Find product
        products = get_all_products()
        target = [p for p in products if p.id == product_id]
        if target:
            with open(log_file, "a") as f:
                f.write(f"Found product {product_id}, starting batch...\n")
            process_product_batch(target)
        else:
            with open(log_file, "a") as f:
                f.write(f"Product {product_id} NOT FOUND\n")
            print(f"Product {product_id} NOT FOUND in {len(products)} products")
    except Exception as e:
        with open(log_file, "a") as f:
            f.write(f"CRITICAL ERROR: {e}\n")
            import traceback
            traceback.print_exc(file=f)
        print(f"CRITICAL ERROR in background task: {e}")
        import traceback
        traceback.print_exc()

@router.post("/generate-description")
async def generate_description_endpoint(file: UploadFile = File(...)):
    """
    Generate a description for an uploaded image using Gemini.
    """
    from services.enrichment_service import generate_description_from_image
    
    contents = await file.read()
    # We need to pass bytes to the service
    description = await generate_description_from_image(contents, file.content_type)
    return {"description": description}


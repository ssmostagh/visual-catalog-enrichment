import os
import base64
from typing import List
from services.catalog_service import Product, update_product
import vertexai
from vertexai.generative_models import GenerativeModel, Part, Image
from vertexai.preview.vision_models import ImageGenerationModel

# Initialize Vertex AI
PROJECT_ID = os.environ.get("GOOGLE_CLOUD_PROJECT", None)
LOCATION = os.environ.get("GOOGLE_CLOUD_LOCATION", "us-central1")

try:
    if PROJECT_ID:
        vertexai.init(project=PROJECT_ID, location=LOCATION)
    else:
        vertexai.init(location=LOCATION)
except Exception as e:
    print(f"Warning: Vertex AI init failed: {e}")

async def generate_description_from_image(image_bytes: bytes, mime_type: str) -> str:
    try:
        # Switch to global for Preview models
        vertexai.init(project=PROJECT_ID, location="global")
        
        model = GenerativeModel("gemini-3-flash-preview")
        image_part = Part.from_data(data=image_bytes, mime_type=mime_type)
        
        prompt = "Describe this product for a retail catalog. Be concise, focusing on visual details like color, material, and style. Max 2 sentences."
        
        response = model.generate_content([prompt, image_part])
        
        # Restore default location
        vertexai.init(project=PROJECT_ID, location=LOCATION)
        
        return response.text
    except Exception as e:
        # Ensure we restore location even on error
        vertexai.init(project=PROJECT_ID, location=LOCATION)
        print(f"Description generation failed: {e}")
        return f"Error: {str(e)}"

import time

def process_product_batch(products: List[Product]):
    """
    Performs batch enrichment using Gemini 3.0 and Gemini 3.0 Image Preview.
    """
    print("Starting batch processing...")
    
    # Switch to global for Preview models
    vertexai.init(project=PROJECT_ID, location="global")
    
    try:
        model = GenerativeModel("gemini-3-pro-preview")
        # Assuming Gemini 3 Image Preview uses ImageGenerationModel interface
        image_model = ImageGenerationModel.from_pretrained("gemini-3-pro-image-preview")

        for product in products:
            if product.status == "completed":
                continue
                
            print(f"Processing {product.sku}...")
            
            try:
                # --- 1. Generate Metadata (Gemini 3.0) ---
                print(f"[{product.sku}] 1. Calling Gemini 3.0 for Metadata...")
                t_start_gemini = time.time()
                prompt = f"""
                Analyze this product: {product.name}
                Description: {product.description}
                
                Extract the following metadata in JSON format:
                - color
                - material
                - style
                - occasion
                - SEO_keywords (list of 5)
                """
                
                parts = [prompt]
                
                # Handle Data URI
                if product.image_url.startswith("data:"):
                    try:
                        header, encoded = product.image_url.split(",", 1)
                        mime_type = header.split(":")[1].split(";")[0]
                        data = base64.b64decode(encoded)
                        image_part = Part.from_data(data=data, mime_type=mime_type)
                        parts.append(image_part)
                    except Exception as img_err:
                        print(f"Error parsing image data: {img_err}")
                
                response = model.generate_content(parts)
                print(f"[{product.sku}] Gemini 3.0 Response received in {time.time() - t_start_gemini:.2f}s")
                metadata_text = response.text
                
                # Simple parsing
                new_tags = product.tags + ["enriched"] 
                if "color" in metadata_text.lower():
                     new_tags.append("AI_Analyzed_Color")

                # --- 2. Generate Background (Gemini 3 Image) ---
                scene_prompt = f"Professional lifestyle product photography of {product.name}, {product.description}, placed in a modern minimal retail setting, soft lighting, 8k resolution."
                
                try:
                    images = image_model.generate_images(
                        prompt=scene_prompt,
                        number_of_images=1,
                        aspect_ratio="1:1"
                    )
                    generated_url = images[0].url if hasattr(images[0], 'url') and images[0].url else product.image_url
                except Exception as img_gen_err:
                    print(f"Image generation failed: {img_gen_err}")
                    generated_url = product.image_url # Fallback
                
                update_product(product.id, {
                    "tags": new_tags,
                    "generated_image_url": generated_url, 
                    "status": "completed"
                })
                print(f"Finished {product.sku}")
                
            except Exception as e:
                print(f"Error processing {product.sku}: {e}")
                import traceback
                traceback.print_exc()
                update_product(product.id, {"status": "failed"})

    finally:
        # Restore default just in case
        vertexai.init(project=PROJECT_ID, location=LOCATION)


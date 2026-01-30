import requests
import time
import os
import mimetypes

BASE_URL = "http://localhost:8000"
IMAGE_DIR = "../_demo_image_assets"

TEST_CASES = [
    {
        "category": "Fashion",
        "filename": "blue_weddingguest.png",
        "name": "Blue Wedding Guest Dress",
        "sku": "FASH-001"
    },
    {
        "category": "Beauty",
        "filename": "beauty_lipstick.png",
        "name": "Classic Red Lipstick",
        "sku": "BEAU-001"
    },
    {
        "category": "Furniture",
        "filename": "furniture_chair.png",
        "name": "Modern Beige Armchair",
        "sku": "FURN-001"
    }
]

def wait_for_backend():
    print("Checking backend availability...")
    for i in range(15):
        try:
            r = requests.get(f"{BASE_URL}/")
            if r.status_code == 200:
                print("Backend is detected!")
                return True
        except requests.exceptions.ConnectionError:
            print(f"Backend not ready, retrying ({i+1}/15)...")
            time.sleep(2)
    return False

def run_test():
    if not wait_for_backend():
        print("ERROR: Backend is not running at http://localhost:8000. Please start it using 'uvicorn main:app --reload' in the backend directory.")
        return

    print(f"\nString Batch Workflow Verification for {len(TEST_CASES)} categories...\n")

    for case in TEST_CASES:
        print(f"--- Testing Category: {case['category']} ---")
        image_path = os.path.join(IMAGE_DIR, case['filename'])
        
        if not os.path.exists(image_path):
            print(f"❌ Image not found: {image_path}")
            continue

        # 1. Upload Product
        print(f"Uploading {case['filename']}...")
        mime_type = mimetypes.guess_type(image_path)[0] or "application/octet-stream"
        
        with open(image_path, "rb") as f:
            files = {"file": (case['filename'], f, mime_type)}
            data = {
                "name": case['name'],
                "description": f"Test upload for {case['category']}",
                "sku": case['sku']
            }
            try:
                res = requests.post(f"{BASE_URL}/api/batch/products", files=files, data=data)
                res.raise_for_status()
                product = res.json()
                product_id = product["id"]
                print(f"✅ Product Created: ID={product_id}")
            except Exception as e:
                print(f"❌ Upload Failed: {e}")
                continue

        # 2. Trigger Enrichment
        print(f"Triggering Enrichment for {product_id}...")
        try:
            res = requests.post(f"{BASE_URL}/api/batch/enrich/{product_id}")
            res.raise_for_status()
            print("✅ Enrichment Started")
        except Exception as e:
            print(f"❌ Enrich Launch Failed: {e}")
            continue

        # 3. Poll for Completion
        print("Polling for results...")
        start_time = time.time()
        timeout = 60  # 60 seconds timeout
        completed = False
        
        while time.time() - start_time < timeout:
            try:
                res = requests.get(f"{BASE_URL}/api/batch/products")
                products = res.json()
                # Find our product
                p_data = next((p for p in products if p["id"] == product_id), None)
                
                if p_data:
                    status = p_data.get("status")
                    print(f"   Status: {status}")
                    
                    if status == "completed":
                        # Check detected category if available in tags or description
                        tags = p_data.get("tags", [])
                        desc = p_data.get("description", "")
                        print(f"✅ Enrichment Complete!")
                        print(f"   Generated Tags: {tags}")
                        print(f"   Generated Description: {desc[:100]}...")
                        
                        # Trigger Video Gen for verification if supported
                        # We guess vertical from category name in test case or tags
                        vertical = case['category'].lower()
                        if vertical in ["beauty", "furniture", "fashion"]:
                            print(f"   Triggering Video Gen for {vertical}...")
                            try:
                               requests.post(f"{BASE_URL}/api/batch/products/{p_data['id']}/video", json={})
                               print(f"   ✅ Video Gen Triggered for {vertical}")
                            except Exception as e:
                               print(f"   ❌ Video Gen Trigger Failed: {e}")
                        
                        completed = True
                        break
                    elif status == "failed":
                        print(f"❌ Enrichment Failed.")
                        break
            except Exception as e:
                print(f"   Polling Error: {e}")
            
            time.sleep(2)
        
        if not completed:
            print("❌ Timeout waiting for completion.")
        
        print("\n")

if __name__ == "__main__":
    run_test()

from typing import List, Optional, Dict
from pydantic import BaseModel

class Product(BaseModel):
    id: str
    sku: str
    name: str
    description: str
    image_url: str
    tags: List[str] = []
    generated_image_url: Optional[str] = None
    status: str = "pending"  # pending, processing, completed
    metadata: Optional[Dict] = {}

# Mock Data
MOCK_PRODUCTS = []

def get_all_products() -> List[Product]:
    return MOCK_PRODUCTS

def update_product(product_id: str, updates: Dict):
    for i, p in enumerate(MOCK_PRODUCTS):
        if p.id == product_id:
            updated_data = p.dict()
            updated_data.update(updates)
            new_p = Product(**updated_data)
            MOCK_PRODUCTS[i] = new_p
            return new_p
    return None

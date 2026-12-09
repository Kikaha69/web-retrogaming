export type ItemKind = "hardware" | "games";

interface Photos {
  photo_front: string | null;
  photo_back: string | null;
  photo_detail: string | null;
  rotation_front: number;
  rotation_back: number;
  rotation_detail: number;
}

interface Common extends Photos {
  id: number;
  platform_id: number | null;
  platform_name?: string | null;
  brand_id?: number | null;
  brand_name?: string | null;
  region: string | null;
  condition: string | null;
  release_year: number | null;
  is_tested: 0 | 1;
  is_boxed: 0 | 1;
  has_manual: 0 | 1;
  location: string | null;
  acquisition_date: string | null;
  acquisition_price: number | null;
  estimated_value: number | null;
  notes: string | null;
  status: string | null;
  version: string | null;
  created_at: string;
}

export interface Hardware extends Common {
  name: string | null;
  serial_number: string | null;
  type: string | null;
  modifications: string | null;
  accessories: string | null;
}

export interface Game extends Common {
  title: string;
  publisher: string | null;
  developer: string | null;
  genre: string | null;
  support_type: string | null;
  language: string | null;
  sku_code: string | null;
  barcode: string | null;
  is_cib: 0 | 1;
  condition_detail: string | null;
  rarity: string | null;
  source: string | null;
  modification: string | null;
}

export interface Brand {
  id: number;
  name: string;
  country: string | null;
}

export interface Platform {
  id: number;
  brand_id: number | null;
  name: string;
  type: string | null;
  release_year: number | null;
}

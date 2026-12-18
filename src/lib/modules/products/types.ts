export interface ProductVariantOption {
	id: string;
	sku?: string;
	name: string;
	color?: string | null;
	size?: string | null;
	price?: number | null;
	stock: number;
	image?: string | null;
}

export interface Product {
	id: string;
	name: string;
	slug: string;
	tagline?: string;
	category: string;
	categoryLabel: string;
	subCategory?: string;
	brand?: string;
	price: number; // in BDT Taka
	originalPrice: number;
	rating: number;
	reviewsCount: number;
	image: string;
	images?: string[];
	badge?: string;
	badgeColor?: string;
	discountPercent?: number;
	deliveryTime?: string; // e.g. '12-24 HOURS'
	features?: string[];
	description?: string;
	inStock?: boolean;
	totalStock?: number;
	isPreOrder?: boolean;
	enableBundle?: boolean;
	bundleUnitLabel?: string;
	variants?: ProductVariantOption[];
}

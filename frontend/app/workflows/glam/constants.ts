import { Brand, Shade, Finish } from './types';

// Helper to create shades easily
const createShade = (id: string, name: string, hex: string, finish: Finish): Shade => ({ id, name, hex, finish });

export const BRANDS: Brand[] = [
  {
    id: 'luxe-beauty',
    name: 'LuxeBeauty',
    description: 'High-end, classic elegance with satin finishes.',
    products: [
      // Lipstick
      {
        id: 'velvet-matte-lip',
        name: 'Velvet Matte Lipstick',
        type: 'lipstick',
        shades: [
          createShade('classic-red', 'Classic Red', '#BE0000', 'matte'),
          createShade('deep-rose', 'Deep Rose', '#C25E6A', 'matte'),
          createShade('soft-mauve', 'Soft Mauve', '#B87B8D', 'matte'),
          createShade('rich-bordeaux', 'Rich Bordeaux', '#800020', 'matte'),
        ]
      },
      {
        id: 'rich-satin-lip',
        name: 'Rich Satin Lipstick',
        type: 'lipstick',
        shades: [
          createShade('nude-beige', 'Nude Beige', '#D1A392', 'satin'),
          createShade('coral-pink', 'Coral Pink', '#F88379', 'satin'),
          createShade('spiced-berry', 'Spiced Berry', '#901230', 'satin'),
        ]
      },

      // Blush
      {
        id: 'satin-glow-blush',
        name: 'Satin Glow Blush',
        type: 'blush',
        shades: [
          createShade('petal-pink', 'Petal Pink', '#E8A3B6', 'satin'),
          createShade('coral-mist', 'Coral Mist', '#FF8A80', 'satin'),
          createShade('luminous-peach', 'Luminous Peach', '#FFCBA4', 'satin'),
        ]
      },
      {
        id: 'cashmere-matte-blush',
        name: 'Cashmere Matte Blush',
        type: 'blush',
        shades: [
          createShade('dusty-rose', 'Dusty Rose', '#DCAE96', 'matte'),
          createShade('soft-apricot', 'Soft Apricot', '#FBCEB1', 'matte'),
        ]
      },

      // Eyeshadow
      {
        id: 'silk-shadow',
        name: 'Silk Eyeshadow Quad',
        type: 'eyeshadow',
        shades: [
          createShade('champagne', 'Champagne', '#FAD6A5', 'shimmer'),
          createShade('bronze-age', 'Bronze Age', '#CD7F32', 'shimmer'),
          createShade('soft-gold', 'Soft Gold', '#C5B358', 'shimmer'),
        ]
      },
      {
        id: 'matte-essentials-eye',
        name: 'Matte Essentials Eye',
        type: 'eyeshadow',
        shades: [
          createShade('taupe', 'Taupe', '#483C32', 'matte'),
          createShade('espresso', 'Espresso', '#3B2F2F', 'matte'),
          createShade('slate', 'Slate', '#708090', 'matte'),
        ]
      }
    ]
  },
  {
    id: 'urban-edge',
    name: 'UrbanEdge',
    description: 'Bold colors and high-impact finishes for the modern trendsetter.',
    products: [
      // Lipstick
      {
        id: 'vinyl-gloss',
        name: 'Vinyl Gloss',
        type: 'lipstick',
        shades: [
          createShade('electric-cherry', 'Electric Cherry', '#D70040', 'gloss'),
          createShade('midnight-plum', 'Midnight Plum', '#682D46', 'gloss'),
          createShade('neon-coral', 'Neon Coral', '#FF4F00', 'gloss'),
          createShade('hot-pink', 'Hot Pink', '#FF69B4', 'gloss'),
        ]
      },
      {
        id: 'cyber-matte-lip',
        name: 'Cyber Matte Liquid Lip',
        type: 'lipstick',
        shades: [
          createShade('vamp-black', 'Vamp Black', '#0F0F0F', 'matte'),
          createShade('deep-violet', 'Deep Violet', '#4B0082', 'matte'),
          createShade('burnt-sienna', 'Burnt Sienna', '#E97451', 'matte'),
        ]
      },

      // Eyeshadow
      {
        id: 'power-pigment-eye',
        name: 'Power Pigment Eye',
        type: 'eyeshadow',
        shades: [
          createShade('cobalt-blue', 'Cobalt Blue', '#0047AB', 'matte'),
          createShade('charcoal-smoke', 'Charcoal Smoke', '#36454F', 'matte'),
          createShade('electric-lime', 'Electric Lime', '#CCFF00', 'matte'),
        ]
      },
      {
        id: 'holographic-eye',
        name: 'Holographic Eye Topper',
        type: 'eyeshadow',
        shades: [
          createShade('starlight-silver', 'Starlight Silver', '#C0C0C0', 'metallic'),
          createShade('galaxy-purple', 'Galaxy Purple', '#663399', 'metallic'),
          createShade('emerald-city', 'Emerald City', '#50C878', 'metallic'),
        ]
      },

      // Blush
      {
        id: 'sculpt-blush',
        name: 'Sculpt & Define Blush',
        type: 'blush',
        shades: [
          createShade('berry-crush', 'Berry Crush', '#8B0000', 'matte'),
          createShade('burnt-orange', 'Burnt Orange', '#CC5500', 'matte'),
        ]
      },
      {
        id: 'neon-flush-blush',
        name: 'Neon Flush Blush',
        type: 'blush',
        shades: [
          createShade('shocking-pink', 'Shocking Pink', '#FC0FC0', 'sheer'),
          createShade('electric-violet', 'Electric Violet', '#8F00FF', 'sheer'),
        ]
      }
    ]
  },
  {
    id: 'natural-glow',
    name: 'NaturalGlow',
    description: 'Clean beauty focusing on enhancing your natural features.',
    products: [
      // Lipstick
      {
        id: 'sheer-tint-lip',
        name: 'Sheer Lip Tint',
        type: 'lipstick',
        shades: [
          createShade('barely-there', 'Barely There', '#F4C2C2', 'sheer'),
          createShade('honey-nude', 'Honey Nude', '#C68E17', 'sheer'),
          createShade('rosy-tint', 'Rosy Tint', '#E29CD2', 'sheer'),
        ]
      },
      {
        id: 'lip-oil',
        name: 'Hydrating Lip Oil',
        type: 'lipstick',
        shades: [
          createShade('clear-gloss', 'Clear Glow', '#F0F0F0', 'gloss'),
          createShade('peach-oil', 'Peach Oil', '#FFE5B4', 'gloss'),
        ]
      },

      // Blush
      {
        id: 'dewy-cheek',
        name: 'Dewy Cheek Stain',
        type: 'blush',
        shades: [
          createShade('rosy-flush', 'Rosy Flush', '#E4717A', 'sheer'),
          createShade('sun-kissed', 'Sun Kissed', '#E3BC9A', 'sheer'),
        ]
      },
      {
        id: 'sun-kissed-flush',
        name: 'Sun-Kissed Flush',
        type: 'blush',
        shades: [
          createShade('warm-sand', 'Warm Sand', '#C2B280', 'matte'),
          createShade('terracotta', 'Terracotta', '#E2725B', 'matte'),
        ]
      },

      // Eyeshadow
      {
        id: 'earth-tones-eye',
        name: 'Earth Tones Eye',
        type: 'eyeshadow',
        shades: [
          createShade('moss-green', 'Moss Green', '#8A9A5B', 'satin'),
          createShade('clay-red', 'Clay Red', '#A0522D', 'satin'),
          createShade('stone-grey', 'Stone Grey', '#929292', 'satin'),
        ]
      },
      {
        id: 'cream-shadow-stick',
        name: 'Cream Shadow Stick',
        type: 'eyeshadow',
        shades: [
          createShade('pearl-white', 'Pearl White', '#FDEEF4', 'shimmer'),
          createShade('soft-copper', 'Soft Copper', '#DA8A67', 'shimmer'),
        ]
      }
    ]
  }
];

export const INITIAL_MAKEUP_OPTIONS = {
  lipstick: null,
  eyeshadow: null,
  blush: null,
};

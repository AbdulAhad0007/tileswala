export type MarketCategory = 'powerups' | 'visuals' | 'profile' | 'legendary';

export interface MarketItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: MarketCategory;
  consumable: boolean;
}

export const MARKET_CATEGORIES: { id: MarketCategory; title: string; subtitle: string }[] = [
  { id: 'powerups', title: 'Gameplay Power-Ups', subtitle: 'Consumable boosts during puzzles' },
  { id: 'visuals', title: 'Board & Visuals', subtitle: 'Customize grid style, fonts & effects' },
  { id: 'profile', title: 'Profile Cosmetics', subtitle: 'Stand out with avatars & frames' },
  { id: 'legendary', title: 'Legendary Collection', subtitle: 'Prestigious high-tier unlocks' },
];

export const MARKET_ITEMS: MarketItem[] = [
  // Gameplay Power-Ups
  { id: 'hint_1', name: '1 Hint', description: 'Automatically places 1 valid rectangle', price: 5000, category: 'powerups', consumable: true },
  { id: 'time_5', name: '+5 Seconds', description: 'Adds 5 extra seconds to your timer', price: 2000, category: 'powerups', consumable: true },
  { id: 'time_10', name: '+10 Seconds', description: 'Adds 10 extra seconds to your timer', price: 3500, category: 'powerups', consumable: true },
  { id: 'undo_move', name: 'Undo Last Move', description: 'Extra undo charge for tricky grids', price: 2500, category: 'powerups', consumable: true },
  { id: 'mistake_recovery', name: 'Mistake Recovery', description: 'Clears 1 mistake from your counter', price: 4000, category: 'powerups', consumable: true },
  { id: 'area_preview', name: 'Area Preview', description: 'Enhanced live area target preview', price: 3000, category: 'powerups', consumable: true },
  { id: 'freeze_timer_10', name: 'Freeze Timer (10 sec)', description: 'Pauses countdown for 10 seconds', price: 5000, category: 'powerups', consumable: true },
  { id: 'reveal_rect', name: 'Reveal One Rectangle', description: 'Reveals one full solution rectangle', price: 8000, category: 'powerups', consumable: true },

  // Board & Visuals
  { id: 'custom_grid_border', name: 'Custom Grid Border', description: 'Crisp accented border around the board', price: 5000, category: 'visuals', consumable: false },
  { id: 'new_number_font', name: 'New Number Font', description: 'Bold geometric monospace clue numbers', price: 4000, category: 'visuals', consumable: false },
  { id: 'tile_completion_anim', name: 'Tile Completion Animation', description: 'Bouncy spring settle on every lock', price: 7000, category: 'visuals', consumable: false },
  { id: 'special_combo_effect', name: 'Special Combo Effect', description: 'Highlighted combo badge glow', price: 10000, category: 'visuals', consumable: false },
  { id: 'victory_animation', name: 'Victory Animation', description: 'Celebration banner on level clear', price: 8000, category: 'visuals', consumable: false },
  { id: 'custom_button_theme', name: 'Custom Button Theme', description: 'Teal & violet arcade button accents', price: 6000, category: 'visuals', consumable: false },

  // Profile Cosmetics
  { id: 'profile_avatar', name: 'Profile Avatar', description: 'Custom geometric solver emblem', price: 5000, category: 'profile', consumable: false },
  { id: 'profile_frame', name: 'Profile Frame', description: 'Violet ring frame around your avatar', price: 8000, category: 'profile', consumable: false },

  // Legendary Collection
  { id: 'golden_nameplate', name: 'Golden Player Nameplate', description: 'Gold-tinted player badge on Home & Profile', price: 25000, category: 'legendary', consumable: false },
  { id: 'golden_tiles', name: 'Golden Tiles', description: 'Warm metallic gold pastel tile palette', price: 30000, category: 'legendary', consumable: false },
  { id: 'rainbow_completion', name: 'Rainbow Completion Effect', description: 'Prismatic celebration on puzzle clear', price: 40000, category: 'legendary', consumable: false },
  { id: 'diamond_tiles', name: 'Diamond Tiles', description: 'Icy crystal diamond tile palette', price: 50000, category: 'legendary', consumable: false },
  { id: 'legendary_grid_theme', name: 'Legendary Grid Theme', description: 'Obsidian & royal gold master board', price: 75000, category: 'legendary', consumable: false },
];

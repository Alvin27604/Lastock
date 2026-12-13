// DEMO DATA, FRONTEND ONLY. A hand-written list of Japanese dishes for the "Menu ideas" view.
//
// Not AI-generated and not from the backend. Each dish lists the surplus items it uses
// (item ids from data/items.csv) with an approximate kilograms-per-serving figure, plus the
// pantry ingredients a restaurant adds itself. The page matches these against the live
// marketplace listings. To move this to the backend later, serve the same shape from an
// endpoint such as GET /api/recipes and swap the import in src/pages/MenuIdeas.jsx.
//
// photo: public/img/dishes/<id>.jpg when available; otherwise a mosaic of the ingredient photos.
// menuMatch: lowercase words looked for in a buyer's menu (GET /api/buyers) to show "On your menu".

export const RECIPES = [
  {
    id: 'D01', minutes: 35,
    name: { en: 'Mackerel simmered in miso', ja: 'さばの味噌煮定食' },
    style: { en: 'Teishoku set meal', ja: '定食' },
    uses: [{ item_id: 'I10', kg: 0.15 }, { item_id: 'I03', kg: 0.04 }],
    extras: { en: ['Miso', 'Ginger', 'Mirin', 'Rice', 'Miso soup'], ja: ['味噌', '生姜', 'みりん', 'ご飯', '味噌汁'] },
    menuMatch: ['saba', 'mackerel'],
  },
  {
    id: 'D02', minutes: 25,
    name: { en: 'Salt-grilled salmon set', ja: '鮭の塩焼き定食' },
    style: { en: 'Teishoku set meal', ja: '定食' },
    uses: [{ item_id: 'I09', kg: 0.12 }, { item_id: 'I03', kg: 0.05 }],
    extras: { en: ['Sea salt', 'Grated daikon', 'Rice', 'Miso soup'], ja: ['塩', '大根おろし', 'ご飯', '味噌汁'] },
    menuMatch: ['shioyaki', 'salmon'],
  },
  {
    id: 'D03', minutes: 30,
    name: { en: 'Chicken karaage set', ja: '鶏の唐揚げ定食' },
    style: { en: 'Teishoku set meal', ja: '定食' },
    uses: [{ item_id: 'I07', kg: 0.18 }, { item_id: 'I01', kg: 0.03 }, { item_id: 'I02', kg: 0.05 }],
    extras: { en: ['Potato starch', 'Soy sauce', 'Ginger', 'Garlic', 'Rice'], ja: ['片栗粉', '醤油', '生姜', 'にんにく', 'ご飯'] },
    menuMatch: ['karaage'],
  },
  {
    id: 'D04', minutes: 35,
    name: { en: 'Chicken nanban with tartar', ja: 'チキン南蛮' },
    style: { en: 'Miyazaki classic', ja: '宮崎名物' },
    uses: [{ item_id: 'I07', kg: 0.18 }, { item_id: 'I01', kg: 0.03 }, { item_id: 'I02', kg: 0.04 }],
    extras: { en: ['Egg', 'Rice vinegar', 'Mayonnaise', 'Pickles', 'Rice'], ja: ['卵', '米酢', 'マヨネーズ', 'ピクルス', 'ご飯'] },
    menuMatch: ['nanban'],
  },
  {
    id: 'D05', minutes: 40,
    name: { en: 'Japanese hamburg steak', ja: '煮込みハンバーグ' },
    style: { en: 'Yoshoku', ja: '洋食' },
    uses: [{ item_id: 'I08', kg: 0.14 }, { item_id: 'I05', kg: 0.03 }, { item_id: 'I02', kg: 0.08 }, { item_id: 'I01', kg: 0.02 }],
    extras: { en: ['Onion', 'Egg', 'Demi-glace', 'Rice'], ja: ['玉ねぎ', '卵', 'デミグラスソース', 'ご飯'] },
    menuMatch: ['hamburg', 'hambāgu', 'hanbagu'],
  },
  {
    id: 'D06', minutes: 30,
    name: { en: 'Menchi katsu sando', ja: 'メンチカツサンド' },
    style: { en: 'Kissaten sandwich', ja: '喫茶店のサンド' },
    uses: [{ item_id: 'I08', kg: 0.10 }, { item_id: 'I05', kg: 0.09 }, { item_id: 'I01', kg: 0.03 }],
    extras: { en: ['Onion', 'Panko', 'Egg', 'Tonkatsu sauce'], ja: ['玉ねぎ', 'パン粉', '卵', 'とんかつソース'] },
    menuMatch: ['menchi', 'katsu sando'],
  },
  {
    id: 'D07', minutes: 30,
    name: { en: 'Keema curry with spinach', ja: 'ほうれん草のキーマカレー' },
    style: { en: 'Café curry', ja: 'カフェカレー' },
    uses: [{ item_id: 'I08', kg: 0.10 }, { item_id: 'I02', kg: 0.08 }, { item_id: 'I03', kg: 0.04 }],
    extras: { en: ['Onion', 'Curry roux', 'Garlic', 'Rice'], ja: ['玉ねぎ', 'カレールウ', 'にんにく', 'ご飯'] },
    menuMatch: ['curry', 'keema'],
  },
  {
    id: 'D08', minutes: 15,
    name: { en: 'Banana fruit sando', ja: 'バナナのフルーツサンド' },
    style: { en: 'Café dessert', ja: 'カフェデザート' },
    uses: [{ item_id: 'I05', kg: 0.08 }, { item_id: 'I04', kg: 0.10 }],
    extras: { en: ['Whipped cream', 'Sugar'], ja: ['生クリーム', '砂糖'] },
    menuMatch: ['fruit sando', 'banana'],
  },
  {
    id: 'D09', minutes: 15,
    name: { en: 'Croissant tamago sando', ja: 'クロワッサンの玉子サンド' },
    style: { en: 'Bakery café', ja: 'ベーカリーカフェ' },
    uses: [{ item_id: 'I06', kg: 0.06 }, { item_id: 'I01', kg: 0.02 }, { item_id: 'I02', kg: 0.04 }],
    extras: { en: ['Egg', 'Japanese mayonnaise', 'Mustard'], ja: ['卵', 'マヨネーズ', 'からし'] },
    menuMatch: ['tamago sando', 'croissant'],
  },
]

import { restaurants, guides } from './restaurants.js';
export const places = {
  ...Object.fromEntries(
    Object.entries(restaurants).map(([id, p]) => [
      id,
      { ...p, mall: p.floor ? p.area.replace(/ \d+$/, '') : null },
    ]),
  ),
  ember: {
    ...restaurants.ember,
    photo: 'ribs',
    why: 'Grill for two',
    order: 'Charcoal ribs with miso butter',
    note: 'Share a rack of ribs and sit by the open kitchen for a lively dinner.',
  },
  silog: {
    name: 'Kanto Silog',
    area: 'Poblacion',
    city: 'Makati',
    photo: 'brunch',
    price: 165,
    coords: [14.564, 121.029],
    cuisine: 'Filipino',
    why: 'Quick breakfast',
    order: 'Tapsilog with garlic rice',
    note: 'The crispy edges on the beef make this worth an early start. Seating gets tight after 8.',
  },
  slice: {
    name: 'Slice Stop',
    area: 'BGC',
    city: 'Taguig',
    photo: 'pizza',
    price: 180,
    coords: [14.548, 121.048],
    cuisine: 'Italian',
    why: 'On the go',
    order: 'Margherita slice',
    note: 'One wide slice works for a quick snack. For a full meal, split a pie instead.',
  },
};
export const collections = {
  greenbelt: [
    'Greenbelt',
    'Malls',
    'pizza',
    ['luna', 'juniper', 'am'],
    'Three stops by wing and floor, from a garden breakfast to pasta for two.',
  ],
  date: [
    'Date night',
    'Occasions',
    'date',
    ['juniper', 'ember', 'kanto', 'luna'],
    'A quiet booth, dinner by the grill or a casual first date. Prices show the estimated cost for two.',
  ],
  sulit: [
    'Under ₱200',
    'Budget',
    'brunch',
    ['silog', 'slice', 'grain'],
    'A full breakfast, a slice on the go and an afternoon coffee.',
  ],
  makati: guides.makati,
  best: [
    'Remy’s Top Picks',
    'Featured',
    'sushi',
    ['tala', 'sinta', 'juniper', 'ember'],
    'Four places to start, with the order that makes each trip worthwhile.',
  ],
  cheap: guides.cheap,
  glorietta: guides.glorietta,
  friends: guides.friends,
  brunch: guides.brunch,
  crawl: guides.crawl,
  taguig: ['Taguig', 'Cities', 'ramen', ['tala', 'slice']],
  grill: guides.grill,
  splurge: [
    'Worth the splurge',
    'Budget',
    'ribs',
    ['ember', 'juniper', 'salo'],
  ],
  power: ['Power Plant Mall', 'Malls', 'grill', ['salo']],
};
export const stories = {
  dinner: {
    title: 'Two seats, one grill and ₱1,600',
    image: 'ribs',
    series: 'Worth the splurge',
    id: 'ember',
    guide: 'date',
    intro:
      'The first choice at Ember & Rice isn’t the side dish. It’s where to sit.',
    sections: [
      [
        'Ask for the counter',
        'At the counter, the charcoal is close enough to smell. It’s a good spot for a first date if you like watching the kitchen. For a quieter conversation, ask for a table along the opposite wall.',
      ],
      [
        'Split the rack',
        'Order the charcoal ribs with miso butter and a side of rice for each of you. Taste the first piece plain. The salty butter goes a long way.',
      ],
      [
        'The bill for two',
        'Our sample order comes to ₱1,560. That leaves just ₱40 for extras. If you’re adding drinks, Luna Forno is the easier choice at this budget.',
      ],
    ],
  },
  breakfast: {
    title: 'A Makati breakfast for ₱165',
    image: 'brunch',
    series: 'Sulit or skip',
    id: 'silog',
    guide: 'sulit',
    intro: 'A small plate can still carry you through a long morning.',
    sections: [
      [
        'Go early',
        'The short queue before eight is your chance to get a seat. After that, takeout is usually easier.',
      ],
      [
        'What makes it sulit',
        'The garlic rice picks up the crisp bits of beef, and the egg ties the whole plate together. The ₱165 sample price covers the plate alone. Bring your own coffee if you’re keeping it under ₱200.',
      ],
    ],
  },
  coffee: {
    title: 'An affogato in two ingredients',
    image: 'coffee',
    series: 'Cook at home',
    id: 'drip',
    guide: 'glorietta',
    intro: 'A Glorietta dessert stop inspired this quick home version.',
    sections: [
      [
        'For one serving',
        'Chill a small glass, scoop in vanilla gelato and return it to the freezer while you brew a single espresso.',
      ],
      [
        'Pour at the table',
        'Pour the hot shot down the side of the glass just before serving. Eat the cold center first and sip the coffee as it melts.',
      ],
    ],
  },
};
export const diners = [
  {
    name: 'Mika Santos',
    initials: 'MS',
    ids: ['kanto', 'umi', 'luna', 'tala'],
    quote: 'The salmon set at Kanto is my favorite way to spend a solo lunch.',
  },
  {
    name: 'Paolo Cruz',
    initials: 'PC',
    ids: ['sinta', 'salo', 'tala'],
    quote: 'We split the inasal four ways and still ordered extra garlic rice.',
  },
  {
    name: 'Bea Lim',
    initials: 'BL',
    ids: ['am', 'juniper', 'drip', 'kanto', 'luna'],
    quote: 'The garden tables at Morning Club are worth waking up early for.',
  },
];
export const ids = Object.keys(places);
export const money = (value) => '₱' + value.toLocaleString('en-PH');
export const photo = (name) => '/assets/imagery/' + name + '.webp';
export const locationLine = (p) =>
  [
    p.area,
    p.floor === 1 ? 'Ground floor' : p.floor ? 'Level ' + p.floor : null,
    p.city,
  ]
    .filter(Boolean)
    .join(' · ');

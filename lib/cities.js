// City names riders pick from, so "thane", "Thane " and "THANE" all become "Thane".
// Mumbai region first (where most PFH riders are), then the rest of India.
export const CITIES = [
  'Mumbai', 'Navi Mumbai', 'Thane', 'Kalyan', 'Dombivli', 'Bhiwandi', 'Ulhasnagar', 'Ambernath', 'Badlapur',
  'Mira Bhayandar', 'Vasai', 'Virar', 'Palghar', 'Panvel', 'Kharghar', 'Karjat', 'Khopoli', 'Alibag', 'Lonavala',
  'Pune', 'Pimpri-Chinchwad', 'Nashik', 'Nagpur', 'Chhatrapati Sambhajinagar', 'Kolhapur', 'Satara', 'Sangli',
  'Solapur', 'Ratnagiri', 'Ahmednagar', 'Amravati', 'Jalgaon', 'Akola', 'Latur', 'Nanded',
  'Goa', 'Panaji', 'Margao', 'Belagavi', 'Hubballi', 'Bengaluru', 'Mysuru', 'Mangaluru', 'Udupi',
  'Hyderabad', 'Secunderabad', 'Chennai', 'Coimbatore', 'Madurai', 'Kochi', 'Thiruvananthapuram', 'Kozhikode',
  'Delhi', 'Gurugram', 'Noida', 'Ghaziabad', 'Faridabad', 'Chandigarh', 'Jaipur', 'Udaipur', 'Jodhpur',
  'Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Indore', 'Bhopal', 'Lucknow', 'Kanpur', 'Varanasi',
  'Kolkata', 'Bhubaneswar', 'Patna', 'Guwahati', 'Dehradun', 'Shimla', 'Manali', 'Leh', 'Srinagar', 'Amritsar',
];

// Old or common alternative spellings → the name riders should see.
const ALIASES = {
  bombay: 'Mumbai',
  'new mumbai': 'Navi Mumbai',
  navimumbai: 'Navi Mumbai',
  'mira road': 'Mira Bhayandar',
  bhayandar: 'Mira Bhayandar',
  'vasai virar': 'Vasai',
  poona: 'Pune',
  pcmc: 'Pimpri-Chinchwad',
  pimpri: 'Pimpri-Chinchwad',
  chinchwad: 'Pimpri-Chinchwad',
  aurangabad: 'Chhatrapati Sambhajinagar',
  bangalore: 'Bengaluru',
  bengalore: 'Bengaluru',
  mysore: 'Mysuru',
  mangalore: 'Mangaluru',
  belgaum: 'Belagavi',
  hubli: 'Hubballi',
  madras: 'Chennai',
  cochin: 'Kochi',
  trivandrum: 'Thiruvananthapuram',
  calicut: 'Kozhikode',
  calcutta: 'Kolkata',
  'new delhi': 'Delhi',
  gurgaon: 'Gurugram',
  baroda: 'Vadodara',
  panjim: 'Panaji',
  madgaon: 'Margao',
};

const keyOf = value => String(value || '').toLowerCase().replace(/[.,]/g, '').replace(/[\s-]+/g, ' ').trim();

const KNOWN = new Map([
  ...CITIES.map(city => [keyOf(city), city]),
  ...Object.entries(ALIASES).map(([alias, city]) => [keyOf(alias), city]),
]);

const titleCase = value =>
  value.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, sep, letter) => sep + letter.toUpperCase());

// One spelling per place: known cities map to their listed name, anything else is title-cased.
export function normalizeCity(value) {
  const clean = String(value || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return KNOWN.get(keyOf(clean)) || titleCase(clean);
}

// Up to `limit` suggestions: names starting with the text first, then names containing it.
export function suggestCities(text, limit = 6, extra = []) {
  const q = keyOf(text);
  const pool = [...new Set([...CITIES, ...extra.map(normalizeCity).filter(Boolean)])];
  if (!q) return [];
  const alias = KNOWN.get(q);
  const starts = pool.filter(city => keyOf(city).startsWith(q));
  const contains = pool.filter(city => !keyOf(city).startsWith(q) && keyOf(city).includes(q));
  const aliased = Object.entries(ALIASES).filter(([a]) => a.startsWith(q)).map(([, city]) => city);
  return [...new Set([...(alias ? [alias] : []), ...starts, ...aliased, ...contains])].slice(0, limit);
}

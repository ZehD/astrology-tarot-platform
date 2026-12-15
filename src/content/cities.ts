/**
 * Built-in list of birth places. Each city has one fixed UTC offset: daylight
 * saving time and historical time-zone changes are not modeled.
 * All cities are between 35°S and 53°N, away from the polar circles.
 */

export interface City {
  id: string;
  name: string;
  country: string;
  latitude: number; // north positive
  longitude: number; // east positive
  utcOffsetMinutes: number;
}

export const CITIES: readonly City[] = [
  { id: 'london', name: 'London', country: 'United Kingdom', latitude: 51.5074, longitude: -0.1278, utcOffsetMinutes: 0 },
  { id: 'lisbon', name: 'Lisbon', country: 'Portugal', latitude: 38.7223, longitude: -9.1393, utcOffsetMinutes: 0 },
  { id: 'paris', name: 'Paris', country: 'France', latitude: 48.8566, longitude: 2.3522, utcOffsetMinutes: 60 },
  { id: 'berlin', name: 'Berlin', country: 'Germany', latitude: 52.52, longitude: 13.405, utcOffsetMinutes: 60 },
  { id: 'rome', name: 'Rome', country: 'Italy', latitude: 41.9028, longitude: 12.4964, utcOffsetMinutes: 60 },
  { id: 'lagos', name: 'Lagos', country: 'Nigeria', latitude: 6.5244, longitude: 3.3792, utcOffsetMinutes: 60 },
  { id: 'cairo', name: 'Cairo', country: 'Egypt', latitude: 30.0444, longitude: 31.2357, utcOffsetMinutes: 120 },
  { id: 'nairobi', name: 'Nairobi', country: 'Kenya', latitude: -1.2921, longitude: 36.8219, utcOffsetMinutes: 180 },
  { id: 'mumbai', name: 'Mumbai', country: 'India', latitude: 19.076, longitude: 72.8777, utcOffsetMinutes: 330 },
  { id: 'tokyo', name: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503, utcOffsetMinutes: 540 },
  { id: 'sydney', name: 'Sydney', country: 'Australia', latitude: -33.8688, longitude: 151.2093, utcOffsetMinutes: 600 },
  { id: 'sao-paulo', name: 'São Paulo', country: 'Brazil', latitude: -23.5505, longitude: -46.6333, utcOffsetMinutes: -180 },
  { id: 'buenos-aires', name: 'Buenos Aires', country: 'Argentina', latitude: -34.6037, longitude: -58.3816, utcOffsetMinutes: -180 },
  { id: 'mexico-city', name: 'Mexico City', country: 'Mexico', latitude: 19.4326, longitude: -99.1332, utcOffsetMinutes: -360 },
  { id: 'new-york', name: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.006, utcOffsetMinutes: -300 },
  { id: 'los-angeles', name: 'Los Angeles', country: 'United States', latitude: 34.0522, longitude: -118.2437, utcOffsetMinutes: -480 },
];

export function findCityById(id: string): City | undefined {
  return CITIES.find((city) => city.id === id);
}

export function formatUtcOffset(minutes: number): string {
  const sign = minutes < 0 ? '-' : '+';
  const abs = Math.abs(minutes);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  return `UTC${sign}${hours}${mins ? `:${String(mins).padStart(2, '0')}` : ''}`;
}

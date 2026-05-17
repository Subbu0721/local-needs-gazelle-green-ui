export type UserLocation = {
  latitude: number;
  longitude: number;
  areaName: string;
  accuracy: number;
};

type NominatimAddress = Partial<Record<
  | 'neighbourhood'
  | 'suburb'
  | 'residential'
  | 'quarter'
  | 'hamlet'
  | 'village'
  | 'town'
  | 'city_district'
  | 'locality'
  | 'county',
  string
>>;

const REVERSE_GEOCODING_ENABLED =
  import.meta.env.VITE_ENABLE_REVERSE_GEOCODING === 'true';

export function getBrowserLocation(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location access is not supported by this browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 25000,
      maximumAge: 0,
    });
  });
}

function cleanAreaName(value?: string | null) {
  if (!value) return '';

  return value
    .replace(/ Mandal/gi, '')
    .replace(/ Municipality/gi, '')
    .replace(/ Municipal Corporation/gi, '')
    .replace(/ Greater Hyderabad/gi, '')
    .replace(/ Hyderabad/gi, '')
    .replace(/ District/gi, '')
    .replace(/ Division/gi, '')
    .trim();
}

function isBadGenericName(value: string) {
  const name = value.toLowerCase().trim();

  const badGenericNames = [
    'telangana',
    'rangareddy',
    'ranga reddy',
    'hyderabad',
    'india',
    'current location',
  ];

  return badGenericNames.includes(name);
}

function pickBestAreaName(address: NominatimAddress, displayName?: string) {
  const candidates = [
    address.neighbourhood,
    address.suburb,
    address.residential,
    address.quarter,
    address.hamlet,
    address.village,
    address.town,
    address.city_district,
    address.locality,
    address.county,
  ]
    .map(cleanAreaName)
    .filter(Boolean)
    .filter((name) => !isBadGenericName(name));

  if (candidates.length > 0) {
    return candidates[0];
  }

  if (displayName) {
    const parts = displayName
      .split(',')
      .map((part) => cleanAreaName(part))
      .filter(Boolean)
      .filter((part) => !isBadGenericName(part));

    if (parts.length > 0) {
      return parts[0];
    }
  }

  return 'Current Location';
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
): Promise<string> {
  if (!REVERSE_GEOCODING_ENABLED) {
    return 'Current Location';
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
      {
        headers: {
          Accept: 'application/json',
        },
      },
    );

    if (!response.ok) {
      throw new Error('Unable to detect area name.');
    }

    const data = await response.json();
    const address = data.address || {};

    return pickBestAreaName(address, data.display_name);
  } catch {
    return 'Current Location';
  }
}

export async function detectUserLocation(): Promise<UserLocation> {
  const position = await getBrowserLocation();

  const latitude = position.coords.latitude;
  const longitude = position.coords.longitude;
  const accuracy = position.coords.accuracy;

  const areaName = await reverseGeocode(latitude, longitude);

  return {
    latitude,
    longitude,
    areaName,
    accuracy,
  };
}

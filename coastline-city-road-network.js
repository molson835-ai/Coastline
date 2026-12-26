// Compact, purposeful road plan for Coastline's walkable city core.
// The city grid ends at the outer block corners. The only longer city road
// is the signed approach that physically connects the city to the island bridge.
export const CITY_ROAD_COORDINATES = Object.freeze([-240, -120, 0, 120, 240]);
export const CITY_ROAD_HALF_LENGTH = 240;
export const CITY_ROAD_MARKING_HALF_LENGTH = 222;

export const CITY_ROAD_PURPOSES = Object.freeze([
  { id: 'west-service-street', kind: 'street', axis: 'north-south', coordinate: -240, start: -240, end: 240, width: 8, purpose: 'west-side service access', destinations: ['Auto Works', 'Coastal Performance', 'Fire Station'] },
  { id: 'west-civic-street', kind: 'street', axis: 'north-south', coordinate: -120, start: -240, end: 240, width: 9, purpose: 'west civic and library access', destinations: ['Fire Station', 'Public Library', 'CITY HALL'] },
  { id: 'central-avenue', kind: 'street', axis: 'north-south', coordinate: 0, start: -240, end: 240, width: 12, purpose: 'central civic and market avenue', destinations: ['CITY HALL', 'MARINA MARKET', 'Harbor Hotel', 'Sunset Diner'] },
  { id: 'east-market-street', kind: 'street', axis: 'north-south', coordinate: 120, start: -240, end: 240, width: 9, purpose: 'market, recreation, and public-safety access', destinations: ['MARINA MARKET', 'Sunset Diner', 'Harbor Police', 'Arcade'] },
  { id: 'east-service-street', kind: 'street', axis: 'north-south', coordinate: 240, start: -240, end: 240, width: 8, purpose: 'east-side service and hospital access', destinations: ['Westside Customs', 'Coastal General Hospital', 'Arcade'] },
  { id: 'north-district-street', kind: 'street', axis: 'east-west', coordinate: -240, start: -240, end: 240, width: 8, purpose: 'north hospitality and recreation access', destinations: ['Harbor Hotel', 'Sunset Diner', 'Arcade'] },
  { id: 'north-service-street', kind: 'street', axis: 'east-west', coordinate: -120, start: -240, end: 240, width: 9, purpose: 'north garage, service, and residential access', destinations: ['Auto Works', 'Westside Customs', 'Coastal Performance', 'Bayview Cottage'] },
  { id: 'central-cross-street', kind: 'street', axis: 'east-west', coordinate: 0, start: -240, end: 240, width: 12, purpose: 'central town and residential connection', destinations: ['CITY HALL', 'MARINA MARKET', 'Auto Works', 'Seabreeze Home'] },
  { id: 'south-civic-street', kind: 'street', axis: 'east-west', coordinate: 120, start: -240, end: 240, width: 9, purpose: 'south civic and service access', destinations: ['CITY HALL', 'MARINA MARKET', 'Harbor Police', 'Public Library'] },
  { id: 'south-service-street', kind: 'street', axis: 'east-west', coordinate: 240, start: -240, end: 240, width: 8, purpose: 'south emergency and culture access', destinations: ['Coastal General Hospital', 'Fire Station', 'Harbor Police', 'Public Library'] },
]);

export const CITY_BRIDGE_APPROACH = Object.freeze({
  id: 'residential-island-bridge-approach',
  kind: 'bridge-approach',
  axis: 'north-south',
  coordinate: 0,
  start: -750,
  end: -240,
  width: 16,
  purpose: 'only marked city exit to the Residential Island bridge',
  destinations: ['Residential Island'],
});

export function getCityRoadRouteLength(route) {
  if (!route || !Number.isFinite(route.start) || !Number.isFinite(route.end)) return 0;
  return Math.abs(route.end - route.start);
}

export function getCityRoadLayout() {
  return {
    coordinates: [...CITY_ROAD_COORDINATES],
    halfLength: CITY_ROAD_HALF_LENGTH,
    streets: CITY_ROAD_PURPOSES.map(route => ({ ...route, destinations: [...route.destinations] })),
    bridgeApproach: { ...CITY_BRIDGE_APPROACH, destinations: [...CITY_BRIDGE_APPROACH.destinations] },
  };
}

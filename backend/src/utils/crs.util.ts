import * as turf from '@turf/turf';
import { AppError } from '../middleware/error.middleware';

export function validateWgs84GeoJson(geometry: any): void {
  if (!geometry || typeof geometry !== 'object' || !geometry.type || !geometry.coordinates) {
    throw new AppError('Invalid GeoJSON geometry: missing type or coordinates.', 400);
  }

  const supportedTypes = ['Point', 'LineString', 'MultiLineString', 'Polygon', 'MultiPolygon'];
  if (!supportedTypes.includes(geometry.type)) {
    throw new AppError(`Unsupported GeoJSON geometry type: ${geometry.type}`, 400);
  }

  const coords = turf.coordAll(geometry);
  if (coords.length === 0) {
    throw new AppError('GeoJSON geometry contains no coordinates.', 400);
  }

  for (const [lng, lat] of coords) {
    if (
      typeof lng !== 'number' ||
      typeof lat !== 'number' ||
      lng < -180 ||
      lng > 180 ||
      lat < -90 ||
      lat > 90
    ) {
      throw new AppError(
        `Invalid WGS84 coordinates [${lng}, ${lat}]. Expected EPSG:4326 [longitude, latitude].`,
        400
      );
    }
  }
}

export function computeAlignmentFootprint(
  geometry: any,
  rowWidthMeters: number
): {
  lengthMeters: number;
  footprintPolygon: any;
  footprintAreaSqm: number;
} {
  validateWgs84GeoJson(geometry);

  if (geometry.type === 'LineString' || geometry.type === 'MultiLineString') {
    const lengthKm = turf.length(turf.feature(geometry), { units: 'kilometers' });
    const lengthMeters = Number((lengthKm * 1000).toFixed(2));
    const halfWidthKm = Math.max(rowWidthMeters, 1) / 2 / 1000;

    const buffered = turf.buffer(turf.feature(geometry), halfWidthKm, { units: 'kilometers' });
    if (!buffered || !buffered.geometry) {
      throw new AppError('Failed to generate Right-of-Way buffer polygon from alignment.', 400);
    }

    const footprintAreaSqm = Number(turf.area(buffered).toFixed(2));
    return {
      lengthMeters,
      footprintPolygon: buffered.geometry,
      footprintAreaSqm,
    };
  }

  if (geometry.type === 'Polygon' || geometry.type === 'MultiPolygon') {
    const polyFeature = turf.feature(geometry);
    const footprintAreaSqm = Number(turf.area(polyFeature).toFixed(2));
    return {
      lengthMeters: 0,
      footprintPolygon: geometry,
      footprintAreaSqm,
    };
  }

  // Point geometry (e.g., bridge, substation, tower) with optional radius buffer
  const radiusKm = Math.max(rowWidthMeters, 5) / 2 / 1000;
  const bufferedPoint = turf.buffer(turf.feature(geometry), radiusKm, { units: 'kilometers' });
  const footprintAreaSqm = bufferedPoint ? Number(turf.area(bufferedPoint).toFixed(2)) : 0;

  return {
    lengthMeters: 0,
    footprintPolygon: bufferedPoint?.geometry ?? geometry,
    footprintAreaSqm,
  };
}

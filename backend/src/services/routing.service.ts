import { AppError } from '../middleware/error.middleware';

export interface RoutePoint {
  lat: number;
  lng: number;
}

export async function generateInfrastructureRoute(params: {
  geometryKind: string;
  waypoints: RoutePoint[];
  useRoadNetworkRouter?: boolean;
}) {
  const { geometryKind, waypoints, useRoadNetworkRouter } = params;

  if (!Array.isArray(waypoints) || waypoints.length < 2) {
    throw new AppError('At least 2 waypoints (start and end) are required to build a route.', 400);
  }

  // Only road alignments may optionally use OSRM road-network routing
  const isRoadProject = geometryKind === 'ROAD_ALIGNMENT';

  if (isRoadProject && useRoadNetworkRouter) {
    try {
      const coordString = waypoints.map((w) => `${w.lng},${w.lat}`).join(';');
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson&alternatives=true`;

      const response = await fetch(osrmUrl);
      if (response.ok) {
        const data = (await response.json()) as {
          code: string;
          routes?: { geometry: any; distance: number; duration: number }[];
        };

        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
          return {
            routingSource: 'OSRM_ROAD_NETWORK',
            attribution: 'Routing data © OpenStreetMap contributors via OSRM',
            alternatives: data.routes.map((r, idx) => ({
              alternativeLabel: idx === 0 ? 'Primary Road Route' : `Alternative Route ${idx + 1}`,
              geometry: r.geometry,
              distanceMeters: Number(r.distance.toFixed(2)),
              estimatedTravelSeconds: Math.round(r.duration),
            })),
          };
        }
      }
    } catch {
      // Fall back cleanly to direct engineer-defined LineString if offline
    }
  }

  // Engineer-defined geometry (mandatory for Railway, Metro, Canal, Transmission, or offline road mode)
  const directLine = {
    type: 'LineString',
    coordinates: waypoints.map((w) => [w.lng, w.lat]),
  };

  return {
    routingSource: 'ENGINEER_DEFINED',
    attribution: 'Engineer-Defined Corridor Geometry (Requires Technical Review)',
    alternatives: [
      {
        alternativeLabel: 'Engineer-Defined Alignment',
        geometry: directLine,
        distanceMeters: null,
        estimatedTravelSeconds: null,
      },
    ],
  };
}

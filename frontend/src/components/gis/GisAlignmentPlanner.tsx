import React, { useState, useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  Polyline,
  CircleMarker,
  useMapEvents,
} from 'react-leaflet';
import {
  Layers,
  Route as RouteIcon,
  Save,
  Trash2,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { AffectedParcelItem } from '../../types/infrasetu.types';

interface GisAlignmentPlannerProps {
  projectId?: string;
  geometryKind?: string;
  defaultStart?: [number, number];
  defaultEnd?: [number, number];
  onImpactCalculated?: (affected: AffectedParcelItem[]) => void;
}

function MapClickHandler({
  enabled,
  onAddPoint,
}: {
  enabled: boolean;
  onAddPoint: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      if (enabled) {
        onAddPoint(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      }
    },
  });
  return null;
}

const COLOR_MAP: Record<string, string> = {
  RED: '#DC2626',
  GREEN: '#16A34A',
  AMBER: '#D97706',
  PURPLE: '#7C3AED',
  GREY: '#64748B',
};

export function GisAlignmentPlanner({
  projectId,
  geometryKind = 'ROAD_ALIGNMENT',
  defaultStart,
  defaultEnd,
  onImpactCalculated,
}: GisAlignmentPlannerProps) {
  const { hasPermission } = useAuth();

  const [baseMap, setBaseMap] = useState<'OSM' | 'SATELLITE'>('OSM');
  const [parcelsGeoJson, setParcelsGeoJson] = useState<any>(null);
  const [savedAlignments, setSavedAlignments] = useState<any[]>([]);
  const [affectedParcels, setAffectedParcels] = useState<AffectedParcelItem[]>([]);
  const [selectedParcelInfo, setSelectedParcelInfo] = useState<any>(null);

  // Interactive Alignment Builder State
  const [drawingMode] = useState<boolean>(Boolean(projectId));
  const [waypoints, setWaypoints] = useState<{ lat: number; lng: number }[]>([]);
  const [alignmentName, setAlignmentName] = useState('Proposed Corridor Alignment A1');
  const [rowWidthMeters, setRowWidthMeters] = useState<number>(30);
  const [useOsrmRoadRouter, setUseOsrmRoadRouter] = useState<boolean>(
    geometryKind === 'ROAD_ALIGNMENT'
  );
  const [previewGeometry, setPreviewGeometry] = useState<any>(null);
  const [routingAttribution, setRoutingAttribution] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // GIS Import State
  const [showImportBox, setShowImportBox] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importName, setImportName] = useState('');
  const [importSourceRef, setImportSourceRef] = useState('');

  // Center on Kavaraipettai / Gummidipoondi (13.3635, 80.1460) where seeded demo parcels live
  const mapCenter: [number, number] = defaultStart || [13.3635, 80.1462];

  async function fetchMapLayers() {
    try {
      const parcelRes = await apiClient.get('/gis/parcels');
      setParcelsGeoJson(parcelRes.data.data);

      if (projectId) {
        const [alignRes, affRes] = await Promise.all([
          apiClient.get(`/gis/projects/${projectId}/alignments`),
          apiClient.get(`/gis/projects/${projectId}/affected-parcels`),
        ]);
        setSavedAlignments(alignRes.data.data || []);
        const affList = affRes.data.data || [];
        setAffectedParcels(affList);
        if (onImpactCalculated) onImpactCalculated(affList);
      }
    } catch {
      // Ignore transient network errors
    }
  }

  useEffect(() => {
    fetchMapLayers();
  }, [projectId]);

  function handleLoadSampleCorridorAcrossParcels() {
    const start = defaultStart || [13.3635, 80.1436];
    const end = defaultEnd || [13.3635, 80.1492];
    const pts = [
      { lat: start[0], lng: start[1] },
      { lat: (start[0] + end[0]) / 2, lng: (start[1] + end[1]) / 2 },
      { lat: end[0], lng: end[1] },
    ];
    setWaypoints(pts);
    setPreviewGeometry({
      type: 'LineString',
      coordinates: pts.map((p) => [p.lng, p.lat]),
    });
    setRoutingAttribution('Engineer-Defined Corridor Geometry across Kavaraipettai Sample Parcels');
  }

  async function handlePreviewRoute() {
    if (waypoints.length < 2) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const res = await apiClient.post('/gis/route/preview', {
        geometryKind,
        waypoints,
        useRoadNetworkRouter: geometryKind === 'ROAD_ALIGNMENT' && useOsrmRoadRouter,
      });
      const alt = res.data.data.alternatives[0];
      setPreviewGeometry(alt.geometry);
      setRoutingAttribution(res.data.data.attribution);
    } catch (err: any) {
      setStatusMessage(err.response?.data?.message || 'Route preview failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveAlignmentAndIntersect() {
    if (!projectId) return;
    const geomToSave =
      previewGeometry ||
      (waypoints.length >= 2
        ? { type: 'LineString', coordinates: waypoints.map((w) => [w.lng, w.lat]) }
        : null);

    if (!geomToSave) {
      setStatusMessage('Click at least 2 points on the map or load the sample corridor first.');
      return;
    }

    setBusy(true);
    setStatusMessage(null);
    try {
      const res = await apiClient.post(`/gis/projects/${projectId}/alignments`, {
        name: alignmentName,
        geometryKind,
        routingSource:
          geometryKind === 'ROAD_ALIGNMENT' && useOsrmRoadRouter
            ? 'OSRM_ROAD_NETWORK'
            : 'ENGINEER_DEFINED',
        rowWidthMeters,
        geometry: geomToSave,
      });

      const count = res.data.data.parcelImpactSummary.totalAffectedParcels;
      const sqm = res.data.data.parcelImpactSummary.totalAffectedAreaSqm;
      setStatusMessage(
        `Alignment saved! PostGIS intersected ${count} cadastral parcel(s) totaling ${sqm} sq.m.`
      );
      await fetchMapLayers();
    } catch (err: any) {
      setStatusMessage(err.response?.data?.message || 'Failed to save alignment.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDatasetImport(e: React.FormEvent) {
    e.preventDefault();
    if (!importFile) return;
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('gisFile', importFile);
      formData.append('datasetName', importName || importFile.name);
      formData.append('sourceReference', importSourceRef || 'Officer GIS Upload');
      formData.append('sourceType', 'USER_UPLOADED');

      const res = await apiClient.post('/gis/datasets/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setStatusMessage(
        `Imported ${res.data.data.importedParcelsCount} cadastral parcel polygons into PostGIS.`
      );
      setShowImportBox(false);
      setImportFile(null);
      await fetchMapLayers();
    } catch (err: any) {
      setStatusMessage(err.response?.data?.message || 'GIS dataset import failed.');
    } finally {
      setBusy(false);
    }
  }

  // Map affected parcel colors by parcelId
  const affectedColorByParcelId = new Map(
    affectedParcels.map((a) => [a.parcelId, COLOR_MAP[a.visualStatusColor] || '#DC2626'])
  );

  return (
    <div className="space-y-4">
      {/* Top GIS Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden text-xs font-semibold">
            <button
              type="button"
              onClick={() => setBaseMap('OSM')}
              className={`px-3 py-1.5 cursor-pointer ${
                baseMap === 'OSM' ? 'bg-[#0F2942] text-white' : 'bg-white text-slate-700'
              }`}
            >
              OpenStreetMap
            </button>
            <button
              type="button"
              onClick={() => setBaseMap('SATELLITE')}
              className={`px-3 py-1.5 cursor-pointer ${
                baseMap === 'SATELLITE' ? 'bg-[#0F2942] text-white' : 'bg-white text-slate-700'
              }`}
            >
              Satellite Imagery
            </button>
          </div>

          <button
            type="button"
            onClick={handleLoadSampleCorridorAcrossParcels}
            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 px-3 py-1.5 rounded-lg cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Load Sample Corridor Across Parcels</span>
          </button>

          {hasPermission('gis:import') && (
            <button
              type="button"
              onClick={() => setShowImportBox(!showImportBox)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import GeoJSON / Shapefile ZIP</span>
            </button>
          )}
        </div>

        {/* Visual Color Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> Proposed Req.
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Under Notice
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Acquired
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-600" /> Legal Stay
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> Cadastral Base
          </span>
        </div>
      </div>

      {/* Optional Dataset Import Drawer */}
      {showImportBox && (
        <form
          onSubmit={handleDatasetImport}
          className="bg-white rounded-xl border border-slate-300 p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              GIS File (.geojson / .zip) *
            </label>
            <input
              type="file"
              accept=".geojson,.json,.zip"
              required
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              className="text-xs w-full border border-slate-300 rounded p-1.5"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Dataset Name</label>
            <input
              type="text"
              value={importName}
              onChange={(e) => setImportName(e.target.value)}
              placeholder="e.g., Village FMB Block B"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Source Reference
            </label>
            <input
              type="text"
              value={importSourceRef}
              onChange={(e) => setImportSourceRef(e.target.value)}
              placeholder="e.g., Survey Dept Upload"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="bg-[#0F2942] text-white text-xs font-semibold py-2 px-4 rounded-lg cursor-pointer"
          >
            {busy ? 'Importing...' : 'Upload to PostGIS'}
          </button>
        </form>
      )}

      {/* Status Alert */}
      {statusMessage && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Project Alignment Controls (Shown when inside a Project) */}
      {projectId && hasPermission('alignment:edit') && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alignment Label
            </label>
            <input
              type="text"
              value={alignmentName}
              onChange={(e) => setAlignmentName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              RoW Width (meters)
            </label>
            <input
              type="number"
              min={1}
              max={300}
              value={rowWidthMeters}
              onChange={(e) => setRowWidthMeters(Number(e.target.value))}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Geometry Mode ({geometryKind})
            </label>
            {geometryKind === 'ROAD_ALIGNMENT' ? (
              <select
                value={useOsrmRoadRouter ? 'OSRM' : 'ENGINEER'}
                onChange={(e) => setUseOsrmRoadRouter(e.target.value === 'OSRM')}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
              >
                <option value="ENGINEER">Engineer-Defined Waypoints</option>
                <option value="OSRM">OSRM Road Network Snap</option>
              </select>
            ) : (
              <div className="text-xs bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200">
                Engineer-Defined Corridor (Non-Road)
              </div>
            )}
          </div>

          <div className="md:col-span-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handlePreviewRoute}
              disabled={busy || waypoints.length < 2}
              className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-3 py-2 rounded-lg disabled:opacity-50 cursor-pointer"
            >
              <RouteIcon className="w-3.5 h-3.5" />
              <span>Preview ({waypoints.length} pts)</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAlignmentAndIntersect}
              disabled={busy || waypoints.length < 2}
              className="inline-flex items-center gap-1 bg-[#0F2942] hover:bg-[#173D63] text-white text-xs font-semibold px-3.5 py-2 rounded-lg disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{busy ? 'Computing...' : 'Save & Intersect Parcels'}</span>
            </button>

            {waypoints.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setWaypoints([]);
                  setPreviewGeometry(null);
                }}
                title="Clear Waypoints"
                className="p-2 text-slate-500 hover:text-red-600 rounded-lg border border-slate-200 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Map + Parcel Inspector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-9 h-[480px] rounded-xl overflow-hidden border border-slate-300 shadow-sm relative">
          <MapContainer center={mapCenter} zoom={16} className="h-full w-full">
            {baseMap === 'OSM' ? (
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
            ) : (
              <TileLayer
                attribution="Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
            )}

            <MapClickHandler
              enabled={drawingMode}
              onAddPoint={(lat, lng) => setWaypoints((prev) => [...prev, { lat, lng }])}
            />

            {/* Cadastral Parcels from PostGIS */}
            {parcelsGeoJson && (
              <GeoJSON
                key={JSON.stringify(affectedParcels.map((a) => a.parcelId + a.visualStatusColor))}
                data={parcelsGeoJson}
                style={(feature) => {
                  const pId = feature?.properties?.id;
                  const affectedColor = pId ? affectedColorByParcelId.get(pId) : undefined;
                  return {
                    color: affectedColor || '#334155',
                    weight: affectedColor ? 3 : 1.5,
                    fillColor: affectedColor || '#94A3B8',
                    fillOpacity: affectedColor ? 0.38 : 0.16,
                  };
                }}
                onEachFeature={(feature, layer) => {
                  layer.on('click', () => {
                    setSelectedParcelInfo(feature.properties);
                  });
                }}
              />
            )}

            {/* Saved Project Alignments & RoW Footprints */}
            {savedAlignments.map((al) => (
              <React.Fragment key={al.id}>
                {al.footprintGeoJson && (
                  <GeoJSON
                    data={al.footprintGeoJson}
                    style={{
                      color: '#0F2942',
                      weight: 2,
                      fillColor: '#0284C7',
                      fillOpacity: 0.25,
                    }}
                  />
                )}
                {al.centerlineGeoJson && (
                  <GeoJSON
                    data={al.centerlineGeoJson}
                    style={{
                      color: '#F59E0B',
                      weight: 4,
                    }}
                  />
                )}
              </React.Fragment>
            ))}

            {/* Active Draft Waypoints */}
            {waypoints.length >= 2 && (
              <Polyline
                positions={waypoints.map((w) => [w.lat, w.lng])}
                pathOptions={{ color: '#F59E0B', weight: 4, dashArray: '6, 6' }}
              />
            )}
            {waypoints.map((w, i) => (
              <CircleMarker
                key={i}
                center={[w.lat, w.lng]}
                radius={6}
                pathOptions={{ color: '#0F2942', fillColor: '#F59E0B', fillOpacity: 1 }}
              />
            ))}
          </MapContainer>

          <div className="bg-white/95 backdrop-blur px-3 py-1.5 text-[11px] text-slate-600 border-t border-slate-200 flex items-center justify-between">
            <span>
              Click on the map to place corridor vertices • Click any cadastral parcel polygon to inspect survey details
            </span>
            {routingAttribution && <span className="font-medium text-slate-800">{routingAttribution}</span>}
          </div>
        </div>

        {/* Right Parcel Inspector Panel */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              <Layers className="w-4 h-4 text-[#0F2942]" />
              <span>Cadastral Parcel Inspector</span>
            </div>

            {selectedParcelInfo ? (
              <div className="space-y-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="font-mono font-bold text-[#0F2942]">
                    {selectedParcelInfo.parcelCode}
                  </div>
                  <div className="text-[11px] text-amber-800 font-semibold mt-0.5">
                    {selectedParcelInfo.dataRecordType} • {selectedParcelInfo.verificationStatus}
                  </div>
                </div>

                <div>
                  <span className="text-slate-500">Survey / Subdivision:</span>{' '}
                  <strong className="text-slate-900">
                    S.No. {selectedParcelInfo.surveyNumber}
                    {selectedParcelInfo.subdivisionNumber
                      ? `/${selectedParcelInfo.subdivisionNumber}`
                      : ''}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Revenue Village:</span>{' '}
                  <strong className="text-slate-900">{selectedParcelInfo.revenueVillage}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Taluk / District:</span>{' '}
                  <strong className="text-slate-900">
                    {selectedParcelInfo.taluk}, {selectedParcelInfo.district}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Classification:</span>{' '}
                  <strong className="text-slate-900">{selectedParcelInfo.landClassification}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Patta Reference:</span>{' '}
                  <strong className="text-slate-900">
                    {selectedParcelInfo.pattaNumber || 'Requires Official Verification'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Geodesic Area:</span>{' '}
                  <strong className="text-slate-900">{selectedParcelInfo.recordedAreaSqm} sq.m</strong>
                </div>
                <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                  <strong>Source:</strong> {selectedParcelInfo.recordSource}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-lg p-4 text-center">
                Select any parcel polygon on the map to inspect its survey number, classification, area, and verification status.
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-start gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Satellite imagery is used for visual context only; ownership is linked strictly from revenue records.
            </span>
          </div>
        </div>
      </div>

      {/* Affected Cadastral Parcels Table */}
      {projectId && affectedParcels.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              PostGIS Spatial Intersection Breakdown ({affectedParcels.length} Affected Parcels)
            </h3>
            <span className="text-xs font-mono text-slate-500">
              Method: WGS84 Geography Spheroid
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Survey No.</th>
                  <th className="py-2.5 px-4">Village</th>
                  <th className="py-2.5 px-4">Classification</th>
                  <th className="py-2.5 px-4 text-right">Original (sq.m)</th>
                  <th className="py-2.5 px-4 text-right">Affected (sq.m)</th>
                  <th className="py-2.5 px-4 text-right">Remaining (sq.m)</th>
                  <th className="py-2.5 px-4 text-right">Impact %</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {affectedParcels.map((ap) => (
                  <tr key={ap.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                      {ap.surveyNumber}
                      {ap.subdivisionNumber ? `/${ap.subdivisionNumber}` : ''}
                    </td>
                    <td className="py-2.5 px-4">{ap.revenueVillage}</td>
                    <td className="py-2.5 px-4">{ap.landClassification}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{ap.originalAreaSqm}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-red-700">
                      {ap.affectedAreaSqm}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono">{ap.remainingAreaSqm}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold">
                      {ap.affectedPercentage}%
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-red-50 text-red-800 border border-red-200 font-semibold text-[11px]">
                        {ap.acquisitionStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

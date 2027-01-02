export type Drawing = {
  id: string;
  name: string;
  points: DrawingPoint[];
};

export type DrawingPoint = {
  timestamp: number;
  value: number;
};

const STORAGE_KEY = "chartDrawings";

export function loadDrawings(chartId: string) {
  return loadAllDrawings()[chartId] ?? [];
}

export function saveDrawings(chartId: string, drawings: Drawing[]) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ ...loadAllDrawings(), [chartId]: drawings }),
  );
}

function loadAllDrawings(): Record<string, Drawing[]> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

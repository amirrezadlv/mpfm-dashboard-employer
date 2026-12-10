/**
 * Index-stride downsampling that always preserves the first and latest live sample
 * so real-time well-test charts never drop the newest telemetry point.
 * Created by Amirreza Dalvand | a.rezadalvand@gmail.com | +989375166637
 */
export function downsample<T>(arr: T[], maxPoints = 400): T[] {
  if (arr.length <= maxPoints) return arr;
  const stride = Math.ceil(arr.length / maxPoints);
  const out: T[] = [];
  let lastPushedIdx = -1;
  for (let i = 0; i < arr.length; i += stride) {
    out.push(arr[i]);
    lastPushedIdx = i;
  }
  if (lastPushedIdx !== arr.length - 1) {
    out.push(arr[arr.length - 1]);
  }
  return out;
}

export function formatTimeLabel(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function formatTimeLabelFull(d: Date): string {
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${mo}-${day} ${formatTimeLabel(d)}`;
}

/** Formats timestamp as HH:MM for <=24h spans, or MM-DD HH:MM for multi-day spans. */
export function formatTimeLabelForSpan(d: Date, spanMinutes: number): string {
  return spanMinutes >= 1440 ? formatTimeLabelFull(d) : formatTimeLabel(d);
}

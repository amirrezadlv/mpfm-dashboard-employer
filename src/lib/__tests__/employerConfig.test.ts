import { describe, expect, it } from "vitest";
import {
  DEFAULT_WELL_META,
  parseMonitorUrlParams,
  buildMonitorUrl,
  addOperationalEvent,
  removeOperationalEvent,
  computeWindowCumulatives,
  type OperationalEvent,
} from "../employerConfig";
import { loadSampleDataset } from "../ingest";

describe("employerConfig — URL params & kiosk lock", () => {
  it("parses well metadata, sheet ID, unit system, theme, and kiosk lock from query string", () => {
    const parsed = parseMonitorUrlParams(
      "?sheet=1abcDEF1234567890&client=POGC&field=South%20Pars&well=SPD1-09&zone=K1-K4&choke=56/64&testType=Clean-Up&lock=1&units=si&theme=dark&gvf=1"
    );
    expect(parsed.sheetId).toBe("1abcDEF1234567890");
    expect(parsed.wellMeta.client).toBe("POGC");
    expect(parsed.wellMeta.field).toBe("South Pars");
    expect(parsed.wellMeta.well).toBe("SPD1-09");
    expect(parsed.wellMeta.zone).toBe("K1-K4");
    expect(parsed.wellMeta.chokeSize).toBe("56/64");
    expect(parsed.wellMeta.testType).toBe("Clean-Up");
    expect(parsed.kioskLocked).toBe(true);
    expect(parsed.unitSystem).toBe("si");
    expect(parsed.darkMode).toBe(true);
    expect(parsed.showGvf).toBe(true);
  });

  it("falls back cleanly to defaults when query string is empty", () => {
    const parsed = parseMonitorUrlParams("");
    expect(parsed.kioskLocked).toBe(false);
    expect(parsed.wellMeta.field).toBe(DEFAULT_WELL_META.field);
    expect(parsed.unitSystem).toBe("oilfield");
    expect(parsed.darkMode).toBe(false);
    expect(parsed.showGvf).toBe(false);
  });

  it("builds a clean shareable kiosk URL preserving well metadata and lock flag", () => {
    const url = buildMonitorUrl("https://amirrezadlv.github.io/mpfm-dashboard-employer/", {
      sheetId: "1jw6nDDPPaWTWYa8mt60qVxY0O7yYixpF18A8wDOTeFQ",
      wellMeta: {
        ...DEFAULT_WELL_META,
        client: "POGC",
        field: "South Pars",
        well: "SPD1-09",
        chokeSize: "56/64",
      },
      kioskLocked: true,
      unitSystem: "oilfield",
      darkMode: false,
      showGvf: false,
    });
    expect(url).toContain("well=SPD1-09");
    expect(url).toContain("choke=56%2F64");
    expect(url).toContain("lock=1");
  });
});

describe("employerConfig — Operational Events & Window Cumulatives", () => {
  it("adds and removes operational events in reverse-chronological order", () => {
    const initial: OperationalEvent[] = [];
    const afterAdd1 = addOperationalEvent(initial, {
      timestamp: "2026-12-10 09:00:00",
      type: "CHOKE",
      choke: "52/64",
      remark: "Stabilized flow period started",
    });
    const afterAdd2 = addOperationalEvent(afterAdd1, {
      timestamp: "2026-12-10 11:30:00",
      type: "SAMPLE",
      choke: "56/64",
      remark: "Wellhead sample collected; BS&W verified",
    });
    expect(afterAdd2).toHaveLength(2);
    expect(afterAdd2[0].choke).toBe("56/64");
    const afterDelete = removeOperationalEvent(afterAdd2, afterAdd2[0].id);
    expect(afterDelete).toHaveLength(1);
    expect(afterDelete[0].choke).toBe("52/64");
  });

  it("computes positive window cumulative oil, gas, and water volumes from sample dataset", () => {
    const { rows } = loadSampleDataset();
    const cum = computeWindowCumulatives(rows, "oilfield");
    expect(cum.oil.value).toBeGreaterThan(50);
    expect(cum.gas.value).toBeGreaterThan(0);
    expect(cum.water.value).toBeGreaterThan(10);
    expect(cum.oil.unit).toBe("SBBL");
    expect(cum.gas.unit).toBe("MSCF");
    expect(cum.water.unit).toBe("SBBL");

    const cumSi = computeWindowCumulatives(rows, "si");
    expect(cumSi.oil.unit).toBe("Sm³");
    expect(cumSi.gas.unit).toBe("kSm³");
  });
});

describe("v2.0 Employer Monitor QC — Live-Tail Downsampling & Window Duration", () => {
  it("always preserves the latest live sample point when downsampling", async () => {
    const { downsample } = await import("../downsample");
    const items = Array.from({ length: 251 }, (_, i) => ({ id: i }));
    const sampled = downsample(items, 100);
    expect(sampled[0].id).toBe(0);
    expect(sampled[sampled.length - 1].id).toBe(250);
    expect(sampled.length).toBeLessThanOrEqual(101);
  });

  it("includes positive window durationHours in computeWindowCumulatives", () => {
    const { rows } = loadSampleDataset();
    const cum = computeWindowCumulatives(rows, "oilfield");
    expect(cum.durationHours).toBeGreaterThan(0);
  });
});

/* =====================================================================
   trialLogger.js  —  THE ENGINEERING TRIAL LOGGER
   ---------------------------------------------------------------------
   Plain English: every time you click "Record Trial" it saves one row
   with the inputs (independent variables) and both outcomes — the
   undeflected CONTROL and the DEFLECTED run — plus the % reduction.
   It also calculates the average and spread (standard deviation)
   across trials, and turns the table into a CSV file for Excel/Sheets.
   ===================================================================== */

const TrialLogger = (function () {

  const STORAGE_KEY = 'pdmc_trials_v1';

  // Column order = CSV column order. [key, header]
  const COLUMNS = [
    ['trial', 'Trial #'],
    ['time', 'Timestamp'],
    ['experiment', 'Experiment'],
    ['asteroid', 'Asteroid'],
    ['diameterM', 'Diameter (m)'],
    ['entrySpeedKms', 'Entry speed (km/s)'],
    ['angleDeg', 'Entry angle (deg)'],
    ['composition', 'Composition'],
    ['densityKgM3', 'Density (kg/m3)'],
    ['leadTimeDays', 'Warning lead time (days)'],
    ['dvMms', 'Push delta-v (mm/s)'],
    ['controlEnergyMt', 'CONTROL energy (Mt TNT)'],
    ['controlOutcome', 'CONTROL outcome'],
    ['controlSevereKm', 'CONTROL severe-damage radius (km)'],
    ['controlCraterKm', 'CONTROL crater diameter (km)'],
    ['controlBlastKpa', 'CONTROL blast at Mountain House (kPa)'],
    ['shiftKm', 'Path shift (km)'],
    ['deflectedOutcome', 'DEFLECTED outcome'],
    ['missAltitudeKm', 'DEFLECTED closest approach altitude (km)'],
    ['deflectedBlastKpa', 'DEFLECTED blast at Mountain House (kPa)'],
    ['deflectedEnergyMt', 'DEFLECTED energy delivered to Earth (Mt)'],
    ['blastReductionPct', '% blast reduction at Mountain House'],
    ['energyReductionPct', '% energy-to-Earth reduction']
  ];

  let trials = load();

  function load() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch (e) { return []; }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(trials)); } catch (e) { /* ignore */ }
  }

  function add(row) {
    row.trial = trials.length ? trials[trials.length - 1].trial + 1 : 1;
    row.time = new Date().toLocaleString('en-US');
    trials.push(row);
    save();
    return row;
  }
  function undo() { trials.pop(); save(); }
  function clear() { trials = []; save(); }
  function all() { return trials.slice(); }

  // Mean and sample standard deviation (the "±" on your board)
  function meanSd(values) {
    const n = values.length;
    if (n === 0) return { n: 0, mean: NaN, sd: NaN };
    const mean = values.reduce((a, b) => a + b, 0) / n;
    const sd = n > 1 ? Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : 0;
    return { n, mean, sd };
  }
  function stats() {
    return {
      blast: meanSd(trials.map(t => t.blastReductionPct)),
      energy: meanSd(trials.map(t => t.energyReductionPct)),
      misses: trials.filter(t => /miss/i.test(t.deflectedOutcome)).length
    };
  }

  // CSV: wrap every value in quotes and double any quotes inside it,
  // so commas in names don't break the columns.
  function csvCell(v) {
    const s = v == null ? '' : String(v);
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function toCSV(rows = trials) {
    const header = COLUMNS.map(c => csvCell(c[1])).join(',');
    const body = rows.map(r => COLUMNS.map(c => csvCell(r[c[0]])).join(','));
    return [header, ...body].join('\r\n');
  }

  function download() {
    const blob = new Blob([toCSV()], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const d = new Date(), z = n => String(n).padStart(2, '0');
    a.download = `asteroid-defense-trials-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  return { COLUMNS, add, undo, clear, all, stats, meanSd, toCSV, csvCell, download };
})();

if (typeof module !== 'undefined') module.exports = TrialLogger;

/* ═══════════════════════════════════════════════
   MonCarnetMuscu — Web Bluetooth Heart Rate (GATT 0x180D)
   Compatible with Amazfit Balance 2 (HR Broadcast) & BLE straps
   ═══════════════════════════════════════════════ */

const HR_SERVICE_UUID = 0x180d;
const HR_MEASUREMENT_UUID = 0x2a37;

export function isWebBluetoothSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.bluetooth && typeof navigator.bluetooth.requestDevice === 'function');
}

/**
 * Parses a standard Bluetooth SIG Heart Rate Measurement (0x2A37) DataView.
 * Bit 0 of flags indicates 8-bit (0) or 16-bit (1) heart rate value format.
 */
export function parseHeartRateMeasurement(dataView) {
  if (!dataView || dataView.byteLength < 2) return null;
  const flags = dataView.getUint8(0);
  const is16Bit = (flags & 0x01) === 1;
  if (is16Bit) {
    if (dataView.byteLength < 3) return null;
    const bpm = dataView.getUint16(1, true);
    return (bpm >= 30 && bpm <= 240) ? bpm : null;
  }
  const bpm = dataView.getUint8(1);
  return (bpm >= 30 && bpm <= 240) ? bpm : null;
}

/**
 * Classifies BPM into training zones relative to estimated HRmax (default 185 bpm).
 */
export function getHeartRateZone(bpm, maxHr = 185) {
  const b = Number(bpm) || 0;
  if (b <= 0) return { zone: 0, label: '—', color: 'var(--label)', isZone2: false };
  const pct = b / Math.max(140, maxHr);
  if (pct < 0.60) return { zone: 1, label: 'Z1 Récup', color: '#60a5fa', isZone2: false };
  if (pct < 0.75) return { zone: 2, label: 'Z2 Endurance', color: 'var(--ok)', isZone2: true };
  if (pct < 0.84) return { zone: 3, label: 'Z3 Tempo', color: 'var(--warn)', isZone2: false };
  if (pct < 0.92) return { zone: 4, label: 'Z4 Seuil', color: '#f97316', isZone2: false };
  return { zone: 5, label: 'Z5 VO2max', color: 'var(--danger)', isZone2: false };
}

/**
 * Aggregates live HR samples into avg/min/max BPM, % time in Zone 2,
 * and aerobic cardiac drift (decoupling % between 1st and 2nd half).
 */
export function computeHrSessionMetrics(samples, maxHr = 185) {
  if (!Array.isArray(samples) || samples.length === 0) {
    return {
      currentBpm: 0,
      avgBpm: 0,
      minBpm: 0,
      maxBpm: 0,
      sampleCount: 0,
      zone2Pct: 0,
      decouplingPct: null,
      durationSec: 0
    };
  }

  let sum = 0;
  let minBpm = Infinity;
  let maxBpm = 0;
  let z2Count = 0;
  for (let i = 0; i < samples.length; i++) {
    const b = samples[i].bpm;
    sum += b;
    if (b < minBpm) minBpm = b;
    if (b > maxBpm) maxBpm = b;
    if (getHeartRateZone(b, maxHr).isZone2) z2Count++;
  }

  const firstTs = samples[0].ts;
  const lastTs = samples[samples.length - 1].ts;
  const durationSec = Math.max(0, Math.round((lastTs - firstTs) / 1000));

  // Compute cardiac drift (aerobic decoupling) once >= 60 s and >= 10 samples
  let decouplingPct = null;
  if (samples.length >= 10 && durationSec >= 60) {
    // Skip initial ramp-up (first 15% when session >= 4 min)
    const startIdx = durationSec >= 240 ? Math.floor(samples.length * 0.15) : 0;
    const steady = samples.slice(startIdx);
    if (steady.length >= 8) {
      const mid = Math.floor(steady.length / 2);
      const firstHalf = steady.slice(0, mid);
      const secondHalf = steady.slice(mid);
      const avg1 = firstHalf.reduce((a, s) => a + s.bpm, 0) / firstHalf.length;
      const avg2 = secondHalf.reduce((a, s) => a + s.bpm, 0) / secondHalf.length;
      if (avg1 > 0) {
        decouplingPct = Math.round(((avg2 - avg1) / avg1) * 1000) / 10;
      }
    }
  }

  return {
    currentBpm: samples[samples.length - 1].bpm,
    avgBpm: Math.round(sum / samples.length),
    minBpm,
    maxBpm,
    sampleCount: samples.length,
    zone2Pct: Math.round((z2Count / samples.length) * 100),
    decouplingPct,
    durationSec
  };
}

/**
 * Stateful BLE Heart Rate controller for Chrome Android / Desktop.
 */
export function createBleHrManager({ onUpdate, onStatusChange } = {}) {
  let device = null;
  let characteristic = null;
  let status = 'disconnected'; // 'disconnected' | 'connecting' | 'connected'
  let deviceName = '';
  let samples = [];
  let targetContext = null; // { mode: 'workout', exIdx, sIdx } | { mode: 'cardioLibre' }

  const notifyStatus = (nextStatus, errorMsg = '') => {
    status = nextStatus;
    if (typeof onStatusChange === 'function') {
      onStatusChange({ status, deviceName, errorMsg, targetContext });
    }
  };

  const handleValueChanged = (event) => {
    const bpm = parseHeartRateMeasurement(event.target?.value);
    if (!bpm) return;
    samples.push({ ts: Date.now(), bpm });
    // Cap at 7200 samples (~2h at 1 Hz)
    if (samples.length > 7200) samples.shift();
    const metrics = computeHrSessionMetrics(samples);
    if (typeof onUpdate === 'function') {
      onUpdate({ bpm, metrics, deviceName, targetContext });
    }
  };

  const handleDisconnected = () => {
    characteristic = null;
    notifyStatus('disconnected');
  };

  async function connect(context = null) {
    if (!isWebBluetoothSupported()) {
      const msg = 'Web Bluetooth non supporté sur ce navigateur (utilisez Chrome sur Android/PC).';
      notifyStatus('disconnected', msg);
      throw new Error(msg);
    }
    targetContext = context;
    samples = [];
    notifyStatus('connecting');
    try {
      device = await navigator.bluetooth.requestDevice({
        filters: [{ services: [HR_SERVICE_UUID] }]
      });
      deviceName = device.name || 'Capteur BLE';
      device.removeEventListener('gattserverdisconnected', handleDisconnected);
      device.addEventListener('gattserverdisconnected', handleDisconnected);

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(HR_SERVICE_UUID);
      characteristic = await service.getCharacteristic(HR_MEASUREMENT_UUID);
      characteristic.addEventListener('characteristicvaluechanged', handleValueChanged);
      await characteristic.startNotifications();
      notifyStatus('connected');
      return { deviceName };
    } catch (err) {
      notifyStatus('disconnected', err?.name === 'NotFoundError' ? '' : (err?.message || 'Connexion BLE annulée'));
      throw err;
    }
  }

  function disconnect() {
    try {
      if (characteristic) {
        characteristic.removeEventListener('characteristicvaluechanged', handleValueChanged);
        characteristic.stopNotifications().catch(() => {});
      }
      if (device && device.gatt && device.gatt.connected) {
        device.gatt.disconnect();
      }
    } catch (_) {}
    characteristic = null;
    device = null;
    notifyStatus('disconnected');
  }

  function resetSamples(nextContext = targetContext) {
    samples = [];
    targetContext = nextContext;
  }

  function getState() {
    return {
      status,
      deviceName,
      targetContext,
      metrics: computeHrSessionMetrics(samples)
    };
  }

  return {
    connect,
    disconnect,
    resetSamples,
    getState,
    isSupported: isWebBluetoothSupported
  };
}

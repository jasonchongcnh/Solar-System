(function (root) {
  'use strict';
  const uint32 = value => Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
  const validId = value => Number.isInteger(value) && value >= 1 && value <= 8;
  const validSide = value => Number.isInteger(value) && value >= 0 && value < 6;
  const newer = (value, previous) => ((value - previous) | 0) > 0;
  function mac(value) {
    if (typeof value !== 'string' || !/^(?:[0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(value)) return null;
    const result = value.toUpperCase();
    return result !== '00:00:00:00:00:00' && result !== 'FF:FF:FF:FF:FF:FF' && !(parseInt(result.slice(0, 2), 16) & 1) ? result : null;
  }
  const endpointKey = endpoint => `${endpoint.id}:${endpoint.side}`;
  const modulePair = (a, b) => [a.id, b.id].sort((x, y) => x - y).join(':');
  const copyEndpoint = endpoint => ({ id: endpoint.id, side: endpoint.side, mac: endpoint.mac });
  function endpoint(value) {
    if (!value || !validId(value.id) || !validSide(value.side)) return null;
    const address = mac(value.mac);
    return address ? { id: value.id, side: value.side, mac: address } : null;
  }
  function create(options = {}) {
    const freshMs = Number.isFinite(options.freshMs) && options.freshMs > 0 ? options.freshMs : 3000;
    const settleMs = Number.isFinite(options.settleMs) && options.settleMs >= 0 ? options.settleMs : 1500;
    const sessionMs = Number.isFinite(options.sessionMs) && options.sessionMs > 0 ? options.sessionMs : 60000;
    const records = new Map(), links = [], used = new Set(), pairs = new Set();
    const autoAnalog = options.autoAnalog === true;
    const adcDelta = Number.isInteger(options.adcDelta) && options.adcDelta > 0 ? options.adcDelta : 120;
    const adcReleaseDelta = Number.isInteger(options.adcReleaseDelta) && options.adcReleaseDelta >= 0 && options.adcReleaseDelta < adcDelta ? options.adcReleaseDelta : Math.floor(adcDelta / 2);
    const coincidenceMs = Number.isFinite(options.coincidenceMs) && options.coincidenceMs > 0 ? options.coincidenceMs : 1500;
    const adcBaselines = new Map(), events = [];
    let adcWindow = null, autoSession = { state: 'monitoring', reason: 'waiting_for_adc_changes', endpoints: null };
    let connected = false, connectionEpoch = 0, serial = 0, session = { state: 'idle', reason: '', endpoints: null };
    function addStored(a, b, metadata) {
      if (!a || !b || a.id === b.id || a.mac === b.mac || used.has(endpointKey(a)) || used.has(endpointKey(b)) || pairs.has(modulePair(a, b))) return null;
      for (const link of links) for (const known of [link.a, link.b]) for (const point of [a, b]) {
        if ((known.id === point.id && known.mac !== point.mac) || (known.mac === point.mac && known.id !== point.id)) return null;
      }
      if (a.id > b.id) [a, b] = [b, a];
      const link = { id: `hall-pair-${++serial}`, a: copyEndpoint(a), b: copyEndpoint(b), active: false, reason: 'confirmation_required', boots: null };
      if (metadata?.method === 'adc') {
        if (!Array.isArray(metadata.baselineRaw) || metadata.baselineRaw.length !== 2 || metadata.baselineRaw.some(raw => !Number.isInteger(raw) || raw <= 0 || raw >= 4095)) return null;
        link.method = 'adc';
        link.baselineRaw = a.id === metadata.a.id ? [...metadata.baselineRaw] : [...metadata.baselineRaw].reverse();
      }
      links.push(link); used.add(endpointKey(a)); used.add(endpointKey(b)); pairs.add(modulePair(a, b));
      return link;
    }
    if (Array.isArray(options.savedLinks)) for (const value of options.savedLinks) {
      if (value && typeof value === 'object') addStored(endpoint(value.a), endpoint(value.b), value);
    }
    function fresh(record, now) {
      return !!record && record.present && record.online && record.epoch === connectionEpoch && record.receivedAt <= now && now - record.receivedAt < freshMs;
    }
    function fail(reason) {
      session = { state: 'error', reason, endpoints: null };
    }
    function linkProblem(link, now, checkBoots) {
      if (!connected) return 'gateway_disconnected';
      for (const [index, point] of [link.a, link.b].entries()) {
        const record = records.get(point.id);
        if (!record || !record.present || !record.online) return 'node_unavailable';
        if (record.mac !== point.mac) return 'module_identity_changed';
        if (checkBoots && link.boots && record.bootId !== link.boots[index]) return 'node_restarted';
        if (!fresh(record, now)) return 'telemetry_stale';
        if (link.method === 'adc') {
          const raw = record.adcRaw?.[point.side];
          if (raw === null || raw === undefined) return 'hall_unavailable';
          if (Math.abs(raw - link.baselineRaw[index]) <= adcReleaseDelta) return 'hall_cleared';
          continue;
        }
        if (!(record.hallValidMask & (1 << point.side))) return 'hall_unavailable';
        if (!(record.hallMask & (1 << point.side))) return 'hall_cleared';
      }
      return '';
    }
    function refreshLinks(now) {
      for (const link of links) if (link.active) {
        const problem = linkProblem(link, now, true);
        if (problem) {
          link.active = false; link.reason = problem;
          if (link.method === 'adc') autoSession = { state: 'monitoring', reason: problem, endpoints: null };
        }
      }
    }
    function refreshSession(now) {
      if (session.state !== 'waiting' && session.state !== 'candidate') return;
      if (!connected) { fail('gateway_disconnected'); return; }
      if (now - session.startedAt >= sessionMs || now < session.startedAt) { fail('pairing_session_expired'); return; }
      for (const [id, record] of records) {
        if (fresh(record, now) && record.hallValidMask && !session.baseline.has(id)) { fail('unexpected_node'); return; }
      }
      for (const [id, baseline] of session.baseline) {
        const record = records.get(id);
        if (!record || !record.present || !record.online) { fail('node_unavailable'); return; }
        if (record.mac !== baseline.mac) { fail('module_identity_changed'); return; }
        if (record.bootId !== baseline.bootId) { fail('node_restarted'); return; }
        if (!fresh(record, now)) { fail('telemetry_stale'); return; }
        if (record.hallValidMask !== baseline.validMask) { fail('hall_unavailable'); return; }
        if (baseline.lastMask & ~record.hallMask) { fail('hall_cleared'); return; }
        const rising = record.hallMask & ~baseline.lastMask;
        if (rising) {
          session.lastChangeAt = now;
          for (let side = 0; side < 6; ++side) if (rising & (1 << side)) {
            session.rises.set(`${id}:${side}`, { id, side, mac: record.mac, bootId: record.bootId });
          }
        }
        baseline.lastMask = record.hallMask;
      }
      const points = [...session.rises.values()];
      if (points.length > 2) { fail('too_many_edges'); return; }
      if (points.length < 2) { session.state = 'waiting'; session.reason = 'waiting_for_two_edges'; session.endpoints = null; return; }
      if (points[0].id === points[1].id) { fail('same_module_edges'); return; }
      if (points.some(point => used.has(endpointKey(point)))) { fail('edge_already_paired'); return; }
      if (pairs.has(modulePair(points[0], points[1]))) { fail('modules_already_paired'); return; }
      if (now - session.lastChangeAt < settleMs) { session.state = 'waiting'; session.reason = 'settling'; session.endpoints = null; return; }
      session.state = 'candidate'; session.reason = 'awaiting_confirmation'; session.endpoints = points;
    }
    // ADC correlations are an inference from two radio reports, not an edge
    // identity handshake. Baselines belong to a specific boot/connection and
    // are observed before a change; unsupported/rail/error samples stay unknown.
    function adcValues(value) {
      if (value.hallMode !== 'analog' || value.hallSampleCurrent === false || !Array.isArray(value.hallAnalog) || value.hallAnalog.length !== 6) return null;
      return value.hallAnalog.map(sample => {
        if (!sample || !Number.isInteger(sample.raw) || sample.raw <= 0 || sample.raw >= 4095) return null;
        if (sample.status === 'ok' && Number.isInteger(sample.mv) && sample.mv >= 0 && sample.mv <= 3300) return sample.raw;
        return sample.status === 'voltage_unavailable' && sample.mv === null ? sample.raw : null;
      });
    }
    function resetAdc(reason = 'waiting_for_adc_changes') {
      adcBaselines.clear(); adcWindow = null;
      autoSession = { state: 'monitoring', reason, endpoints: null };
    }
    function rejectAdc(reason) {
      // A rejected edge must return near its original value before it can
      // participate again; the same displacement cannot become a later pair.
      adcWindow = null;
      autoSession = { state: 'monitoring', reason, endpoints: null };
    }
    function refreshAdc(now, finalize = true) {
      if (!autoAnalog) return;
      if (!connected) { resetAdc('gateway_disconnected'); return; }
      for (const [key, baseline] of adcBaselines) {
        const record = records.get(baseline.id);
        if (!fresh(record, now) || record.identity !== baseline.identity || record.epoch !== baseline.epoch || record.adcRaw?.[baseline.side] === null || record.adcRaw?.[baseline.side] === undefined) {
          adcBaselines.delete(key);
          if (adcWindow?.points.has(key)) rejectAdc(!fresh(record, now) ? 'telemetry_stale' : 'hall_unavailable');
        }
      }
      if (!finalize) return;
      for (const record of records.values()) {
        if (!fresh(record, now) || !record.adcRaw) continue;
        record.adcRaw.forEach((raw, side) => {
          if (raw === null) return;
          const key = `${record.id}:${side}`;
          let baseline = adcBaselines.get(key);
          if (!baseline) {
            // Reset/reconnect while a known pair is still attached must not
            // learn its attached value and mistake the later detach for a new
            // attachment. Keep the saved separated reference for known edges.
            const saved = links.find(link => link.method === 'adc' && [link.a, link.b].some(point => point.id === record.id && point.side === side && point.mac === record.mac));
            const reference = saved ? saved.baselineRaw[saved.a.id === record.id && saved.a.side === side ? 0 : 1] : raw;
            const separated = Math.abs(raw - reference) <= adcReleaseDelta;
            adcBaselines.set(key, { id: record.id, side, raw: separated ? raw : reference, identity: record.identity, epoch: record.epoch, triggered: !separated, observedSeparated: separated });
            return;
          }
          const distance = Math.abs(raw - baseline.raw);
          if (distance <= adcReleaseDelta) {
            if (!baseline.observedSeparated) { baseline.raw = raw; baseline.observedSeparated = true; }
            baseline.triggered = false;
            if (adcWindow?.points.has(key)) rejectAdc('hall_cleared');
            return;
          }
          if (baseline.triggered) {
            const point = adcWindow?.points.get(key);
            if (point && record.sequence !== point.sequence) { point.samples++; point.sequence = record.sequence; }
            return;
          }
          if (distance < adcDelta) return;
          baseline.triggered = true;
          if (adcWindow && now - adcWindow.startedAt > coincidenceMs && adcWindow.points.size < 2) rejectAdc('adc_no_match');
          if (!adcWindow) adcWindow = { startedAt: now, points: new Map() };
          adcWindow.points.set(key, { id: record.id, side, mac: record.mac, bootId: record.bootId, baselineRaw: baseline.raw, sequence: record.sequence, samples: 1 });
          autoSession = { state: 'monitoring', reason: 'adc_collecting', endpoints: null };
        });
      }
      if (!adcWindow) {
        const transient = ['gateway_disconnected', 'telemetry_stale', 'hall_unavailable', 'node_unavailable', 'node_restarted', 'module_identity_changed'];
        if (transient.includes(autoSession.reason) && new Set([...adcBaselines.values()].map(baseline => baseline.id)).size >= 2) {
          autoSession = { state: 'monitoring', reason: 'waiting_for_adc_changes', endpoints: null };
        }
        return;
      }
      const points = [...adcWindow.points.values()];
      if (points.length > 2) { rejectAdc('too_many_edges'); return; }
      if (points.length === 2 && points[0].id === points[1].id) { rejectAdc('same_module_edges'); return; }
      if (now - adcWindow.startedAt < coincidenceMs) return;
      if (points.length !== 2) { rejectAdc('adc_no_match'); return; }
      // More than one accepted sequence per endpoint rejects a lone noisy
      // sample without using the dashboard refresh tick as a sensor sample.
      if (points.some(point => point.samples < 2)) return;
      const [a, b] = points;
      const existing = links.find(link => ((endpointKey(link.a) === endpointKey(a) && endpointKey(link.b) === endpointKey(b)) || (endpointKey(link.a) === endpointKey(b) && endpointKey(link.b) === endpointKey(a))) && link.a.mac === (link.a.id === a.id ? a.mac : b.mac) && link.b.mac === (link.b.id === b.id ? b.mac : a.mac));
      if (existing && existing.method !== 'adc') { rejectAdc('edge_already_paired'); return; }
      const link = existing || addStored(a, b, { method: 'adc', a, baselineRaw: [a.baselineRaw, b.baselineRaw] });
      if (!link) { rejectAdc('edge_already_paired'); return; }
      link.baselineRaw = link.a.id === a.id ? [a.baselineRaw, b.baselineRaw] : [b.baselineRaw, a.baselineRaw];
      link.active = true; link.reason = ''; link.boots = [records.get(link.a.id).bootId, records.get(link.b.id).bootId];
      adcWindow = null;
      autoSession = { state: 'paired', reason: 'adc_paired', endpoints: [copyEndpoint(link.a), copyEndpoint(link.b)] };
      events.push({ type: 'paired', link: publicLink(link) });
    }
    function refresh(now, finalizeAdc = true) { refreshLinks(now); refreshSession(now); refreshAdc(now, finalizeAdc); }
    function update(input, isConnected, now = Date.now()) {
      // A new packet cannot erase an already elapsed observation gap. Revoke
      // confidence against the previous samples before accepting replacements.
      refresh(now, false);
      const nextConnection = isConnected === true;
      if (nextConnection !== connected) { ++connectionEpoch; resetAdc(nextConnection ? 'waiting_for_adc_changes' : 'gateway_disconnected'); }
      connected = nextConnection;
      for (const record of records.values()) { record.present = false; record.online = false; }
      const seen = new Set();
      for (const value of Array.isArray(input) ? input : []) {
        if (!value || !validId(value.id)) continue;
        let previous = records.get(value.id);
        if (seen.has(value.id)) {
          if (previous) { previous.present = true; previous.online = false; }
          continue;
        }
        seen.add(value.id);
        const live = value.source === 'live' && value.status === 'online' && value.pairingEligible !== false;
        if (previous) { previous.present = true; previous.online = live; }
        if (!live) continue;
        const address = mac(value.mac);
        const validMask = value.hallValidMask === undefined ? 63 : value.hallValidMask;
        // An exact/older identity sequence is ignored as a whole: it cannot
        // change Hall state or extend the accepted sample's receipt time.
        if (previous && address === previous.mac && value.bootId === previous.bootId &&
            uint32(value.sequence) && !newer(value.sequence, previous.sequence)) continue;
        if (!address || !uint32(value.bootId) || !value.bootId || !uint32(value.sequence) ||
            !Number.isInteger(value.hallMask) || value.hallMask < 0 || value.hallMask > 63 ||
            !Number.isInteger(validMask) || validMask < 0 || validMask > 63 || (value.hallMask & ~validMask) ||
            !Number.isFinite(value.lastReport) || value.lastReport < 0 || value.lastReport > now || now - value.lastReport >= freshMs) {
          if (previous) previous.online = false;
          continue;
        }
        const identity = `${address}/${value.bootId}`;
        const retired = previous ? previous.retired : new Set();
        if (previous && previous.identity === identity && !newer(value.sequence, previous.sequence)) continue;
        if (retired.has(identity)) continue;
        if (previous && previous.identity !== identity) retired.add(previous.identity);
        records.set(value.id, {
          id: value.id, mac: address, bootId: value.bootId, sequence: value.sequence,
          adcRaw: adcValues(value),
          hallMask: value.hallMask, hallValidMask: validMask, receivedAt: value.lastReport, present: true, online: true, identity, retired, epoch: connectionEpoch
        });
      }
      // IDs are configured labels. The same physical radio MAC appearing under
      // two fresh IDs cannot supply two independent pairing endpoints.
      const aliases = new Set(), addresses = new Map();
      for (const [id, record] of records) if (fresh(record, now)) {
        if (addresses.has(record.mac)) { aliases.add(id); aliases.add(addresses.get(record.mac)); }
        else addresses.set(record.mac, id);
      }
      for (const id of aliases) records.get(id).online = false;
      refresh(now);
      return getSession(now);
    }
    function start(input, isConnected, now = Date.now()) {
      update(input, isConnected, now);
      if (session.state === 'waiting' || session.state === 'candidate') return { ok: false, reason: 'pairing_in_progress' };
      if (!connected) return { ok: false, reason: 'gateway_disconnected' };
      if (autoAnalog && [...records.values()].filter(record => fresh(record, now) && record.adcRaw?.some(raw => raw !== null)).length >= 2) {
        resetAdc(); refreshAdc(now);
        return { ok: true, reason: 'waiting_for_adc_changes' };
      }
      const baseline = new Map();
      for (const [id, record] of records) if (fresh(record, now) && record.hallValidMask) baseline.set(id, {
        mac: record.mac, bootId: record.bootId, lastMask: record.hallMask, validMask: record.hallValidMask
      });
      if (baseline.size < 2) return { ok: false, reason: [...records.values()].filter(record => fresh(record, now)).length >= 2 ? 'hall_unavailable' : 'need_two_live_modules' };
      session = { state: 'waiting', reason: 'waiting_for_two_edges', endpoints: null, startedAt: now, lastChangeAt: now, baseline, rises: new Map() };
      return { ok: true, reason: 'waiting_for_two_edges' };
    }
    function getSession(now = Date.now()) {
      refresh(now);
      if (autoAnalog && session.state === 'idle') return { ...autoSession, endpoints: autoSession.endpoints?.map(copyEndpoint) || null };
      return { state: session.state, reason: session.reason, endpoints: session.endpoints ? session.endpoints.map(point => ({ ...point })) : null };
    }
    function publicLink(link) {
      return { id: link.id, a: copyEndpoint(link.a), b: copyEndpoint(link.b), active: link.active, reason: link.reason, ...(link.method === 'adc' ? { method: 'adc' } : {}) };
    }
    function confirm(now = Date.now()) {
      refresh(now);
      if (session.state !== 'candidate') return { ok: false, reason: session.reason || 'not_ready' };
      const [a, b] = session.endpoints;
      const link = addStored(a, b);
      if (!link) { fail('edge_already_paired'); return { ok: false, reason: session.reason }; }
      link.active = true; link.reason = ''; link.boots = [records.get(link.a.id).bootId, records.get(link.b.id).bootId];
      session = { state: 'idle', reason: '', endpoints: null };
      return { ok: true, reason: '', link: publicLink(link) };
    }
    function getLinks(now = Date.now()) { refresh(now); return links.map(publicLink); }
    function getSide(id, side, now = Date.now()) {
      refresh(now);
      const link = links.find(value => (value.a.id === id && value.a.side === side) || (value.b.id === id && value.b.side === side));
      if (!link) return null;
      const other = link.a.id === id && link.a.side === side ? link.b : link.a;
      return { kind: link.active ? 'paired' : 'pairing_required', neighbor: { id: other.id, side: other.side }, linkId: link.id, ...(link.method === 'adc' ? { method: 'adc' } : {}) };
    }
    function reconfirm(linkId, now = Date.now()) {
      refresh(now);
      const link = links.find(value => value.id === linkId);
      if (!link) return { ok: false, reason: 'link_not_found' };
      const problem = linkProblem(link, now, false);
      if (problem) return { ok: false, reason: problem };
      link.boots = [records.get(link.a.id).bootId, records.get(link.b.id).bootId]; link.active = true; link.reason = '';
      return { ok: true, reason: '', link: publicLink(link) };
    }
    function remove(linkId) {
      const index = links.findIndex(value => value.id === linkId);
      if (index < 0) return { ok: false, reason: 'link_not_found' };
      const [link] = links.splice(index, 1);
      used.delete(endpointKey(link.a)); used.delete(endpointKey(link.b)); pairs.delete(modulePair(link.a, link.b));
      return { ok: true, reason: '' };
    }
    return {
      update, start, getSession, confirm, getLinks, getSide, reconfirm, remove,
      cancelGuided() { session = { state: 'idle', reason: '', endpoints: null }; },
      cancel() { session = { state: 'idle', reason: '', endpoints: null }; resetAdc(); },
      drainEvents() { return events.splice(0); },
      exportSavedLinks() { return links.map(link => ({ a: copyEndpoint(link.a), b: copyEndpoint(link.b), ...(link.method === 'adc' ? { method: 'adc', baselineRaw: [...link.baselineRaw] } : {}) })); }
    };
  }
  root.HallNeighborPairing = Object.freeze({ create });
})(globalThis);

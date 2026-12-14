import assert from 'node:assert/strict';
import '../assets/js/hall-neighbor-pairing.js';

let checks = 0;
function check(value, expected, description) { ++checks; assert.deepEqual(value, expected, description); }
const address = id => `02:00:00:00:00:${String(id).padStart(2, '0')}`;
const record = (id, hallMask = 0, sequence = 1, lastReport = 1000, extra = {}) => ({
  id, source: 'live', status: 'online', mac: address(id), bootId: 100 + id, sequence, hallMask, lastReport, ...extra
});
function fixture(options = {}) {
  const engine = globalThis.HallNeighborPairing.create(options);
  const baseline = [record(1), record(2), record(3)];
  check(engine.start(baseline, true, 1000).ok, true, 'fresh live modules can start operator pairing');
  return { engine, baseline };
}
function rising(engine, at = 1100, extras = []) {
  const readings = [record(1, 1, 2, at), record(2, 8, 2, at), record(3, 0, 2, at), ...extras];
  engine.update(readings, true, at);
  return readings;
}
function pairedFixture() {
  const { engine } = fixture(); const readings = rising(engine);
  check(engine.getSession(2599).state, 'waiting', 'two rising edges must remain stable for full settle time');
  check(engine.getSession(2600).state, 'candidate', 'exactly two distinct modules form a candidate');
  check(engine.getLinks(2600).length, 0, 'candidate never creates a link without explicit confirmation');
  const confirmation = engine.confirm(2600);
  check(confirmation.ok, true, 'explicit operator confirmation creates the pair');
  return { engine, readings, link: confirmation.link };
}
{
  const { engine, link } = pairedFixture();
  check(engine.getSide(1, 0, 2601), { kind: 'paired', neighbor: { id: 2, side: 3 }, linkId: link.id }, 'paired side points to the operator-selected remote edge');
  check(engine.getSide(2, 3, 2601).neighbor, { id: 1, side: 0 }, 'mapping is reciprocal');
  check(engine.getSide(1, 1, 2601), null, 'unmapped sides have no invented identity');
  const saved = engine.exportSavedLinks();
  check(saved, [{ a: { id: 1, side: 0, mac: address(1) }, b: { id: 2, side: 3, mac: address(2) } }], 'saved map contains only explicit endpoint identity');
  const reload = globalThis.HallNeighborPairing.create({ savedLinks: saved });
  reload.update([record(1, 1, 4, 2700), record(2, 8, 4, 2700)], true, 2700);
  check(reload.getLinks(2700)[0].active, false, 'reloaded mapping is never automatically active');
  check(reload.getSide(1, 0, 2700).kind, 'pairing_required', 'saved mapping asks for explicit confirmation');
  check(reload.reconfirm(reload.getLinks(2700)[0].id, 2700).ok, true, 'saved map can be explicitly confirmed with matching fresh Hall states');
}
for (const [description, readings, expected] of [
  ['two rising edges on one module', [record(1, 3, 2, 1100), record(2, 0, 2, 1100), record(3, 0, 2, 1100)], 'same_module_edges'],
  ['three simultaneous rising edges', [record(1, 1, 2, 1100), record(2, 8, 2, 1100), record(3, 1, 2, 1100)], 'too_many_edges'],
  ['unexpected live node joins', [record(1, 1, 2, 1100), record(2, 8, 2, 1100), record(3, 0, 2, 1100), record(4, 0, 1, 1100)], 'unexpected_node'],
  ['baseline module reboots', [record(1, 1, 2, 1100, { bootId: 999 }), record(2, 8, 2, 1100), record(3, 0, 2, 1100)], 'node_restarted'],
  ['baseline module changes MAC', [record(1, 1, 2, 1100, { mac: address(8) }), record(2, 8, 2, 1100), record(3, 0, 2, 1100)], 'module_identity_changed'],
  ['baseline module becomes offline', [record(1, 1, 2, 1100), record(2, 8, 2, 1100, { status: 'offline' }), record(3, 0, 2, 1100)], 'node_unavailable'],
  ['baseline module disappears', [record(1, 1, 2, 1100), record(2, 8, 2, 1100)], 'node_unavailable'],
]) {
  const { engine } = fixture(); engine.update(readings, true, 1100);
  check(engine.getSession(2600).reason, expected, description);
  check(engine.confirm(2600).ok, false, `${description} cannot be confirmed`);
}
{
  const { engine } = fixture(); rising(engine); check(engine.getSession(2600).state, 'candidate', 'candidate is ready before extra change');
  engine.update([record(1, 1, 3, 2700), record(2, 8, 3, 2700), record(3, 1, 3, 2700)], true, 2700);
  check(engine.getSession(2700).reason, 'too_many_edges', 'a third rise after candidate formation invalidates it');
  check(engine.confirm(2700).ok, false, 'third-edge candidate cannot be explicitly confirmed');
}
{
  const { engine } = fixture(); const readings = rising(engine);
  engine.update([record(1, 0, 1, 2000), record(2, 0, 1, 2000), record(3, 63, 1, 2000)], true, 2000);
  check(engine.getSession(2600).state, 'candidate', 'out-of-order packets cannot replace accepted Hall states');
  const replay = readings.map(value => ({ ...value, lastReport: 4000 })); engine.update(replay, true, 4000);
  check(engine.getSession(4100).reason, 'telemetry_stale', 'duplicate sequence cannot extend telemetry freshness');
  check(engine.confirm(4100).ok, false, 'stale observations cannot support confirmation');
}
{
  const { engine } = fixture(); rising(engine);
  engine.update([record(1, 0, 3, 1200), record(2, 8, 3, 1200), record(3, 0, 3, 1200)], true, 1200);
  check(engine.getSession(2600).reason, 'hall_cleared', 'a rising edge that clears during settling invalidates pairing');
}
{
  const engine = globalThis.HallNeighborPairing.create({ sessionMs: 1700 });
  engine.start([record(1), record(2)], true, 1000);
  engine.update([record(1, 1, 2, 1100), record(2, 8, 2, 1100)], true, 1100);
  check(engine.getSession(2600).state, 'candidate', 'session can form a candidate within its deadline');
  check(engine.getSession(2700).reason, 'pairing_session_expired', 'candidate expires at the session deadline');
}
for (const [description, bad] of [
  ['future timestamp', { lastReport: 1001 }], ['stale timestamp', { lastReport: 0 }],
  ['missing sequence', { sequence: undefined }], ['missing boot ID', { bootId: undefined }],
  ['zero boot ID', { bootId: 0 }], ['bad MAC', { mac: 'FF:FF:FF:FF:FF:FF' }],
  ['simulation source', { source: 'simulation' }], ['explicit demo exclusion', { pairingEligible: false }],
  ['bad mask', { hallMask: 64 }], ['invalid node ID', { id: 9 }]
]) {
  const engine = globalThis.HallNeighborPairing.create({ freshMs: 1000 });
  check(engine.start([record(1), record(2, 0, 1, 1000, bad)], true, 1000).ok, false, `${description} cannot establish a baseline`);
}
{
  const point = (id, side) => ({ id, side, mac: address(id) });
  const engine = globalThis.HallNeighborPairing.create({ savedLinks: [
    null, {}, { a: point(1, 0), b: point(1, 1) },
    { a: point(1, 0), b: point(2, 3) },
    { a: point(1, 0), b: point(3, 4) },
    { a: point(1, 1), b: point(2, 4) },
    { a: point(3, 0), b: point(4, 3) },
    { a: point(3, 8), b: point(5, 1) }
  ] });
  check(engine.getLinks(1000).length, 2, 'invalid, same-node, repeated-endpoint and repeated-module-pair saved entries are discarded');
  check(engine.getLinks(1000).every(link => !link.active), true, 'every valid loaded mapping starts unconfirmed');
}
for (const [description, change, reason] of [
  ['detach', values => values.map(value => value.id === 1 ? { ...value, hallMask: 0 } : value), 'hall_cleared'],
  ['reboot', values => values.map(value => value.id === 1 ? { ...value, bootId: 999 } : value), 'node_restarted'],
  ['MAC replacement', values => values.map(value => value.id === 1 ? { ...value, mac: address(8) } : value), 'module_identity_changed'],
  ['offline', values => values.map(value => value.id === 1 ? { ...value, status: 'offline' } : value), 'node_unavailable']
]) {
  const { engine, link } = pairedFixture();
  const next = [record(1, 1, 3, 2700), record(2, 8, 3, 2700), record(3, 0, 3, 2700)];
  engine.update(change(next), true, 2700);
  check(engine.getLinks(2700)[0].reason, reason, `${description} revokes confidence`);
  engine.update([record(1, 1, 4, 2800), record(2, 8, 4, 2800), record(3, 0, 4, 2800)], true, 2800);
  check(engine.getLinks(2800)[0].active, false, `${description} cannot restore confidence by returning to an active mask`);
  if (description !== 'MAC replacement' && description !== 'reboot') check(engine.reconfirm(link.id, 2800).ok, true, 'explicit user reconfirm can restore matching fresh endpoints');
}
for (const extra of [{ hallMask: undefined }, { hallMask: 64 }, { mac: 'invalid' }, { pairingEligible: false }]) {
  const { engine } = pairedFixture();
  engine.update([record(1, 1, 3, 2700, extra), record(2, 8, 3, 2700)], true, 2700);
  check(engine.getLinks(2700)[0].active, false, 'malformed new telemetry immediately revokes prior Hall confidence');
  engine.update([record(1, 1, 4, 2800), record(2, 8, 4, 2800)], true, 2800);
  check(engine.getLinks(2800)[0].active, false, 'fresh valid data cannot undo malformed-snapshot invalidation');
}
{
  const { engine } = pairedFixture();
  engine.update([record(1, 1, 3, 6000), record(2, 8, 3, 6000)], true, 6000);
  check(engine.getLinks(6000)[0].active, false, 'a new snapshot cannot hide an unobserved stale gap between updates');
  const pending = fixture().engine; rising(pending);
  pending.update([record(1, 1, 3, 6000), record(2, 8, 3, 6000), record(3, 0, 3, 6000)], true, 6000);
  check(pending.getSession(6000).reason, 'telemetry_stale', 'new data after a stale gap cannot repair an interrupted pairing session');
}
{
  const saved = [{ a: { id: 1, side: 0, mac: address(1) }, b: { id: 2, side: 3, mac: address(1) } }];
  const engine = globalThis.HallNeighborPairing.create({ savedLinks: saved });
  check(engine.exportSavedLinks().length, 0, 'saved endpoints cannot pair two IDs of one physical MAC');
  check(engine.start([record(1), record(2, 0, 1, 1000, { mac: address(1) })], true, 1000).ok,
    false, 'one physical MAC under two IDs cannot establish two live modules');
  const valid = pairedFixture().engine;
  valid.update([record(1, 1, 3, 2700), record(2, 8, 3, 2700), record(3, 0, 3, 2700, { mac: address(1) })], true, 2700);
  check(valid.getLinks(2700)[0].active, false, 'a new ID alias of a paired physical MAC revokes its confidence');
}
{
  const { engine, readings, link } = pairedFixture();
  engine.update(readings, false, 2700); check(engine.getLinks(2700)[0].reason, 'gateway_disconnected', 'disconnect revokes confidence');
  engine.update(readings, true, 2800);
  check(engine.reconfirm(link.id, 2800).ok, false, 'reconnect requires fresh post-reconnect telemetry, not cached packets');
  engine.update([record(1, 1, 3, 2900), record(2, 8, 3, 2900)], true, 2900);
  check(engine.getLinks(2900)[0].active, false, 'fresh reconnect observations still require explicit reconfirm');
  check(engine.reconfirm(link.id, 2900).ok, true, 'explicit reconfirm after fresh reconnect restores the mapping');
  check(engine.getLinks(5900)[0].active, false, 'a confirmed mapping expires after three seconds without fresh packets');
  engine.update([record(1, 1, 4, 6000), record(2, 8, 4, 6000)], true, 6000);
  check(engine.getLinks(6000)[0].active, false, 'fresh packets cannot undo sticky stale invalidation');
}
{
  const { engine, link } = pairedFixture();
  engine.update([record(1, 1, 3, 2700), record(2, 8, 3, 2700), record(3, 0, 3, 2700)], true, 2700);
  check(engine.start([record(1, 1, 3, 2700), record(2, 8, 3, 2700), record(3, 0, 3, 2700)], true, 2700).ok, true, 'another pairing session can begin with an existing map');
  engine.update([record(1, 3, 4, 2800), record(2, 24, 4, 2800), record(3, 0, 4, 2800)], true, 2800);
  check(engine.getSession(4300).reason, 'modules_already_paired', 'one physical module pair cannot acquire multiple edge mappings');
  engine.cancel(); check(engine.getSession(4300).state, 'idle', 'operator cancellation resets the session');
  check(engine.remove(link.id).ok, true, 'operator can remove an old mapping');
  check(engine.getSide(1, 0, 4300), null, 'removing a mapping frees both endpoints');
  check(engine.exportSavedLinks().length, 0, 'removed mappings are not persisted');
  check(engine.remove(link.id).ok, false, 'removing an unknown link fails clearly');
}
{
  const { engine, link: first } = pairedFixture();
  const baseline = [record(1, 1, 3, 2700), record(2, 8, 3, 2700), record(3, 0, 3, 2700)];
  check(engine.start(baseline, true, 2700).ok, true, 'a mapped module can pair another free edge with a different module');
  engine.update([record(1, 3, 4, 2800), record(2, 8, 4, 2800), record(3, 16, 4, 2800)], true, 2800);
  const second = engine.confirm(4300);
  check(second.ok, true, 'distinct physical module pairs can share a node on different free edges');
  check(engine.getLinks(4300).filter(link => link.active).length, 2, 'multiple explicitly confirmed links retain independent confidence');
  engine.remove(first.id);
  check(engine.getSide(1, 0, 4300), null, 'removing first link frees its edge');
  check(engine.getSide(1, 1, 4300).neighbor.id, 3, 'removing one link leaves the other edge mapping intact');
}
{
  const { engine, link } = pairedFixture();
  engine.update([record(1, 0, 3, 2700), record(2, 8, 3, 2700), record(3, 0, 3, 2700)], true, 2700);
  engine.start([record(1, 0, 3, 2700), record(2, 8, 3, 2700), record(3, 0, 3, 2700)], true, 2700);
  engine.update([record(1, 1, 4, 2800), record(2, 8, 4, 2800), record(3, 16, 4, 2800)], true, 2800);
  check(engine.getSession(4300).reason, 'edge_already_paired', 'an old mapping must be removed before its edge can pair with another node');
  check(engine.remove(link.id).ok, true, 'operator can explicitly free a conflicting saved edge');
}
{
  const { engine, link } = pairedFixture();
  engine.update([record(1, 1, 1, 2700, { bootId: 999 }), record(2, 8, 3, 2700)], true, 2700);
  check(engine.getLinks(2700)[0].active, false, 'new boot ID invalidates existing confidence');
  engine.update([record(1, 1, 2, 2800, { bootId: 999 }), record(2, 8, 4, 2800)], true, 2800);
  check(engine.reconfirm(link.id, 2800).ok, true, 'operator can bind the saved mapping to a fresh rebooted module');
  engine.update([record(1, 0, 999, 2900), record(2, 8, 5, 2900)], true, 2900);
  check(engine.getLinks(2900)[0].active, true, 'a retired boot replay cannot change the currently confirmed module state');
}
{
  const engine = globalThis.HallNeighborPairing.create();
  const unknown = [record(1, 0, 1, 1000, { hallValidMask: 0 }), record(2, 0, 1, 1000, { hallValidMask: 0 })];
  check(engine.start(unknown, true, 1000), { ok: false, reason: 'hall_unavailable' }, 'two live analog nodes with no calibrated presence cannot start pairing');
  check(engine.confirm(2600).ok, false, 'raw analog values without a valid presence bit cannot produce a pair');
}
{
  const engine = globalThis.HallNeighborPairing.create();
  const base = [record(1, 0, 1, 1000, { hallValidMask: 7 }), record(2, 0, 1, 1000, { hallValidMask: 7 }), record(3, 0, 1, 1000, { hallValidMask: 0 })];
  check(engine.start(base, true, 1000).ok, true, 'partly supported analog nodes can pair known sides without inventing unsupported inputs');
  engine.update([record(1, 1, 2, 1100, { hallValidMask: 7 }), record(2, 2, 2, 1100, { hallValidMask: 7 }), record(3, 0, 2, 1100, { hallValidMask: 0 })], true, 1100);
  const result = engine.confirm(2600);
  check(result.ok, true, 'two stable known analog sides can be explicitly paired');
  check(engine.getSide(1, 0, 2600).neighbor, { id: 2, side: 1 }, 'partial validity preserves the correct side mapping');
  check(engine.getSide(1, 3, 2600), null, 'unknown analog sides never acquire an identity');
  engine.update([record(1, 0, 3, 2700, { hallValidMask: 6 }), record(2, 2, 3, 2700, { hallValidMask: 7 })], true, 2700);
  check(engine.getLinks(2700)[0].reason, 'hall_unavailable', 'an active pairing loses confidence when its analog presence becomes unknown');
  engine.update([record(1, 1, 4, 2800, { hallValidMask: 7 }), record(2, 2, 4, 2800, { hallValidMask: 7 })], true, 2800);
  check(engine.getLinks(2800)[0].active, false, 'restoring analog validity cannot silently reactivate an old pairing');
  check(engine.reconfirm(result.link.id, 2800).ok, true, 'explicit reconfirmation can restore two valid analog endpoints');
}
{
  const engine = globalThis.HallNeighborPairing.create();
  engine.start([record(1, 0, 1, 1000, { hallValidMask: 3 }), record(2, 0, 1, 1000, { hallValidMask: 3 })], true, 1000);
  engine.update([record(1, 1, 2, 1100, { hallValidMask: 7 }), record(2, 2, 2, 1100, { hallValidMask: 3 })], true, 1100);
  check(engine.getSession(2600).reason, 'hall_unavailable', 'a change in known analog sides invalidates the baseline instead of becoming a new edge event');
  check(engine.confirm(2600).ok, false, 'a changed analog baseline cannot be confirmed');
}
for (const hallValidMask of [-1, 64, true, '7', 1.5]) {
  const { engine } = pairedFixture();
  engine.update([record(1, 1, 3, 2700, { hallValidMask }), record(2, 8, 3, 2700)], true, 2700);
  check(engine.getLinks(2700)[0].active, false, 'a malformed validity mask revokes confidence');
}
{
  const { engine } = pairedFixture();
  engine.update([record(1, 1, 3, 2700, { hallValidMask: 2 }), record(2, 8, 3, 2700)], true, 2700);
  check(engine.getLinks(2700)[0].active, false, 'a Hall mask cannot claim a magnet on an unknown side');
}
// Automatic ADC pairing deliberately starts from raw samples with no firmware
// zero-field baseline or magnetic-presence mask. Positive and negative changes
// on distinct nodes are correlated in receipt time, then saved without confirm.
const analogRecord = (id, raws = [2500, 2500, 2500], sequence = 1, at = 1000, extra = {}) => record(id, 0, sequence, at, {
  hallValidMask: 0, hallMode: 'analog', hallSampleCurrent: true,
  hallAnalog: Array.from({ length: 6 }, (_, side) => side < 3
    ? { raw: raws[side], mv: 1650, status: 'ok' }
    : { raw: null, mv: null, status: side === 3 ? 'adc2_unsupported' : 'no_adc' }), ...extra
});
function autoFixture() {
  const engine = globalThis.HallNeighborPairing.create({ autoAnalog: true, freshMs: 10000 });
  engine.update([analogRecord(1), analogRecord(2), analogRecord(3)], true, 1000);
  check(engine.getSession(1000).reason, 'waiting_for_adc_changes', 'automatic pairing learns initial live ADC values without presence bits');
  return engine;
}
function autoChange(engine, at = 1100, third = [2500, 2500, 2500], extraA = {}, extraB = {}) {
  engine.update([analogRecord(1, [2700, 2500, 2500], 2, at, extraA), analogRecord(2, [2500, 2300, 2500], 2, at, extraB), analogRecord(3, third, 2, at)], true, at);
}
function autoPaired() {
  const engine = autoFixture(); autoChange(engine);
  check(engine.getLinks(1100).length, 0, 'a single changed ADC packet does not immediately pair');
  engine.update([analogRecord(1, [2700, 2500, 2500], 3, 2100), analogRecord(2, [2500, 2300, 2500], 3, 2100), analogRecord(3, undefined, 3, 2100)], true, 2100);
  check(engine.getLinks(2599).length, 0, 'correlation waits for the full ambiguity window');
  const links = engine.getLinks(2600);
  check(links.length, 1, 'two sustained opposite-polarity ADC changes automatically create one link');
  check(links[0].active, true, 'ADC link is active with hall_valid_mask zero');
  check(links[0].method, 'adc', 'ADC inference is distinct from operator confirmation');
  return engine;
}
{
  const engine = autoPaired();
  check(engine.getSide(1, 0, 2600).neighbor, { id: 2, side: 1 }, 'ADC side mapping identifies both module and actual changed channel');
  check(engine.getSide(2, 1, 2600).method, 'adc', 'ADC mapping is reciprocal and marked as inference');
  check(engine.drainEvents().map(event => event.type), ['paired'], 'automatic pairing emits one persistence event');
  check(engine.drainEvents(), [], 'automatic pairing event is consumed once');
  check(engine.exportSavedLinks()[0].baselineRaw, [2500, 2500], 'ADC baseline evidence is saved in endpoint order');
  const reloaded = globalThis.HallNeighborPairing.create({ autoAnalog: true, savedLinks: engine.exportSavedLinks() });
  reloaded.update([analogRecord(1, [2700, 2500, 2500]), analogRecord(2, [2500, 2300, 2500])], true, 1000);
  check(reloaded.getLinks(1000)[0].active, false, 'loaded ADC mappings do not invent a fresh attachment event');
  check(engine.confirm(2600).ok, false, 'manual confirm remains guarded when no guided candidate exists');
}
for (const [name, a, b, c, expected] of [
  ['small ADC noise', [2550, 2500, 2500], [2500, 2450, 2500], [2500, 2500, 2500], 'waiting_for_adc_changes'],
  ['only one module changes', [2700, 2500, 2500], [2500, 2500, 2500], [2500, 2500, 2500], 'adc_no_match'],
  ['two channels on one module', [2700, 2700, 2500], [2500, 2500, 2500], [2500, 2500, 2500], 'same_module_edges'],
  ['three modules change together', [2700, 2500, 2500], [2500, 2300, 2500], [2700, 2500, 2500], 'too_many_edges']
]) {
  const engine = autoFixture();
  engine.update([analogRecord(1, a, 2, 1100), analogRecord(2, b, 2, 1100), analogRecord(3, c, 2, 1100)], true, 1100);
  engine.update([analogRecord(1, a, 3, 2100), analogRecord(2, b, 3, 2100), analogRecord(3, c, 3, 2100)], true, 2100);
  check(engine.getLinks(2600).length, 0, `${name} cannot create an ADC link`);
  check(engine.getSession(2600).reason, expected, `${name} explains why it did not pair`);
}
{
  const engine = autoFixture();
  engine.update([analogRecord(1, [2700, 2500, 2500], 2, 1100), analogRecord(2, undefined, 2, 1100)], true, 1100);
  engine.update([analogRecord(1, [2700, 2500, 2500], 3, 3100), analogRecord(2, [2500, 2300, 2500], 3, 3100)], true, 3100);
  engine.update([analogRecord(1, [2700, 2500, 2500], 4, 4100), analogRecord(2, [2500, 2300, 2500], 4, 4100)], true, 4100);
  check(engine.getLinks(4600).length, 0, 'changes separated beyond the coincidence window never pair');
}
{
  const engine = autoFixture(); autoChange(engine);
  engine.update([analogRecord(1, [2700, 2500, 2500], 2, 2100), analogRecord(2, [2500, 2300, 2500], 2, 2100)], true, 2100);
  check(engine.getLinks(2600).length, 0, 'duplicate sequences cannot count as sustained ADC observations');
  engine.update([analogRecord(1, undefined, 3, 2700), analogRecord(2, undefined, 3, 2700)], true, 2700);
  check(engine.getLinks(2700).length, 0, 'a voltage pulse that returns to baseline does not become a link');
}
for (const [name, mutation, reason] of [
  ['return to baseline', {}, 'hall_cleared'],
  ['saturation', { hallAnalog: analogRecord(1, [4095, 2500, 2500]).hallAnalog }, 'hall_unavailable'],
  ['failed conversion', { hallAnalog: analogRecord(1).hallAnalog.map((sample, side) => side ? sample : { raw: null, mv: null, status: 'read_error' }) }, 'hall_unavailable'],
  ['stale ADC flag', { hallSampleCurrent: false }, 'hall_unavailable'],
  ['boot change', { bootId: 999 }, 'node_restarted'],
  ['MAC replacement', { mac: address(8) }, 'module_identity_changed'],
  ['offline node', { status: 'offline' }, 'node_unavailable']
]) {
  const engine = autoPaired();
  engine.update([analogRecord(1, name === 'return to baseline' ? undefined : [2700, 2500, 2500], 4, 2700, mutation), analogRecord(2, [2500, 2300, 2500], 4, 2700)], true, 2700);
  check(engine.getLinks(2700)[0].active, false, `${name} invalidates an ADC link`);
  check(engine.getLinks(2700)[0].reason, reason, `${name} keeps its failure reason`);
}
{
  const engine = autoPaired();
  engine.update([analogRecord(1, [2700, 2500, 2500], 4, 2700), analogRecord(2, [2500, 2300, 2500], 4, 2700)], false, 2700);
  check(engine.getLinks(2700)[0].reason, 'gateway_disconnected', 'disconnect revokes ADC confidence');
  engine.update([analogRecord(1, [2700, 2500, 2500], 4, 2700), analogRecord(2, [2500, 2300, 2500], 4, 2700)], true, 2800);
  check(engine.getLinks(2800)[0].active, false, 'cached pre-reconnect data cannot restore an ADC link');
  check(engine.reconfirm(engine.getLinks(2800)[0].id, 2800).ok, false, 'manual reconfirm requires fresh connection-epoch samples');
}
{
  const engine = autoPaired();
  check(engine.getLinks(12100)[0].reason, 'telemetry_stale', 'ADC link expires after the configured freshness limit');
  engine.update([analogRecord(1, undefined, 4, 12200), analogRecord(2, undefined, 4, 12200)], true, 12200);
  check(engine.getSession(12200).reason, 'waiting_for_adc_changes', 'fresh separated ADC baselines clear the stale monitoring message');
  engine.update([analogRecord(1, [2700, 2500, 2500], 5, 12300), analogRecord(2, [2500, 2300, 2500], 5, 12300)], true, 12300);
  engine.update([analogRecord(1, [2700, 2500, 2500], 6, 13300), analogRecord(2, [2500, 2300, 2500], 6, 13300)], true, 13300);
  check(engine.getLinks(13800)[0].active, true, 'fresh separated baselines and a new correlated attachment recover automatically after staleness');
  check(engine.getLinks(13800).length, 1, 'reactivation reuses the same saved ADC map');
}
{
  const engine = autoFixture();
  autoChange(engine, 1100, undefined, { pairingEligible: false });
  check(engine.getLinks(2600).length, 0, 'demo-excluded analog samples cannot supply a pairing endpoint');
  const rawOnly = analogRecord(1).hallAnalog.map(sample => sample.raw === null ? sample : { raw: sample.raw, mv: null, status: 'voltage_unavailable' });
  const noCalibration = globalThis.HallNeighborPairing.create({ autoAnalog: true });
  noCalibration.update([analogRecord(1, undefined, 1, 1000, { hallAnalog: rawOnly }), analogRecord(2)], true, 1000);
  check(noCalibration.start([analogRecord(1, undefined, 1, 1000, { hallAnalog: rawOnly }), analogRecord(2)], true, 1000).ok, true, 'raw ADC pairing does not require calibrated millivolts');
}
{
  const engine = autoFixture(); autoChange(engine);
  engine.update([analogRecord(1, [2700, 2500, 2500], 3, 2100), analogRecord(2, [2500, 2300, 2500], 3, 2100), analogRecord(3, [2700, 2500, 2500], 3, 2100)], true, 2100);
  check(engine.getLinks(2600).length, 0, 'a third endpoint arriving during the full coincidence window cancels the whole correlation');
  check(engine.getSession(2600).reason, 'too_many_edges', 'third-endpoint ambiguity is visible to the operator');
}
{
  const engine = autoFixture(); autoChange(engine);
  const failed = analogRecord(1).hallAnalog.map((sample, side) => side ? sample : { raw: null, mv: null, status: 'read_error' });
  engine.update([analogRecord(1, undefined, 3, 1200, { hallAnalog: failed }), analogRecord(2, undefined, 3, 1200)], true, 1200);
  check(engine.getLinks(2600).length, 0, 'a failed conversion interrupts a pending ADC pair');
  engine.update([analogRecord(1, undefined, 4, 2700), analogRecord(2, undefined, 4, 2700)], true, 2700);
  check(engine.getSession(2700).reason, 'waiting_for_adc_changes', 'fresh recovered ADC samples clear the failed-reading monitoring message');
  engine.update([analogRecord(1, [2700, 2500, 2500], 5, 2800), analogRecord(2, [2500, 2300, 2500], 5, 2800)], true, 2800);
  engine.update([analogRecord(1, [2700, 2500, 2500], 6, 3800), analogRecord(2, [2500, 2300, 2500], 6, 3800)], true, 3800);
  check(engine.getLinks(4300)[0]?.active, true, 'recovered separated ADC readings and a new attachment can pair without a page reload');
}
{
  const engine = autoFixture(); autoChange(engine, 1100, undefined, {}, { mac: address(1) });
  check(engine.getLinks(2600).length, 0, 'two node IDs advertising the same MAC never form an automatic ADC pair');
}
for (const reset of ['start', 'cancel']) {
  const engine = autoPaired(); engine.drainEvents();
  const held = [analogRecord(1, [2700, 2500, 2500], 4, 2700), analogRecord(2, [2500, 2300, 2500], 4, 2700)];
  if (reset === 'start') check(engine.start(held, true, 2700).ok, true, 'restart monitoring accepts fresh held ADC samples');
  else { engine.update(held, true, 2700); engine.cancel(); }
  engine.update([analogRecord(1, [2700, 2500, 2500], 5, 2800), analogRecord(2, [2500, 2300, 2500], 5, 2800)], true, 2800);
  engine.update([analogRecord(1, undefined, 6, 2900), analogRecord(2, undefined, 6, 2900)], true, 2900);
  engine.update([analogRecord(1, undefined, 7, 3900), analogRecord(2, undefined, 7, 3900)], true, 3900);
  check(engine.getLinks(4400)[0].active, false, `${reset} while attached cannot invert attachment and detachment`);
  check(engine.drainEvents().length, 0, `${reset} does not create another ADC event from the held pair or its detachment`);
  engine.update([analogRecord(1, [2700, 2500, 2500], 8, 4500), analogRecord(2, [2500, 2300, 2500], 8, 4500)], true, 4500);
  engine.update([analogRecord(1, [2700, 2500, 2500], 9, 5500), analogRecord(2, [2500, 2300, 2500], 9, 5500)], true, 5500);
  check(engine.getLinks(6000)[0].active, true, `${reset} preserves automatic detection of a later real reattachment`);
}
console.log(`Guided and automatic ADC neighbor pairing passed: ${checks} checks`);

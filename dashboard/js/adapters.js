// Integration adapters. Each one reports "not connected" until an authorised provider is registered.
{
  const ais = { provider: null };
  /* A provider is an object with:
       name, licence            text shown to the user
       search(query)            -> Promise of vessels
       subscribe(query, onData) -> function that stops the updates
     A vessel is { imo, mmsi, name, type, nav_status, lat, lon, heading, speed_kn, draft_m, reported_at, destination, eta, flags[] }.
     Register it with MI.ais.connect(provider). Nothing else in the page needs to change. */
  MI.ais = {
    FIELDS: [['name', 'Vessel name'], ['imo', 'IMO number'], ['mmsi', 'MMSI'], ['type', 'Vessel type'], ['nav_status', 'Navigation status'], ['lat, lon', 'Position'], ['heading', 'Heading'], ['speed_kn', 'Speed'], ['draft_m', 'Draft'], ['reported_at', 'Last reported position'], ['destination', 'Destination'], ['eta', 'Estimated arrival'], ['flags', 'Possible disruption flags']],
    TYPES: ['Container', 'Dry bulk', 'Tanker', 'Gas carrier', 'Car carrier', 'General cargo'], STATUSES: ['Under way', 'At anchor', 'Moored', 'Restricted'],
    status: () => ais.provider ? { state: 'connected', name: ais.provider.name } : { state: 'none' },
    connect(p) { if (typeof p.search !== 'function') throw Error('An AIS provider needs a search function'); ais.provider = p; MI.emit('ais'); },
    // IMO numbers carry a check digit: the last digit of 7×d1 + 6×d2 + … + 2×d6
    classify(q) { q = q.trim(); if (!q) return { kind: 'empty' }; const d = q.replace(/^imo\s*/i, ''); if (/^\d{7}$/.test(d)) { const sum = [...d.slice(0, 6)].reduce((s, c, i) => s + c * (7 - i), 0); return { kind: 'imo', value: d, ok: sum % 10 === +d[6] }; } if (/^\d{9}$/.test(d)) return { kind: 'mmsi', value: d, ok: true }; if (/^\d+$/.test(d)) return { kind: 'number', value: d, ok: false }; return { kind: 'name', value: q, ok: q.length > 1 }; },
    search: q => ais.provider ? ais.provider.search(q) : Promise.resolve({ status: 'not_connected', vessels: [] })
  };
  const val = {};
  MI.valuations = {
    MODULES: [['newbuilding', 'Newbuilding prices', 'Contract prices by ship type and size, with the gap to second-hand values.', 'Million USD per ship'], ['secondhand', 'Second-hand valuations', 'Values for five, ten and fifteen-year-old ships, with a range.', 'Million USD per ship'], ['transactions', 'Sale and purchase deals', 'A searchable list of sales with price, age, buyer region and terms.', 'Deals per week'], ['scrap', 'Scrap steel prices', 'Regional scrap prices that set the floor for recycling offers.', 'USD per tonne'], ['recycling', 'Ship recycling prices', 'Offers per light displacement tonne by recycling region.', 'USD per LDT'], ['history', 'Asset value history', 'Value movements over the cycle, compared with earnings.', 'Index or million USD'], ['curves', 'Depreciation and age curves', 'Value by age against a straight-line book value and scrap floor.', 'Million USD by age']],
    status: id => val[id] ? 'connected' : 'none', connect: (id, p) => { val[id] = p; MI.emit('valuations', id); }
  };
}

/**
 * IDN EVENT COMMAND CENTER — Mode Detail
 * ---------------------------------------
 * Sumber tunggal: window.APP_DATA dari data.js.
 * Fitur: overview, visualisasi, direktori + filter, kartu tugas, peta,
 * denah, tabel sortable, monitoring kesiapan, SOP, wali kelas.
 */
(function () {
  'use strict';

  const DATA = window.APP_DATA;
  if (!DATA) {
    console.error('APP_DATA tidak ditemukan. Pastikan data.js dimuat sebelum app.js.');
    return;
  }

  // ---------- Helpers ----------
  const $ = (id) => document.getElementById(id);
  const esc = (str) => String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const normalize = (s) => String(s || '')
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const STATUS_LABEL = {
    belum_diperiksa: 'Belum diperiksa',
    sedang_dipersiapkan: 'Sedang dipersiapkan',
    siap: 'Siap beroperasi'
  };
  const PLACEHOLDER = 'Tulis detail jobdesk di sini.';

  const LOKASI = DATA.LOKASI || [];
  const JOBDESK = DATA.JOBDESK || {};
  const TIM = DATA.TIM || {};
  const lokasiById = new Map(LOKASI.map(l => [l.id, l]));
  const timById = new Map(Object.entries(TIM));
  const petugas = (DATA.PETUGAS || []).map((p, i) => ({ ...p, _idx: i, _nameNorm: normalize(p.nama) }));
  const schoolIds = new Set(['rooftop', 'resepsionis', 'konsumsi', 'sekolah']);

  // ---------- Jobdesk adapter (kompatibel dengan field "detail" lama) ----------
  function jobdeskKey(p) {
    const j = normalize(p.jobdesk);
    const d = normalize(p.divisi);
    if (j.includes('rooftop')) return d.includes('security') ? 'parkiran' : 'rooftop';
    if (j.includes('resepsionis')) return 'resepsionis';
    if (j.includes('konsumsi')) return 'konsumsi';
    if (j.includes('perlimaan')) return 'perlimaan';
    if (j.includes('villa')) return 'villa';
    if (j.includes('pertigaan')) return 'pertigaan';
    return 'koordinasi';
  }
  function lokasiIdsOf(p) {
    return Array.isArray(p.lokasiIds) && p.lokasiIds.length ? p.lokasiIds : [p.lokasiId].filter(Boolean);
  }
  function jobdeskKeysOf(p) {
    return Array.isArray(p.jobdeskKeys) && p.jobdeskKeys.length ? p.jobdeskKeys : [jobdeskKey(p)];
  }
  function jobdeskInfos(p) {
    if (p.timId && timById.has(p.timId)) return [timById.get(p.timId)];
    return jobdeskKeysOf(p).map(k => JOBDESK[k] || TIM[k]).filter(Boolean);
  }
  function jobdeskFor(p) { return jobdeskInfos(p)[0] || null; }
  function personDetail(p) {
    if (p.detail && p.detail.trim() && p.detail.trim() !== PLACEHOLDER) return p.detail.trim();
    const infos = jobdeskInfos(p);
    return infos.length ? infos.map(j => j.description).join(' · ') : (p.catatan || 'Ikuti arahan koordinator di lokasi penugasan.');
  }
  function tasksHtml(p) {
    const infos = jobdeskInfos(p);
    if (!infos.length) {
      const d = personDetail(p);
      return d ? `<p class="task-detail-text">${esc(d)}</p>` : '';
    }
    if (infos.length === 1) {
      return `<ol class="task-checklist">${infos[0].tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ol>`;
    }
    return infos.map(j => `
      <div class="task-group">
        <p class="task-group-title">${esc(j.name)}</p>
        <ol class="task-checklist">${j.tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
        ${j.catatan ? `<p class="person-card-note"><strong>Catatan:</strong> ${esc(j.catatan)}</p>` : ''}
      </div>`).join('');
  }
  function statusOf(lok) { return lok && STATUS_LABEL[lok.status] ? lok.status : 'belum_diperiksa'; }
  function statusLabel(lok) { return STATUS_LABEL[statusOf(lok)]; }

  // ---------- State ----------
  const searchInput = $('searchInput');
  const suggestionsEl = $('suggestions');
  const myTaskEl = $('myTask');
  const mapMarkersEl = $('mapMarkers');
  const legendEl = $('legend');
  const posListEl = $('posList');
  const filterLokasiEl = $('filterLokasi');
  const filterDivisiEl = $('filterDivisi');
  const filterPosLokasiEl = $('filterPosLokasi');
  const filterPosDivisiEl = $('filterPosDivisi');
  const tableSearchEl = $('tableSearch');
  const tableSortEl = $('tableSort');
  const waliTableBody = $('waliTableBody');
  const locationDialog = $('locationDialog');

  let activeSuggestion = -1;
  let currentMatches = [];
  let selectedPerson = null;
  let activeLokasiFilter = 'all';

  // ---------- Header ----------
  function initHeader() {
    if (!DATA.event) return;
    if ($('eventTanggal') && DATA.event.tanggal) $('eventTanggal').textContent = DATA.event.tanggal;
    if ($('eventSubjudul') && DATA.event.subjudul) {
      $('eventSubjudul').textContent = DATA.event.subjudul + ' — dashboard operasional panitia.';
    }
    document.title = `IDN Event Command Center — ${DATA.event.nama} | IDN Solo`;
  }

  // ---------- Overview ----------
  function renderStats() {
    const divisions = new Set(petugas.map(p => p.divisi || 'Panitia').filter(Boolean));
    const set = (id, value) => { const el = $(id); if (el) el.textContent = value; };
    set('statPetugas', petugas.length);
    set('statLokasi', LOKASI.length);
    set('statDivisi', divisions.size);
    set('statWali', (DATA.WALI_KELAS || []).length);
    const badge = $('petugasCountBadge');
    if (badge) badge.textContent = petugas.length + ' petugas';
    const foot = $('totalPetugasBadge');
    if (foot) foot.textContent = petugas.length + ' orang · ' + divisions.size + ' divisi';
  }

  function barsHtml(rows, total, colorFn) {
    const max = Math.max(1, ...rows.map(r => r.count));
    return rows.map(r => {
      const pct = total ? Math.round((r.count / total) * 100) : 0;
      const width = Math.round((r.count / max) * 100);
      const color = colorFn ? colorFn(r) : '#70ACF1';
      return `
        <div class="chart-row">
          <div class="chart-row-top">
            <span class="chart-name">${esc(r.label)}</span>
            <span class="chart-value"><strong>${r.count}</strong> <span>· ${pct}%</span></span>
          </div>
          <div class="chart-track"><span class="chart-fill" style="width:${width}%;background:${esc(color)};"></span></div>
        </div>`;
    }).join('');
  }

  function renderCharts() {
    const total = petugas.length || 1;
    const lokasiRows = LOKASI.map(l => ({
      label: l.nama,
      count: petugas.filter(p => lokasiIdsOf(p).includes(l.id)).length,
      color: l.warna || '#70ACF1'
    })).sort((a, b) => b.count - a.count || collator.compare(a.label, b.label));
    const byDivisi = new Map();
    for (const p of petugas) {
      const d = p.divisi || 'Panitia';
      byDivisi.set(d, (byDivisi.get(d) || 0) + 1);
    }
    const divisiRows = [...byDivisi.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || collator.compare(a.label, b.label));

    const lokasiTotal = lokasiRows.reduce((sum, r) => sum + r.count, 0) || 1;
    if ($('chartLokasi')) $('chartLokasi').innerHTML = barsHtml(lokasiRows, lokasiTotal, r => r.color);
    if ($('chartDivisi')) $('chartDivisi').innerHTML = barsHtml(divisiRows, total, () => '#005DC2');
  }

  function renderReadiness() {
    const counts = { belum_diperiksa: 0, sedang_dipersiapkan: 0, siap: 0 };
    LOKASI.forEach(l => { counts[statusOf(l)] += 1; });
    const ready = counts.siap;
    const total = LOKASI.length || 1;
    const pct = Math.round((ready / total) * 100);
    if ($('readinessSummary')) {
      $('readinessSummary').innerHTML = `
        <div class="readiness-score">
          <div class="readiness-ring" style="--pct:${pct}%;"><span>${pct}%</span></div>
          <div>
            <p class="readiness-score-title">${ready} dari ${LOKASI.length} lokasi siap</p>
            <p class="readiness-score-sub">${counts.sedang_dipersiapkan} sedang dipersiapkan · ${counts.belum_diperiksa} belum diperiksa</p>
          </div>
        </div>`;
    }
    if ($('readinessList')) {
      $('readinessList').innerHTML = LOKASI.map(l => `
        <div class="readiness-item">
          <span class="loc-dot" style="background:${esc(l.warna || '#70ACF1')};"></span>
          <span class="readiness-name">${esc(l.nama)}</span>
          <span class="status-pill status-${statusOf(l)}">${esc(statusLabel(l))}</span>
        </div>`).join('');
    }
  }

  // ---------- Search / direktori ----------
  function filterCandidates() {
    const lok = filterLokasiEl ? filterLokasiEl.value : 'all';
    const div = filterDivisiEl ? filterDivisiEl.value : 'all';
    return petugas.filter(p =>
      (lok === 'all' || lokasiIdsOf(p).includes(lok)) &&
      (div === 'all' || (p.divisi || 'Panitia') === div)
    );
  }

  function getMatches(query) {
    const q = normalize(query);
    if (!q) return [];
    const scored = [];
    for (const p of filterCandidates()) {
      const name = p._nameNorm;
      let score = 0;
      if (name === q) score = 100;
      else if (name.startsWith(q)) score = 80;
      else if (name.split(' ').some(w => w.startsWith(q))) score = 60;
      else if (name.includes(q)) score = 40;
      else if (normalize(p.divisi).includes(q) || normalize(p.jobdesk).includes(q)) score = 20;
      else if (jobdeskInfos(p).some(j => normalize(j.name).includes(q) || j.tasks.some(t => normalize(t).includes(q)))) score = 18;
      else if (lokasiIdsOf(p).some(id => {
        const l = lokasiById.get(id);
        return l && normalize(l.nama).includes(q);
      })) score = 15;
      if (score > 0) scored.push({ p, score });
    }
    scored.sort((a, b) => b.score - a.score || collator.compare(a.p.nama, b.p.nama));
    return scored.slice(0, 8).map(s => s.p);
  }

  function highlightMatch(name, query) {
    const q = query.trim();
    if (!q) return esc(name);
    const idx = name.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return esc(name);
    return esc(name.slice(0, idx)) + '<mark>' + esc(name.slice(idx, idx + q.length)) + '</mark>' + esc(name.slice(idx + q.length));
  }

  function renderSuggestions(matches, query) {
    currentMatches = matches;
    activeSuggestion = -1;
    if (!suggestionsEl) return;
    if (!query.trim()) {
      suggestionsEl.innerHTML = '';
      suggestionsEl.classList.remove('show');
      return;
    }
    if (!matches.length) {
      suggestionsEl.innerHTML = '<div class="suggestion-empty">Tidak ada petugas yang cocok. Coba kata kunci lain atau ubah filter.</div>';
      suggestionsEl.classList.add('show');
      return;
    }
    suggestionsEl.innerHTML = matches.map((p, i) => {
      const lokNames = lokasiIdsOf(p).map(id => (lokasiById.get(id) || {}).nama).filter(Boolean).join(' + ');
      const meta = esc(p.jobdesk) + (lokNames ? ' · ' + esc(lokNames) : '');
      return `<div class="suggestion-item" role="option" data-index="${i}" aria-selected="false">
        <span class="suggestion-name">${highlightMatch(p.nama, query)}</span>
        <span class="suggestion-meta">${meta}</span>
      </div>`;
    }).join('');
    suggestionsEl.classList.add('show');
  }

  function setActiveSuggestion(index) {
    const items = suggestionsEl ? suggestionsEl.querySelectorAll('.suggestion-item') : [];
    items.forEach((el, i) => {
      const on = i === index;
      el.classList.toggle('active', on);
      el.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    activeSuggestion = index;
  }

  function selectPerson(person) {
    selectedPerson = person;
    if (searchInput) searchInput.value = person.nama;
    if (suggestionsEl) { suggestionsEl.innerHTML = ''; suggestionsEl.classList.remove('show'); }
    renderTaskCard(person);
    highlightLokasi(lokasiIdsOf(person));
    lokasiIdsOf(person).forEach(openPosGroup);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('nama', person.nama);
      history.replaceState(null, '', url.toString());
    } catch (e) { /* ignore */ }
  }

  function clearSelection() {
    selectedPerson = null;
    renderEmptyState();
    clearLokasiHighlight();
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('nama');
      history.replaceState(null, '', url.toString());
    } catch (e) { /* ignore */ }
  }

  // ---------- Kartu tugas ----------
  function renderEmptyState() {
    if (!myTaskEl) return;
    myTaskEl.className = 'my-task empty';
    myTaskEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon" aria-hidden="true">👋</div>
        <div>
          <p class="empty-title">Belum ada petugas dipilih</p>
          <p class="empty-desc">Ketik nama di kolom pencarian. Kartu tugas berisi jobdesk, lokasi, dan rincian tugas akan muncul di sini.</p>
        </div>
      </div>`;
  }

  function renderTaskCard(person) {
    if (!myTaskEl) return;
    const loks = lokasiIdsOf(person).map(id => lokasiById.get(id)).filter(Boolean);
    const lok = loks[0];
    const infos = jobdeskInfos(person);
    const catatan = person.catatan && person.catatan.trim() ? person.catatan : 'Standby di lokasi sesuai arahan koordinator.';
    const jdCatatan = infos.map(j => j.catatan).filter(Boolean).join(' ');
    const status = statusLabel(lok);

    myTaskEl.className = 'my-task';
    myTaskEl.innerHTML = `
      <article class="task-card" aria-label="Tugas ${esc(person.nama)}">
        <div class="task-card-top">
          <div class="task-person">
            <p class="task-label">Kartu tugas kamu</p>
            <h3 class="task-name">${esc(person.nama)}</h3>
            <div class="task-badges">
              <span class="task-divisi">${esc(person.divisi || 'Panitia')}</span>
              ${lok ? `<span class="status-pill status-${statusOf(lok)}">${esc(status)}</span>` : ''}
              ${person.jabatan ? `<span class="badge badge-jabatan">${esc(person.jabatan)}</span>` : ''}
              ${person.timId && timById.has(person.timId) ? `<span class="badge badge-job">${esc(timById.get(person.timId).nama)}</span>` : ''}
              ${loks.length > 1 ? `<span class="badge badge-job">${loks.length} lokasi</span>` : ''}
            </div>
          </div>
          <div class="task-actions">
            <button type="button" class="btn btn-primary" id="btnLihatLokasi">Lihat lokasi</button>
            <button type="button" class="btn btn-ghost" id="btnReset">Ganti nama</button>
          </div>
        </div>

        <div class="task-grid">
          <div class="task-info">
            <p class="task-info-label"><span class="icon" aria-hidden="true">📍</span> Lokasi penugasan</p>
            <p class="task-info-value location">${esc(loks.length ? loks.map(l => l.nama).join(' + ') : (person.lokasiId || '-'))}</p>
            <p class="task-info-sub">${esc(loks.length ? loks.map(l => l.area).filter(Boolean).join(' · ') : 'Lihat peta untuk posisi.')}</p>
          </div>
          <div class="task-info">
            <p class="task-info-label"><span class="icon" aria-hidden="true">📋</span> Tanggung jawab utama</p>
            <p class="task-info-value">${esc(person.jobdesk || '-')}</p>
            <p class="task-info-sub">${esc(infos.length ? infos.map(j => j.description).join(' · ') : 'Sesuai jobdesk yang ditetapkan.')}</p>
          </div>
          <div class="task-info">
            <p class="task-info-label"><span class="icon" aria-hidden="true">🎯</span> Target</p>
            <p class="task-info-value task-target">${esc(infos.length ? infos.map(j => j.objectives).join(' ') : personDetail(person))}</p>
          </div>
        </div>

        <div class="task-detail">
          <p class="task-detail-label">Rincian jobdesk (apa yang harus dilakukan)</p>
          ${tasksHtml(person)}
        </div>

        <div class="task-note">
          <span aria-hidden="true">💡</span>
          <div><strong>Catatan:</strong> ${esc(catatan)}${jdCatatan ? ' ' + esc(jdCatatan) : ''}</div>
        </div>
      </article>`;

    const btnLihat = $('btnLihatLokasi');
    if (btnLihat) btnLihat.addEventListener('click', () => scrollToLokasi(person.lokasiId));
    const btnReset = $('btnReset');
    if (btnReset) btnReset.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      clearSelection();
      if (searchInput) searchInput.focus();
    });
  }

  function scrollToLokasi(lokasiId) {
    highlightLokasi(lokasiId);
    if (filterPosLokasiEl && lokasiById.has(lokasiId)) {
      filterPosLokasiEl.value = lokasiId;
      activeLokasiFilter = lokasiId;
      renderPosList();
    }
    openPosGroup(lokasiId);
    const target = window.innerWidth < 900 ? $('daftar-pos') : $('lokasi');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- Peta ----------
  function buildMarkerGroups() {
    const withMap = LOKASI.filter(l => l.map && typeof l.map.x === 'number');
    const groups = new Map();
    withMap.forEach(l => {
      const key = `${l.map.x}|${l.map.y}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(l);
    });
    return [...groups.values()].map(items => {
      if (items.length === 1) {
        const l = items[0];
        return { ids: [l.id], x: l.map.x, y: l.map.y, warna: l.warna || '#005DC2', ikon: l.ikon || '📍', label: shortLabel(l.nama), title: l.nama, aria: l.nama };
      }
      return {
        ids: items.map(i => i.id), x: items[0].map.x, y: items[0].map.y,
        warna: '#005DC2', ikon: '🏫', label: 'Gedung IDN',
        title: 'Gedung Sekolah IDN (Rooftop, Resepsionis, Konsumsi, Koordinasi)', aria: 'Gedung Sekolah IDN'
      };
    });
  }

  function shortLabel(nama) {
    const n = (nama || '').toLowerCase();
    if (n.includes('rooftop')) return 'Rooftop';
    if (n.includes('resepsionis')) return 'Resepsionis';
    if (n.includes('perlimaan')) return 'Perlimaan';
    if (n.includes('pertigaan')) return 'Pertigaan RW';
    if (n.includes('villa')) return 'Villa Quran';
    if (n.includes('konsumsi')) return 'Konsumsi';
    if (n.includes('sekolah')) return 'Sekolah';
    return nama.split(' ').slice(0, 2).join(' ');
  }

  function renderMarkers() {
    if (!mapMarkersEl) return;
    mapMarkersEl.innerHTML = buildMarkerGroups().map(m => `
      <button type="button" class="map-marker" data-lokasi="${esc(m.ids[0])}" data-lokasi-ids="${esc(m.ids.join(','))}"
        style="left:${m.x}%;top:${m.y}%;" aria-label="Lokasi ${esc(m.aria)}" title="${esc(m.title)}">
        <span class="marker-pin" style="background:${esc(m.warna)};"><span class="marker-pin-inner">${esc(m.ikon)}</span></span>
        <span class="marker-label">${esc(m.label)}</span>
      </button>`).join('');

    mapMarkersEl.querySelectorAll('.map-marker').forEach(btn => {
      btn.addEventListener('click', () => {
        const ids = (btn.getAttribute('data-lokasi-ids') || btn.getAttribute('data-lokasi') || '').split(',').filter(Boolean);
        handleLokasiClick(ids);
      });
    });
  }

  function handleLokasiClick(lokasiIdOrIds) {
    const ids = Array.isArray(lokasiIdOrIds) ? lokasiIdOrIds : [lokasiIdOrIds];
    highlightLokasi(ids);
    openLocationDialog(ids);
    if (ids.length === 1) {
      activeLokasiFilter = ids[0];
      if (filterPosLokasiEl) filterPosLokasiEl.value = ids[0];
      if (filterLokasiEl) filterLokasiEl.value = ids[0];
    } else {
      activeLokasiFilter = 'all';
      if (filterPosLokasiEl) filterPosLokasiEl.value = 'all';
      if (filterLokasiEl) filterLokasiEl.value = 'all';
    }
    renderPosList();
  }

  function highlightLokasi(lokasiIdOrIds) {
    const ids = Array.isArray(lokasiIdOrIds) ? lokasiIdOrIds : (lokasiIdOrIds ? [lokasiIdOrIds] : []);
    const set = new Set(ids);
    const has = set.size > 0;
    const markers = mapMarkersEl ? mapMarkersEl.querySelectorAll('.map-marker') : [];
    markers.forEach(m => {
      const mids = (m.getAttribute('data-lokasi-ids') || m.getAttribute('data-lokasi') || '').split(',').filter(Boolean);
      const match = mids.some(id => set.has(id));
      m.classList.toggle('active', match);
      m.classList.toggle('dimmed', has && !match);
    });
    const items = legendEl ? legendEl.querySelectorAll('.legend-item') : [];
    items.forEach(it => {
      const lids = (it.getAttribute('data-lokasi-ids') || it.getAttribute('data-lokasi') || '').split(',').filter(Boolean);
      it.classList.toggle('active', lids.some(id => set.has(id)));
    });
    const groups = posListEl ? posListEl.querySelectorAll('.pos-group') : [];
    groups.forEach(g => g.classList.toggle('highlight', set.has(g.getAttribute('data-lokasi'))));
  }

  function clearLokasiHighlight() {
    if (mapMarkersEl) mapMarkersEl.querySelectorAll('.map-marker').forEach(m => m.classList.remove('active', 'dimmed'));
    if (legendEl) legendEl.querySelectorAll('.legend-item').forEach(m => m.classList.remove('active'));
    if (posListEl) posListEl.querySelectorAll('.pos-group').forEach(m => m.classList.remove('highlight'));
  }

  function renderLegend() {
    if (!legendEl) return;
    const items = LOKASI.filter(l => l.map);
    const school = items.filter(l => schoolIds.has(l.id));
    const others = items.filter(l => !schoolIds.has(l.id));
    const rendered = [];
    if (school.length) rendered.push({ ids: school.map(s => s.id), nama: 'Gedung IDN (Rooftop/Resepsionis/Konsumsi/Koordinasi)', warna: '#005DC2' });
    others.forEach(l => rendered.push({ ids: [l.id], nama: l.nama, warna: l.warna || '#70ACF1' }));

    legendEl.innerHTML = rendered.map(l => `
      <button type="button" class="legend-item" data-lokasi="${esc(l.ids[0])}" data-lokasi-ids="${esc(l.ids.join(','))}" title="Lihat ${esc(l.nama)}">
        <span class="legend-dot" style="background:${esc(l.warna)};"></span><span>${esc(l.nama)}</span>
      </button>`).join('');

    legendEl.querySelectorAll('.legend-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const ids = (btn.getAttribute('data-lokasi-ids') || btn.getAttribute('data-lokasi') || '').split(',').filter(Boolean);
        if (ids.length === 1 && activeLokasiFilter === ids[0] && !selectedPerson) {
          activeLokasiFilter = 'all';
          if (filterPosLokasiEl) filterPosLokasiEl.value = 'all';
          if (filterLokasiEl) filterLokasiEl.value = 'all';
          clearLokasiHighlight();
          renderPosList();
          return;
        }
        handleLokasiClick(ids);
      });
    });
  }

  // ---------- Dialog detail lokasi ----------
  function openLocationDialog(ids) {
    if (!locationDialog) return;
    const uniq = [...new Set((ids || []).filter(Boolean))];
    if (!uniq.length) return;
    const idSet = new Set(uniq);
    const people = petugas.filter(p => lokasiIdsOf(p).some(id => idSet.has(id)));
    const single = uniq.length === 1;
    const lok = single ? lokasiById.get(uniq[0]) : null;

    $('locDialogIcon').textContent = single ? ((lok && lok.ikon) || '📍') : '🏫';
    $('locDialogKicker').textContent = 'Detail lokasi / pos';
    $('locDialogTitle').textContent = single ? (lok ? lok.nama : uniq[0]) : 'Gedung Sekolah IDN';
    $('locDialogSub').textContent = single
      ? `${lok ? lok.area || '' : ''}${lok && lok.deskripsi ? ' — ' + lok.deskripsi : ''}`
      : 'Rooftop, Resepsionis, Konsumsi, dan Tim Sekolah/Koordinasi (1 area gedung).';

    const groups = [];
    for (const id of uniq) {
      const matches = petugas.filter(p => lokasiIdsOf(p).includes(id));
      if (id === 'rooftop') {
        for (const timId of ['security-parkiran', 'tim-sekolah']) {
          const subset = matches.filter(p => p.timId === timId);
          if (subset.length) groups.push({ lok: timById.get(timId), people: subset });
        }
        const rest = matches.filter(p => !p.timId);
        if (rest.length) groups.push({ lok: lokasiById.get(id), people: rest });
      } else if (matches.length) {
        groups.push({ lok: lokasiById.get(id) || { id, nama: id, ikon: '📍', area: '' }, people: matches });
      }
    }

    $('locDialogBody').innerHTML = `
      <div class="dialog-meta">
        <span class="dialog-count"><strong>${people.length}</strong> petugas</span>
        ${lok ? `<span class="status-pill status-${statusOf(lok)}">${esc(statusLabel(lok))}</span>` : ''}
      </div>
      ${groups.map(g => {
        const jd = timById.get(g.lok.id) || JOBDESK[jobdeskKey(g.people[0])] || null;
        return `<div class="dialog-group">
          <p class="modal-section-title">${esc(g.lok.ikon || '📍')} ${esc(g.lok.nama)} (${g.people.length})</p>
          ${jd ? `<p class="dialog-group-desc">${esc(jd.description)} — ${esc(jd.objectives)}</p>` : ''}
          <ul class="dialog-people">
            ${g.people.map(p => `<li><span class="dialog-person-name">${esc(p.nama)}</span><span class="badge badge-divisi">${esc(p.divisi || 'Panitia')}</span><span class="badge badge-job">${esc(p.jobdesk || '-')}</span></li>`).join('')}
          </ul>
        </div>`;
      }).join('')}
      <button type="button" class="btn btn-primary dialog-action" id="locDialogDetail">Lihat daftar lengkap di bawah</button>`;

    $('locDialogDetail').addEventListener('click', () => {
      locationDialog.close();
      const daftar = $('daftar-pos');
      if (daftar) daftar.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    locationDialog.showModal();
  }

  function wireDialog() {
    if (!locationDialog) return;
    const closeBtn = $('locDialogClose');
    if (closeBtn) closeBtn.addEventListener('click', () => locationDialog.close());
    // Safari fallback for closedby="any" (light dismiss)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const outside = (e, dlg) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      locationDialog.addEventListener('pointerdown', e => { pressedOutside = outside(e, locationDialog); });
      locationDialog.addEventListener('pointerup', e => {
        if (pressedOutside && outside(e, locationDialog)) locationDialog.close();
      });
    }
  }

  // ---------- Daftar per lokasi ----------
  function buildPosGroups() {
    const grouped = new Map();
    for (const p of petugas) {
      for (const id of lokasiIdsOf(p)) {
        if (!grouped.has(id)) grouped.set(id, []);
        grouped.get(id).push(p);
      }
    }
    const ordered = [];
    for (const lok of LOKASI) {
      if (!grouped.has(lok.id)) continue;
      const all = grouped.get(lok.id);
      grouped.delete(lok.id);
      if (lok.id === 'rooftop') {
        for (const timId of ['security-parkiran', 'tim-sekolah']) {
          const people = all.filter(p => p.timId === timId);
          if (!people.length) continue;
          const tm = timById.get(timId);
          ordered.push({
            lokasi: { ...lok, timId, nama: tm.nama, area: tm.fungsi, warna: tm.warna, ikon: tm.ikon, deskripsi: tm.deskripsi || lok.deskripsi },
            people
          });
        }
        const rest = all.filter(p => !p.timId);
        if (rest.length) ordered.push({ lokasi: lok, people: rest });
      } else {
        ordered.push({ lokasi: lok, people: all });
      }
    }
    for (const [id, people] of grouped) {
      ordered.push({ lokasi: { id, nama: id, warna: '#64748B', ikon: '📍', area: '', deskripsi: '' }, people });
    }
    return ordered;
  }

  function fillFilterOptions(select, groups, allLabel) {
    if (!select) return;
    const current = select.value || 'all';
    select.innerHTML = `<option value="all">${esc(allLabel)}</option>` + groups.map(g =>
      `<option value="${esc(g.lokasi.id)}">${esc(g.lokasi.nama)} (${g.people.length})</option>`).join('');
    select.value = current;
  }

  function fillDivisiOptions(select) {
    if (!select) return;
    const current = select.value || 'all';
    const divisi = [...new Set(petugas.map(p => p.divisi || 'Panitia'))].sort(collator.compare);
    select.innerHTML = '<option value="all">Semua divisi</option>' +
      divisi.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join('');
    select.value = current;
  }

  function renderPosList() {
    if (!posListEl) return;
    const lokFilter = filterPosLokasiEl ? filterPosLokasiEl.value : 'all';
    const divFilter = filterPosDivisiEl ? filterPosDivisiEl.value : 'all';
    const groups = buildPosGroups().map(g => ({
      ...g,
      people: g.people.filter(p => divFilter === 'all' || (p.divisi || 'Panitia') === divFilter)
    })).filter(g => g.people.length && (lokFilter === 'all' || g.lokasi.id === lokFilter));

    if (!groups.length) {
      posListEl.innerHTML = '<p class="empty-inline">Tidak ada petugas untuk filter ini.</p>';
      return;
    }

    posListEl.innerHTML = groups.map(g => {
      const lok = g.lokasi;
      const isSelected = selectedPerson && lokasiIdsOf(selectedPerson).includes(lok.id);
      return `
        <article class="pos-group open ${isSelected ? 'highlight' : ''}" data-lokasi="${esc(lok.id)}" ${lok.timId ? `data-tim="${esc(lok.timId)}"` : ''}>
          <button type="button" class="pos-group-header" aria-expanded="true">
            <div class="pos-group-left">
              <span class="loc-dot" style="background:${esc(lok.warna || '#70ACF1')};"></span>
              <div class="pos-group-title-wrap">
                <p class="pos-group-title">${esc(lok.nama)}</p>
                <p class="pos-group-sub">${esc(lok.area || 'Pos panitia')}</p>
              </div>
            </div>
            <div class="pos-group-right">
              <span class="status-pill status-${statusOf(lok)}">${esc(statusLabel(lok))}</span>
              <span class="pos-count">${g.people.length} orang</span>
            </div>
          </button>
          <div class="pos-group-body">
            ${lok.deskripsi ? `<p class="pos-desc">${esc(lok.deskripsi)}</p>` : ''}
            <ul class="pos-people">
              ${g.people.map(p => `<li class="pos-person">
                <div class="pos-person-main">
                  <p class="pos-person-name">${esc(p.nama)}</p>
                  <p class="pos-person-role">${esc(p.divisi || 'Panitia')} · <span class="pos-person-job-inline">${esc(p.jobdesk || '')}</span></p>
                </div>
              </li>`).join('')}
            </ul>
          </div>
        </article>`;
    }).join('');

    posListEl.querySelectorAll('.pos-group-header').forEach(btn => {
      btn.addEventListener('click', () => {
        const group = btn.closest('.pos-group');
        const open = group.classList.toggle('open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) highlightLokasi(group.getAttribute('data-lokasi'));
      });
    });
  }

  function openPosGroup(lokasiId) {
    if (!posListEl || !lokasiId) return;
    const groups = posListEl.querySelectorAll(`.pos-group[data-lokasi="${CSS.escape(lokasiId)}"]`);
    groups.forEach(group => {
      group.classList.add('open', 'highlight');
      const btn = group.querySelector('.pos-group-header');
      if (btn) btn.setAttribute('aria-expanded', 'true');
    });
  }

  // ---------- Tabel semua tugas ----------
  function visibleTableRows() {
    const q = normalize(tableSearchEl ? tableSearchEl.value : '');
    const lokFilter = filterLokasiEl ? filterLokasiEl.value : 'all';
    const divFilter = filterDivisiEl ? filterDivisiEl.value : 'all';
    let rows = petugas.filter(p =>
      (!q || normalize(`${p.nama} ${p.divisi} ${p.jobdesk} ${p.jabatan || ''} ${p.detail || ''} ${lokasiIdsOf(p).map(id => (lokasiById.get(id) || {}).nama || '').join(' ')}`).includes(q)) &&
      (lokFilter === 'all' || lokasiIdsOf(p).includes(lokFilter)) &&
      (divFilter === 'all' || (p.divisi || 'Panitia') === divFilter)
    );
    const sort = tableSortEl ? tableSortEl.value : 'default';
    const key = { nama: 'nama', divisi: 'divisi', jobdesk: 'jobdesk', lokasi: 'lokasi' }[sort];
    if (key) {
      rows = [...rows].sort((a, b) => {
        const av = key === 'lokasi' ? lokasiIdsOf(a).map(id => (lokasiById.get(id) || {}).nama).join(' ') : (a[key] || '');
        const bv = key === 'lokasi' ? lokasiIdsOf(b).map(id => (lokasiById.get(id) || {}).nama).join(' ') : (b[key] || '');
        return collator.compare(av, bv);
      });
    }
    return rows;
  }

  function renderAllTasksTable() {
    const body = $('allTasksBody');
    if (!body) return;
    const rows = visibleTableRows();
    body.innerHTML = rows.length ? rows.map((p, i) => {
      const lokNames = lokasiIdsOf(p).map(id => (lokasiById.get(id) || {}).nama).filter(Boolean).join(' + ');
      return `<tr data-petugas="${p._idx}">
        <td class="col-no" data-label="No" data-value="${i + 1}">${i + 1}</td>
        <th scope="row" class="col-nama" data-label="Nama" data-value="${esc(p.nama)}">${esc(p.nama)}</th>
        <td data-label="Divisi" data-value="${esc(p.divisi || '')}">${esc(p.divisi || '-')}</td>
        <td data-label="Jobdesk" data-value="${esc(p.jobdesk || '')}"><span class="job-pill">${esc(p.jobdesk || '-')}</span>${p.timId && timById.has(p.timId) ? `<br><span class="team-pill">${esc(timById.get(p.timId).nama)}</span>` : ''}${p.jabatan ? `<br><span class="team-pill">${esc(p.jabatan)}</span>` : ''}</td>
        <td data-label="Lokasi" data-value="${esc(lokNames)}">${esc(lokNames || (p.lokasiId || '-'))}</td>
        <td class="col-detail" data-label="Rincian tugas">${esc(personDetail(p))}</td>
      </tr>`;
    }).join('') : '<tr><td colspan="6" class="empty-inline">Tidak ada petugas yang cocok.</td></tr>';

    const status = $('tableStatus');
    if (status) status.textContent = `${rows.length} petugas ditampilkan.`;
  }

  function sortBy(button) {
    const table = $('allTasksTable');
    const tbody = $('allTasksBody');
    if (!table || !tbody || !button) return;
    const th = button.closest('th');
    if (!th) return;
    const dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    for (const header of table.tHead.rows[0].cells) header.removeAttribute('aria-sort');
    th.setAttribute('aria-sort', dir);

    const index = th.cellIndex;
    const type = th.dataset.type || 'text';
    const factor = dir === 'ascending' ? 1 : -1;
    const rows = [...tbody.rows].filter(r => r.cells.length === 6);
    const value = (row) => row.cells[index].dataset.value ?? row.cells[index].textContent.trim();
    rows.sort((a, b) => factor * (type === 'number'
      ? Number(value(a)) - Number(value(b))
      : collator.compare(value(a), value(b))));

    if (typeof tbody.moveBefore === 'function') {
      for (const row of rows) tbody.moveBefore(row, null);
    } else {
      for (const row of rows) tbody.appendChild(row);
    }
    const status = $('tableStatus');
    if (status) status.textContent = `Diurutkan berdasarkan ${button.textContent.trim()}, ${dir === 'ascending' ? 'naik' : 'turun'}.`;
  }

  function wireTableSort() {
    const table = $('allTasksTable');
    if (!table) return;
    table.addEventListener('command', (event) => {
      if (event.command === '--sort') sortBy(event.source);
    });
    if (!('commandForElement' in HTMLButtonElement.prototype)) {
      for (const button of table.tHead.querySelectorAll('button[command="--sort"]')) {
        button.addEventListener('click', () => sortBy(button));
      }
    }
  }

  // ---------- SOP ----------
  function renderSOP() {
    const sop = DATA.SOP || {};
    if ($('sopFlow')) {
      $('sopFlow').innerHTML = (sop.flow || []).map(s => `
        <li class="sop-step">
          <span class="sop-num">${esc(s.no)}</span>
          <div>
            <p class="sop-lokasi">${esc(s.lokasi)}</p>
            <p class="sop-title">${esc(s.title)}</p>
            <p class="sop-desc">${esc(s.desc)}</p>
          </div>
        </li>`).join('');
    }
    if ($('sopHandling')) {
      $('sopHandling').innerHTML = (sop.handling || []).map(h => `
        <article class="handling-card">
          <p class="handling-kondisi">${esc(h.kondisi)}</p>
          <p class="handling-tindakan">${esc(h.tindakan)}</p>
        </article>`).join('');
    }
  }

  // ---------- Wali kelas ----------
  function renderWaliTable() {
    if (!waliTableBody) return;
    waliTableBody.innerHTML = (DATA.WALI_KELAS || []).map(r => `
      <tr>
        <td class="col-no">${esc(r.no)}</td>
        <td class="col-kelas"><span class="pill-kelas">${esc(r.kelas)}</span></td>
        <td>${esc(r.waliKelas)}</td>
        <td>${esc(r.waliAsrama)}</td>
      </tr>`).join('');
  }

  // ---------- Events ----------
  function wireSearch() {
    if (!searchInput) return;
    searchInput.addEventListener('input', e => {
      renderSuggestions(getMatches(e.target.value), e.target.value);
      if (!e.target.value.trim()) clearSelection();
    });
    searchInput.addEventListener('focus', () => {
      if (searchInput.value.trim()) renderSuggestions(getMatches(searchInput.value), searchInput.value);
    });
    searchInput.addEventListener('keydown', e => {
      const items = suggestionsEl ? suggestionsEl.querySelectorAll('.suggestion-item') : [];
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (items.length) setActiveSuggestion(Math.min(activeSuggestion + 1, items.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (items.length) setActiveSuggestion(Math.max(activeSuggestion - 1, 0));
      } else if (e.key === 'Enter') {
        if (activeSuggestion >= 0 && currentMatches[activeSuggestion]) {
          e.preventDefault(); selectPerson(currentMatches[activeSuggestion]);
        } else {
          const matches = getMatches(searchInput.value);
          if (matches.length === 1) { e.preventDefault(); selectPerson(matches[0]); }
        }
      } else if (e.key === 'Escape') {
        if (suggestionsEl) suggestionsEl.classList.remove('show');
      }
    });
    if (suggestionsEl) suggestionsEl.addEventListener('mousedown', e => {
      const item = e.target.closest('.suggestion-item');
      if (!item) return;
      const idx = Number(item.getAttribute('data-index'));
      if (currentMatches[idx]) selectPerson(currentMatches[idx]);
    });
    document.addEventListener('click', e => {
      if (suggestionsEl && !e.target.closest('.search-wrap')) suggestionsEl.classList.remove('show');
    });
    document.addEventListener('keydown', e => {
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (document.activeElement && document.activeElement.tagName) || '';
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || document.activeElement.isContentEditable) return;
        e.preventDefault(); searchInput.focus();
      }
    });
  }

  function wireFilters() {
    [filterLokasiEl, filterDivisiEl].forEach(sel => {
      if (sel) sel.addEventListener('change', () => {
        renderAllTasksTable();
        if (searchInput && searchInput.value.trim()) renderSuggestions(getMatches(searchInput.value), searchInput.value);
      });
    });
    [filterPosLokasiEl, filterPosDivisiEl].forEach(sel => {
      if (sel) sel.addEventListener('change', () => {
        activeLokasiFilter = filterPosLokasiEl ? filterPosLokasiEl.value : 'all';
        renderPosList();
        if (activeLokasiFilter === 'all') {
          if (!selectedPerson) clearLokasiHighlight();
          else highlightLokasi(lokasiIdsOf(selectedPerson));
        } else {
          highlightLokasi(activeLokasiFilter);
          openPosGroup(activeLokasiFilter);
        }
      });
    });
    if (tableSearchEl) tableSearchEl.addEventListener('input', renderAllTasksTable);
    if (tableSortEl) tableSortEl.addEventListener('change', () => {
      const table = $('allTasksTable');
      if (table) for (const h of table.tHead.rows[0].cells) h.removeAttribute('aria-sort');
      renderAllTasksTable();
    });
  }

  function applyDeepLink() {
    try {
      const nama = new URLSearchParams(window.location.search).get('nama');
      if (!nama) return;
      const q = normalize(nama);
      const found = petugas.find(p => p._nameNorm === q) || petugas.find(p => p._nameNorm.includes(q));
      if (found) {
        selectPerson(found);
        setTimeout(() => { const el = $('cari'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 100);
      }
    } catch (e) { /* ignore */ }
  }

  // ---------- Init ----------
  function init() {
    initHeader();
    renderStats();
    renderCharts();
    renderReadiness();
    renderMarkers();
    renderLegend();
    fillFilterOptions(filterLokasiEl, buildPosGroups(), 'Semua lokasi');
    fillFilterOptions(filterPosLokasiEl, buildPosGroups(), 'Semua lokasi');
    fillDivisiOptions(filterDivisiEl);
    fillDivisiOptions(filterPosDivisiEl);
    renderAllTasksTable();
    renderPosList();
    renderSOP();
    renderWaliTable();
    renderEmptyState();
    wireSearch();
    wireFilters();
    wireTableSort();
    wireDialog();
    applyDeepLink();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

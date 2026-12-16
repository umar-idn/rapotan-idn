/**
 * IDN EVENT COMMAND CENTER — Mode Presentasi
 * -------------------------------------------
 * Satu layar: peta + daftar tugas per lokasi. Klik = dialog detail.
 * Sumber tunggal: data.js (sama dengan index.html).
 */
(function () {
  'use strict';

  const DATA = window.APP_DATA;
  if (!DATA) return;

  const $ = (id) => document.getElementById(id);
  const esc = (str) => String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const normalize = (s) => String(s || '')
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

  const LOKASI = DATA.LOKASI || [];
  const JOBDESK = DATA.JOBDESK || {};
  const TIM = DATA.TIM || {};
  const lokasiById = new Map(LOKASI.map(l => [l.id, l]));
  const timById = new Map(Object.entries(TIM));
  const petugas = (DATA.PETUGAS || []).map((p, i) => ({ ...p, _idx: i }));
  const JABATAN_PRIORITY = [
    [/wakil\s*kepala|wakakur|kurikulum/i, 2],
    [/kepala\s*sekolah/i, 1],
    [/\bbk\b/i, 3],
    [/ketua\s*panitia|^ketua$/i, 4],
    [/wakil\s*ketua/i, 5],
    [/sekretaris/i, 6],
    [/bendahara/i, 7],
    [/koordinator\s*divisi/i, 8]
  ];
  function jabatanRank(p) {
    const text = `${p.jabatan || ''} ${p.jobdesk || ''}`;
    for (const [pattern, rank] of JABATAN_PRIORITY) if (pattern.test(text)) return rank;
    return 9;
  }
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const petugasSorted = [...petugas].sort((a, b) => jabatanRank(a) - jabatanRank(b) || collator.compare(a.nama, b.nama));
  const schoolIds = new Set(['rooftop', 'resepsionis', 'konsumsi', 'sekolah']);

  // DOM
  const mapMarkersEl = $('mapMarkers');
  const legendEl = $('legend');
  const assignmentsGridEl = $('assignmentsGrid');
  const modalEl = $('modal');
  const modalCloseEl = $('modalClose');
  const modalIconEl = $('modalIcon');
  const modalKickerEl = $('modalKicker');
  const modalTitleEl = $('modalTitle');
  const modalSubEl = $('modalSub');
  const modalBodyEl = $('modalBody');
  const eventTanggalEl = $('eventTanggal');
  const btnShowWali = $('btnShowWali');
  const btnShowSop = $('btnShowSop');

  let activeIds = null;

  // ---------- Jobdesk adapter ----------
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

  function initHeader() {
    if (DATA.event && eventTanggalEl && DATA.event.tanggal) eventTanggalEl.textContent = DATA.event.tanggal;
    const badge = $('totalPetugasBadge');
    if (badge) badge.textContent = petugas.length + ' petugas · ' + LOKASI.length + ' lokasi';
    document.title = `IDN Event Command Center — Mode Presentasi | IDN Solo`;
  }

  function buildPosGroups() {
    const grouped = new Map();
    for (const p of petugasSorted) {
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

  function shortLabel(nama) {
    const n = (nama || '').toLowerCase();
    if (n.includes('gedung') || n.includes('rooftop') || n.includes('sekolah') || n.includes('resepsionis') || n.includes('konsumsi')) return 'Gedung IDN';
    if (n.includes('perlimaan')) return 'Perlimaan';
    if (n.includes('pertigaan')) return 'Pertigaan RW';
    if (n.includes('villa')) return 'Villa Quran';
    return nama.split(' ').slice(0, 2).join(' ');
  }

  // ---------- Peta ----------
  function renderMarkers() {
    if (!mapMarkersEl) return;
    const withMap = LOKASI.filter(l => l.map && typeof l.map.x === 'number');
    const groups = new Map();
    withMap.forEach(l => {
      const key = `${l.map.x}|${l.map.y}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(l);
    });

    const markers = [];
    groups.forEach(items => {
      if (items.length === 1) {
        const l = items[0];
        markers.push({ ids: [l.id], x: l.map.x, y: l.map.y, warna: l.warna || '#005DC2', ikon: l.ikon || '📍', label: shortLabel(l.nama), title: l.nama, aria: l.nama });
      } else {
        markers.push({
          ids: items.map(i => i.id), x: items[0].map.x, y: items[0].map.y,
          warna: '#005DC2', ikon: '🏫', label: 'Gedung IDN',
          title: 'Gedung Sekolah IDN (Rooftop, Resepsionis, Konsumsi, Koordinasi)', aria: 'Gedung Sekolah IDN'
        });
      }
    });

    mapMarkersEl.innerHTML = markers.map(m => `
      <button type="button" class="map-marker" data-lokasi-ids="${esc(m.ids.join(','))}"
        style="left:${m.x}%;top:${m.y}%; color:${esc(m.warna)};"
        aria-label="Lokasi ${esc(m.aria)}" title="${esc(m.title)}">
        <span class="marker-pulse" style="background:${esc(m.warna)};"></span>
        <span class="marker-pin" style="background:${esc(m.warna)};"><span class="marker-pin-inner">${esc(m.ikon)}</span></span>
        <span class="marker-label">${esc(m.label)}</span>
      </button>`).join('');

    mapMarkersEl.querySelectorAll('.map-marker').forEach(btn => {
      btn.addEventListener('click', () => {
        openLocationModal((btn.getAttribute('data-lokasi-ids') || '').split(',').filter(Boolean));
      });
    });
  }

  function highlightMap(ids) {
    activeIds = ids && ids.length ? ids : null;
    const set = new Set(activeIds || []);
    mapMarkersEl.querySelectorAll('.map-marker').forEach(m => {
      const mids = (m.getAttribute('data-lokasi-ids') || '').split(',').filter(Boolean);
      const match = mids.some(id => set.has(id));
      m.classList.toggle('active', match);
      m.classList.toggle('dimmed', set.size > 0 && !match);
    });
    legendEl.querySelectorAll('.legend-item').forEach(it => {
      const lids = (it.getAttribute('data-lokasi-ids') || '').split(',').filter(Boolean);
      it.classList.toggle('active', lids.some(id => set.has(id)));
    });
    assignmentsGridEl.querySelectorAll('.loc-card').forEach(card => {
      card.classList.toggle('active', set.has(card.getAttribute('data-lokasi')));
    });
  }

  // ---------- Legend ----------
  function renderLegend() {
    const items = LOKASI.filter(l => l.map);
    const school = items.filter(l => schoolIds.has(l.id));
    const others = items.filter(l => !schoolIds.has(l.id));
    const rendered = [];
    if (school.length) rendered.push({ ids: school.map(s => s.id), nama: 'Gedung IDN (Rooftop/Resepsionis/Konsumsi/Koordinasi)', warna: '#005DC2' });
    others.forEach(l => rendered.push({ ids: [l.id], nama: l.nama, warna: l.warna || '#70ACF1' }));

    legendEl.innerHTML = rendered.map(l => `
      <button type="button" class="legend-item" data-lokasi-ids="${esc(l.ids.join(','))}">
        <span class="legend-dot" style="background:${esc(l.warna)};"></span><span>${esc(l.nama)}</span>
      </button>`).join('');

    legendEl.querySelectorAll('.legend-item').forEach(btn => {
      btn.addEventListener('click', () => {
        openLocationModal((btn.getAttribute('data-lokasi-ids') || '').split(',').filter(Boolean));
      });
    });
  }

  // ---------- Daftar petugas per lokasi ----------
  function renderAssignments() {
    const groups = buildPosGroups();
    assignmentsGridEl.innerHTML = groups.map(g => {
      const lok = g.lokasi;
      const peopleHtml = g.people.map(p => `
        <li class="person-row" data-person-idx="${p._idx}" role="button" tabindex="0">
          <div class="person-main">
            <p class="person-name">${esc(p.nama)}</p>
            <p class="person-divisi">${esc(p.divisi || 'Panitia')}${p.jabatan && p.jabatan !== 'Anggota / Petugas' ? ' · ' + esc(p.jabatan) : ''}</p>
          </div>
          <p class="person-job">${esc(p.jobdesk || '')}</p>
        </li>`).join('');

      return `
        <article class="loc-card" data-lokasi="${esc(lok.id)}" ${lok.timId ? `data-tim="${esc(lok.timId)}"` : ''}>
          <div class="loc-card-head">
            <div class="loc-card-left">
              <span class="loc-dot" style="background:${esc(lok.warna || '#70ACF1')};"></span>
              <div>
                <h3 class="loc-title">${esc(lok.nama)}</h3>
                <p class="loc-area">${esc(lok.area || 'Pos panitia')}</p>
              </div>
            </div>
            <div class="loc-card-right">
              <span class="loc-count">${g.people.length} orang</span>
            </div>
          </div>
          <ul class="people-list">${peopleHtml}</ul>
        </article>`;
    }).join('');

    assignmentsGridEl.querySelectorAll('.loc-card').forEach(card => {
      card.addEventListener('click', e => {
        if (e.target.closest('.person-row')) return;
        openLocationModal([card.getAttribute('data-lokasi')], card.getAttribute('data-tim'));
      });
    });
    assignmentsGridEl.querySelectorAll('.person-row').forEach(row => {
      const handler = e => {
        e.stopPropagation();
        const person = petugas.find(p => p._idx === Number(row.getAttribute('data-person-idx')));
        if (person) openPersonModal(person);
      };
      row.addEventListener('click', handler);
      row.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handler(e); }
      });
    });
  }

  // ---------- Dialog ----------
  function openModal() { if (modalEl && !modalEl.open) modalEl.showModal(); }
  function closeModal() { if (modalEl && modalEl.open) modalEl.close(); highlightMap(null); }

  function tasksHtml(p) {
    const infos = jobdeskInfos(p);
    if (!infos.length) {
      return `<p class="person-card-detail">${esc(p.detail && p.detail.trim() ? p.detail : 'Rincian tugas belum diisi.')}</p>`;
    }
    return infos.map(j => `
      ${infos.length > 1 ? `<p class="task-group-title">${esc(j.name)}</p>` : ''}
      <p class="person-card-detail"><span class="label">Fungsi:</span> ${esc(j.description)}</p>
      <p class="person-card-detail"><span class="label">Target:</span> ${esc(j.objectives)}</p>
      <ol class="task-checklist">${j.tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
      ${j.catatan ? `<p class="person-card-note"><strong>Catatan:</strong> ${esc(j.catatan)}</p>` : ''}`).join('');
  }

  function personCardHtml(p) {
    const lokNames = lokasiIdsOf(p).map(id => (lokasiById.get(id) || {}).nama).filter(Boolean).join(' + ');
    return `
      <div class="person-card">
        <div class="person-card-top">
          <p class="person-card-name">${esc(p.nama)}</p>
          <div class="person-card-badges">
            <span class="badge badge-divisi">${esc(p.divisi || 'Panitia')}</span>
            <span class="badge badge-job">${esc(p.jobdesk || '-')}</span>
            ${p.jabatan && p.jabatan !== 'Anggota / Petugas' ? `<span class="badge badge-jabatan">${esc(p.jabatan)}</span>` : ''}
          </div>
        </div>
        ${tasksHtml(p)}
        ${p.catatan && p.catatan.trim() ? `<p class="person-card-note"><strong>Catatan petugas:</strong> ${esc(p.catatan)}</p>` : ''}
        <p class="person-card-note"><strong>Lokasi:</strong> ${esc(lokNames || (p.lokasiId || '-'))}</p>
      </div>`;
  }

  function openPersonModal(person) {
    const ids = lokasiIdsOf(person);
    const lokNames = ids.map(id => (lokasiById.get(id) || {}).nama).filter(Boolean).join(' + ');
    highlightMap(ids);
    modalIconEl.textContent = ((lokasiById.get(ids[0]) || {}).ikon) || '👤';
    modalKickerEl.textContent = 'Detail petugas';
    modalTitleEl.textContent = person.nama;
    modalSubEl.textContent = `${person.divisi || 'Panitia'} • ${person.jobdesk || '-'} • ${lokNames || '-'}`;
    modalBodyEl.innerHTML = `<p class="modal-section-title">Tugas</p><div class="people-cards">${personCardHtml(person)}</div>`;
    openModal();
  }

  function openLocationModal(ids, onlyTim) {
    const uniq = [...new Set((ids || []).filter(Boolean))];
    if (!uniq.length) return;
    highlightMap(uniq);
    const idSet = new Set(uniq);
    const people = onlyTim && timById.has(onlyTim)
      ? petugasSorted.filter(p => p.timId === onlyTim)
      : petugasSorted.filter(p => lokasiIdsOf(p).some(id => idSet.has(id)));
    const single = uniq.length === 1;
    const lok = single ? lokasiById.get(uniq[0]) : null;

    modalIconEl.textContent = onlyTim && timById.has(onlyTim) ? timById.get(onlyTim).ikon : (single ? ((lok && lok.ikon) || '📍') : '🏫');
    modalKickerEl.textContent = onlyTim && timById.has(onlyTim) ? 'Detail tim penugasan' : 'Detail lokasi / pos';
    modalTitleEl.textContent = onlyTim && timById.has(onlyTim) ? timById.get(onlyTim).nama : (single ? (lok ? lok.nama : uniq[0]) : 'Gedung Sekolah IDN');
    modalSubEl.textContent = single
      ? `${lok ? lok.area || '' : ''}${lok && lok.deskripsi ? ' — ' + lok.deskripsi : ''}`
      : 'Rooftop, Resepsionis, Konsumsi, dan Tim Sekolah/Koordinasi (1 area gedung).';

    const groups = [];
    for (const id of uniq) {
      const matches = petugasSorted.filter(p => lokasiIdsOf(p).includes(id));
      if (id === 'rooftop') {
        for (const timId of ['security-parkiran', 'tim-sekolah']) {
          if (onlyTim && onlyTim !== timId) continue;
          const subset = matches.filter(p => p.timId === timId);
          if (subset.length) groups.push({ lok: timById.get(timId), people: subset });
        }
        if (!onlyTim) {
          const rest = matches.filter(p => !p.timId);
          if (rest.length) groups.push({ lok: lokasiById.get(id), people: rest });
        }
      } else if (matches.length) {
        groups.push({ lok: lokasiById.get(id) || { id, nama: id, ikon: '📍', area: '' }, people: matches });
      }
    }

    const jd = onlyTim && timById.has(onlyTim) ? timById.get(onlyTim)
      : (uniq.length === 1 && people.length ? jobdeskInfos(people[0])[0] : null);
    modalBodyEl.innerHTML = `
      <div class="dialog-meta">
        <span class="dialog-count"><strong>${people.length}</strong> petugas</span>
      </div>
      ${jd ? `<p class="dialog-group-desc">${esc(jd.description)} — ${esc(jd.objectives)}</p>` : ''}
      ${groups.map(g => `
        <div class="dialog-group">
          <p class="modal-section-title">${esc(g.lok.ikon || '📍')} ${esc(g.lok.nama)} (${g.people.length} orang)</p>
          <div class="people-cards">${g.people.map(personCardHtml).join('')}</div>
        </div>`).join('') || '<p class="empty-inline">Belum ada petugas.</p>'}`;
    openModal();
  }

  function openWaliModal() {
    highlightMap(null);
    modalIconEl.textContent = '🎓';
    modalKickerEl.textContent = 'Referensi';
    modalTitleEl.textContent = 'Wali Kelas & Wali Asrama';
    modalSubEl.textContent = 'Daftar pembagian kelas untuk pembagian rapor.';
    const rows = (DATA.WALI_KELAS || []).map(r => `
      <tr>
        <td class="col-no">${esc(r.no)}</td>
        <td><span class="pill-kelas">${esc(r.kelas)}</span></td>
        <td>${esc(r.waliKelas)}</td>
        <td>${esc(r.waliAsrama)}</td>
      </tr>`).join('');
    modalBodyEl.innerHTML = `
      <div class="modal-table-wrap">
        <table class="modal-table">
          <thead><tr><th>No</th><th>Kelas</th><th>Wali Kelas</th><th>Wali Asrama</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
    openModal();
  }

  function openSopModal() {
    highlightMap(null);
    const sop = DATA.SOP || {};
    modalIconEl.textContent = '🧭';
    modalKickerEl.textContent = 'Alur operasional';
    modalTitleEl.textContent = 'Kedatangan Wali Santri';
    modalSubEl.textContent = 'Petunjuk arah hingga pertemuan dengan wali kelas.';
    modalBodyEl.innerHTML = `
      <ol class="sop-flow sop-flow-modal">${(sop.flow || []).map(s => `
        <li class="sop-step"><span class="sop-num">${esc(s.no)}</span>
          <div><p class="sop-lokasi">${esc(s.lokasi)}</p><p class="sop-title">${esc(s.title)}</p><p class="sop-desc">${esc(s.desc)}</p></div>
        </li>`).join('')}</ol>
      <p class="modal-section-title">Penanganan kondisi lapangan</p>
      <div class="handling-grid">${(sop.handling || []).map(h => `
        <article class="handling-card"><p class="handling-kondisi">${esc(h.kondisi)}</p><p class="handling-tindakan">${esc(h.tindakan)}</p></article>`).join('')}</div>`;
    openModal();
  }

  function wireModal() {
    if (modalCloseEl) modalCloseEl.addEventListener('click', closeModal);
    modalEl.addEventListener('close', () => highlightMap(null));
    if (btnShowWali) btnShowWali.addEventListener('click', openWaliModal);
    if (btnShowSop) btnShowSop.addEventListener('click', openSopModal);
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const outside = (e, dlg) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      modalEl.addEventListener('pointerdown', e => { pressedOutside = outside(e, modalEl); });
      modalEl.addEventListener('pointerup', e => { if (pressedOutside && outside(e, modalEl)) modalEl.close(); });
    }
  }

  function init() {
    initHeader();
    renderMarkers();
    renderLegend();
    renderAssignments();
    wireModal();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

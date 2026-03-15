
function el(id){ return document.getElementById(id); }
function safeArray(v){ return Array.isArray(v) ? v : []; }
function safeRaceMap(v){ return v && typeof v === 'object' ? v : {}; }
function fmt(v, fallback='-'){ return v===null || v===undefined || v==='' ? fallback : v; }

(function init(){
  const data = typeof LEAGUE_DATA !== 'undefined' ? LEAGUE_DATA : null;
  if(!data){ document.body.innerHTML = '<main class="container"><div class="card">Dashboard data missing.</div></main>'; return; }

  const schedule = safeArray(data.schedule);
  const standings = safeArray(data.standings);
  const weeklyPicks = safeRaceMap(data.weeklyPicks);
  const raceResults = safeRaceMap(data.raceResults);
  const featuredRace = data.featuredRace || schedule[0] || {};
  const completed = new Set(safeArray(data.completedLeagueRaces).map(Number));
  const entryFee = data.league?.entryFee || 5;
  const playerCount = safeArray(data.league?.players).length || 10;
  const latestCompletedNo = Math.max(...safeArray(data.completedLeagueRaces).map(Number), 0);
  const latestCompletedRace = schedule.find(r => Number(r.raceNumber) === latestCompletedNo) || null;

  el('featuredRaceName').textContent = featuredRace.raceName || 'Race Shed Fantasy';
  el('featuredRaceMeta').textContent = [featuredRace.date, featuredRace.tv].filter(Boolean).join(' • ');
  el('statusBadge').innerHTML = '<div class="status-badge"><span class="dot"></span> Vegas race deck loaded</div>';

  el('heroPills').innerHTML = [
    `<span>$${entryFee} / race</span>`,
    `<span>${playerCount} players</span>`,
    `<span>${safeArray(data.completedLeagueRaces).length} completed league races</span>`
  ].join('');

  const stats = [
    {label:'Weekly pot', value:`$${entryFee * playerCount}`},
    {label:'League leader', value: standings[0]?.player || '-'},
    {label:'Leader points', value: fmt(standings[0]?.seasonPoints, '0')},
    {label:'Last winning score', value: latestCompletedRace ? String(Math.max(...(safeArray(weeklyPicks[String(latestCompletedNo)]).map(r => Number(r.weeklyTotal)||0)),0)) : '-'}
  ];
  el('statsRow').innerHTML = stats.map(s => `<div class="stat-card"><div class="label">${s.label}</div><div class="value">${s.value}</div></div>`).join('');

  // Track info
  const t = data.trackDetails || {};
  const trackItems = [
    ['Track', t.track],
    ['Location', t.location],
    ['Length', t.trackLength],
    ['Surface', t.surface],
    ['Banking', t.banking],
    ['Race distance', t.distance],
    ['Broadcast', t.broadcast],
    ['Weekend note', t.weekendNote]
  ];
  el('trackTitle').textContent = t.title || 'Track info';
  el('trackGrid').innerHTML = trackItems.map(([label,value]) => `<div class="track-item"><div class="label">${label}</div><div class="value">${fmt(value)}</div></div>`).join('');
  el('trackNote').textContent = t.note || '';

  // race picker
  const racePicker = el('racePicker');
  schedule.forEach(r => {
    const opt = document.createElement('option');
    opt.value = r.raceNumber;
    opt.textContent = `${r.raceNumber}. ${r.raceName}`;
    if(Number(r.raceNumber) === Number(featuredRace.raceNumber)) opt.selected = true;
    racePicker.appendChild(opt);
  });

  function renderPicks(raceNo){
    const rows = safeArray(weeklyPicks[String(raceNo)]);
    const withPicks = rows.filter(r => safeArray(r.picks).some(v => v !== null && v !== undefined && v !== ''));
    const raceMeta = schedule.find(r => Number(r.raceNumber) === Number(raceNo)) || {};
    el('picksSummary').innerHTML = [
      `<div class="summary-pill"><small>Race</small>${fmt(raceMeta.raceName)}</div>`,
      `<div class="summary-pill"><small>Date</small>${fmt(raceMeta.date)}</div>`,
      `<div class="summary-pill"><small>TV</small>${fmt(raceMeta.tv)}</div>`
    ].join('');

    if(withPicks.length === 0){
      el('picksBoard').innerHTML = `<div class="awaiting">Vegas picks are not in the workbook yet. Once you enter them in Excel and refresh <strong>league-data.js</strong>, every player’s picks will appear here instantly.</div>`;
      return;
    }

    const html = withPicks.map(r => {
      const chips = safeArray(r.picks).map(v => `<div class="car-chip ${v===null||v===undefined||v==='' ? 'empty':''}">${fmt(v,'TBD')}</div>`).join('');
      return `<div class="pick-row">
        <div class="pick-player">${r.player}</div>
        <div class="pick-cars">${chips}</div>
        <div class="pick-total">${Number(r.weeklyTotal) > 0 ? r.weeklyTotal + ' pts' : 'Awaiting race'}</div>
      </div>`;
    }).join('');
    el('picksBoard').innerHTML = `<div class="picks-list">${html}</div>`;
  }
  racePicker.addEventListener('change', e => renderPicks(Number(e.target.value)));
  renderPicks(Number(featuredRace.raceNumber));

  // Podium + standings
  const podium = standings.slice(0,3);
  const podiumOrder = podium.length === 3 ? [podium[1], podium[0], podium[2]] : podium;
  el('podium').innerHTML = podiumOrder.map((p, idx) => {
    const cls = p.rank === 1 ? 'first' : '';
    return `<div class="podium-card ${cls}">
      <div class="podium-rank">#${p.rank}</div>
      <div class="podium-player">${p.player}</div>
      <div class="podium-points">${p.seasonPoints} pts</div>
      <div class="muted">${p.wins} win${p.wins===1?'':'s'} • best ${p.bestWeek}</div>
    </div>`;
  }).join('');

  el('standingsTable').innerHTML = `<div class="table-wrap"><table><thead><tr>
    <th>Rank</th><th>Player</th><th>Points</th><th>Wins</th><th>Avg Week</th><th>Best</th><th>Last Race</th>
  </tr></thead><tbody>${
    standings.map(s => `<tr>
      <td><span class="rank-chip rank-${s.rank}">${s.rank}</span></td>
      <td>${s.player}</td>
      <td>${fmt(s.seasonPoints,'0')}</td>
      <td>${fmt(s.wins,'0')}</td>
      <td>${fmt(s.averageWeek,'0')}</td>
      <td>${fmt(s.bestWeek,'0')}</td>
      <td>${fmt(s.lastRaceScore,'0')}</td>
    </tr>`).join('')
  }</tbody></table></div>`;

  // latest results
  const resultsRaceNo = latestCompletedNo || Number(featuredRace.raceNumber);
  const resultRows = safeArray(raceResults[String(resultsRaceNo)]).filter(r => r.finish && r.carNumber).slice(0,10);
  const resultRaceMeta = schedule.find(r => Number(r.raceNumber) === Number(resultsRaceNo)) || {};
  el('resultsTitle').textContent = resultRaceMeta.raceName ? `${resultRaceMeta.raceName} — top finishers` : 'Latest race results';
  if(resultRows.length === 0){
    el('resultsBoard').innerHTML = '<div class="awaiting">Race results will appear here once the finishing order is entered in Excel and the dashboard data file is refreshed.</div>';
  } else {
    el('resultsBoard').innerHTML = `<div class="results-list">${
      resultRows.map(r => `<div class="result-row">
        <div class="fin-box">P${r.finish}</div>
        <div><div class="result-car">Car ${r.carNumber}</div><div class="muted">${fmt(r.raceName)}</div></div>
        <div class="result-points">${fmt(r.finishPoints,'-')} pts</div>
      </div>`).join('')
    }</div>`;
  }

  // schedule
  el('scheduleBoard').innerHTML = `<div class="schedule-list">${
    schedule.map(r => {
      const classes = [
        completed.has(Number(r.raceNumber)) ? 'completed' : '',
        Number(r.raceNumber) === Number(featuredRace.raceNumber) ? 'featured' : ''
      ].join(' ');
      return `<div class="schedule-row ${classes}">
        <div>#${r.raceNumber}</div>
        <div><div class="schedule-race">${r.raceName}</div><div class="muted">${fmt(r.segment,'Regular Season')}</div></div>
        <div>${fmt(r.date)}</div>
        <div>${fmt(r.tv)}</div>
      </div>`;
    }).join('')
  }</div>`;
})();

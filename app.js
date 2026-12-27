const $ = (id) => document.getElementById(id);
let currentTab = location.hash === '#fro' ? 'fro' : 'ac40';
let simT = 0;

function toast(msg) {
  const el = $('toast'); el.textContent = msg;
  el.classList.remove('hidden'); setTimeout(() => el.classList.add('hidden'), 1800);
}
async function copyText(txt, msg) {
  try { await navigator.clipboard.writeText(txt); } catch {}
  toast(msg || '已复制，直接粘到聊天框发送！');
}
function setTab(tab) {
  currentTab = tab === 'fro' ? 'fro' : 'ac40';
  location.hash = '#' + currentTab;
  $('tab-ac40').classList.toggle('active', currentTab === 'ac40');
  $('tab-fro').classList.toggle('active', currentTab === 'fro');
  $('page-ac40').classList.toggle('hidden', currentTab !== 'ac40');
  $('page-fro').classList.toggle('hidden', currentTab !== 'fro');
}
$('tab-ac40').addEventListener('click', () => setTab('ac40'));
$('tab-fro').addEventListener('click', () => setTab('fro'));

function drawHighway(canvas, mode, t) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  // Road background
  ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, W, H);
  // 4 lanes
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.setLineDash([10, 8]); ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, (H / 4) * i); ctx.lineTo(W, (H / 4) * i); ctx.stroke();
  }
  ctx.setLineDash([]);
  // Finish line
  ctx.fillStyle = '#f8fafc';
  for (let y = 0; y < H; y += 16) ctx.fillRect(W - 18, y, 8, 8);

  const cycle = t % 240;
  // Big truck in lane 0-1 (slow)
  const tx = Math.min(W - 95, 24 + cycle * 1.45);
  if (mode === 'old') {
    // Red barrier blocking lanes 2 & 3
    ctx.fillStyle = 'rgba(239,68,68,0.24)'; ctx.fillRect(tx, 0, W - tx - 18, H);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(tx + 68, 84, 6, H - 90);
    ctx.fillStyle = '#fca5a5'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('封锁等待', tx + 80, 128);
  }
  // Draw big truck
  ctx.fillStyle = '#f97316';
  ctx.beginPath(); ctx.roundRect(tx, 14, 72, 56, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif';
  ctx.fillText('大任务', tx + 16, 46);

  // 4 small fast scooters
  const bikes = [
    {y: 94, delay: 0, label: '小1'},
    {y: 126, delay: 20, label: '小2'},
    {y: 94, delay: 46, label: '小3'},
    {y: 126, delay: 68, label: '小4'},
  ];
  let finished = 0;
  bikes.forEach((b) => {
    const dt = Math.max(0, cycle - b.delay);
    let bx;
    if (mode === 'old') {
      // Blocked behind the truck until truck passes W-95
      bx = Math.min(Math.max(8, tx - 38 - (b.delay * 0.25)), dt * 3.1);
      if (cycle > 190) bx = Math.min(W - 22, bx + (cycle - 190) * 5.2);
    } else {
      // Zoom freely right past the truck!
      bx = Math.min(W - 20, 8 + dt * 3.4);
    }
    if (bx >= W - 30) finished++;
    ctx.fillStyle = mode === 'old' ? '#94a3b8' : '#22c55e';
    ctx.beginPath(); ctx.roundRect(bx, b.y, 34, 24, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif';
    ctx.fillText(b.label, bx + 8, b.y + 15);
  });
  return finished;
}

function tickSim() {
  const c1 = $('cv-old'), c2 = $('cv-new');
  if (c1 && c2) {
    const f1 = drawHighway(c1, 'old', simT);
    const f2 = drawHighway(c2, 'new', simT);
    $('stat-old').textContent = `已到达：${f1} / 4 个小任务（前面全被堵住）`;
    $('stat-new').textContent = `已到达：${f2} / 4 个小任务（见缝插针飞速过关！）`;
    simT += 1;
  }
  requestAnimationFrame(tickSim);
}
$('btn-replay-sim').addEventListener('click', () => { simT = 0; });

function renderClimb(points) {
  const W = 680, H = 200, padL = 54, padR = 26, padT = 24, padB = 34;
  const minV = 135.5, maxV = 148.2;
  const sx = (i) => padL + (i / (points.length)) * (W - padL - padR);
  const sy = (v) => padT + (1 - (v - minV) / (maxV - minV)) * (H - padT - padB);
  const topY = sy(147.6);
  const linePts = points.map((p, i) => `${sx(i).toFixed(1)},${sy(p.val).toFixed(1)}`).join(' ');
  const dots = points.map((p, i) => {
    const col = p.status === 'best' ? '#0f766e' : p.status === 'fail' ? '#dc2626' : p.status === 'flat' ? '#64748b' : '#16a34a';
    return `<g class="cnode" data-i="${i}" style="cursor:pointer">
      <circle cx="${sx(i).toFixed(1)}" cy="${sy(p.val).toFixed(1)}" r="${p.status === 'best' ? 9 : 6.5}" fill="${col}" stroke="#fff" stroke-width="2"/>
      <text x="${sx(i).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="#475569" font-weight="700">${p.label}</text>
      ${p.status === 'best' || p.status === 'fail' ? `<text x="${sx(i).toFixed(1)}" y="${sy(p.val) - 13}" text-anchor="middle" font-size="11" fill="${col}" font-weight="800">${p.val.toFixed(2)}M</text>` : ''}
    </g>`;
  }).join('');
  $('climb-chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}">
    <line x1="${padL}" y1="${topY}" x2="${W - padR}" y2="${topY}" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="${W - padR}" y="${topY - 6}" text-anchor="end" font-size="11.5" fill="#b45309" font-weight="800">山顶第 1 名：147.60M</text>
    <polyline fill="none" stroke="#0ea5e9" stroke-width="3" points="${linePts}"/>
    ${dots}
  </svg>`;
  $('climb-chart').querySelectorAll('.cnode').forEach((g) => {
    g.addEventListener('click', () => {
      const p = points[Number(g.dataset.i)];
      $('climb-story').textContent = `【${p.ver} · ${p.val}M】${p.story}`;
    });
  });
  const best = points[points.length - 1];
  if (best) $('climb-story').textContent = `【${best.ver} · ${best.val}M】${best.story}`;
}

function renderAll(s) {
  $('live-time').textContent = `更新 ${s.updated_at} · 每30秒刷新`;
  const al = s.ac40_light;
  $('ac40-light').className = `light-card ${al.level}`;
  $('ac40-light').innerHTML = `<div class="light-badge">${al.label} · 今日剩 ${s.ac40.quota_left} 次机会</div>
    <h2>${al.headline}</h2><p>${al.detail}</p>
    <div class="prog-wrap"><div class="prog-bg"><div class="prog-fill" style="width:${al.progress_pct}%"></div></div>
    <div class="prog-txt">${al.progress_text}</div></div>`;

  const fl = s.fro_light;
  $('fro-light').className = `light-card ${fl.level}`;
  $('fro-light').innerHTML = `<div class="light-badge">${fl.label}</div><h2>${fl.headline}</h2><p>${fl.detail}</p>`;

  renderClimb(s.climb);
  $('gap-bars').innerHTML = s.gaps.map((g) => `<div class="gap-row">
    <div class="gap-meta"><span>${g.name}</span><span>${g.pct.toFixed(1)}%</span></div>
    <div class="bar-bg"><div class="bar-fill" style="width:${Math.min(100, g.pct)}%;background:${g.color}"></div></div>
    <div class="gap-tip">${g.tip}</div></div>`).join('');

  $('ticket-grid').innerHTML = s.fro.tickets.map((t) => `<div class="ticket ${t.cls}">
    <div class="t-ico">${t.icon}</div><div class="t-title">${t.title}</div>
    <span class="t-status">${t.status}</span><p>${t.desc}</p></div>`).join('');

  $('fam-grid').innerHTML = s.fro.families.map((f) => `<div class="fam-item ${f.done ? 'done' : ''}">
    <span>${f.cn}（${f.count} 道）</span><span>${f.done ? '✓ 已跑通' : '待热身'}</span></div>`).join('');

  $('btn-copy-brief').onclick = () => copyText(s.gemini_brief, '已复制大白话简报，直接粘给 Gemini！');
  $('quick-cmds').innerHTML = s.quick_commands.map((c, i) => `<button class="qbtn" data-i="${i}">${c.label}</button>`).join('');
  $('quick-cmds').querySelectorAll('.qbtn').forEach((b) => {
    b.addEventListener('click', () => {
      const c = s.quick_commands[Number(b.dataset.i)];
      copyText(c.cmd, `已复制「${c.label}」`);
    });
  });
}

function loadState() {
  fetch('./dashboard_state.json?t=' + Date.now()).then((r) => r.json()).then(renderAll).catch(() => {});
}
setTab(currentTab);
loadState();
setInterval(loadState, 30000);
requestAnimationFrame(tickSim);

const state = {
  config: null,
  user: null,
  dashboardOptions: null,
  dashboardRequest: 0,
  historyPage: 0,
  setup: null,
  pc: null,
  dc: null,
  localStream: null,
  transcript: [],
  current: {
    user: null,
    assistant: null,
  },
  selected: null,
  muted: false,
  pendingProgressSetup: null,
  signedInSetup: null,
};

const els = {
  form: document.querySelector("#setup-form"),
  keySetup: document.querySelector("#key-setup"),
  center: document.querySelector("#center"),
  brand: document.querySelector('#brand'),
  dashboardBrands: document.querySelector('#dashboard-brands'),
  employeeName: document.querySelector("#employeeName"),
  objectionWrap: document.querySelector("#objection-wrap"),
  objectionType: document.querySelector("#objectionType"),
  startButton: document.querySelector("#start-button"),
  muteButton: document.querySelector("#mute-button"),
  endButton: document.querySelector("#end-button"),
  cancelSessionButton: document.querySelector("#cancel-session-button"),
  statusTitle: document.querySelector("#status-title"),
  eventStatus: document.querySelector("#event-status"),
  sessionMeta: document.querySelector("#session-meta"),
  skillPracticeBanner: document.querySelector("#skill-practice-banner"),
  skillPracticeTitle: document.querySelector("#skill-practice-title"),
  transcript: document.querySelector("#transcript"),
  toggleTranscriptButton: document.querySelector("#toggle-transcript-button"),
  report: document.querySelector("#report"),
  saveStatus: document.querySelector("#save-status"),
  remoteAudio: document.querySelector("#remote-audio"),
  practiceTabButton: document.querySelector("#practice-tab-button"),
  dashboardTabButton: document.querySelector("#dashboard-tab-button"),
  setupForm: document.querySelector("#setup-form"),
  dashboardFilters: document.querySelector("#dashboard-filters"),
  practiceView: document.querySelector("#practice-view"),
  dashboardView: document.querySelector("#dashboard-view"),
  dashboardCenters: document.querySelector("#dashboard-centers"),
  dashboardEmployees: document.querySelector("#dashboard-employees"),
  period1Start: document.querySelector("#period1-start"),
  period1End: document.querySelector("#period1-end"),
  period2Start: document.querySelector("#period2-start"),
  period2End: document.querySelector("#period2-end"),
  refreshDashboardButton: document.querySelector("#refresh-dashboard-button"),
  dashboardStatus: document.querySelector("#dashboard-status"),
  metricCalls: document.querySelector("#metric-calls"),
  metricScore1: document.querySelector("#metric-score-1"),
  metricScore2: document.querySelector("#metric-score-2"),
  metricImprovement: document.querySelector("#metric-improvement"),
  metricAppointmentRate: document.querySelector("#metric-appointment-rate"),
  metricAppointmentDetail: document.querySelector("#metric-appointment-detail"),
  metricAppointmentAttemptRate: document.querySelector("#metric-appointment-attempt-rate"),
  metricEmployees: document.querySelector("#metric-employees"),
  metricSkillPractices: document.querySelector("#metric-skill-practices"),
  centerComparison: document.querySelector("#center-comparison"),
  employeeSummary: document.querySelector("#employee-summary"),
  dailyCompletions: document.querySelector("#daily-completions"),
  difficultyMix: document.querySelector("#difficulty-mix"),
  scoreTrend: document.querySelector("#score-trend"),
  commonOpportunities: document.querySelector("#common-opportunities"),
  skillsPracticed: document.querySelector("#skills-practiced"),
  recentSkillPractices: document.querySelector("#recent-skill-practices"),
  recentSessions: document.querySelector("#recent-sessions"),
  historyPrevious: document.querySelector('#history-previous'),
  historyNext: document.querySelector('#history-next'),
  historyPage: document.querySelector('#history-page'),
  progressModal: document.querySelector("#practice-progress-modal"),
  progressWeek: document.querySelector("#progress-week"),
  progressCompleted: document.querySelector("#progress-completed"),
  progressRemaining: document.querySelector("#progress-remaining"),
  progressToday: document.querySelector("#progress-today"),
  progressGuidance: document.querySelector("#progress-guidance"),
  progressContinueButton: document.querySelector("#progress-continue-button"),
};

boot();

async function boot() {
  try {
  const response = await appFetch("/api/config");
  if (response.status === 401) { window.location.replace("/login"); return; }
  state.config = await response.json();
  if (!response.ok) { sessionStorage.removeItem('ffbVerificationToken'); window.location.replace('/'); return; }
  const auth = await (await appFetch("/api/auth")).json();
  state.user = auth.user;
  if(auth.user?.mustChangePassword){window.location.replace('/account');return;}
  const accountLink=document.querySelector('#account-link');
  accountLink.hidden=auth.mode!=='accounts'||state.config.verification||state.config.qa;
  document.querySelector('#admin-link').hidden=state.config.qa||!['admin','manager'].includes(auth.user?.role);
  const identity=document.querySelector('#signed-in-user');
  identity.hidden=!auth.user;
  identity.textContent=auth.user?`Signed in: ${auth.user.employeeName||auth.user.username}`:'';
  const logoutForm = document.querySelector("#logout-form");
  logoutForm.hidden = !auth.enabled;
  logoutForm.addEventListener("submit", () => {
    cleanupConnection();
    localStorage.removeItem("ffbVoiceRoleplaySignedInSetup");
  });

  const lockedBrand = state.user?.role === 'trainer' || state.user?.role === 'manager';
  const brandOptions = state.config.brands;
  for (const select of [els.brand,els.dashboardBrands]) {
    select.innerHTML = `${lockedBrand ? '' : '<option value="">'+(select===els.brand?'Select brand':'All brands')+'</option>'}${brandOptions.map(brand=>`<option>${escapeHtml(brand)}</option>`).join('')}`;
    select.value = lockedBrand ? brandOptions[0] : '';
    select.disabled = lockedBrand;
  }
  renderCenterOptions();
  setupVerificationTools();
  renderEmployeeOptions();
  els.objectionType.innerHTML = state.config.curveBallChallenges
    .map((challenge) => `<option value="${challenge.id}">${escapeHtml(challenge.label)}</option>`)
    .join("");

  els.form.addEventListener("change", () => {
    syncDifficulty();
    updateSetupPreview();
  });
  els.center.addEventListener("change", () => {
    renderEmployeeOptions();
    updateSetupPreview();
  });
  els.brand.addEventListener('change',()=>{renderCenterOptions();renderEmployeeOptions();updateSetupPreview();});
  els.dashboardBrands.addEventListener('change',()=>{
    state.dashboardRequest++;
    state.historyPage=0;
    els.dashboardCenters.value='';
    els.dashboardEmployees.value='';
    renderDashboardCenterOptions();
    renderDashboardEmployeeOptions('');
    loadDashboard();
  });
  els.form.addEventListener("submit", startRoleplay);
  els.endButton.addEventListener("click", endAndEvaluate);
  els.cancelSessionButton.addEventListener("click", cancelPractice);
  els.muteButton.addEventListener("click", toggleMute);
  els.toggleTranscriptButton.addEventListener("click", toggleTranscript);
  document.addEventListener("click", handleFullReportToggle);
  document.addEventListener("click", handleSkillPracticeClick);
  document.addEventListener("click", retrySavedEvaluation);
  els.practiceTabButton.addEventListener("click", () => switchTab("practice"));
  els.dashboardTabButton.addEventListener("click", () => switchTab("dashboard"));
  els.refreshDashboardButton.addEventListener("click", loadDashboard);
  els.historyPrevious.addEventListener('click',()=>{state.historyPage=Math.max(0,state.historyPage-1);loadDashboard();});
  els.historyNext.addEventListener('click',()=>{state.historyPage++;loadDashboard();});
  [els.period1Start,els.period1End,els.period2Start,els.period2End].forEach(input=>input.addEventListener('change',()=>{state.historyPage=0;}));
  els.dashboardCenters.addEventListener("change", () => {
    state.historyPage = 0;
    renderDashboardEmployeeOptions("");
    loadDashboard();
  });
  els.dashboardEmployees.addEventListener("change", () => {state.historyPage=0;loadDashboard();});
  els.progressContinueButton.addEventListener("click", beginRoleplayFromProgress);
  document.querySelector("#progress-cancel-button").addEventListener("click", cancelProgress);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !els.progressModal.classList.contains("hidden")) cancelProgress();
  });
  els.progressModal.addEventListener("click", event => {
    if (event.target === els.progressModal) cancelProgress();
  });
  syncDifficulty();
  refreshHealth();
  setDefaultDashboardDates();
  restoreSignedInSetup();
  if(auth.user?.role==='trainer'){
    els.center.value=auth.user.center;
    renderEmployeeOptions();els.employeeName.value=auth.user.employeeName;
    els.center.disabled=true;els.employeeName.disabled=true;
    state.setup=setupFromForm();
  }
  updateSetupPreview();
  configureDashboardDisclosure();
  els.practiceTabButton.disabled=false;
  els.dashboardTabButton.disabled=false;
  els.startButton.disabled=false;
  loadDashboard();
  const refreshVisibleDashboard=()=>{
    if(document.visibilityState!=='hidden' && els.dashboardView.classList.contains('active') && !state.pc) loadDashboard();
  };
  setInterval(refreshVisibleDashboard,30000);
  document.addEventListener('visibilitychange',refreshVisibleDashboard);
  } catch(error) {
    setStatus('Could not load training','Refresh to try again. '+error.message);
  }
}

async function refreshHealth() {
  try {
    const health = await fetchJson("/api/health");
    els.keySetup.classList.toggle("hidden", Boolean(health.hasApiKey));
  } catch {
    els.keySetup.classList.remove("hidden");
  }
}

function switchTab(tabName) {
  const isDashboard = tabName === "dashboard";
  if (!isDashboard && !state.pc && !els.startButton.disabled) {
    state.setup = setupFromForm();
    resetSessionUi();
    setStatus("Ready", "Choose your next practice.");
  }
  els.practiceTabButton.classList.toggle("active", !isDashboard);
  els.dashboardTabButton.classList.toggle("active", isDashboard);
  els.setupForm.classList.toggle("active", !isDashboard);
  els.practiceView.classList.toggle("active", !isDashboard);
  els.dashboardFilters.classList.toggle("active", isDashboard);
  els.dashboardView.classList.toggle("active", isDashboard);
  if (isDashboard) loadDashboard();
}

function setDefaultDashboardDates() {
  const today = new Date();
  const period2End = toDateInputValue(today);
  const shiftDate = (value,days) => {const date=new Date(`${value}T12:00:00Z`);date.setUTCDate(date.getUTCDate()+days);return date.toISOString().slice(0,10);};
  const period2Start = shiftDate(period2End,-30);
  const period1End = shiftDate(period2Start,-1);
  const period1Start = shiftDate(period1End,-30);
  els.period1Start.value = period1Start;
  els.period1End.value = period1End;
  els.period2Start.value = period2Start;
  els.period2End.value = period2End;
}

async function loadDashboard() {
  const requestId = ++state.dashboardRequest;
  els.dashboardStatus.textContent = "Loading";
  try {
    const params = new URLSearchParams({
      centers: els.dashboardCenters.value || "",
      brand: els.dashboardBrands.value || '',
      employees: els.dashboardEmployees.value || "",
      historyPage: String(state.historyPage),
      period1Start: els.period1Start.value,
      period1End: els.period1End.value,
      period2Start: els.period2Start.value,
      period2End: els.period2End.value,
    });
    const dashboard = await fetchJson(`/api/dashboard?${params}`);
    if (requestId !== state.dashboardRequest) return;
    renderDashboardFilters(dashboard);
    renderDashboard(dashboard);
    els.dashboardStatus.textContent = "Updated";
  } catch (error) {
    if (requestId !== state.dashboardRequest) return;
    els.dashboardStatus.textContent = error.message;
  }
}

function renderDashboardFilters(dashboard) {
  state.dashboardOptions = dashboard.options;
  renderDashboardCenterOptions(dashboard.filters.centers[0] || '');
  renderDashboardEmployeeOptions(dashboard.filters.employees[0] || "");
  els.period1Start.value = dashboard.filters.period1Start;
  els.period1End.value = dashboard.filters.period1End;
  els.period2Start.value = dashboard.filters.period2Start;
  els.period2End.value = dashboard.filters.period2End;
  renderAssignedIdentity();
}

function renderAssignedIdentity() {
  const personal = state.user?.role === 'trainer';
  const assignments = {
    brand: state.config?.brandByCenter?.[state.user?.center] || '',
    center: state.user?.center || '',
    employeeName: state.user?.employeeName || '',
  };
  for (const [id, key] of [['brand','brand'],['center','center'],['employeeName','employeeName'],['dashboard-brands','brand'],['dashboard-centers','center'],['dashboard-employees','employeeName']]) {
    const select = document.querySelector('#'+id);
    const label = document.querySelector('#'+id+'-assignment');
    if (!select || !label) continue;
    select.hidden = personal;
    label.hidden = !personal;
    label.textContent = personal ? assignments[key] : '';
  }
}

function configureDashboardDisclosure() {
  const disclosure = document.querySelector('#dashboard-filter-disclosure');
  const compact = window.matchMedia('(max-width: 860px)');
  const update = () => { disclosure.open = !compact.matches; };
  update();
  compact.addEventListener('change', update);
}

function renderCenterOptions(selected = '') {
  const centers = state.config.centers.filter(center=>state.config.brandByCenter[center]===els.brand.value);
  const personal=state.user?.role==='trainer';
  const locked=personal||(state.user?.role==='manager'&&centers.length===1);
  els.center.innerHTML=`${locked?'':'<option value="">Select center</option>'}${centers.map(center=>`<option>${escapeHtml(center)}</option>`).join('')}`;
  els.center.disabled=locked || !els.brand.value;
  els.center.value=personal?state.user.center:locked?centers[0]:(centers.includes(selected)?selected:'');
}

function renderDashboardCenterOptions(selected = '') {
  const brand=els.dashboardBrands.value;
  const centers=(state.dashboardOptions?.centers||[]).filter(center=>state.config.brandByCenter[center]===brand);
  const personal=state.user?.role==='trainer';
  const locked=personal||(state.user?.role==='manager'&&centers.length===1);
  els.dashboardCenters.innerHTML=`${locked?'':`<option value="">${brand?'All centers in this brand':'Select a brand first'}</option>`}${centers.map(center=>`<option>${escapeHtml(center)}</option>`).join('')}`;
  els.dashboardCenters.value=personal?state.user.center:locked?centers[0]:(centers.includes(selected)?selected:'');
  els.dashboardCenters.disabled=locked||!brand;
}

function setupVerificationTools() {
  const active=Boolean(state.config.verification);
  document.querySelector('#verification-banner').hidden=!active;
  document.querySelector('#verification-tools').hidden=active||state.user?.role!=='admin';
  if(active) {
    document.querySelector('#verification-banner strong').textContent='Admin account preview — '+state.user.username;
    document.querySelector('#verification-banner p').textContent='Showing this account’s normal history and assigned access. Audio checks are never saved or counted. Passwords and first-login setup are unchanged.';
  }
  document.querySelector('#exit-verification').addEventListener('click',()=>{cleanupConnection();sessionStorage.removeItem('ffbVerificationToken');location.replace('/');});
  document.querySelector('#check-account-audio').addEventListener('click',async()=>{
    if(!active||state.pc)return;
    switchTab('practice');
    if(state.user.center && state.config.centers.includes(state.user.center)) {
      els.brand.value=state.config.brandByCenter[state.user.center];renderCenterOptions(state.user.center);
      els.center.value=state.user.center;renderEmployeeOptions();els.employeeName.value=state.user.employeeName||'';
    }
    updateSetupPreview();
    if(!state.setup.center||!state.setup.employeeName){setStatus('Select a center and employee','Choose the account setup for this unsaved audio check.');return;}
    await startRoleplay({preventDefault(){}});
  });
  if(active||state.user?.role!=='admin')return;
  fetchJson('/api/admin/users').then(payload=>{
    document.querySelector('#validation-account').innerHTML=payload.users.filter(user=>user.active).map(user=>`<option value="${escapeHtml(user.id)}">${escapeHtml(user.username)} — ${escapeHtml(user.role)}${user.center?' · '+escapeHtml(user.center):''}</option>`).join('');
  }).catch(error=>{document.querySelector('#validation-status').textContent=error.message;});
  document.querySelector('#view-account').addEventListener('click',async()=>{
    try {
      const result=await fetchJson('/api/verification',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'view-account',userId:document.querySelector('#validation-account').value})});
      cleanupConnection();sessionStorage.setItem('ffbVerificationToken',result.token);location.replace('/');
    }catch(error){document.querySelector('#validation-status').textContent=error.message;}
  });
}

function renderDashboardEmployeeOptions(selected) {
  const center = els.dashboardCenters.value;
  const options = state.dashboardOptions?.employeesByCenter?.[center] || [];
  const personal = state.user?.role === "trainer";
  els.dashboardEmployees.innerHTML = `${personal ? "" : `<option value="">${center ? "All employees at this center" : "Select a center first"}</option>`}${options.map(employee => `<option value="${escapeHtml(employee)}">${escapeHtml(employee)}</option>`).join("")}`;
  els.dashboardEmployees.value = personal ? (options[0] || "") : (options.includes(selected) ? selected : "");
  els.dashboardEmployees.disabled = personal || !center;
}

function renderCheckList(container, options, selected, name) {
  const selectedSet = new Set(selected);
  const allSelected = selectedSet.size === 0;
  if (!options.length) {
    container.innerHTML = `<p class="empty-state">No saved options yet.</p>`;
    return;
  }

  container.innerHTML = options.map((option) => {
    const id = `${name}-${slug(option)}`;
    const checked = allSelected || selectedSet.has(option) ? "checked" : "";
    return `
      <label for="${id}">
        <input id="${id}" type="checkbox" value="${escapeHtml(option)}" ${checked} />
        ${escapeHtml(option)}
      </label>
    `;
  }).join("");
}

function renderPeriodMetric(element, first, second, format) {
  element.classList.add('period-pair');
  element.innerHTML=`<span><small>Time frame 1</small><span>${escapeHtml(format(first))}</span></span><span><small>Time frame 2</small><span>${escapeHtml(format(second))}</span></span>`;
}

function renderCenterComparison(rows, aggregateScore, brandByCenter) {
  if (!rows.length) return emptyRow(9,'No completed practice calls match these filters.');
  const groups = new Map(['MAX','FXB','Corporate','Other'].map(group=>[group,[]]));
  for (const row of rows) {
    const group = ['HQ','Test'].includes(row.center) ? 'Corporate' : brandByCenter[row.center];
    groups.get(groups.has(group) ? group : 'Other').push(row);
  }
  return [...groups].filter(([,centers])=>centers.length).map(([group,centers])=>
    `<tr class="center-group-row"><th colspan="9" scope="rowgroup"><span class="center-group-label center-group-label--${group.toLowerCase()}">${escapeHtml(group)}</span></th></tr>`+
    centers.slice().sort((a,b)=>a.center.localeCompare(b.center)).map(row=>{
      const vs=row.period2.avgScore===null||aggregateScore===null?null:round(row.period2.avgScore-aggregateScore);
      return `<tr><td>${escapeHtml(row.center)}</td><td>${formatNumber(row.period1.callsCompleted)}</td><td>${formatScore(row.period1.avgScore)}</td><td>${formatNumber(row.period2.callsCompleted)}</td><td>${formatScore(row.period2.avgScore)}</td><td>${formatDelta(row.improvement)}</td><td>${formatDelta(vs)}</td><td>${formatPercent(row.period1.appointmentSecuredRate)}</td><td>${formatPercent(row.period2.appointmentSecuredRate)}</td></tr>`;
    }).join('')
  ).join('');
}

function newestDatesFirst(items) {
  return items.slice().sort((a,b)=>b.date.localeCompare(a.date));
}

function renderDateHistory(items, formatValue, emptyText) {
  const sorted = newestDatesFirst(items);
  if (!sorted.length) return renderTrackingList([],emptyText);
  const cutoff = new Date(`${sorted[0].date}T12:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate()-29);
  const cutoffDay = cutoff.toISOString().slice(0,10);
  const recent = sorted.filter(item=>item.date>=cutoffDay);
  const older = sorted.filter(item=>item.date<cutoffDay);
  const render = rows=>renderTrackingList(rows.map(item=>({label:formatDateOnly(item.date),value:formatValue(item)})),emptyText);
  return render(recent)+(older.length?`<li class="date-history"><details><summary>Expand older dates (${older.length})</summary><ol class="tracking-list">${render(older)}</ol></details></li>`:'');
}

function renderDashboard(dashboard) {
  const period1=dashboard.aggregate.period1,period2=dashboard.aggregate.period2;
  renderPeriodMetric(els.metricCalls,period1.callsCompleted,period2.callsCompleted,formatNumber);
  document.querySelector('#metric-calls-total').textContent=`${formatNumber(dashboard.aggregate.combined?.callsCompleted ?? dashboard.history.total)} unique completed calls across both periods`;
  document.querySelector('#comparison-ranges').textContent=`Time frame 1: ${formatDateOnly(dashboard.filters.period1Start)}–${formatDateOnly(dashboard.filters.period1End)} · Time frame 2: ${formatDateOnly(dashboard.filters.period2Start)}–${formatDateOnly(dashboard.filters.period2End)} · Eastern`;
  els.metricScore1.textContent=formatScore(period1.avgScore);els.metricScore2.textContent=formatScore(period2.avgScore);
  els.metricImprovement.textContent=formatDelta(dashboard.aggregate.improvement);
  renderPeriodMetric(els.metricAppointmentRate,period1.appointmentSecuredRate,period2.appointmentSecuredRate,formatPercent);
  els.metricAppointmentRate.title='Appointments agreed during the role-play; not attendance at a real visit.';
  els.metricAppointmentDetail.textContent=`TF1: ${period1.appointmentsSecured} booked / ${period1.appointmentOutcomesKnown} classified; ${period1.appointmentOutcomesUnknown} need review. TF2: ${period2.appointmentsSecured} booked / ${period2.appointmentOutcomesKnown} classified; ${period2.appointmentOutcomesUnknown} need review.`;
  renderPeriodMetric(els.metricAppointmentAttemptRate,period1.appointmentAttemptedRate,period2.appointmentAttemptedRate,formatPercent);
  renderPeriodMetric(els.metricEmployees,period1.activeEmployees,period2.activeEmployees,formatNumber);
  renderPeriodMetric(els.metricSkillPractices,dashboard.skillPractice?.period1?.completed||0,dashboard.skillPractice?.period2?.completed||0,formatNumber);
  state.historyPage=dashboard.history.page;els.historyPrevious.disabled=dashboard.history.page===0;els.historyNext.disabled=!dashboard.history.hasMore;
  els.historyPage.textContent=dashboard.history.total?`Page ${dashboard.history.page+1} of ${Math.ceil(dashboard.history.total/12)} · ${dashboard.history.total} unique saved calls across both periods`:'No saved calls in either selected time frame';
  els.centerComparison.innerHTML=renderCenterComparison(dashboard.centers,period2.avgScore,state.config.brandByCenter);
  els.employeeSummary.innerHTML=dashboard.employees.length?dashboard.employees.map(row=>`<tr><td>${escapeHtml(row.employeeName)}</td><td>${escapeHtml(row.center)}</td><td>${formatNumber(row.period1.callsCompleted)}</td><td>${formatScore(row.period1.avgScore)}</td><td>${formatNumber(row.period2.callsCompleted)}</td><td>${formatScore(row.period2.avgScore)}</td><td>${formatDelta(row.improvement)}</td><td>${formatPercent(row.period1.appointmentSecuredRate)}</td><td>${formatPercent(row.period2.appointmentSecuredRate)}</td></tr>`).join(''):emptyRow(9,'No employees have calls in either selected time frame.');
  els.recentSessions.innerHTML=dashboard.recentSessions.length?dashboard.recentSessions.map(renderRecentSession).join(''):'<li class="empty-state">No saved calls in either selected time frame.</li>';
  els.dailyCompletions.innerHTML=renderDateHistory(dashboard.tracking.dailyCompletions,item=>item.count,'No completed calls in either selected time frame.');
  els.difficultyMix.innerHTML=renderTrackingList(dashboard.tracking.difficultyMix,'No difficulty data yet.');
  els.scoreTrend.innerHTML=renderDateHistory(dashboard.tracking.scoreTrend,item=>formatScore(item.avgScore),'No scored calls in either selected time frame.');
  els.commonOpportunities.innerHTML=renderCoachingOpportunities(dashboard.tracking.commonOpportunities,'Complete a role-play to receive coaching and focused skill practice options.');
  els.skillsPracticed.innerHTML=renderSkillPracticeList(dashboard.skillPractice?.skillsPracticed||[],'No focused skill drills yet. After a completed call, choose “Practice this skill” under a coaching opportunity to start a focused voice drill.');
  els.recentSkillPractices.innerHTML=renderRecentSkillPractices(dashboard.skillPractice?.recentPractices||[]);
}

function renderTrackingList(items, emptyText) {
  if (!items.length) return `<li class="empty-state">${escapeHtml(emptyText)}</li>`;
  return items.map((item) => `
    <li>
      <span>${escapeHtml(item.label)}</span>
      <strong>${escapeHtml(formatTrackingValue(item))}</strong>
    </li>
  `).join("");
}

function formatTrackingValue(item) {
  const value = item.value ?? item.count;
  return value === null || value === undefined || value === "" ? "-" : value;
}

function skillLabel(value) {
  return String(value || "").trim().replace(/[:：]\s*$/, "");
}

function renderCoachingOpportunities(items, emptyText) {
  if (!items.length) return `<li class="empty-state">${escapeHtml(emptyText)}</li>`;
  return items.map((item) => {
    const count = formatTrackingValue(item);
    const label = String(count) === "1" ? "Appeared in 1 call" : `Appeared in ${count} calls`;
    return `
      <li>
        <span>${escapeHtml(skillLabel(item.label))}</span>
        <div class="coaching-opportunity-actions">
          <strong>${escapeHtml(label)}</strong>
          <button type="button" class="practice-skill-button" data-skill="${escapeHtml(item.label)}">Practice this skill</button>
        </div>
      </li>
    `;
  }).join("");
}

function renderSkillPracticeList(items, emptyText) {
  if (!items.length) return `<li class="empty-state">${escapeHtml(emptyText)}</li>`;
  return items.map((item) => {
    const count = formatTrackingValue(item);
    const label = String(count) === "1" ? "Practiced in 1 drill" : `Practiced in ${count} drills`;
    return `
      <li>
        <span>${escapeHtml(skillLabel(item.label))}</span>
        <div class="coaching-opportunity-actions">
          <strong>${escapeHtml(label)}</strong>
        </div>
      </li>
    `;
  }).join("");
}

function renderRecentSkillPractices(items) {
  if (!items.length) return `<li class="empty-state">No focused skill drills yet.</li>`;
  return items.map((item) => `
    <li>
      <strong>${escapeHtml(item.employeeName)}</strong>
      <span>${escapeHtml(item.center)} · ${formatDateTime(item.savedAt)}</span>
      <span>${escapeHtml(skillLabel(item.focusSkill))}</span>
    </li>
  `).join("");
}

async function handleSkillPracticeClick(event) {
  const button = event.target.closest(".practice-skill-button");
  if (!button) return;
  if (state.pc || els.startButton.disabled) return;

  const focusSkill = button.dataset.skill || "";
  const formSetup = setupFromForm();
  const setup = formSetup.employeeName && formSetup.center ? formSetup : getSignedInSetup();

  if (!setup?.employeeName || !setup?.center) {
    switchTab("practice");
    renderSkillPracticeBanner(focusSkill);
    setStatus("Choose rep first", "Select your center and name once, then return to the dashboard to practice this skill.");
    return;
  }

  rememberSignedInSetup(setup);
  switchTab("practice");
  state.setup = {
    ...setup,
    practiceMode: "skill",
    focusSkill,
    difficulty: "Skill Practice",
    objectionType: "none",
  };

  resetSessionUi();
  renderSkillPracticeBanner(focusSkill);
  renderMeta(state.setup);
  renderReport(`Focused skill practice: ${skillLabel(focusSkill)}`, { plain: true });
  await beginRoleplay();
}

function renderRecentSession(session, index) {
  const transcriptId = `recent-transcript-${index}`;
  const reportId = `recent-report-${index}`;
  const transcript = renderSavedTranscript(session);
  const report = formatSavedReport(session.report);

  return `
    <li>
      <details class="recent-session-detail">
        <summary>
          <strong>${escapeHtml(session.employeeName)}</strong>
          <small class="period-badge">${(session.timeframes||[]).map(period=>`Time frame ${period}`).join(" + ")}</small>
          <span>${escapeHtml(session.center)} · ${formatDateTime(session.savedAt)}${session.evaluationStatus === 'pending' ? ' · Evaluation pending' : ''}</span>
        </summary>
        <div class="recent-session-links">
          <a href="#${transcriptId}">Transcript</a>
          <a href="#${reportId}">Report</a>
        </div>
        <section id="${transcriptId}" class="saved-call-block">
          <h3>Transcript</h3>
          ${transcript || `<p class="report-placeholder">No transcript was saved for this call.</p>`}
        </section>
        <section id="${reportId}" class="saved-call-block saved-report-block">
          <h3>Report</h3>
          ${session.evaluationStatus === 'pending' ? `<p>Transcript saved. Evaluation pending.</p><button type="button" data-retry-evaluation="${escapeHtml(session.id)}">Retry evaluation</button>` : ''}
          <div class="report-content saved-report-content">
            ${report ? renderReportHtml(report) : `<p class="report-placeholder">No report was saved for this call.</p>`}
          </div>
        </section>
      </details>
    </li>
  `;
}

async function retrySavedEvaluation(event) {
  const button = event.target.closest?.('[data-retry-evaluation]');
  if (!button || button.disabled) return;
  button.disabled = true;
  button.textContent = 'Evaluating…';
  try {
    const payload = await fetchJson('/api/evaluate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({recordId:button.dataset.retryEvaluation})});
    if(payload.pending) throw new Error(payload.error);
    await loadDashboard();
  } catch(error) {
    button.disabled = false;
    button.textContent = 'Retry evaluation';
    els.dashboardStatus.textContent = error.message;
  }
}

function renderSavedTranscript(session) {
  const entries = Array.isArray(session.transcript)
    ? session.transcript.filter((entry) => entry?.text?.trim())
    : [];

  if (entries.length) {
    return `
      <ol class="transcript saved-transcript">
        ${entries.map((entry) => {
          const label = entry.speaker === "assistant" ? "Prospect" : "Representative";
          return `<li><strong>${label}</strong><p>${escapeHtml(entry.text.trim())}</p></li>`;
        }).join("")}
      </ol>
    `;
  }

  const transcriptText = formatSavedTranscript(session);
  return transcriptText ? `<pre>${escapeHtml(transcriptText)}</pre>` : "";
}

function formatSavedTranscript(session) {
  if (String(session.transcriptText || "").trim()) return session.transcriptText.trim();
  if (!Array.isArray(session.transcript)) return "";
  return session.transcript
    .filter((entry) => entry?.text?.trim())
    .map((entry) => `${entry.speaker === "assistant" ? "Prospect" : "Representative"}: ${entry.text.trim()}`)
    .join("\n");
}

function formatSavedReport(report) {
  return String(report || "")
    .trim()
    .replace(/^Overall score:\s*(\d+(?:\.\d+)?)\s*\/\s*10\b/im, "Overall score: $1");
}


function getCheckedValues(container) {
  const inputs = [...container.querySelectorAll("input[type='checkbox']")];
  if (!inputs.length) return [];
  const checked = inputs.filter((input) => input.checked).map((input) => input.value);
  return checked.length === inputs.length ? [] : checked;
}

function syncDifficulty() {
  const difficulty = new FormData(els.form).get("difficulty");
  els.objectionWrap.classList.toggle("hidden", difficulty !== "Curve Balls");
}

function renderEmployeeOptions() {
  const center = els.center.value;
  const employees = state.config.employeesByCenter?.[center] || [];
  els.employeeName.innerHTML = center && employees.length
    ? `<option value="">Select employee</option>${employees.map((employee) => `<option>${escapeHtml(employee)}</option>`).join("")}`
    : `<option value="">No employees configured</option>`;
}

function updateSetupPreview() {
  state.setup = setupFromForm();
  renderAssignedIdentity();
  if (state.setup.employeeName && state.setup.center) {
    rememberSignedInSetup(state.setup);
    renderMeta(state.setup);
  } else {
    renderMeta(null);
  }
}

function rememberSignedInSetup(setup) {
  if(state.config?.verification||state.config?.qa) return;
  if (!setup?.employeeName || !setup?.center) return;
  state.signedInSetup = { ...setup };
  try {
    localStorage.setItem("ffbVoiceRoleplaySignedInSetup", JSON.stringify(state.signedInSetup));
  } catch {
    // Local storage may be unavailable; the in-memory setup still works.
  }
}

function getSignedInSetup() {
  if(state.config?.verification||state.config?.qa) return null;
  if (state.signedInSetup?.employeeName && state.signedInSetup?.center) return { ...state.signedInSetup };

  try {
    const saved = JSON.parse(localStorage.getItem("ffbVoiceRoleplaySignedInSetup") || "null");
    if (saved?.employeeName && saved?.center) {
      state.signedInSetup = saved;
      return { ...saved };
    }
  } catch {
    return null;
  }

  return null;
}

function restoreSignedInSetup() {
  const saved = getSignedInSetup();
  if (!saved?.employeeName || !saved?.center) return;
  if (!state.config.centers.includes(saved.center)) return;
  els.brand.value=state.config.brandByCenter[saved.center];
  renderCenterOptions(saved.center);
  els.center.value = saved.center;
  renderEmployeeOptions();
  const employees = state.config.employeesByCenter?.[saved.center] || [];
  if (employees.includes(saved.employeeName)) {
    els.employeeName.value = saved.employeeName;
    state.setup = setupFromForm();
  }
}

async function startRoleplay(event) {
  event.preventDefault();
  state.setup = setupFromForm();
  resetSessionUi();
  setStatus("Ready", "Choose your next practice.");
  rememberSignedInSetup(state.setup);
  renderSkillPracticeBanner(null);
  state.pendingProgressSetup = state.setup;
  if(state.config.verification||state.config.qa) { await beginRoleplay();return; }

  try {
    const params = new URLSearchParams({
      employeeName: state.setup.employeeName,
      center: state.setup.center,
    });
    const progress = await fetchJson(`/api/progress?${params}`);
    showProgressModal(progress);
  } catch (error) {
    setStatus("Could not load progress", error.message);
  }
}

async function beginRoleplayFromProgress() {
  hideProgressModal();
  if (state.pendingProgressSetup) state.setup = state.pendingProgressSetup;
  await beginRoleplay();
}

function cancelProgress() {
  hideProgressModal();
  state.pendingProgressSetup = null;
  els.employeeName.focus();
}

function cancelPractice() {
  if (!window.confirm("Cancel this practice without saving a call or skill drill? You can then choose a different employee.")) return;
  resetSessionUi();
  prepareForNextPractice();
  setStatus("Practice canceled", "Nothing saved. Choose your center and employee, then start again.");
  els.employeeName.focus();
}

async function beginRoleplay() {
  resetSessionUi();
  if (state.setup?.practiceMode === "skill") {
    renderSkillPracticeBanner(state.setup.focusSkill);
  } else {
    renderSkillPracticeBanner(null);
  }
  els.endButton.textContent = state.config.verification ? "End audio check" : state.setup?.practiceMode === "skill" ? "End skill practice" : "End and evaluate";
  renderMeta(state.setup);
  setBusy(true, "Checking setup");

  try {
    const health = await fetchJson("/api/health");
    if (!health.hasApiKey) {
      throw new Error("Server setup needed: add OPENAI_API_KEY to .env, then restart the app.");
    }

    setStatus("Requesting microphone", "Allow microphone access to start the spoken role-play");
    state.localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    setStatus("Connecting", "Creating live voice session");

    state.pc = new RTCPeerConnection();
    const connection = state.pc;
    state.pc.ontrack = (event) => {
      if (state.pc !== connection) return;
      els.remoteAudio.srcObject = event.streams[0];
    };
    state.localStream.getTracks().forEach((track) => state.pc.addTrack(track, state.localStream));

    state.dc = state.pc.createDataChannel("oai-events");
    wireDataChannel(state.dc);

    const offer = await state.pc.createOffer();
    await state.pc.setLocalDescription(offer);
    await waitForIceGathering(state.pc);

    const response = await appFetch("/api/live-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ setup: state.setup, sdp: state.pc.localDescription.sdp }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail || payload.error || "Could not start session.");
    if (!payload.answerSdp) throw new Error("The live session did not return an SDP answer.");

    state.selected = payload.selected;
    await state.pc.setRemoteDescription({ type: "answer", sdp: payload.answerSdp });
    renderMeta(state.setup);
    setStatus("Connected", "Waiting for prospect");
    els.muteButton.disabled = false;
    els.endButton.disabled = false;
    els.cancelSessionButton.disabled = false;
  } catch (error) {
    console.error(error);
    setStatus("Could not start", friendlyStartError(error));
    cleanupConnection();
  } finally {
    setBusy(false);
  }
}

function showProgressModal(progress) {
  els.progressWeek.textContent = `Week beginning/ending: ${progress.weekLabel}`;
  els.progressCompleted.textContent = `${progress.completedThisWeek} / ${progress.weeklyTarget}`;
  els.progressRemaining.textContent = String(progress.remainingThisWeek);
  els.progressToday.textContent = `${progress.completedToday} / ${progress.dailyTarget}`;
  els.progressGuidance.textContent = progress.remainingThisWeek
    ? `${progress.employeeName} needs ${progress.remainingThisWeek} more practice call${progress.remainingThisWeek === 1 ? "" : "s"} to hit the weekly target.`
    : `${progress.employeeName} has met the weekly target. Extra practice still counts.`;
  els.progressModal.classList.remove("hidden");
  document.querySelector("#progress-cancel-button").focus();
}

function hideProgressModal() {
  els.progressModal.classList.add("hidden");
}

function wireDataChannel(dc) {
  dc.addEventListener("open", () => {
    if (state.dc !== dc) return;
    setStatus("Connected", "Role-play in progress");
  });

  dc.addEventListener("message", (message) => {
    // A closed session can still have queued events. Never show them in a new practice.
    if (state.dc !== dc) return;
    let event;
    try {
      event = JSON.parse(message.data);
    } catch {
      return;
    }

    if (event.type === "session.started") {
      const isSkillPractice = state.setup?.practiceMode === "skill";
      sendClientEvent({
        type: "session.commentary.append",
        event_id: makeEventId("start"),
        delegation_id: null,
        content: isSkillPractice
          ? "Begin the focused skill practice now. Start as the coach by congratulating the representative for committing to improve, explain the focus skill, ask what questions they have, then move into the short drill."
          : "Begin the role-play now with a brief, natural prospect opening. Stay in character.",
      });
      setStatus(isSkillPractice ? "Skill practice" : "In progress", isSkillPractice ? "Ask questions, then practice the focused skill" : "Speak as the sales representative");
    }

    if (event.type === "session.input_transcript.delta") {
      appendTranscript("user", event.delta || "");
    }

    if (event.type === "session.output_transcript.delta") {
      appendTranscript("assistant", event.delta || "");
    }

    if (event.type === "session.closed") {
      setStatus("Ended", "Conversation closed");
    }

    if (event.type === "error") {
      const message = event.error?.message || "Live session error";
      setStatus("Session warning", message);
    }
  });
}

function appendTranscript(speaker, delta) {
  if (!delta) return;
  const other = speaker === "user" ? "assistant" : "user";
  state.current[other] = null;

  let entry = state.current[speaker];
  if (!entry) {
    entry = {
      speaker,
      text: "",
      startedAt: Date.now(),
    };
    state.transcript.push(entry);
    state.current[speaker] = entry;
  }
  entry.text += delta;
  renderTranscript();
}

async function endAndEvaluate() {
  if(state.config.verification){resetSessionUi();prepareForNextPractice();els.saveStatus.textContent="Audio check complete — nothing saved or counted";setStatus("Audio check ended","Normal practice history and metrics are unchanged.");return;}
  els.cancelSessionButton.disabled = true;
  if (state.setup?.practiceMode === "skill") {
    endSkillPractice();
    return;
  }

  els.endButton.disabled = true;
  els.muteButton.disabled = true;
  els.startButton.disabled = true;
  setStatus("Ending", "Preparing evaluation");
  renderReport("Evaluating the role-play...", { plain: true });
  els.saveStatus.textContent = "";

  try {
    sendClientEvent({
      type: "session.close",
      event_id: makeEventId("close"),
    });
  } catch {
    // The connection may already be closed; evaluation can still continue with captured transcript.
  }

  cleanupConnection();

  try {
    const cleanTranscript = state.transcript
      .map((entry) => ({ speaker: entry.speaker, text: entry.text.trim(), startedAt: entry.startedAt }))
      .filter((entry) => entry.text);

    const response = await appFetch("/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ setup: state.setup, transcript: cleanTranscript }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail || payload.error || "Could not evaluate.");
    if (payload.pending) {
      renderReport(payload.error, {plain:true});
      els.saveStatus.textContent = payload.qa ? 'Validation transcript saved separately; evaluation pending' : 'Transcript saved; evaluation pending';
      setStatus('Evaluation pending', 'Your transcript is saved. Retry evaluation from your dashboard.');
      loadDashboard();
      return;
    }
    renderReport(payload.report);
    els.saveStatus.textContent = payload.qa ? 'Validation saved separately — excluded from normal practice metrics' : (payload.verification ? 'Verification only — nothing saved or counted' : (payload.saved?.filename ? `Saved: ${payload.saved.filename}` : "Saved"));
    setStatus("Evaluation ready", "Review the coaching report. You can start another practice when ready.");
    loadDashboard();
  } catch (error) {
    renderReport(error.message, { plain: true, error: true });
    setStatus("Evaluation unavailable", error.message);
  } finally {
    prepareForNextPractice();
  }
}

async function endSkillPractice() {
  els.cancelSessionButton.disabled = true;
  els.endButton.disabled = true;
  els.muteButton.disabled = true;
  els.startButton.disabled = true;
  setStatus("Ending", "Closing focused skill practice");

  try {
    sendClientEvent({
      type: "session.close",
      event_id: makeEventId("close"),
    });
  } catch {
    // The connection may already be closed.
  }

  cleanupConnection();
  const cleanTranscript = state.transcript
    .map((entry) => ({ speaker: entry.speaker, text: entry.text.trim(), startedAt: entry.startedAt }))
    .filter((entry) => entry.text);

  try {
    const response = await appFetch("/api/skill-practice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ setup: state.setup, transcript: cleanTranscript }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail || payload.error || "Could not save skill practice.");

    renderReport(`Focused skill practice complete: ${skillLabel(state.setup.focusSkill)}`, { plain: true });
    els.saveStatus.textContent = payload.qa ? 'Validation drill saved separately — excluded from normal practice metrics' : (payload.verification ? 'Verification only — nothing saved or counted' : (payload.saved?.filename ? "Saved as focused skill drill" : "Saved"));
    setStatus("Skill practice complete", payload.verification ? 'Verification only. No history or targets changed.' : "Saved separately from scored practice calls.");
    loadDashboard();
  } catch (error) {
    renderReport(`Focused skill practice complete, but saving failed: ${error.message}`, { plain: true, error: true });
    els.saveStatus.textContent = "Not saved";
    setStatus("Skill practice complete", "The drill ended, but saving failed.");
  } finally {
    prepareForNextPractice();
  }
}

function setupFromForm() {
  const data = new FormData(els.form);
  const center = String(els.center.value || "").trim();
  return {
    employeeName: String(els.employeeName.value || "").trim(),
    center,
    brand: state.config?.brandByCenter?.[center] || "",
    callDirection: String(data.get("callDirection") || "").trim(),
    difficulty: String(data.get("difficulty") || "").trim(),
    objectionType: String(data.get("difficulty")) === "Curve Balls" ? String(data.get("objectionType") || "").trim() : "none",
  };
}

function appFetch(url, options={}) {
  const token=sessionStorage.getItem('ffbVerificationToken');
  return fetch(url,{...options,headers:{...options.headers,...(token?{'X-FFB-Verification':token}:{})}});
}

async function fetchJson(url, options) {
  const response = await appFetch(url, options);
  if(response.status===401){cleanupConnection();window.location.replace('/login');throw new Error('Sign in to continue.');}
  const payload = await response.json();
  if(payload.code==='VERIFICATION_EXPIRED'){cleanupConnection();sessionStorage.removeItem('ffbVerificationToken');window.location.replace('/');throw new Error(payload.error);}
  if(payload.code==='PASSWORD_CHANGE_REQUIRED'){window.location.replace('/account');throw new Error('Change your temporary password to continue.');}
  if (!response.ok) throw new Error(payload.detail || payload.error || "Request failed.");
  return payload;
}

function friendlyStartError(error) {
  if (error?.name === "NotAllowedError" || /permission denied/i.test(error?.message || "")) {
    return "Microphone access is blocked. Allow microphone access for this site, then reload and start again.";
  }
  if (error?.name === "NotFoundError") {
    return "No microphone was found. Connect or enable a microphone, then try again.";
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return "This browser does not expose microphone access here. Open the app in a browser that supports microphone access on localhost.";
  }
  return error?.message || "The role-play could not start.";
}

function renderMeta(setup = state.setup) {
  if (!setup) {
    els.sessionMeta.innerHTML = "";
    return;
  }
  const items = setup.practiceMode === "skill"
    ? [setup.employeeName, setup.center, setup.brand, "Skill practice"]
    : [
      setup.employeeName,
      setup.center,
      setup.brand,
      setup.callDirection,
      setup.difficulty,
    ];
  if (setup.objectionType !== "none") {
    const label = state.config.curveBallChallenges.find((item) => item.id === setup.objectionType)?.label || setup.objectionType;
    items.push(label);
  }
  els.sessionMeta.innerHTML = items.map((item) => `<span>${escapeHtml(item)}</span>`).join("");
}

function renderSkillPracticeBanner(skill) {
  if (!skill) {
    els.skillPracticeBanner.classList.add("hidden");
    els.skillPracticeTitle.textContent = "";
    document.body.classList.remove("skill-practice-mode");
    return;
  }

  els.skillPracticeTitle.textContent = formatSkillTitle(skillLabel(skill));
  els.skillPracticeBanner.classList.remove("hidden");
  document.body.classList.add("skill-practice-mode");
}

function formatSkillTitle(skill) {
  return String(skill || "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\s*[:;,.!?]+$/g, "");
}

function renderTranscript() {
  els.transcript.innerHTML = state.transcript
    .filter((entry) => entry.text.trim())
    .map((entry) => {
      const label = entry.speaker === "assistant" ? "Prospect" : "Representative";
      return `<li><strong>${label}</strong><p>${escapeHtml(entry.text.trim())}</p></li>`;
    })
    .join("");
}

function toggleTranscript() {
  const expanded = els.transcript.classList.toggle("expanded");
  els.toggleTranscriptButton.textContent = expanded ? "Condense transcript" : "Expand transcript";
}

function renderReport(text, options = {}) {
  const value = String(text || "").trim();
  if (!value) {
    els.report.innerHTML = `<p class="report-placeholder">Complete a role-play to generate the coaching report.</p>`;
    return;
  }

  if (options.plain) {
    const className = options.error ? "report-placeholder report-error" : "report-placeholder";
    els.report.innerHTML = `<p class="${className}">${escapeHtml(value)}</p>`;
    return;
  }

  els.report.innerHTML = renderReportHtml(value);
}

function renderReportHtml(text) {
  const blocks = parseReportBlocks(text);
  return `
    ${renderShortReport(blocks)}
    <div class="full-report-action">
      <button class="full-report-toggle" type="button" aria-expanded="false">View full report</button>
    </div>
    <div class="full-report-content hidden" hidden>
      ${blocks.map(renderReportBlock).join("")}
    </div>
  `;
}

function handleFullReportToggle(event) {
  const button = event.target.closest(".full-report-toggle");
  if (!button) return;

  const wrapper = button.closest(".report-content");
  const content = wrapper?.querySelector(".full-report-content");
  if (!content) return;

  const isOpen = content.hidden;
  content.hidden = !isOpen;
  content.classList.toggle("hidden", !isOpen);
  button.setAttribute("aria-expanded", String(isOpen));
  button.textContent = isOpen ? "Hide full report" : "View full report";
}

function parseReportBlocks(text) {
  const lines = String(text || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const blocks = [];
  let current = null;

  for (const rawLine of lines) {
    const headingLine=rawLine.replace(/^#{1,6}\s*/, '').replace(/^\*\*(.*?)\*\*:?$/, '$1');
    const line=/^Overall score:/i.test(headingLine)||isReportHeading(headingLine)?headingLine:rawLine;
    if (/^Overall score:/i.test(line)) {
      blocks.push({ type: "score", text: line });
      current = null;
      continue;
    }

    if (isReportHeading(line)) {
      current = { type: "section", heading: line.replace(/:$/, ""), items: [] };
      blocks.push(current);
      continue;
    }

    if (!current) {
      current = { type: "section", heading: "Summary", items: [] };
      blocks.push(current);
    }
    current.items.push(line.replace(/^[-*]\s*/, ""));
  }

  return blocks;
}

function isReportHeading(line) {
  return [
    "What went well",
    "Main opportunity",
    "Next call direction",
    "Evidence from the role-play",
  ].some((heading) => line.replace(/:$/, "").toLowerCase() === heading.toLowerCase());
}

function renderReportBlock(block) {
  if (block.type === "score") {
    const parts = block.text.split(":");
    const score = formatScore(parts.slice(1).join(":").trim());
    return `
      <section class="report-score">
        <span>Overall score out of 10</span>
        <strong>${escapeHtml(score || block.text)}</strong>
      </section>
    `;
  }

  const items = block.items.map((item) => {
    const metric = item.match(/^([^:]{2,40}):\s*(.+)$/);
    if (metric) {
      return `<li><strong>${escapeHtml(metric[1])}:</strong> ${escapeHtml(metric[2])}</li>`;
    }
    return `<li>${escapeHtml(item)}</li>`;
  }).join("");

  return `
    <section class="report-section">
      <h3>${escapeHtml(block.heading)}</h3>
      ${items ? `<ul>${items}</ul>` : ""}
    </section>
  `;
}

function renderShortReport(blocks) {
  const scoreBlock = blocks.find((block) => block.type === "score");
  const whatWentWell = findReportSection(blocks, "What went well");
  const mainOpportunity = findReportSection(blocks, "Main opportunity");
  const nextCallDirection = findReportSection(blocks, "Next call direction");

  const best = firstUsefulItem(whatWentWell?.items) || "Repeat the strongest Discovery, listening, Match, Invite, or call-control behavior from this call.";
  const improve = firstUsefulItem(mainOpportunity?.items) || "Keep building each question from what the prospect just said, then move clearly toward a specific appointment.";
  const examples = nextCallDirection?.items?.length
    ? nextCallDirection.items
    : [extractExample(improve) || "Try: “What prompted you to reach out, and what would you most like to get out of a fitness program?” Listen to their answer and ask a follow-up about that goal before recommending a visit."];

  return `
    <section class="quick-report">
      ${scoreBlock ? renderReportBlock(scoreBlock) : ""}
      <div class="quick-report-grid">
        <article>
          <p>Best: repeat this</p>
          <h3>${escapeHtml(best)}</h3>
        </article>
        <article>
          <p>Next time: improve this</p>
          <h3>${escapeHtml(improve)}</h3>
          <div class="try-this">
            <strong>Try this:</strong>
            <div>${examples.map(example => `<p>${escapeHtml(example)}</p>`).join("")}</div>
          </div>
        </article>
      </div>
    </section>
  `;
}

function findReportSection(blocks, heading) {
  return blocks.find((block) => block.type === "section" && block.heading.toLowerCase() === heading.toLowerCase());
}

function firstUsefulItem(items = []) {
  return items.map((item) => item.trim()).find(Boolean) || "";
}

function extractExample(text) {
  const quoted = String(text || "").match(/[“"]([^”"]{20,})[”"]/);
  return quoted?.[1] || "";
}

function formatScore(value) {
  if (value === null || value === undefined || value === "") return "-";
  const match = String(value).match(/(\d+(?:\.\d+)?)/);
  if (match) return match[1];
  return String(value).replace(/\s*\/\s*10\b/i, "").trim() || "-";
}

function formatDelta(value) {
  if (value === null || value === undefined) return "-";
  if (value > 0) return `+${value}`;
  return String(value);
}

function formatPercent(value) {
  return value === null || value === undefined ? "-" : `${value}%`;
}

function formatNumber(value) {
  return String(value ?? 0);
}

function emptyRow(columns, text) {
  return `<tr><td colspan="${columns}" class="empty-state">${escapeHtml(text)}</td></tr>`;
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString([], {timeZone:'America/New_York', month: "short", day: "numeric", year: "numeric" });
}

function formatDateOnly(value) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function toDateInputValue(date) {
  const parts = new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
  const part = type => parts.find(value=>value.type===type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function round(value) {
  return Math.round(value * 10) / 10;
}

function slug(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "option";
}

function toggleMute() {
  state.muted = !state.muted;
  for (const track of state.localStream?.getAudioTracks() || []) {
    track.enabled = !state.muted;
  }
  els.muteButton.textContent = state.muted ? "Unmute" : "Mute";
}

function sendClientEvent(event) {
  if (state.dc?.readyState === "open") {
    state.dc.send(JSON.stringify(event));
  }
}

function cleanupConnection() {
  els.cancelSessionButton.disabled = true;
  for (const track of state.localStream?.getTracks() || []) track.stop();
  state.localStream = null;
  const channel = state.dc;
  state.dc = null;
  channel?.close();
  state.pc?.close();
  state.pc = null;
  els.remoteAudio.pause();
  els.remoteAudio.srcObject = null;
}

function prepareForNextPractice() {
  cleanupConnection();
  state.current = { user: null, assistant: null };
  state.selected = null;
  state.muted = false;
  state.pendingProgressSetup = null;
  els.startButton.disabled = false;
  els.startButton.textContent = "Start live role-play";
  els.muteButton.textContent = "Mute";
  els.muteButton.disabled = true;
  els.endButton.disabled = true;
  els.endButton.textContent = "End and evaluate";
  renderSkillPracticeBanner(null);
  updateSetupPreview();
}

function resetSessionUi() {
  cleanupConnection();
  state.transcript = [];
  state.current = { user: null, assistant: null };
  state.selected = null;
  state.muted = false;
  els.transcript.innerHTML = "";
  els.transcript.classList.remove("expanded");
  els.toggleTranscriptButton.textContent = "Expand transcript";
  renderReport("");
  els.saveStatus.textContent = "";
  renderMeta(state.setup);
  els.muteButton.textContent = "Mute";
  els.muteButton.disabled = true;
  els.endButton.disabled = true;
  els.endButton.textContent = "End and evaluate";
  renderSkillPracticeBanner(state.setup?.practiceMode === "skill" ? state.setup.focusSkill : null);
}

function setBusy(isBusy, statusText = "") {
  els.startButton.disabled = isBusy;
  els.startButton.textContent = isBusy ? "Starting..." : "Start live role-play";
  if (statusText) els.eventStatus.textContent = statusText;
}

function setStatus(title, detail) {
  els.statusTitle.textContent = title;
  els.eventStatus.textContent = detail;
}

function waitForIceGathering(pc) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const timeout = setTimeout(resolve, 1500);
    pc.addEventListener("icegatheringstatechange", () => {
      if (pc.iceGatheringState === "complete") {
        clearTimeout(timeout);
        resolve();
      }
    });
  });
}

function makeEventId(prefix) {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

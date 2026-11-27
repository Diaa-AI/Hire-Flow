/**
 * HireFlow - Applications Pipeline Controller
 * 
 * Manages recruitment applications across all 9 standard statuses,
 * status transitions, audit history timelines, and role-based views.
 */

document.addEventListener('DOMContentLoaded', () => {
    const currentUser = App.init();
    if (!currentUser) return;

    const isBroker = currentUser.role === 'broker';
    let currentBrokerId = null;

    if (isBroker) {
        const broker = DataService.getBrokerForUser(currentUser.id);
        if (broker) currentBrokerId = broker.id;
    }

    Navigation.setActive('applications');

    // UI & Filter State
    let currentPage = 1;
    const perPage = 10;
    let searchQuery = '';
    let selectedStatus = '';
    let selectedJob = '';
    let selectedBroker = isBroker ? currentBrokerId : '';

    setupRoleUI();
    populateFilterDropdowns();
    setupFilters();
    checkUrlParams();

    renderApplications();

    /**
     * Adapt view elements based on user role (HR vs Broker)
     */
    function setupRoleUI() {
        if (isBroker) {
            const title = document.getElementById('appsPageTitle');
            if (title) title.textContent = 'My Submitted Applications';

            const subtitle = document.getElementById('appsPageSubtitle');
            if (subtitle) subtitle.textContent = 'Status milestones and interview progression for your candidates.';

            const brokerCol = document.getElementById('brokerHeaderCol');
            if (brokerCol) brokerCol.style.display = 'none';

            const brokerFilter = document.getElementById('brokerFilterContainer');
            if (brokerFilter) brokerFilter.style.display = 'none';

            const submitBtn = document.getElementById('submitAppBtn');
            if (submitBtn) submitBtn.style.display = 'inline-flex';
        }
    }

    /**
     * Populate Job & Broker selection dropdowns
     */
    function populateFilterDropdowns() {
        const jobSelect = document.getElementById('filterJob');
        if (jobSelect) {
            const jobs = DataService.getJobs();
            jobs.forEach(j => {
                const opt = document.createElement('option');
                opt.value = j.id;
                opt.textContent = `${j.title} (${j.department})`;
                jobSelect.appendChild(opt);
            });
        }

        if (!isBroker) {
            const brokerSelect = document.getElementById('filterBroker');
            if (brokerSelect) {
                const brokers = DataService.getBrokers();
                brokers.forEach(b => {
                    const opt = document.createElement('option');
                    opt.value = b.id;
                    opt.textContent = `${b.company} (${b.name})`;
                    brokerSelect.appendChild(opt);
                });
            }
        }
    }

    /**
     * Setup search and filter listeners
     */
    function setupFilters() {
        const searchInput = document.getElementById('appSearch');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce(() => {
                searchQuery = searchInput.value.trim();
                currentPage = 1;
                renderApplications();
            }, 300));
        }

        const topSearch = document.getElementById('topSearchInput');
        if (topSearch) {
            topSearch.addEventListener('input', Utils.debounce(() => {
                searchQuery = topSearch.value.trim();
                if (searchInput) searchInput.value = searchQuery;
                currentPage = 1;
                renderApplications();
            }, 300));
        }

        const statusSelect = document.getElementById('filterStatus');
        if (statusSelect) {
            statusSelect.addEventListener('change', () => {
                selectedStatus = statusSelect.value;
                currentPage = 1;
                renderApplications();
            });
        }

        const jobSelect = document.getElementById('filterJob');
        if (jobSelect) {
            jobSelect.addEventListener('change', () => {
                selectedJob = jobSelect.value;
                currentPage = 1;
                renderApplications();
            });
        }

        const brokerSelect = document.getElementById('filterBroker');
        if (brokerSelect) {
            brokerSelect.addEventListener('change', () => {
                selectedBroker = brokerSelect.value;
                currentPage = 1;
                renderApplications();
            });
        }

        const resetBtn = document.getElementById('resetFiltersBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                searchQuery = '';
                selectedStatus = '';
                selectedJob = '';
                if (!isBroker) selectedBroker = '';

                if (searchInput) searchInput.value = '';
                if (topSearch) topSearch.value = '';
                if (statusSelect) statusSelect.value = '';
                if (jobSelect) jobSelect.value = '';
                if (brokerSelect) brokerSelect.value = '';

                currentPage = 1;
                renderApplications();
                App.showToast('Filters reset', 'info');
            });
        }
    }

    /**
     * Support URL queries (e.g. ?status=interview or ?jobId=JOB001)
     */
    function checkUrlParams() {
        const params = new URLSearchParams(window.location.search);
        const statusParam = params.get('status');
        if (statusParam) {
            selectedStatus = statusParam;
            const select = document.getElementById('filterStatus');
            if (select) select.value = statusParam;
        }

        const jobParam = params.get('jobId');
        if (jobParam) {
            selectedJob = jobParam;
            const select = document.getElementById('filterJob');
            if (select) select.value = jobParam;
        }

        const viewAppId = params.get('view');
        if (viewAppId) {
            setTimeout(() => viewApplication(viewAppId), 250);
        }
    }

    /**
     * Main Render Function
     */
    function renderApplications() {
        const tbody = document.getElementById('applicationsTableBody');
        if (!tbody) return;

        let apps = DataService.getApplications({
            brokerId: isBroker ? currentBrokerId : (selectedBroker || undefined),
            jobId: selectedJob || undefined,
            status: selectedStatus || undefined,
            search: searchQuery || undefined
        });

        // Sort descending by applied date
        apps.sort((a, b) => new Date(b.appliedDate || 0) - new Date(a.appliedDate || 0));

        const paginated = Utils.paginate(apps, currentPage, perPage);
        const list = paginated.data;

        if (list.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="${isBroker ? 7 : 8}" class="empty-state">
                        <i class="fas fa-folder-open"></i>
                        <p>No applications match your current filters.</p>
                    </td>
                </tr>
            `;
            App.renderPagination('applicationsPagination', 1, 1, () => {});
            return;
        }

        const candidatesMap = {};
        getData('candidates').forEach(c => { candidatesMap[c.id] = c; });

        const jobsMap = {};
        getData('jobs').forEach(j => { jobsMap[j.id] = j; });

        const brokersMap = {};
        getData('brokers').forEach(b => { brokersMap[b.id] = b; });

        tbody.innerHTML = list.map(app => {
            const candidate = candidatesMap[app.candidateId] || { fullName: 'Candidate ' + app.candidateId, email: '' };
            const job = jobsMap[app.jobId] || { title: 'Job ' + app.jobId, department: '' };
            const broker = brokersMap[app.brokerId] || { name: 'Direct', company: '' };

            return `
                <tr>
                    <td><strong style="color: var(--primary); font-size: 0.8125rem;">${Utils.escapeHtml(app.id)}</strong></td>
                    <td>
                        <div class="candidate-info">
                            <div class="user-avatar" style="width: 32px; height: 32px; font-size: 0.75rem; background: #e0e7ff; color: #4338ca;">
                                ${Utils.getInitials(candidate.fullName)}
                            </div>
                            <div class="candidate-details">
                                <span class="candidate-name" style="font-weight: 600;">${Utils.escapeHtml(candidate.fullName)}</span>
                                <span style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(candidate.email)}</span>
                            </div>
                        </div>
                    </td>
                    <td>
                        <div style="font-weight: 600; color: var(--text);">${Utils.escapeHtml(job.title)}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(job.department)}</div>
                    </td>
                    ${!isBroker ? `
                        <td>
                            <div style="font-weight: 500;">${Utils.escapeHtml(broker.company)}</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(broker.name)}</div>
                        </td>
                    ` : ''}
                    <td style="font-size: 0.8125rem;">${Utils.formatDate(app.appliedDate)}</td>
                    <td>${Utils.getStatusBadge(app.status)}</td>
                    <td style="font-size: 0.8125rem; color: var(--text-secondary);">${Utils.formatDate(app.lastUpdated || app.appliedDate)}</td>
                    <td style="text-align: right;">
                        <div class="table-actions" style="justify-content: flex-end;">
                            <button class="btn btn-secondary btn-icon" title="View Full Timeline & Details" onclick="viewApplication('${app.id}')">
                                <i class="fas fa-eye"></i>
                            </button>
                            ${!isBroker ? `
                                <button class="btn btn-secondary btn-icon" title="Quick Change Status" onclick="quickEditStatus('${app.id}')">
                                    <i class="fas fa-tasks" style="color: var(--primary);"></i>
                                </button>
                            ` : ''}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        App.renderPagination('applicationsPagination', paginated.currentPage, paginated.totalPages, (newPage) => {
            currentPage = newPage;
            renderApplications();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    /**
     * View application details with comprehensive status progression timeline.
     */
    window.viewApplication = function(applicationId) {
        const app = DataService.getApplicationById(applicationId);
        if (!app) return;

        const candidate = DataService.getCandidateById(app.candidateId) || {};
        const job = DataService.getJobById(app.jobId) || {};
        const broker = DataService.getBrokerById(app.brokerId) || {};

        const content = document.getElementById('appDetailContent');
        const updateBtn = document.getElementById('updateStatusBtn');

        const timelineHtml = (app.statusHistory || []).map(step => {
            let dotClass = 'muted';
            if (step.status === 'hired' || step.status === 'accepted') dotClass = 'success';
            else if (step.status === 'rejected') dotClass = 'danger';
            else if (step.status === 'under_review' || step.status === 'training' || step.status === 'interview') dotClass = 'warning';

            return `
                <div class="timeline-item">
                    <div class="timeline-dot ${dotClass}"></div>
                    <div class="timeline-content">
                        <div class="timeline-date">${Utils.formatDate(step.date)}</div>
                        <div class="timeline-status">${Utils.getStatusLabel(step.status)}</div>
                        ${step.note ? `<div class="timeline-note">${Utils.escapeHtml(step.note)}</div>` : ''}
                    </div>
                </div>
            `;
        }).join('');

        content.innerHTML = `
            <!-- Top Requisition & Candidate Summary Cards -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px;">
                <div style="background: #f8fafc; border: 1px solid var(--border); padding: 16px; border-radius: var(--radius-sm);">
                    <div style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Applicant</div>
                    <div style="font-size: 1.125rem; font-weight: 700; margin-top: 4px; color: var(--text);">${Utils.escapeHtml(candidate.fullName || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-envelope" style="width: 16px;"></i> ${Utils.escapeHtml(candidate.email || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-phone" style="width: 16px;"></i> ${Utils.escapeHtml(candidate.phone || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-briefcase" style="width: 16px;"></i> ${candidate.experience || 0} years experience</div>
                </div>

                <div style="background: #f8fafc; border: 1px solid var(--border); padding: 16px; border-radius: var(--radius-sm);">
                    <div style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Position & Agency</div>
                    <div style="font-size: 1.125rem; font-weight: 700; margin-top: 4px; color: var(--text);">${Utils.escapeHtml(job.title || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-building" style="width: 16px;"></i> ${Utils.escapeHtml(job.department || 'N/A')} • ${Utils.escapeHtml(job.location || 'N/A')}</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;"><i class="fas fa-handshake" style="width: 16px;"></i> Broker: ${Utils.escapeHtml(broker.company || broker.name || 'Direct')}</div>
                    <div style="font-size: 0.8125rem; margin-top: 6px;">Status: ${Utils.getStatusBadge(app.status)}</div>
                </div>
            </div>

            <!-- HR Status Control Area -->
            ${!isBroker ? `
                <div style="background: #ffffff; border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 16px; margin-bottom: 24px;">
                    <h4 style="font-size: 0.875rem; font-weight: 600; margin-bottom: 12px; color: var(--text);">
                        <i class="fas fa-exchange-alt" style="color: var(--primary); margin-right: 6px;"></i> Update Application Status
                    </h4>
                    <div class="form-row">
                        <div class="form-group" style="margin-bottom: 0;">
                            <label class="form-label">New Status</label>
                            <select class="form-control form-select" id="detailModalNewStatus">
                                <option value="submitted" ${app.status === 'submitted' ? 'selected' : ''}>1. Submitted</option>
                                <option value="under_review" ${app.status === 'under_review' ? 'selected' : ''}>2. Under Review</option>
                                <option value="shortlisted" ${app.status === 'shortlisted' ? 'selected' : ''}>3. Shortlisted</option>
                                <option value="interview" ${app.status === 'interview' ? 'selected' : ''}>4. Interview Scheduled</option>
                                <option value="accepted" ${app.status === 'accepted' ? 'selected' : ''}>5. Accepted</option>
                                <option value="training" ${app.status === 'training' ? 'selected' : ''}>6. Training</option>
                                <option value="hired" ${app.status === 'hired' ? 'selected' : ''}>7. Hired</option>
                                <option value="rejected" ${app.status === 'rejected' ? 'selected' : ''}>8. Rejected</option>
                                <option value="withdrawn" ${app.status === 'withdrawn' ? 'selected' : ''}>9. Withdrawn</option>
                            </select>
                        </div>
                        <div class="form-group" style="margin-bottom: 0;">
                            <label class="form-label">Progression Audit Note</label>
                            <input type="text" class="form-control" id="detailModalStatusNote" placeholder="e.g. Completed initial screening call">
                        </div>
                    </div>
                </div>
            ` : ''}

            <!-- Audit Timeline -->
            <div>
                <h4 style="font-size: 0.875rem; font-weight: 600; margin-bottom: 16px;">
                    <i class="fas fa-history" style="color: var(--primary); margin-right: 6px;"></i> Complete Milestone Timeline
                </h4>
                <div class="timeline">
                    ${timelineHtml || '<p class="text-muted">No timeline entries found.</p>'}
                </div>
            </div>
        `;

        if (!isBroker) {
            updateBtn.style.display = 'inline-flex';
            updateBtn.onclick = () => {
                const newStatus = document.getElementById('detailModalNewStatus').value;
                const note = document.getElementById('detailModalStatusNote').value.trim();

                if (newStatus === app.status) {
                    App.showToast('Application is already at status: ' + Utils.getStatusLabel(newStatus), 'info');
                    return;
                }

                const updated = DataService.updateApplicationStatus(
                    app.id,
                    newStatus,
                    note || `Status progressed to ${Utils.getStatusLabel(newStatus)}`
                );

                if (updated) {
                    App.showToast(`Application status updated to ${Utils.getStatusLabel(newStatus)}`, 'success');
                    App.closeModal('appDetailModal');
                    renderApplications();
                } else {
                    App.showToast('Failed to update status', 'error');
                }
            };
        } else {
            updateBtn.style.display = 'none';
        }

        App.openModal('appDetailModal');
    };

    /**
     * Quick status update shortcut for HR from table row
     */
    window.quickEditStatus = function(appId) {
        viewApplication(appId);
    };
});

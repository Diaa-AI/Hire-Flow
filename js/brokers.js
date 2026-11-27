/**
 * HireFlow - Brokers Management Controller (HR Admin Only)
 * 
 * Manages partner recruitment agencies, performance audits,
 * agency onboarding, and account status toggles.
 */

document.addEventListener('DOMContentLoaded', () => {
    const currentUser = App.init();
    if (!currentUser) return;

    // Strict HR Admin authorization check
    if (currentUser.role !== 'hr') {
        window.location.href = 'broker-dashboard.html';
        return;
    }

    Navigation.setActive('brokers');

    // Filter State
    let searchQuery = '';
    let selectedStatus = '';

    setupFilters();
    setupBrokerForm();
    renderBrokers();

    /**
     * Setup search and status filters
     */
    function setupFilters() {
        const searchInput = document.getElementById('brokerSearch');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce(() => {
                searchQuery = searchInput.value.trim();
                renderBrokers();
            }, 300));
        }

        const topSearch = document.getElementById('topSearchInput');
        if (topSearch) {
            topSearch.addEventListener('input', Utils.debounce(() => {
                searchQuery = topSearch.value.trim();
                if (searchInput) searchInput.value = searchQuery;
                renderBrokers();
            }, 300));
        }

        const statusSelect = document.getElementById('filterBrokerStatus');
        if (statusSelect) {
            statusSelect.addEventListener('change', () => {
                selectedStatus = statusSelect.value;
                renderBrokers();
            });
        }

        const resetBtn = document.getElementById('resetBrokerFiltersBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                searchQuery = '';
                selectedStatus = '';
                if (searchInput) searchInput.value = '';
                if (topSearch) topSearch.value = '';
                if (statusSelect) statusSelect.value = '';
                renderBrokers();
                App.showToast('Broker filters reset', 'info');
            });
        }
    }

    /**
     * Renders broker agencies table
     */
    function renderBrokers() {
        const tbody = document.getElementById('brokersTableBody');
        if (!tbody) return;

        let brokers = DataService.getBrokers({
            status: selectedStatus || undefined,
            search: searchQuery || undefined
        });

        if (brokers.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="empty-state">
                        <i class="fas fa-handshake-slash"></i>
                        <p>No broker agencies found matching criteria.</p>
                    </td>
                </tr>
            `;
            return;
        }

        // Precalculate counts
        const allCandidates = getData('candidates');
        const allApps = getData('applications');

        const candidateCounts = {};
        allCandidates.forEach(c => {
            candidateCounts[c.brokerId] = (candidateCounts[c.brokerId] || 0) + 1;
        });

        const placementCounts = {};
        allApps.forEach(a => {
            if (a.status === 'hired') {
                placementCounts[a.brokerId] = (placementCounts[a.brokerId] || 0) + 1;
            }
        });

        tbody.innerHTML = brokers.map(b => {
            const candCount = candidateCounts[b.id] || 0;
            const placementCount = placementCounts[b.id] || 0;
            const isActive = b.status === 'active';

            return `
                <tr>
                    <td><strong style="color: var(--primary); font-size: 0.8125rem;">${Utils.escapeHtml(b.id)}</strong></td>
                    <td>
                        <div class="candidate-info">
                            <div class="user-avatar" style="width: 34px; height: 34px; font-size: 0.75rem; background: #dbeafe; color: #1e40af;">
                                ${Utils.getInitials(b.name)}
                            </div>
                            <div class="candidate-details">
                                <span class="candidate-name" style="font-weight: 600;">${Utils.escapeHtml(b.company)}</span>
                                <span style="font-size: 0.75rem; color: var(--text-muted);">${Utils.escapeHtml(b.name)}</span>
                            </div>
                        </div>
                    </td>
                    <td>
                        <div style="font-size: 0.8125rem;"><i class="fas fa-envelope" style="width: 14px; color: var(--text-muted);"></i> ${Utils.escapeHtml(b.email)}</div>
                        <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 2px;"><i class="fas fa-phone" style="width: 14px; color: var(--text-muted);"></i> ${Utils.escapeHtml(b.phone)}</div>
                    </td>
                    <td>
                        <span class="badge ${isActive ? 'badge-active' : 'badge-inactive'}">
                            <i class="fas ${isActive ? 'fa-check' : 'fa-ban'}" style="margin-right: 4px;"></i>
                            ${isActive ? 'Active' : 'Suspended'}
                        </span>
                    </td>
                    <td style="text-align: center; font-weight: 600;">${candCount}</td>
                    <td style="text-align: center;">
                        <span class="badge" style="background: #f0fdf4; color: #15803d; font-weight: 700;">
                            ${placementCount}
                        </span>
                    </td>
                    <td style="font-size: 0.8125rem; color: var(--text-secondary);">${Utils.formatDate(b.createdAt)}</td>
                    <td style="text-align: right;">
                        <div class="table-actions" style="justify-content: flex-end;">
                            <button class="btn btn-secondary btn-icon" title="View Performance Dossier" onclick="viewBrokerDetails('${b.id}')">
                                <i class="fas fa-chart-line"></i>
                            </button>
                            <button class="btn btn-secondary btn-icon" title="Edit Partner Agency" onclick="openEditBrokerModal('${b.id}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-secondary btn-icon" title="${isActive ? 'Suspend Broker' : 'Activate Broker'}" onclick="toggleBrokerStatus('${b.id}')">
                                <i class="fas ${isActive ? 'fa-ban' : 'fa-check'}" style="color: ${isActive ? 'var(--warning)' : 'var(--success)'};"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /**
     * View broker partner detailed dossier with candidate list & applications
     */
    window.viewBrokerDetails = function(brokerId) {
        const broker = DataService.getBrokerById(brokerId);
        if (!broker) return;

        const stats = DataService.getBrokerStats(brokerId);
        const candidates = DataService.getCandidates({ brokerId });
        const applications = DataService.getApplications({ brokerId });
        const jobsMap = {};
        DataService.getJobs().forEach(j => { jobsMap[j.id] = j; });

        const total = stats.totalApplications || 0;
        const accepted = stats.accepted || 0;
        const hired = stats.hired || 0;
        const accRate = total > 0 ? Math.round((accepted / total) * 100) : 0;
        const placeRate = total > 0 ? Math.round((hired / total) * 100) : 0;

        const content = document.getElementById('brokerDetailContent');

        const appsRowsHtml = applications.length > 0 ? applications.map(app => {
            const cand = candidates.find(c => c.id === app.candidateId) || { fullName: 'Unknown' };
            const job = jobsMap[app.jobId] || { title: 'Unknown Position' };

            return `
                <tr>
                    <td><strong style="color: var(--primary);">${Utils.escapeHtml(app.id)}</strong></td>
                    <td style="font-weight: 500;">${Utils.escapeHtml(cand.fullName)}</td>
                    <td>${Utils.escapeHtml(job.title)}</td>
                    <td>${Utils.formatDate(app.appliedDate)}</td>
                    <td>${Utils.getStatusBadge(app.status)}</td>
                </tr>
            `;
        }).join('') : `
            <tr><td colspan="5" class="empty-state" style="padding: 16px;"><p>No applications logged for this broker yet.</p></td></tr>
        `;

        content.innerHTML = `
            <!-- Agency Header -->
            <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; margin-bottom: 24px; display: flex; align-items: center; gap: 20px;">
                <div class="user-avatar" style="width: 60px; height: 60px; font-size: 1.5rem; background: var(--primary); color: white;">
                    ${Utils.getInitials(broker.name)}
                </div>
                <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <h2 style="font-size: 1.25rem; font-weight: 700; margin: 0;">${Utils.escapeHtml(broker.company)}</h2>
                        <span class="badge ${broker.status === 'active' ? 'badge-active' : 'badge-inactive'}">
                            ${broker.status === 'active' ? 'Active' : 'Suspended'}
                        </span>
                    </div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary); margin-top: 4px;">
                        <span><i class="fas fa-user-tie" style="margin-right: 4px;"></i> Representative: <strong>${Utils.escapeHtml(broker.name)}</strong></span>
                        <span style="margin: 0 8px;">•</span>
                        <span><i class="fas fa-envelope" style="margin-right: 4px;"></i> ${Utils.escapeHtml(broker.email)}</span>
                        <span style="margin: 0 8px;">•</span>
                        <span><i class="fas fa-phone" style="margin-right: 4px;"></i> ${Utils.escapeHtml(broker.phone)}</span>
                    </div>
                </div>
            </div>

            <!-- KPI Cards -->
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 24px;">
                <div style="background: #ffffff; border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 14px; text-align: center;">
                    <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600;">Candidates</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary); margin-top: 4px;">${candidates.length}</div>
                </div>
                <div style="background: #ffffff; border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 14px; text-align: center;">
                    <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600;">Applications</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--purple); margin-top: 4px;">${total}</div>
                </div>
                <div style="background: #ffffff; border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 14px; text-align: center;">
                    <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600;">Acceptance Rate</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--success); margin-top: 4px;">${accRate}%</div>
                </div>
                <div style="background: #ffffff; border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 14px; text-align: center;">
                    <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600;">Hired Placements</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: #15803d; margin-top: 4px;">${hired}</div>
                </div>
            </div>

            <!-- Applications History -->
            <div>
                <h4 style="font-size: 0.9375rem; font-weight: 600; margin-bottom: 12px;">
                    <i class="fas fa-file-alt" style="color: var(--primary); margin-right: 6px;"></i>
                    Submitted Applications (${applications.length})
                </h4>
                <div class="table-container" style="border: 1px solid var(--border); max-height: 280px; overflow-y: auto;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>App ID</th>
                                <th>Candidate</th>
                                <th>Position</th>
                                <th>Applied Date</th>
                                <th>Current Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${appsRowsHtml}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        App.openModal('brokerDetailModal');
    };

    /**
     * Toggle active/inactive broker partner status
     */
    window.toggleBrokerStatus = function(brokerId) {
        const broker = DataService.getBrokerById(brokerId);
        if (!broker) return;

        const newStatus = broker.status === 'active' ? 'inactive' : 'active';
        const actionText = newStatus === 'active' ? 'activate' : 'suspend';

        App.confirm(`Are you sure you want to ${actionText} partner agency "${broker.company}"? ${newStatus === 'inactive' ? 'This broker will no longer be able to log in or submit candidates.' : ''}`, () => {
            const updated = DataService.updateBroker(brokerId, { status: newStatus });
            if (updated) {
                App.showToast(`Broker partner ${actionText}d successfully`, 'success');
                renderBrokers();
            } else {
                App.showToast('Failed to update broker status', 'error');
            }
        });
    };

    /**
     * Open Modal to onboard a new broker partner
     */
    window.openAddBrokerModal = function() {
        const form = document.getElementById('brokerForm');
        if (form) form.reset();

        document.getElementById('brokerEditId').value = '';
        document.getElementById('brokerModalTitle').textContent = 'Onboard New Broker Partner';
        document.getElementById('brokerAccountStatus').value = 'active';

        App.openModal('brokerFormModal');
    };

    /**
     * Open Modal to edit existing broker partner
     */
    window.openEditBrokerModal = function(brokerId) {
        const broker = DataService.getBrokerById(brokerId);
        if (!broker) return;

        document.getElementById('brokerEditId').value = broker.id;
        document.getElementById('brokerModalTitle').textContent = `Edit Broker Agency (${broker.id})`;

        document.getElementById('brokerCompany').value = broker.company || '';
        document.getElementById('brokerName').value = broker.name || '';
        document.getElementById('brokerEmail').value = broker.email || '';
        document.getElementById('brokerPhone').value = broker.phone || '';
        document.getElementById('brokerAccountStatus').value = broker.status || 'active';

        App.openModal('brokerFormModal');
    };

    /**
     * Setup Add/Edit form submission
     */
    function setupBrokerForm() {
        const form = document.getElementById('brokerForm');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const editId = document.getElementById('brokerEditId').value;
            const company = document.getElementById('brokerCompany').value.trim();
            const name = document.getElementById('brokerName').value.trim();
            const email = document.getElementById('brokerEmail').value.trim();
            const phone = document.getElementById('brokerPhone').value.trim();
            const status = document.getElementById('brokerAccountStatus').value;

            if (!Utils.validateEmail(email)) {
                App.showToast('Please enter a valid email address', 'error');
                return;
            }

            if (!Utils.validatePhone(phone)) {
                App.showToast('Please enter a valid phone number', 'error');
                return;
            }

            const brokerPayload = {
                company,
                name,
                email,
                phone,
                status
            };

            if (editId) {
                const updated = DataService.updateBroker(editId, brokerPayload);
                if (updated) {
                    App.showToast(`Broker "${company}" updated successfully!`, 'success');
                    App.closeModal('brokerFormModal');
                    renderBrokers();
                } else {
                    App.showToast('Failed to update broker details', 'error');
                }
            } else {
                const created = DataService.addBroker(brokerPayload);
                if (created) {
                    App.showToast(`Partner "${company}" onboarded with ID ${created.id}!`, 'success');
                    App.closeModal('brokerFormModal');
                    renderBrokers();
                } else {
                    App.showToast('Failed to onboard broker', 'error');
                }
            }
        });
    }
});

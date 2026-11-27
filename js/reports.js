/**
 * HireFlow - Reports & Analytics Controller (HR Admin Only)
 * 
 * Manages recruitment intelligence, funnel progression modeling,
 * broker agency rankings, and CSV export capabilities.
 */

document.addEventListener('DOMContentLoaded', () => {
    const currentUser = App.init();
    if (!currentUser) return;

    if (currentUser.role !== 'hr') {
        window.location.href = 'broker-dashboard.html';
        return;
    }

    Navigation.setActive('reports');

    // Chart instances dictionary for cleanup
    const charts = {};

    // Filter values
    let selectedBrokerId = '';
    let dateFrom = '2024-01-01';
    let dateTo = '2024-12-31';

    populateBrokerFilter();
    setupFilters();

    loadAnalytics();

    /**
     * Populate the broker filter dropdown with all registered agencies
     */
    function populateBrokerFilter() {
        const select = document.getElementById('reportBrokerFilter');
        if (!select) return;

        const brokers = DataService.getBrokers();
        brokers.forEach(b => {
            const opt = document.createElement('option');
            opt.value = b.id;
            opt.textContent = `${b.company} (${b.name})`;
            select.appendChild(opt);
        });
    }

    /**
     * Wire filter controls
     */
    function setupFilters() {
        const brokerSelect = document.getElementById('reportBrokerFilter');
        const fromInput = document.getElementById('reportDateFrom');
        const toInput = document.getElementById('reportDateTo');
        const applyBtn = document.getElementById('applyReportFiltersBtn');
        const resetBtn = document.getElementById('resetReportFiltersBtn');

        if (applyBtn) {
            applyBtn.addEventListener('click', () => {
                selectedBrokerId = brokerSelect.value;
                dateFrom = fromInput.value;
                dateTo = toInput.value;
                loadAnalytics();
                App.showToast('Analytics refreshed with active filters', 'success');
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                selectedBrokerId = '';
                dateFrom = '2024-01-01';
                dateTo = '2024-12-31';

                if (brokerSelect) brokerSelect.value = '';
                if (fromInput) fromInput.value = '2024-01-01';
                if (toInput) toInput.value = '2024-12-31';

                loadAnalytics();
                App.showToast('Analytics filters reset', 'info');
            });
        }
    }

    /**
     * Main data orchestrator
     */
    function loadAnalytics() {
        const filterOpts = {
            brokerId: selectedBrokerId || undefined,
            dateFrom: dateFrom || undefined,
            dateTo: dateTo || undefined
        };

        const reportData = DataService.getReportData(filterOpts);

        // Update KPI Cards
        document.getElementById('kpiTotalApplications').textContent = reportData.totalApplications || 0;
        document.getElementById('kpiAcceptanceRate').textContent = `${reportData.acceptanceRate || 0}%`;
        document.getElementById('kpiRejectionRate').textContent = `${reportData.rejectionRate || 0}%`;
        document.getElementById('kpiHiringRate').textContent = `${reportData.hiringRate || 0}%`;

        // Render Charts
        renderFunnelChart(reportData.funnel);
        renderBrokerRankingChart();
        renderMonthlyTrendChart();
        renderPopularJobsChart();

        // Render Broker Leaderboard Table
        renderLeaderboard();
    }

    /**
     * 1. Recruitment Pipeline Funnel (Bar Chart)
     */
    function renderFunnelChart(funnel) {
        const ctx = document.getElementById('chartRecruitmentFunnel');
        if (!ctx || typeof Chart === 'undefined') return;

        if (charts.funnel) charts.funnel.destroy();

        const labels = [
            '1. Submitted',
            '2. Under Review',
            '3. Shortlisted',
            '4. Interview',
            '5. Accepted',
            '6. Hired'
        ];

        const data = [
            funnel.submitted,
            funnel.underReview,
            funnel.shortlisted,
            funnel.interview,
            funnel.accepted,
            funnel.hired
        ];

        const colors = [
            '#3b82f6',
            '#f59e0b',
            '#8b5cf6',
            '#06b6d4',
            '#22c55e',
            '#15803d'
        ];

        charts.funnel = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Candidates Reaching Stage',
                    data,
                    backgroundColor: colors,
                    borderRadius: 6,
                    maxBarThickness: 32
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { stepSize: 5 },
                        grid: { color: '#f1f5f9' }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { font: { size: 10 } }
                    }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${ctx.parsed.y} candidates reached this stage`
                        }
                    }
                }
            }
        });
    }

    /**
     * 2. Broker Performance Ranking (Horizontal Bar Chart)
     */
    function renderBrokerRankingChart() {
        const ctx = document.getElementById('chartBrokerRanking');
        if (!ctx || typeof Chart === 'undefined') return;

        if (charts.ranking) charts.ranking.destroy();

        const brokers = DataService.getBrokerPerformance();
        // Sort descending by hired
        brokers.sort((a, b) => b.hired - a.hired);
        const topBrokers = brokers.slice(0, 6);

        const labels = topBrokers.map(b => b.company.length > 18 ? b.company.substring(0, 16) + '...' : b.company);
        const hiredData = topBrokers.map(b => b.hired);
        const totalData = topBrokers.map(b => b.total);

        charts.ranking = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Successful Hires',
                        data: hiredData,
                        backgroundColor: '#22c55e',
                        borderRadius: 4
                    },
                    {
                        label: 'Total Submissions',
                        data: totalData,
                        backgroundColor: '#94a3b8',
                        borderRadius: 4
                    }
                ]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: { stepSize: 2 },
                        grid: { color: '#f1f5f9' }
                    },
                    y: {
                        grid: { display: false },
                        ticks: { font: { size: 10 } }
                    }
                },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: { boxWidth: 10, padding: 8, font: { size: 10 } }
                    }
                }
            }
        });
    }

    /**
     * 3. Monthly Applications Trend (Line Chart)
     */
    function renderMonthlyTrendChart() {
        const ctx = document.getElementById('chartMonthlyTrend');
        if (!ctx || typeof Chart === 'undefined') return;

        if (charts.trend) charts.trend.destroy();

        const timeData = DataService.getApplicationsOverTime();
        const labels = timeData.map(d => {
            const [y, m] = d.month.split('-');
            const date = new Date(y, parseInt(m, 10) - 1, 1);
            return date.toLocaleDateString('en-US', { month: 'short' });
        });
        const counts = timeData.map(d => d.count);

        charts.trend = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Applications',
                    data: counts,
                    borderColor: '#8b5cf6',
                    backgroundColor: 'rgba(139, 92, 246, 0.1)',
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.35,
                    pointBackgroundColor: '#8b5cf6',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { stepSize: 2 },
                        grid: { color: '#f1f5f9' }
                    },
                    x: {
                        grid: { display: false }
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }

    /**
     * 4. Most Popular Jobs (Vertical Bar Chart)
     */
    function renderPopularJobsChart() {
        const ctx = document.getElementById('chartPopularJobs');
        if (!ctx || typeof Chart === 'undefined') return;

        if (charts.popular) charts.popular.destroy();

        const jobCounts = DataService.getApplicationsByJob();
        const sortedJobs = Object.entries(jobCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        const labels = sortedJobs.map(j => j[0].length > 16 ? j[0].substring(0, 14) + '...' : j[0]);
        const data = sortedJobs.map(j => j[1]);

        charts.popular = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Applications',
                    data,
                    backgroundColor: '#ef4444',
                    borderRadius: 6,
                    maxBarThickness: 28
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { stepSize: 2 },
                        grid: { color: '#f1f5f9' }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { font: { size: 10 } }
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }

    /**
     * Leaderboard Table
     */
    function renderLeaderboard() {
        const tbody = document.getElementById('brokerLeaderboardBody');
        if (!tbody) return;

        const brokers = DataService.getBrokerPerformance();
        // Sort by placements then by acceptance rate
        brokers.sort((a, b) => b.hired - a.hired || b.accepted - a.accepted);

        tbody.innerHTML = brokers.map((b, index) => {
            const accRate = b.total > 0 ? Math.round((b.accepted / b.total) * 100) : 0;
            const placeRate = b.total > 0 ? Math.round((b.hired / b.total) * 100) : 0;

            let rankBadge = `<span style="font-weight: 700; color: var(--text-muted); font-size: 0.875rem;">#${index + 1}</span>`;
            if (index === 0) {
                rankBadge = `<span style="font-size: 1.125rem;">🥇</span>`;
            } else if (index === 1) {
                rankBadge = `<span style="font-size: 1.125rem;">🥈</span>`;
            } else if (index === 2) {
                rankBadge = `<span style="font-size: 1.125rem;">🥉</span>`;
            }

            return `
                <tr>
                    <td style="text-align: center; width: 60px;">${rankBadge}</td>
                    <td>
                        <div style="font-weight: 600; color: var(--text);">${Utils.escapeHtml(b.company)}</div>
                    </td>
                    <td>
                        <span style="font-size: 0.8125rem; color: var(--text-secondary);">${Utils.escapeHtml(b.name)}</span>
                    </td>
                    <td style="text-align: center; font-weight: 600;">${b.total}</td>
                    <td style="text-align: center; color: var(--success); font-weight: 600;">${b.accepted}</td>
                    <td style="text-align: center;">
                        <span class="badge" style="background: #f0fdf4; color: #15803d; font-weight: 700;">
                            ${b.hired}
                        </span>
                    </td>
                    <td style="text-align: center; font-weight: 600;">${accRate}%</td>
                    <td style="text-align: center;">
                        <div style="display: flex; align-items: center; justify-content: center; gap: 8px;">
                            <div style="width: 50px; height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden;">
                                <div style="height: 100%; width: ${placeRate}%; background: var(--primary);"></div>
                            </div>
                            <span style="font-weight: 600; font-size: 0.8125rem;">${placeRate}%</span>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /**
     * CSV Export of current analytical reports
     */
    window.exportReportData = function() {
        const brokers = DataService.getBrokerPerformance();
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Rank,Agency Name,Representative,Submissions,Accepted,Hired,Acceptance Rate %,Placement Rate %\n";

        brokers.forEach((b, idx) => {
            const accRate = b.total > 0 ? Math.round((b.accepted / b.total) * 100) : 0;
            const placeRate = b.total > 0 ? Math.round((b.hired / b.total) * 100) : 0;
            csvContent += `${idx + 1},"${b.company}","${b.name}",${b.total},${b.accepted},${b.hired},${accRate}%,${placeRate}%\n`;
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `HireFlow_Recruitment_Report_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        App.showToast('Recruitment performance CSV exported successfully!', 'success');
    };
});

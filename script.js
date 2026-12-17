/* =========================================================
   DASHBOARD MONEV UMKM KOTA DEPOK (2023-2026)
   ========================================================= */

:root {
  --bg-page: #edf3fa;
  --bg-card: #ffffff;
  --bg-soft: #f5f9fe;
  --navy-dark: #0a2342;
  --navy-mid: #143d6b;
  --blue-primary: #1d63b8;
  --blue-accent: #3e8ce0;
  --blue-light: #9cc5f4;
  --text-main: #0f253e;
  --text-muted: #526b88;
  --border-color: #d7e4f2;
  --shadow-sm: 0 2px 8px rgba(10, 35, 66, 0.05);
  --shadow-md: 0 6px 18px rgba(10, 35, 66, 0.08);
  --radius-md: 12px;
  --radius-sm: 8px;
}

*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
  background-color: var(--bg-page);
  color: var(--text-main);
  line-height: 1.45;
  min-height: 100vh;
  overflow-x: hidden;
}

/* Kunci ukuran gambar & ikon agar tidak pernah melebar raksasa */
img,
svg {
  max-width: 100%;
  height: auto;
}

.header-logo,
.top-header img,
header img {
  width: 48px !important;
  height: 48px !important;
  max-width: 48px !important;
  max-height: 48px !important;
  object-fit: contain !important;
  background: #ffffff;
  border-radius: 10px;
  padding: 4px;
  flex-shrink: 0;
}

.btn-refresh svg,
.btn-reset svg,
.kpi-icon svg,
.card-icon svg,
.title-icon svg,
.filter-header svg,
.filter-group svg {
  width: 18px !important;
  height: 18px !important;
  max-width: 18px !important;
  max-height: 18px !important;
  flex-shrink: 0;
}

/* Header */
.top-header,
header {
  background: linear-gradient(135deg, var(--navy-dark) 0%, var(--navy-mid) 60%, var(--blue-primary) 100%);
  color: #ffffff;
  padding: 14px 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  box-shadow: var(--shadow-md);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.header-titles h1 {
  font-size: clamp(1.05rem, 1.9vw, 1.4rem);
  font-weight: 700;
  line-height: 1.25;
}

.header-titles p {
  font-size: clamp(0.78rem, 1.1vw, 0.88rem);
  color: #dcebfa;
  margin-top: 2px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;
}

.update-info {
  text-align: right;
  font-size: 0.78rem;
  color: #dcebfa;
}

.update-info strong {
  display: block;
  color: #ffffff;
  font-size: 0.84rem;
}

.btn-refresh {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  background: #ffffff;
  color: var(--navy-dark);
  border: none;
  border-radius: var(--radius-sm);
  padding: 8px 14px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-refresh:hover:not(:disabled) {
  background: #eef6ff;
}

/* Status Banner */
.status-banner {
  max-width: 1480px;
  margin: 12px auto 0;
  padding: 10px 16px;
  border-radius: var(--radius-sm);
  font-size: 0.84rem;
  font-weight: 500;
  background: #e6f2ff;
  color: var(--navy-dark);
  border: 1px solid #b8d8fb;
}

.status-banner.warning {
  background: #fff8e6;
  color: #664800;
  border-color: #f3d285;
}

.status-banner.error {
  background: #fdecec;
  color: #7f1d1d;
  border-color: #f5b5b5;
}

.hidden {
  display: none !important;
}

/* Main Layout */
.dashboard-main,
main {
  max-width: 1480px;
  margin: 0 auto;
  padding: 14px 20px 28px;
  display: grid;
  grid-template-columns: 255px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

/* Filter Sidebar */
.filter-sidebar {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 16px;
  box-shadow: var(--shadow-sm);
}

.filter-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-color);
}

.filter-header h2 {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--navy-dark);
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-reset {
  background: var(--bg-soft);
  color: var(--blue-primary);
  border: 1px solid #c5dcf7;
  border-radius: 6px;
  padding: 5px 10px;
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
}

.filter-group {
  margin-bottom: 12px;
}

.filter-group label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--navy-dark);
  margin-bottom: 5px;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--blue-accent);
  display: inline-block;
  flex-shrink: 0;
}

.filter-select {
  width: 100%;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid #c7d9ee;
  background-color: #ffffff;
  color: var(--text-main);
  font-size: 0.82rem;
}

/* Content Column */
.content-area {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

/* KPI Row */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.kpi-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 14px 16px;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 104px;
  min-width: 0;
}

.kpi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.kpi-title {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-muted);
}

.kpi-icon {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: #eaf3fe;
  color: var(--blue-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.kpi-value {
  font-size: clamp(1.05rem, 1.5vw, 1.38rem);
  font-weight: 700;
  color: var(--navy-dark);
  line-height: 1.2;
}

.kpi-sub {
  font-size: 0.73rem;
  color: var(--text-muted);
  margin-top: 4px;
}

/* Chart Grids */
.charts-top-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: 14px;
}

.charts-mid-grid,
.charts-bottom-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  align-items: stretch;
}

.chart-card,
.insights-card,
.card.insights-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 14px 16px;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 10px;
}

.card-icon,
.title-icon {
  color: var(--blue-primary);
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.chart-card h3,
.insights-card h2,
.insights-card h3 {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--navy-dark);
  line-height: 1.25;
}

.chart-box {
  position: relative;
  width: 100%;
  flex: 1;
  min-height: 225px;
}

.chart-box-tall {
  min-height: 295px;
}

.donut-wrapper {
  position: relative;
  width: 100%;
  flex: 1;
  min-height: 215px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.donut-center-label {
  position: absolute;
  left: 38%;
  top: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  pointer-events: none;
  line-height: 1.15;
}

.donut-center-label strong {
  display: block;
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--navy-dark);
}

.donut-center-label span {
  display: block;
  font-size: 0.68rem;
  color: var(--text-muted);
}

/* Ringkasan Insights: rapi, lebar penuh kolomnya, tidak patah-patah per kata */
.insights-list,
.insights-card ul,
#insightsList {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 4px;
  padding-left: 0;
  width: 100%;
  max-width: 100%;
  writing-mode: horizontal-tb;
  transform: none;
}

.insights-list li,
.insights-card li,
#insightsList li {
  position: relative;
  padding: 9px 12px 9px 28px;
  background: var(--bg-soft);
  border-radius: 8px;
  font-size: 0.8rem;
  line-height: 1.5;
  color: var(--text-main);
  width: 100%;
  max-width: 100%;
  white-space: normal;
  word-break: normal;
  overflow-wrap: break-word;
  writing-mode: horizontal-tb;
  transform: none;
}

.insights-list li::before,
.insights-card li::before,
#insightsList li::before {
  content: "✓";
  position: absolute;
  left: 10px;
  top: 9px;
  font-weight: 700;
  color: var(--blue-primary);
}

/* Responsive */
@media (max-width: 1200px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .charts-top-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .charts-mid-grid,
  .charts-bottom-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .dashboard-main,
  main {
    grid-template-columns: minmax(0, 1fr);
  }
  .top-header,
  header {
    flex-direction: column;
    align-items: flex-start;
  }
  .header-right {
    width: 100%;
    justify-content: space-between;
  }
  .update-info {
    text-align: left;
  }
}

@media (max-width: 640px) {
  .kpi-grid,
  .charts-mid-grid,
  .charts-bottom-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .dashboard-main,
  main {
    padding: 12px 12px 24px;
  }
  .donut-center-label {
    left: 36%;
  }
}

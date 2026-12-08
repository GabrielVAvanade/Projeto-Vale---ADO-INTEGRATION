import * as fs from 'fs';
import * as path from 'path';

export class ADOReportPage {
  private reportDir: string;

  constructor(reportDir: string = 'ado-reports') {
    this.reportDir = reportDir;
    this.ensureReportDirectory();
  }

  private ensureReportDirectory(): void {
    if (!fs.existsSync(this.reportDir)) {
      fs.mkdirSync(this.reportDir, { recursive: true });
    }
  }

  generateJsonReport(results: any[], summary: any, timestamp: string): string {
    const report = {
      timestamp,
      summary,
      results,
      generated: new Date().toISOString(),
    };

    const filename = path.join(this.reportDir, `ado-validation-${timestamp}.json`);
    fs.writeFileSync(filename, JSON.stringify(report, null, 2));
    console.log(`✅ JSON Report generated: ${filename}`);
    return filename;
  }

  generateCsvReport(results: any[], timestamp: string): string {
    if (results.length === 0) {
      console.log('⚠️ No results to export to CSV');
      return '';
    }

    const headers = Object.keys(results[0]);
    const csvContent = [
      headers.join(','),
      ...results.map((row) =>
        headers
          .map((header) => {
            const value = row[header];
            if (value === null || value === undefined) {
              return '';
            }
            if (typeof value === 'string' && value.includes(',')) {
              return `"${value}"`;
            }
            return value;
          })
          .join(',')
      ),
    ].join('\n');

    const filename = path.join(this.reportDir, `ado-validation-${timestamp}.csv`);
    fs.writeFileSync(filename, csvContent, 'utf-8');
    console.log(`✅ CSV Report generated: ${filename}`);
    return filename;
  }

  generateHtmlReport(results: any[], summary: any, timestamp: string): string {
    const passedWithAttachment = results.filter((r) => r.hasAttachment);
    const passedWithoutAttachment = results.filter((r) => !r.hasAttachment);
    const complianceRate = parseFloat(summary.complianceRate);

    // Build modal table rows
    const modalTableRows = (filterType: string) => {
      let filtered = results;
      if (filterType === 'with') {
        filtered = passedWithAttachment;
      } else if (filterType === 'without') {
        filtered = passedWithoutAttachment;
      }

      return filtered
        .map((result) => `
          <tr>
            <td class="tc-cell">${result.testCaseId}</td>
            <td>${result.testCaseName}</td>
            <td>${result.suiteName}</td>
            <td>${result.executedBy}</td>
            <td>${new Date(result.executedDate).toLocaleDateString('en-US')}</td>
            <td>${result.attachmentCount}</td>
            <td><span class="badge ${result.hasAttachment ? 'badge-success' : 'badge-warning'}">${result.hasAttachment ? '✅ With' : '❌ Without'}</span></td>
          </tr>
        `)
        .join('');
    };

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ADO Test Validation Report</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>
:root{
  --vale:#007A53;--vale-l:#00A86B;--vale-dim:rgba(0,122,83,.10);--vale-bd:rgba(0,122,83,.25);
  --acc:#A100FF;--acc-dim:rgba(161,0,255,.08);--acc-bd:rgba(161,0,255,.25);
  --passed:#00A86B;--passed-bg:rgba(0,168,107,.09);
  --failed:#E03131;--failed-bg:rgba(224,49,49,.09);
  --bg:#F4F6F5;--surface:#FFF;--border:rgba(0,0,0,.08);--border2:rgba(0,0,0,.05);
  --text:#111827;--text2:#4B5563;--text3:#9CA3AF;
  --shadow:0 2px 12px rgba(0,0,0,.07);
}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Inter',system-ui,sans-serif;font-size:13px;line-height:1.5;background:var(--bg);color:var(--text);min-height:100vh}

.stickytop{position:sticky;top:0;z-index:300;background:var(--surface)}
.hdr{background:var(--surface);border-bottom:1px solid var(--border)}
.hdr-stripe{height:4px;background:linear-gradient(90deg,var(--vale) 50%,var(--acc) 50%)}
.hdr-inner{display:flex;align-items:center;justify-content:space-between;padding:0 28px;height:52px}
.hdr-brand{display:flex;align-items:center;gap:12px}
.hdr-logo{display:flex;align-items:center}
.hdr-vale{font-size:16px;font-weight:900;color:var(--vale);letter-spacing:-.04em}
.hdr-hsep{width:1.5px;height:18px;background:linear-gradient(to bottom,var(--vale),var(--acc));margin:0 8px;border-radius:2px}
.hdr-acc{font-size:16px;font-weight:900;color:var(--acc);letter-spacing:-.04em}
.hdr-title{font-size:13px;font-weight:500;color:var(--text2);border-left:1px solid var(--border);padding-left:12px}
.hdr-ts{font-size:11px;color:var(--text3)}

.wrap{max-width:1480px;margin:0 auto;padding:24px 28px 80px}
.summary-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;margin-bottom:30px}
.card{padding:20px 24px;border-radius:10px;border:1px solid var(--border);background:var(--surface);box-shadow:var(--shadow);cursor:pointer;transition:all .2s}
.card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,.12);border-color:var(--vale-bd)}
.card-title{font-size:11px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.06em;margin-bottom:12px}
.card-value{font-size:28px;font-weight:900;color:var(--vale);letter-spacing:-.03em;line-height:1;margin-bottom:4px}
.card-subtitle{font-size:12px;color:var(--text2);font-weight:500}

.section-title{font-size:14px;font-weight:800;color:var(--text);margin-top:28px;margin-bottom:16px;padding-bottom:10px;border-bottom:2px solid var(--vale)}

.consolidated{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:20px 24px;margin-bottom:28px;box-shadow:var(--shadow)}
.stat-row{display:grid;grid-template-columns:150px 1fr;gap:12px;padding:13px 0;border-top:1px solid var(--border2);align-items:center}
.stat-row:first-child{border-top:none;padding-top:0}
.stat-label{font-size:11px;font-weight:700;color:var(--text2);text-transform:uppercase;letter-spacing:.04em}
.stat-value{font-size:13px;font-weight:600;color:var(--text)}

.alert{padding:14px 18px;border-radius:10px;margin-bottom:20px;border-left:4px solid;font-size:12px}
.alert-success{background:rgba(0,168,107,.09);border-left-color:var(--passed);color:var(--text)}
.alert-warning{background:rgba(224,49,49,.09);border-left-color:var(--failed);color:var(--text)}
.alert strong{font-weight:700;color:var(--text)}

/* Modal */
#modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.5);backdrop-filter:blur(4px);z-index:2000;display:none;align-items:center;justify-content:center;padding:20px}
#modal-bg.open{display:flex}
#modal{background:var(--surface);border-radius:14px;width:100%;max-width:1200px;max-height:85vh;overflow-y:auto;box-shadow:0 20px 60px rgba(0,0,0,.3)}
.modal-stripe{height:4px;background:linear-gradient(90deg,var(--vale) 50%,var(--acc) 50%)}
.modal-hdr{padding:18px 24px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:12px}
.modal-title{font-size:16px;font-weight:800;color:var(--text);letter-spacing:-.02em}
.modal-close{width:28px;height:28px;border:none;background:transparent;color:var(--text3);font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-family:inherit;transition:all .15s}
.modal-close:hover{color:var(--text);background:var(--border)}
.modal-body{padding:20px 24px}

.table-wrap{overflow-x:auto;border-radius:10px;border:1px solid var(--border)}
.test-table{width:100%;border-collapse:collapse;font-size:12px}
.test-table th{font-size:10px;font-weight:700;color:var(--text3);letter-spacing:.06em;padding:10px 12px;text-align:left;border-bottom:2px solid var(--border);background:rgba(0,0,0,.02);white-space:nowrap;text-transform:uppercase}
.test-table td{padding:10px 12px;border-bottom:1px solid var(--border2);vertical-align:middle}
.test-table tbody tr:hover td{background:rgba(0,122,83,.03)}
.test-table tbody tr:last-child td{border-bottom:none}

.tc-cell{font-weight:700;color:var(--vale);font-family:monospace;font-size:11px}
.badge{display:inline-block;font-size:11px;font-weight:600;padding:3px 10px;border-radius:20px;white-space:nowrap}
.badge-success{background:rgba(0,168,107,.15);color:var(--passed)}
.badge-warning{background:rgba(224,49,49,.15);color:var(--failed)}

.footer{margin-top:40px;padding-top:20px;border-top:1px solid var(--border);text-align:center;font-size:11px;color:var(--text3)}
</style>
</head>
<body>
  <div class="stickytop">
    <div class="hdr-stripe"></div>
    <div class="hdr">
      <div class="hdr-inner">
        <div class="hdr-brand">
          <div class="hdr-logo">
            <div class="hdr-vale">VALE</div>
            <div class="hdr-hsep"></div>
            <div class="hdr-acc">ADO</div>
          </div>
          <div class="hdr-title">Test Validation Report</div>
        </div>
        <div class="hdr-ts">${new Date().toLocaleString('en-US')}</div>
      </div>
    </div>
  </div>

  <div class="wrap">
    <!-- Summary Cards - Clickable -->
    <div class="summary-cards">
      <div class="card" onclick="openModal('all')">
        <div class="card-title">Total Passed Tests</div>
        <div class="card-value">${results.length.toLocaleString()}</div>
        <div class="card-subtitle">Click to view all</div>
      </div>
      <div class="card" onclick="openModal('with')">
        <div class="card-title">With Attachments</div>
        <div class="card-value" style="color:var(--passed)">${passedWithAttachment.length.toLocaleString()}</div>
        <div class="card-subtitle">${((passedWithAttachment.length / results.length) * 100).toFixed(2)}% ✅</div>
      </div>
      <div class="card" onclick="openModal('without')">
        <div class="card-title">Without Attachments</div>
        <div class="card-value" style="color:var(--failed)">${passedWithoutAttachment.length.toLocaleString()}</div>
        <div class="card-subtitle">${((passedWithoutAttachment.length / results.length) * 100).toFixed(2)}% ❌</div>
      </div>
      <div class="card">
        <div class="card-title">Compliance Rate</div>
        <div class="card-value" style="color:${complianceRate >= 95 ? 'var(--passed)' : complianceRate >= 80 ? '#E8A05C' : 'var(--failed)'}">${complianceRate.toFixed(2)}%</div>
        <div class="card-subtitle">${complianceRate >= 95 ? '✅ Excellent' : complianceRate >= 80 ? '⚠️ Good' : '❌ Needs Attention'}</div>
      </div>
    </div>

    <!-- Consolidated Stats by Organization -->
    <div class="consolidated">
      <h3 style="font-size:14px;font-weight:800;margin-bottom:16px">Test Summary by Assigned Organization</h3>
      ${Object.entries(summary.organizationSummary || {})
        .map(([org, orgData]: any) => `
          <div class="stat-row">
            <div class="stat-label">${org}</div>
            <div class="stat-value">
              <strong>${orgData.total}</strong> total · <span style="color:var(--passed)">${orgData.with}</span> with · <span style="color:var(--failed)">${orgData.without}</span> without
            </div>
          </div>
        `)
        .join('')}
    </div>

    <!-- Alert -->
    ${
      passedWithoutAttachment.length > 0
        ? `<div class="alert alert-warning"><strong>⚠️ Attention:</strong> ${passedWithoutAttachment.length} test(s) with "Passed" status do not have attachments (evidence).</div>`
        : `<div class="alert alert-success"><strong>✅ Success:</strong> All passed tests have attachments.</div>`
    }
  </div>

  <!-- Modal -->
  <div id="modal-bg">
    <div id="modal">
      <div class="modal-stripe"></div>
      <div class="modal-hdr">
        <div class="modal-title" id="modalTitle">Test Cases</div>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <div class="table-wrap">
          <table class="test-table">
            <thead>
              <tr>
                <th>Test Case ID</th>
                <th>Test Name</th>
                <th>Suite</th>
                <th>Executed By</th>
                <th>Execution Date</th>
                <th>Attachments</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody id="modalTableBody">
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>

  <script>
    const testData = {
      all: ${JSON.stringify(results)},
      with: ${JSON.stringify(passedWithAttachment)},
      without: ${JSON.stringify(passedWithoutAttachment)}
    };

    function openModal(filterType) {
      const modal = document.getElementById('modal-bg');
      const title = document.getElementById('modalTitle');
      const tbody = document.getElementById('modalTableBody');

      const counts = {
        all: '${results.length} Tests',
        with: '${passedWithAttachment.length} Tests WITH Attachments ✅',
        without: '${passedWithoutAttachment.length} Tests WITHOUT Attachments ❌'
      };

      title.textContent = counts[filterType];

      const data = testData[filterType];
      tbody.innerHTML = data.map(test => \`
        <tr>
          <td class="tc-cell">\${test.testCaseId}</td>
          <td>\${test.testCaseName}</td>
          <td>\${test.suiteName}</td>
          <td>\${test.executedBy}</td>
          <td>\${new Date(test.executedDate).toLocaleDateString('en-US')}</td>
          <td>\${test.attachmentCount}</td>
          <td><span class="badge \${test.hasAttachment ? 'badge-success' : 'badge-warning'}">\${test.hasAttachment ? '✅ With' : '❌ Without'}</span></td>
        </tr>
      \`).join('');

      modal.classList.add('open');
    }

    function closeModal() {
      document.getElementById('modal-bg').classList.remove('open');
    }

    window.onclick = function(event) {
      const modal = document.getElementById('modal-bg');
      if (event.target === modal) {
        closeModal();
      }
    }
  </script>
</body>
</html>`;

    const filename = path.join(this.reportDir, `ado-validation-${timestamp}.html`);
    fs.writeFileSync(filename, html, 'utf-8');
    console.log(`✅ HTML Report generated: ${filename}`);
    return filename;
  }

  calculateSummary(results: any[]): any {
    const withAttachment = results.filter((r) => r.hasAttachment);
    const withoutAttachment = results.filter((r) => !r.hasAttachment);

    return {
      total: results.length,
      withAttachment: withAttachment.length,
      withoutAttachment: withoutAttachment.length,
      complianceRate: (
        (withAttachment.length / results.length) *
        100
      ).toFixed(2),
      organizationSummary: this.summarizeByOrganization(results),
    };
  }

  private summarizeByOrganization(results: any[]): any {
    const byOrg: any = {};

    results.forEach((result) => {
      const org = result.assignedOrganization || 'Unassigned';
      if (!byOrg[org]) {
        byOrg[org] = {
          total: 0,
          with: 0,
          without: 0,
        };
      }
      byOrg[org].total++;
      if (result.hasAttachment) {
        byOrg[org].with++;
      } else {
        byOrg[org].without++;
      }
    });

    return byOrg;
  }
}

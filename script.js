const ALL = "Todos";
const currency = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "MZN", maximumFractionDigits: 2 });
const integerFmt = new Intl.NumberFormat("pt-PT");

const filters = {
  searchInput: document.getElementById("searchInput"),
  distritoFilter: document.getElementById("distritoFilter"),
  localizacaoFilter: document.getElementById("localizacaoFilter"),
  categoriaFilter: document.getElementById("categoriaFilter"),
  estadoFilter: document.getElementById("estadoFilter"),
  tamanhoFilter: document.getElementById("tamanhoFilter"),
  tipoFilter: document.getElementById("tipoFilter"),
  quemFilter: document.getElementById("quemFilter"),
};

const tableBody = document.getElementById("tableBody");
const resultsInfo = document.getElementById("resultsInfo");
const kpiGrid = document.getElementById("kpiGrid");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");

let districtChart, statusChart, categoryChart, sizeChart;

function uniqueSorted(arr) {
  return [...new Set(arr.map(v => (v || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function fillSelect(select, values) {
  select.innerHTML = "";
  [ALL, ...values].forEach(value => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  });
}

function setupFilters() {
  fillSelect(filters.distritoFilter, uniqueSorted(window.dashboardData.map(r => r.distrito)));
  fillSelect(filters.localizacaoFilter, uniqueSorted(window.dashboardData.map(r => r.localizacao)));
  fillSelect(filters.categoriaFilter, uniqueSorted(window.dashboardData.map(r => r.categoria)));
  fillSelect(filters.estadoFilter, uniqueSorted(window.dashboardData.map(r => r.estado)));
  fillSelect(filters.tamanhoFilter, uniqueSorted(window.dashboardData.map(r => r.tamanho)));
  fillSelect(filters.tipoFilter, uniqueSorted(window.dashboardData.map(r => r.tipoCamiseta)));
  fillSelect(filters.quemFilter, uniqueSorted(window.dashboardData.map(r => r.quemRecebeu)));

  Object.values(filters).forEach(el => el.addEventListener("input", renderDashboard));
  resetFiltersBtn.addEventListener("click", resetFilters);
  exportCsvBtn.addEventListener("click", exportFilteredCsv);
}

function resetFilters() {
  filters.searchInput.value = "";
  Object.entries(filters).forEach(([key, el]) => {
    if (key !== "searchInput") el.value = ALL;
  });
  renderDashboard();
}

function matchesFilter(record) {
  const q = filters.searchInput.value.trim().toLowerCase();
  const haystack = [
    record.nome,
    record.categoria,
    record.distrito,
    record.localizacao,
    record.estado,
    record.tamanho,
    record.tipoCamiseta,
    record.observacoes,
    record.quemRecebeu
  ].join(" ").toLowerCase();

  if (q && !haystack.includes(q)) return false;
  if (filters.distritoFilter.value !== ALL && record.distrito !== filters.distritoFilter.value) return false;
  if (filters.localizacaoFilter.value !== ALL && record.localizacao !== filters.localizacaoFilter.value) return false;
  if (filters.categoriaFilter.value !== ALL && record.categoria !== filters.categoriaFilter.value) return false;
  if (filters.estadoFilter.value !== ALL && record.estado !== filters.estadoFilter.value) return false;
  if (filters.tamanhoFilter.value !== ALL && record.tamanho !== filters.tamanhoFilter.value) return false;
  if (filters.tipoFilter.value !== ALL && record.tipoCamiseta !== filters.tipoFilter.value) return false;
  if (filters.quemFilter.value !== ALL && record.quemRecebeu !== filters.quemFilter.value) return false;
  return true;
}

function groupCount(records, key) {
  const map = new Map();
  records.forEach(r => {
    const value = (r[key] || "Sem informação").trim() || "Sem informação";
    map.set(value, (map.get(value) || 0) + 1);
  });
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

function buildKpis(records) {
  const totalRegistos = records.length;
  const totalInscricoes = records.reduce((sum, r) => sum + (r.valorInscricao || 0), 0);
  const totalCamisetas = records.reduce((sum, r) => sum + (r.valorCamiseta || 0), 0);
  const totalGeral = records.reduce((sum, r) => sum + (r.total || 0), 0);
  const recebidos = records.filter(r => (r.estado || "").toLowerCase() === "recebido").length;
  const pendentes = totalRegistos - recebidos;
  const comCamiseta = records.filter(r => r.temCamiseta).length;
  const distritosActivos = new Set(records.map(r => r.distrito).filter(Boolean)).size;

  const cards = [
    ["Total de registos", integerFmt.format(totalRegistos), "Participantes no filtro actual"],
    ["Total inscrições", currency.format(totalInscricoes), "Somatório do valor de inscrição"],
    ["Total camisetas", currency.format(totalCamisetas), "Somatório do valor de camiseta"],
    ["Total geral", currency.format(totalGeral), "Inscrição + camiseta"],
    ["Recebidos", integerFmt.format(recebidos), "Estado marcado como recebido"],
    ["Pendentes", integerFmt.format(pendentes), "Registos ainda sem recebido"],
    ["Com camiseta", integerFmt.format(comCamiseta), "Registos com valor de camiseta"],
    ["Distritos activos", integerFmt.format(distritosActivos), "Distritos visíveis no filtro actual"],
  ];

  kpiGrid.innerHTML = cards.map(([label, value, hint]) => `
    <article class="kpi-card">
      <span class="label">${label}</span>
      <span class="value">${value}</span>
      <span class="hint">${hint}</span>
    </article>
  `).join("");
}

function buildTable(records) {
  resultsInfo.textContent = `${integerFmt.format(records.length)} resultado(s)`;
  tableBody.innerHTML = records.map(r => {
    const estado = (r.estado || "").trim();
    let badgeClass = "badge";
    if (estado.toLowerCase() === "recebido") badgeClass += " recebido";
    else if (estado) badgeClass += " pendente";

    return `
      <tr>
        <td>${escapeHtml(r.nome || "-")}</td>
        <td>${escapeHtml(r.categoria || "-")}</td>
        <td>${escapeHtml(r.distrito || "-")}</td>
        <td>${escapeHtml(r.localizacao || "-")}</td>
        <td>${estado ? `<span class="${badgeClass}">${escapeHtml(estado)}</span>` : '<span class="muted">-</span>'}</td>
        <td>${escapeHtml(r.tamanho || "-")}</td>
        <td>${escapeHtml(r.tipoCamiseta || "-")}</td>
        <td>${currency.format(r.valorInscricao || 0)}</td>
        <td>${currency.format(r.valorCamiseta || 0)}</td>
        <td>${currency.format(r.total || 0)}</td>
        <td>${escapeHtml(r.quemRecebeu || "-")}</td>
      </tr>
    `;
  }).join("");
}

function makeChart(ref, type, labels, values, label) {
  if (ref) ref.destroy();
  return new Chart(document.getElementById(label), {
    type,
    data: {
      labels,
      datasets: [{
        label: "Quantidade",
        data: values,
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: type === "pie" || type === "doughnut" },
      },
      scales: type === "pie" || type === "doughnut" ? {} : {
        y: { beginAtZero: true, ticks: { precision: 0 } }
      }
    }
  });
}

function updateCharts(records) {
  const districts = groupCount(records, "distrito").slice(0, 12);
  const states = groupCount(records, "estado");
  const categories = groupCount(records, "categoria");
  const sizes = groupCount(records, "tamanho");

  districtChart = makeChart(districtChart, "bar", districts.map(x => x[0]), districts.map(x => x[1]), "districtChart");
  statusChart = makeChart(statusChart, "doughnut", states.map(x => x[0]), states.map(x => x[1]), "statusChart");
  categoryChart = makeChart(categoryChart, "pie", categories.map(x => x[0]), categories.map(x => x[1]), "categoryChart");
  sizeChart = makeChart(sizeChart, "bar", sizes.map(x => x[0]), sizes.map(x => x[1]), "sizeChart");
}

function exportFilteredCsv() {
  const filtered = window.dashboardData.filter(matchesFilter);
  const headers = ["Nome","Categoria","Distrito","Igreja/Localização","Estado","Tamanho","Tipo Camiseta","Valor Inscrição","Valor Camiseta","Total","Quem recebeu"];
  const lines = [
    headers.join(";"),
    ...filtered.map(r => [
      safeCsv(r.nome),
      safeCsv(r.categoria),
      safeCsv(r.distrito),
      safeCsv(r.localizacao),
      safeCsv(r.estado),
      safeCsv(r.tamanho),
      safeCsv(r.tipoCamiseta),
      r.valorInscricao,
      r.valorCamiseta,
      r.total,
      safeCsv(r.quemRecebeu)
    ].join(";"))
  ];

  const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "dashboard_filtrado_conferencia_mulher_nazarena.csv";
  link.click();
}

function safeCsv(value) {
  const s = String(value || "");
  if (/[;"\n]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
  return s;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderDashboard() {
  const filtered = window.dashboardData.filter(matchesFilter);
  buildKpis(filtered);
  buildTable(filtered);
  updateCharts(filtered);
}

setupFilters();
resetFilters();

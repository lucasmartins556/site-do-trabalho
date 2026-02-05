const toolForm = document.querySelector("#tool-form");
const movementForm = document.querySelector("#movement-form");
const toolsTable = document.querySelector("#tools-table");
const movementsTable = document.querySelector("#movements-table");
const resetButton = document.querySelector("#reset-data");

const STORAGE_KEYS = {
  tools: "tool-monitor.tools",
  movements: "tool-monitor.movements",
};

const loadData = (key, fallback) => {
  const raw = localStorage.getItem(key);
  if (!raw) {
    return fallback;
  }
  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error("Erro ao ler dados", error);
    return fallback;
  }
};

const saveData = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};

let tools = loadData(STORAGE_KEYS.tools, []);
let movements = loadData(STORAGE_KEYS.movements, []);

const formatDate = (isoString) => {
  const date = new Date(isoString);
  return date.toLocaleString("pt-BR");
};

const getToolByBarcode = (barcode) => tools.find((tool) => tool.barcode === barcode);

const updateTables = () => {
  toolsTable.innerHTML = "";
  movementsTable.innerHTML = "";

  tools.forEach((tool) => {
    const row = document.createElement("tr");
    const statusClass = tool.status === "available" ? "available" : "out";
    const statusLabel = tool.status === "available" ? "Disponível" : "Em uso";

    row.innerHTML = `
      <td>${tool.name}</td>
      <td>${tool.barcode}</td>
      <td>${tool.location || "-"}</td>
      <td><span class="status ${statusClass}">${statusLabel}</span></td>
    `;
    toolsTable.appendChild(row);
  });

  if (tools.length === 0) {
    const row = document.createElement("tr");
    row.innerHTML = '<td colspan="4">Nenhuma ferramenta cadastrada.</td>';
    toolsTable.appendChild(row);
  }

  movements
    .slice()
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .forEach((movement) => {
      const row = document.createElement("tr");
      const actionLabel = movement.action === "checkout" ? "Saída" : "Devolução";
      row.innerHTML = `
        <td>${formatDate(movement.timestamp)}</td>
        <td>${movement.toolName}</td>
        <td>${actionLabel}</td>
        <td>${movement.responsible}</td>
        <td>${movement.notes || "-"}</td>
      `;
      movementsTable.appendChild(row);
    });

  if (movements.length === 0) {
    const row = document.createElement("tr");
    row.innerHTML = '<td colspan="5">Nenhuma movimentação registrada.</td>';
    movementsTable.appendChild(row);
  }
};

const resetForms = () => {
  toolForm.reset();
  movementForm.reset();
  movementForm.querySelector("[name=action]").value = "checkout";
};

const showAlert = (message) => {
  window.alert(message);
};

const addTool = (event) => {
  event.preventDefault();
  const formData = new FormData(toolForm);
  const name = formData.get("toolName").trim();
  const barcode = formData.get("barcode").trim();
  const location = formData.get("location").trim();

  if (!name || !barcode) {
    showAlert("Preencha o nome e o código de barras.");
    return;
  }

  if (getToolByBarcode(barcode)) {
    showAlert("Já existe uma ferramenta com este código de barras.");
    return;
  }

  tools.push({
    name,
    barcode,
    location,
    status: "available",
  });
  saveData(STORAGE_KEYS.tools, tools);
  toolForm.reset();
  updateTables();
};

const addMovement = (event) => {
  event.preventDefault();
  const formData = new FormData(movementForm);
  const action = formData.get("action");
  const barcode = formData.get("movementBarcode").trim();
  const responsible = formData.get("responsible").trim();
  const notes = formData.get("notes").trim();

  if (!barcode || !responsible) {
    showAlert("Informe o código de barras e o responsável.");
    return;
  }

  const tool = getToolByBarcode(barcode);
  if (!tool) {
    showAlert("Ferramenta não encontrada. Cadastre primeiro.");
    return;
  }

  if (action === "checkout" && tool.status === "out") {
    showAlert("Esta ferramenta já está em uso.");
    return;
  }

  if (action === "return" && tool.status === "available") {
    showAlert("Esta ferramenta já consta como disponível.");
    return;
  }

  tool.status = action === "checkout" ? "out" : "available";

  movements.push({
    timestamp: new Date().toISOString(),
    action,
    toolName: tool.name,
    barcode,
    responsible,
    notes,
  });

  saveData(STORAGE_KEYS.tools, tools);
  saveData(STORAGE_KEYS.movements, movements);

  movementForm.reset();
  movementForm.querySelector("[name=action]").value = "checkout";
  movementForm.querySelector("[name=movementBarcode]").focus();
  updateTables();
};

const resetData = () => {
  if (!window.confirm("Deseja apagar todos os dados locais?")) {
    return;
  }
  tools = [];
  movements = [];
  saveData(STORAGE_KEYS.tools, tools);
  saveData(STORAGE_KEYS.movements, movements);
  resetForms();
  updateTables();
};

toolForm.addEventListener("submit", addTool);
movementForm.addEventListener("submit", addMovement);
resetButton.addEventListener("click", resetData);

updateTables();

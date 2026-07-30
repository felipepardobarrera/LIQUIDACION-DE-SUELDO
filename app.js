const form = document.querySelector("#contractForm");
const preview = document.querySelector("#contractPreview");
const requiredStatus = document.querySelector("#requiredStatus");
const employerStorageKey = "contratos-empleador-v1";
const clauseStorageKey = "contratos-clausulas-v1";

const defaultClauses = {
  specialObligations:
    "El trabajador se obliga a cumplir fielmente las instrucciones del empleador, guardar debida diligencia en el desempeno de sus funciones, respetar los reglamentos internos aplicables y utilizar correctamente los sistemas, herramientas y elementos de proteccion que se le entreguen.",
  confidentiality:
    "El trabajador debera mantener reserva respecto de antecedentes comerciales, tecnicos, administrativos, datos personales, informacion de clientes y cualquier otro antecedente reservado al que acceda con ocasion de sus funciones, aun despues de terminada la relacion laboral.",
  safetyClause:
    "El empleador declara que adoptara las medidas necesarias para proteger eficazmente la vida y salud del trabajador, informando los riesgos laborales y manteniendo condiciones adecuadas de higiene y seguridad. Asimismo, el trabajador declara haber sido informado de los canales y medidas de prevencion, investigacion y sancion del acoso sexual, acoso laboral y violencia en el trabajo, conforme a la normativa vigente."
};

const formatDate = (value) => {
  if (!value) return mark("fecha pendiente");
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(date);
};

const clean = (value, fallback) => {
  const text = String(value || "").trim();
  return text ? escapeHtml(text) : mark(fallback);
};

const mark = (text) => `<span class="placeholder">${escapeHtml(text)}</span>`;

const parseMoney = (value) => {
  const digits = String(value || "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
};

const formatMoney = (value) => {
  const amount = parseMoney(value);
  if (!amount) return "$0";
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0
  }).format(amount);
};

const units = [
  "",
  "uno",
  "dos",
  "tres",
  "cuatro",
  "cinco",
  "seis",
  "siete",
  "ocho",
  "nueve",
  "diez",
  "once",
  "doce",
  "trece",
  "catorce",
  "quince",
  "dieciseis",
  "diecisiete",
  "dieciocho",
  "diecinueve",
  "veinte",
  "veintiuno",
  "veintidos",
  "veintitres",
  "veinticuatro",
  "veinticinco",
  "veintiseis",
  "veintisiete",
  "veintiocho",
  "veintinueve"
];

const tens = ["", "", "veinte", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const hundreds = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];

const wordsUnderThousand = (number) => {
  if (number === 0) return "";
  if (number === 100) return "cien";
  if (number < 30) return units[number];

  const hundred = Math.floor(number / 100);
  const rest = number % 100;
  const ten = Math.floor(rest / 10);
  const unit = rest % 10;
  const parts = [];

  if (hundred) parts.push(hundreds[hundred]);
  if (rest && rest < 30) parts.push(units[rest]);
  if (rest >= 30) {
    parts.push(unit ? `${tens[ten]} y ${units[unit]}` : tens[ten]);
  }

  return parts.join(" ");
};

const numberToWords = (number) => {
  if (number === 0) return "cero";
  if (number < 1000) return wordsUnderThousand(number);

  const millions = Math.floor(number / 1000000);
  const thousands = Math.floor((number % 1000000) / 1000);
  const rest = number % 1000;
  const parts = [];

  if (millions) parts.push(millions === 1 ? "un millon" : `${numberToWords(millions)} millones`);
  if (thousands) parts.push(thousands === 1 ? "mil" : `${wordsUnderThousand(thousands)} mil`);
  if (rest) parts.push(wordsUnderThousand(rest));

  return parts.join(" ");
};

const moneyWithWords = (value, fallback) => {
  const amount = parseMoney(value);
  if (!amount) return fallback ? mark(fallback) : "$0 (cero pesos)";
  const connector = amount >= 1000000 && amount % 1000000 === 0 ? " de pesos" : " pesos";
  return `${formatMoney(value)} (${numberToWords(amount)}${connector})`;
};

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const getData = () => Object.fromEntries(new FormData(form).entries());

const setFields = (values) => {
  Object.entries(values).forEach(([name, value]) => {
    const field = form.elements[name];
    if (field) field.value = value;
  });
};

const saveGroup = (key, names) => {
  const data = getData();
  const picked = {};
  names.forEach((name) => {
    picked[name] = data[name] || "";
  });
  localStorage.setItem(key, JSON.stringify(picked));
};

const loadStored = () => {
  [employerStorageKey, clauseStorageKey].forEach((key) => {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    try {
      setFields(JSON.parse(raw));
    } catch {
      localStorage.removeItem(key);
    }
  });
};

const applyDefaultClauses = () => {
  Object.entries(defaultClauses).forEach(([name, value]) => {
    if (!form.elements[name].value) form.elements[name].value = value;
  });
};

const contractHeading = (type) => {
  if (type === "plazo fijo") return "Contrato individual de trabajo a plazo fijo";
  if (type === "obra o faena") return "Contrato individual de trabajo por obra o faena determinada";
  return "Contrato individual de trabajo indefinido";
};

const buildTermClause = (data) => {
  if (data.contractType === "plazo fijo") {
    return `El presente contrato tendra una duracion de plazo fijo, iniciandose el ${formatDate(data.startDate)} y terminando el ${formatDate(data.endDate)}, sin perjuicio de las causales legales de terminacion que pudieren corresponder.`;
  }

  if (data.contractType === "obra o faena") {
    return `El presente contrato se celebra por obra o faena determinada, iniciandose el ${formatDate(data.startDate)} y extendiendose hasta la conclusion real y efectiva de la obra o servicio especifico para el cual se contrata al trabajador.`;
  }

  return `El presente contrato tiene caracter indefinido y comenzara a regir desde el ${formatDate(data.startDate)}, sin perjuicio de las causales legales de terminacion que pudieren corresponder.`;
};

const buildContract = (data) => {
  const title = contractHeading(data.contractType);
  document.querySelector("#previewTitle").textContent = title;

  const city = clean(data.contractCity, "ciudad");
  const today = formatDate(new Date().toISOString().slice(0, 10));
  const benefits = data.benefits?.trim() || "No aplica";
  const mealAllowance = moneyWithWords(data.mealAllowance);
  const transportAllowance = moneyWithWords(data.transportAllowance);

  return `
    <h1>${title}</h1>
    <p class="meta">En ${city}, a ${today}, comparecen:</p>

    <p><strong>Empleador:</strong> ${clean(data.employerName, "razon social")}, RUT ${clean(data.employerRut, "RUT empleador")}, giro ${clean(data.businessLine, "giro")}, domiciliado en ${clean(data.employerAddress, "domicilio empleador")}, correo electronico ${clean(data.employerEmail, "correo empleador")}, representado por ${clean(data.representativeName, "representante legal")}, RUT ${clean(data.representativeRut, "RUT representante")}, en su calidad de ${clean(data.representativeRole, "cargo representante")}.</p>

    <p><strong>Trabajador:</strong> ${clean(data.workerName, "nombre trabajador")}, RUT ${clean(data.workerRut, "RUT trabajador")}, de nacionalidad ${clean(data.workerNationality, "nacionalidad")}, nacido el ${formatDate(data.workerBirthDate)}, domiciliado en ${clean(data.workerAddress, "domicilio trabajador")}, correo electronico ${clean(data.workerEmail, "correo trabajador si lo tuviere")} y numero de celular ${clean(data.workerPhone, "celular trabajador")}.</p>

    <h2>Primero: Naturaleza de los servicios</h2>
    <p>El trabajador se desempenara en el cargo de <strong>${clean(data.position, "cargo")}</strong>, obligandose a ejecutar las siguientes funciones especificas, alternativas o complementarias: ${clean(data.duties, "descripcion de funciones")}.</p>

    <h2>Segundo: Lugar de trabajo</h2>
    <p>Los servicios se prestaran en ${clean(data.workplace, "lugar de trabajo")}. Si por la naturaleza de los servicios fuere necesario el desplazamiento, se entendera como lugar de trabajo la zona geografica que comprenda la actividad de la empresa, conforme a la normativa laboral aplicable.</p>

    <h2>Tercero: Jornada de trabajo</h2>
    <p>La jornada ordinaria sera de ${clean(data.weeklyHours, "horas semanales")} horas semanales, distribuidas de ${clean(data.schedule, "distribucion de jornada")}, respetando los limites legales vigentes, descansos y sistemas de control de asistencia que correspondan.</p>

    <h2>Cuarto: Remuneracion</h2>
    <p>El empleador pagara al trabajador una remuneracion bruta mensual de ${moneyWithWords(data.salary, "remuneracion")}, pagadera mensualmente mediante ${clean(data.paymentMethod, "forma de pago")}. Junto con el pago, el empleador entregara la liquidacion correspondiente con el detalle legal de haberes y descuentos.</p>

    <h2>Quinto: Beneficios adicionales</h2>
    <p>Las partes dejan constancia de los siguientes beneficios o prestaciones adicionales: asignacion de colacion por ${mealAllowance}; asignacion de movilizacion por ${transportAllowance}; y otros beneficios: ${clean(benefits, "beneficios")}.</p>

    <h2>Sexto: Plazo del contrato</h2>
    <p>${buildTermClause(data)}</p>

    <h2>Septimo: Obligaciones especiales</h2>
    <p>${clean(data.specialObligations, "obligaciones especiales")}</p>

    <h2>Octavo: Confidencialidad y datos</h2>
    <p>${clean(data.confidentiality, "clausula de confidencialidad")}</p>

    <h2>Noveno: Seguridad, salud y prevencion de acoso</h2>
    <p>${clean(data.safetyClause, "clausula de seguridad y prevencion")}</p>

    <h2>Decimo: Legislacion aplicable y ejemplares</h2>
    <p>El presente contrato se regira por el Codigo del Trabajo y sus leyes complementarias. Se firma en dos ejemplares de igual tenor y fecha, quedando uno en poder de cada parte. El empleador debera registrar el contrato en el sitio electronico de la Direccion del Trabajo dentro del plazo legal correspondiente.</p>

    ${document.querySelector("#signatureTemplate").innerHTML}
  `;
};

const render = () => {
  const data = getData();
  form.elements.endDate.required = data.contractType === "plazo fijo";
  preview.innerHTML = buildContract(data);
  updateRequiredStatus();
};

const updateRequiredStatus = () => {
  const missing = [...form.querySelectorAll("[required]")].filter((field) => !field.value.trim());
  if (missing.length === 0) {
    requiredStatus.textContent = "Contrato completo";
    requiredStatus.classList.add("ok");
  } else {
    requiredStatus.textContent = `${missing.length} campos obligatorios pendientes`;
    requiredStatus.classList.remove("ok");
  }
};

const downloadDoc = () => {
  const html = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: "Times New Roman", Times, serif; font-size: 12pt; line-height: 1.45; }
          h1 { font-family: Arial, sans-serif; font-size: 18pt; text-align: center; text-transform: uppercase; }
          h2 { font-family: Arial, sans-serif; font-size: 12pt; text-transform: uppercase; margin-top: 18px; }
          p { text-align: justify; }
          .placeholder { background: #fff3c4; }
          .signatures { display: table; width: 100%; margin-top: 72px; }
          .signatures div { display: table-cell; width: 50%; padding: 0 24px; text-align: center; }
          .signatures span { border-top: 1px solid #111; display: block; }
        </style>
      </head>
      <body>${preview.innerHTML}</body>
    </html>
  `;
  const blob = new Blob(["\ufeff", html], { type: "application/msword" });
  const link = document.createElement("a");
  const worker = getData().workerName || "trabajador";
  link.href = URL.createObjectURL(blob);
  link.download = `contrato-${worker.toLowerCase().replaceAll(" ", "-")}.doc`;
  link.click();
  URL.revokeObjectURL(link.href);
};

const copyText = async () => {
  await navigator.clipboard.writeText(preview.innerText);
  const button = document.querySelector("#copyText");
  const original = button.textContent;
  button.textContent = "Copiado";
  setTimeout(() => {
    button.textContent = original;
  }, 1500);
};

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((tab) => tab.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((panel) => panel.classList.remove("active"));
    button.classList.add("active");
    document.querySelector(`#${button.dataset.tab}Panel`).classList.add("active");
  });
});

document.querySelector("#saveEmployer").addEventListener("click", () => {
  saveGroup(employerStorageKey, [
    "employerName",
    "employerRut",
    "businessLine",
    "employerAddress",
    "employerEmail",
    "contractCity",
    "representativeName",
    "representativeRut",
    "representativeRole"
  ]);
});

document.querySelector("#resetClauses").addEventListener("click", () => {
  setFields(defaultClauses);
  localStorage.removeItem(clauseStorageKey);
  render();
});

document.querySelector("#downloadDoc").addEventListener("click", downloadDoc);
document.querySelector("#printContract").addEventListener("click", () => window.print());
document.querySelector("#copyText").addEventListener("click", copyText);

form.addEventListener("input", () => {
  saveGroup(clauseStorageKey, ["specialObligations", "confidentiality", "safetyClause"]);
  render();
});

loadStored();
applyDefaultClauses();
render();

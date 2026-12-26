"use strict";

const noteTemplates = {
  sessao: {
    title: "Evolução de sessão",
    behavior: "Como a criança participou das atividades? Que apoios utilizou?",
    topics: ["Objetivo da sessão", "Atividades e apoios utilizados", "Resposta observada", "Próximos passos"]
  },
  familia: {
    title: "Orientação à família",
    behavior: "Se houve relato da família, identifique quem descreveu o comportamento.",
    topics: ["Dúvidas da família", "Orientações discutidas", "Combinados para a rotina"]
  },
  escola: {
    title: "Orientação à escola",
    behavior: "Identifique o que a escola relatou e o que foi observado diretamente.",
    topics: ["Contexto escolar", "Demandas da equipe", "Estratégias discutidas", "Acompanhamento combinado"]
  },
  avaliacao: {
    title: "Avaliação",
    behavior: "Como a criança respondeu às propostas de avaliação?",
    topics: ["Objetivo da avaliação", "Procedimentos utilizados", "Achados observados", "Próximas etapas"]
  },
  anamnese: {
    title: "Anamnese",
    behavior: "Diferencie o comportamento relatado pelo informante daquele observado no encontro.",
    topics: ["Informante e queixa principal", "Histórico do desenvolvimento", "Comunicação na rotina", "Demandas para investigação"]
  }
};

const noteFields = {
  behavior: { label: "Comportamento da criança", max: 2000 },
  body: { label: "Evolução clínica", max: 4000 },
  opinion: { label: "Parecer técnico", max: 2000 },
  event: { label: "Ocorrências", max: 2000 }
};

const outlineLabels = new Set(Object.values(noteTemplates).flatMap(model => model.topics.map(topic => topic + ":")));
function hasNoteContent(body) {
  return body.split("\n").some(line => line.trim() && !outlineLabels.has(line.trim()));
}

function validNote(note) {
  return note && Object.entries(noteFields).every(([key, field]) =>
    (key === "behavior" && note[key] === undefined) ||
    (typeof note[key] === "string" && note[key].length <= field.max)) &&
    (note.template === undefined || (typeof note.template === "string" && Object.hasOwn(noteTemplates, note.template)));
}

function noteNarrative(note) {
  const field = (label, text) => `<p class="note-text"><b>${label}</b> · ${esc(text)}</p>`;
  return (note.template ? `<p class="note-type">${esc(noteTemplates[note.template].title)}</p>` : "") +
    (note.behavior ? field(noteFields.behavior.label, note.behavior) : "") +
    field(noteFields.body.label, note.body);
}

// Os rascunhos pertencem à área atual e existem apenas na memória da página.
const noteDrafts = new Map();
function rememberNote(form) {
  const draft = Object.fromEntries(new FormData(form));
  noteDrafts.delete(draft.vid);
  if (draft.template !== "sessao" || Object.keys(noteFields).some(key => draft[key])) {
    noteDrafts.set(draft.vid, draft);
  }
}

const reviewRules = [
  ["Ortografia", [
    ["nao", "não"], ["tambem", "também"], ["crianca", "criança"], ["criancas", "crianças"],
    ["sessao", "sessão"], ["sessoes", "sessões"], ["evolucao", "evolução"], ["evoluçao", "evolução"],
    ["linguagen", "linguagem"], ["dificudade", "dificuldade"], ["difículdade", "dificuldade"],
    ["intera[cç]ao", "interação"], ["comunica[cç]ao", "comunicação"], ["articula[cç]ao", "articulação"],
    ["aten[cç]ao", "atenção"], ["participa[cç]ao", "participação"], ["avalia[cç]ao", "avaliação"],
    ["orienta[cç]ao", "orientação"], ["imita[cç]ao", "imitação"], ["vocabulario", "vocabulário"],
    ["exercicio", "exercício"], ["exercicios", "exercícios"],
    ["pasciente", "paciente"], ["fonodiologia", "fonoaudiologia"]
  ]],
  ["Concordância", [
    ["as criança", "as crianças"], ["a crianças", "a criança"], ["as atividade", "as atividades"],
    ["os exercício", "os exercícios"], ["as crianças participou", "as crianças participaram"],
    ["as crianças apresentou", "as crianças apresentaram"], ["as crianças estava", "as crianças estavam"],
    ["a criança participaram", "a criança participou"], ["a criança apresentaram", "a criança apresentou"],
    ["a criança estavam", "a criança estava"], ["exercícios realizado", "exercícios realizados"],
    ["atividades realizada", "atividades realizadas"], ["atividades realizado", "atividades realizadas"],
    ["atividades proposto", "atividades propostas"], ["atividades proposta", "atividades propostas"]
  ]],
  ["Linguagem técnica", [
    ["trocou sons", "apresentou substituições de sons da fala"],
    ["trocas de sons", "substituições de sons da fala"],
    ["entendeu as ordens", "compreendeu os comandos"],
    ["conseguiu imitar", "foi capaz de imitar"],
    ["falou mais devagar", "reduziu a velocidade de fala"],
    ["precisou de dicas verbais", "necessitou de pistas verbais"]
  ]]
].flatMap(([kind, entries]) => entries.map(([pattern, replacement]) => ({
  kind, replacement, expression: new RegExp(`(?<![\\p{L}\\p{M}\\p{N}_])${pattern}(?![\\p{L}\\p{M}\\p{N}_])`, "giu")
})));

function matchCase(source, replacement) {
  if (source === source.toUpperCase()) return replacement.toUpperCase();
  return source[0] === source[0].toUpperCase() ? replacement[0].toUpperCase() + replacement.slice(1) : replacement;
}

function reviewNote(form, includeTechnical) {
  const matches = [];
  for (const key of Object.keys(noteFields)) {
    const value = form.elements[key].value;
    const found = [];
    for (const rule of reviewRules) {
      if (!includeTechnical && rule.kind === "Linguagem técnica") continue;
      for (const match of value.matchAll(rule.expression)) {
        found.push({ key, kind: rule.kind, start: match.index, original: match[0], replacement: matchCase(match[0], rule.replacement) });
      }
    }
    found.sort((a, b) => a.start - b.start || b.original.length - a.original.length);
    // Revise novamente o trecho após a aplicação de uma sugestão sobreposta.
    let end = 0;
    for (const item of found) {
      if (item.start < end) continue;
      end = item.start + item.original.length;
      matches.push(item);
    }
  }
  return matches;
}

function noteForm(vid) {
  const available = sorted(visits.filter(v => v.status !== "Cancelada" && !notes.some(n => n.vid === v.id)));
  if (!available.length) {
    modal("Nova evolução", empty("Nenhuma consulta disponível para registro."));
    return;
  }
  const visitOptions = available.map(v =>
    `<option value="${v.id}">${esc(patient(v.pid).name)} · ${fmt(v.date)} ${v.time}</option>`).join("");
  const templateOptions = Object.entries(noteTemplates).map(([key, item]) =>
    `<option value="${key}">${item.title}</option>`).join("");
  const field = key => {
    const { label, max } = noteFields[key];
    return `<label>${label}<textarea name="${key}" maxlength="${max}" lang="pt-BR" spellcheck="false" ${key === "body" ? "required" : ""}></textarea></label>`;
  };
  modal("Nova evolução", `<form id="noteForm">
    <div class="editor-context">${select("Consulta", "vid", visitOptions)}${select("Modelo de evolução", "template", templateOptions)}</div>
    <div class="editor-layout">
      <div class="editor-page">
        ${field("behavior")}
        ${field("body")}
        <div class="editor-extras">${field("opinion")}${field("event")}</div>
      </div>
      <div class="editor-tools">
        <section class="editor-tool"><h3>Roteiro do modelo</h3><ul id="templateTopics"></ul>
          <button class="btn" type="button" id="insertOutline">Inserir roteiro</button></section>
        <section class="editor-tool"><h3>Revisão de texto</h3>
          <p>Confira a ortografia e a concordância com regras locais de português.</p>
          <label class="editor-check"><input type="checkbox" id="includeTechnical" checked>Incluir sugestões de linguagem técnica</label>
          <button class="btn" type="button" id="reviewNote">Revisar texto</button>
          <div id="reviewResults" aria-live="polite"></div>
        </section>
      </div>
    </div>
    <div class="editor-footer"><p class="err" role="alert"></p><button class="btn primary" type="submit">Salvar</button></div>
  </form>`);
  const form = $("#noteForm");
  const controls = form.elements;
  const reviewResults = form.querySelector("#reviewResults");
  const includeTechnical = form.querySelector("#includeTechnical");
  let suggestions = [];
  let visibleCount = 12;

  function updateGuide() {
    const model = noteTemplates[controls.template.value];
    controls.behavior.placeholder = model.behavior;
    controls.body.placeholder = model.topics.join(" · ");
    $("#templateTopics").innerHTML = model.topics.map(text => `<li>${text}</li>`).join("");
  }

  function clearReview(message = "") {
    suggestions = [];
    visibleCount = 12;
    reviewResults.textContent = message;
  }

  function loadDraft() {
    const draft = noteDrafts.get(controls.vid.value);
    controls.template.value = draft?.template || "sessao";
    for (const name of Object.keys(noteFields)) controls[name].value = draft?.[name] || "";
    clearReview();
    form.querySelector(".err").textContent = "";
    updateGuide();
  }

  function renderReview() {
    suggestions = reviewNote(form, includeTechnical.checked);
    if (!suggestions.length) {
      reviewResults.textContent = Object.keys(noteFields).some(key => controls[key].value.trim())
        ? "Nenhuma sugestão encontrada pelas regras locais."
        : "Escreva no registro para revisar o texto.";
      return;
    }
    const total = suggestions.length;
    reviewResults.innerHTML = `<p class="review-count">${total} ${total === 1 ? "sugestão" : "sugestões"}</p>` +
      suggestions.slice(0, visibleCount).map((s, index) => `<div class="review-item">
        <small>${s.kind} · ${noteFields[s.key].label}</small>
        <p><del>${esc(s.original)}</del> → <ins>${esc(s.replacement)}</ins></p>
        <button type="button" class="link" data-suggestion="${index}">Aplicar sugestão</button></div>`).join("") +
      (total > visibleCount ? '<button type="button" class="btn" data-more>Ver mais sugestões</button>' : "");
  }

  form.addEventListener("input", e => {
    if (!Object.hasOwn(noteFields, e.target.name)) return;
    rememberNote(form);
    form.querySelector(".err").textContent = "";
    if (reviewResults.textContent) clearReview("O texto mudou. Revise novamente para atualizar as sugestões.");
  });
  form.addEventListener("change", e => {
    if (e.target === controls.vid) loadDraft();
    if (e.target === controls.template) {
      updateGuide();
      rememberNote(form);
    }
    if (e.target === includeTechnical && reviewResults.textContent) renderReview();
  });

  form.querySelector("#insertOutline").addEventListener("click", () => {
    const body = controls.body;
    const lines = noteTemplates[controls.template.value].topics.map(topic => topic + ":");
    const existing = body.value.split("\n").map(line => line.trimStart());
    const remaining = lines.filter(line => !existing.some(paragraph => paragraph.startsWith(line)));
    if (!remaining.length) {
      body.focus();
      return;
    }
    const outline = (body.value ? "\n\n" : "") + remaining.join("\n\n");
    if (body.value.length + outline.length > body.maxLength) {
      form.querySelector(".err").textContent = "O roteiro excede o limite da evolução clínica.";
      return;
    }
    const start = body.value.length;
    body.setRangeText(outline, start, start, "end");
    body.dispatchEvent(new Event("input", { bubbles: true }));
    body.focus();
    body.setSelectionRange(start + outline.indexOf(":") + 1, start + outline.indexOf(":") + 1);
  });

  form.querySelector("#reviewNote").addEventListener("click", renderReview);
  reviewResults.addEventListener("click", e => {
    if (e.target.closest("[data-more]")) {
      visibleCount += 12;
      renderReview();
      return;
    }
    const apply = e.target.closest("[data-suggestion]");
    if (!apply) return;
    const item = suggestions[Number(apply.dataset.suggestion)];
    if (!item) return;
    const target = controls[item.key];
    const end = item.start + item.original.length;
    if (target.value.slice(item.start, end) !== item.original) { renderReview(); return; }
    if (target.value.length + item.replacement.length - item.original.length > target.maxLength) {
      form.querySelector(".err").textContent = "A substituição excede o limite de caracteres do campo.";
      return;
    }
    target.setRangeText(item.replacement, item.start, end, "select");
    rememberNote(form);
    form.querySelector(".err").textContent = "";
    renderReview();
    target.focus();
  });

  const latest = Array.from(noteDrafts.keys()).pop();
  const initial = String(vid || latest || available[0].id);
  if (available.some(v => String(v.id) === initial)) controls.vid.value = initial;
  loadDraft();
}

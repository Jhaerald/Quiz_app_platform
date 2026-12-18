"use strict";

// The frontend is served by FastAPI, so a relative API URL works for the final integration.
const API_BASE = "http://127.0.0.1:8000";
const $ = (selector) => document.querySelector(selector);
const state = {
  user: readSavedUser(),
  quizzes: [],
  attempts: [],
  activeQuiz: null,
  questions: [],
  answers: {},
  questionIndex: 0,
  createdQuizId: null,
  questionCount: 0,
};
const viewTitles = {
  home: "Overview",
  browse: "Explore quizzes",
  create: "Create a quiz",
  history: "My results",
  auth: "Account",
  quiz: "Take quiz",
  result: "Quiz result",
};

function readSavedUser() {
  try {
    return JSON.parse(localStorage.getItem("quizly_user")) || null;
  } catch {
    return null;
  }
}
function saveUser(user) {
  state.user = user;
  if (user) localStorage.setItem("quizly_user", JSON.stringify(user));
  else localStorage.removeItem("quizly_user");
  updateUserHeader();
}
function updateUserHeader() {
  const user = state.user;
  $("#userAvatar").textContent = user
    ? user.full_name.trim().charAt(0).toUpperCase()
    : "G";
  $("#userShort").textContent = user ? user.full_name.split(" ")[0] : "Guest";
  $("#accountNavText").textContent = user ? "Sign out" : "Sign in";
  $("#creatorHint").textContent = user
    ? `Creating as ${user.full_name}.`
    : "Sign in to create and save a quiz.";
}
function showNotice(message, type = "info") {
  const notice = $("#notice");
  notice.textContent = message;
  notice.className = `notice show ${type}`;
  window.scrollTo({ top: 0, behavior: "smooth" });
  window.clearTimeout(showNotice.timer);
  showNotice.timer = window.setTimeout(
    () => notice.classList.remove("show"),
    5500,
  );
}
function errorMessage(error) {
  const detail = error?.message || "Something went wrong. Please try again.";
  showNotice(detail, "error");
}
async function api(path, options = {}) {
  const config = {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  };
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, config);
  } catch {
    throw new Error(
      "Could not connect to the API. Start FastAPI and refresh this page.",
    );
  }
  const raw = await response.text();
  let data = {};
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = { detail: raw };
    }
  }
  if (!response.ok) {
    const detail = Array.isArray(data.detail)
      ? data.detail.map((item) => item.msg).join("; ")
      : data.detail;
    throw new Error(detail || `Request failed (${response.status}).`);
  }
  return data;
}
function go(view) {
  if (view === "create" && !state.user) {
    openAuth("login");
    return;
  }
  if (view === "history" && !state.user) {
    openAuth("login");
    showNotice("Sign in to see your quiz history.");
    return;
  }
  document
    .querySelectorAll(".view")
    .forEach((section) =>
      section.classList.toggle("active", section.id === `view-${view}`),
    );
  document
    .querySelectorAll(".nav-item[data-view]")
    .forEach((button) =>
      button.classList.toggle("active", button.dataset.view === view),
    );
  $("#pageCrumb").textContent = viewTitles[view] || "Overview";
  if (view === "browse") renderBrowse();
  if (view === "history") loadHistory();
  if (view === "create") resetCreatePageIfNeeded();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function openAuth(tab = "login") {
  go("auth");
  renderAuthForm(tab);
}
function cardMarkup(quiz, index = 0) {
  const colors = ["", "b2", "b3"];
  const desc =
    quiz.description ||
    "A short quiz to test your understanding and learn something new.";
  const owner = state.user && Number(quiz.creator_id) === Number(state.user.id);
  return `<article class="quiz-card"><div class="quiz-card-top"><span class="quiz-badge ${colors[index % 3]}">${["▤", "✦", "◈"][index % 3]}</span>${owner ? `<span class="quiz-meta">YOUR QUIZ</span>` : ""}</div><h3>${escapeHTML(quiz.title)}</h3><p>${escapeHTML(desc)}</p><div class="quiz-card-bottom"><span class="quiz-meta">Quiz #${quiz.id}</span><div class="card-actions"><button class="card-action" data-take="${quiz.id}">Take quiz →</button>${owner ? ` <button class="card-action" data-edit="${quiz.id}">Edit</button> <button class="card-action" data-delete="${quiz.id}">Delete</button>` : ""}</div></div></article>`;
}
function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
}
function renderQuizCards(target, quizzes) {
  target.innerHTML = quizzes.length
    ? quizzes.map(cardMarkup).join("")
    : `<div class="empty-state"><strong>No quizzes found yet</strong><span>Try another search, or create the first quiz.</span></div>`;
}
async function loadQuizzes() {
  try {
    state.quizzes = await api("/api/quizzes/");
    $("#apiStatus").textContent = "API connected";
    $("#apiStatus").previousElementSibling.style.background = "#29bd8c";
    renderQuizCards($("#homeQuizGrid"), state.quizzes.slice(0, 3));
    $("#statQuizzes").textContent = state.quizzes.length;
    renderBrowse();
  } catch (error) {
    $("#apiStatus").textContent = "API unavailable";
    $("#apiStatus").previousElementSibling.style.background = "#e36c77";
    $("#homeQuizGrid").innerHTML =
      `<div class="empty-state"><strong>Can't reach the backend</strong><span>${escapeHTML(error.message)} If the API is running, reload this page.</span></div>`;
    showNotice(error.message, "error");
  }
}
function renderBrowse() {
  const term = ($("#quizSearch")?.value || "").trim().toLowerCase();
  const filtered = state.quizzes.filter((quiz) =>
    `${quiz.title} ${quiz.description || ""}`.toLowerCase().includes(term),
  );
  if ($("#browseQuizGrid")) renderQuizCards($("#browseQuizGrid"), filtered);
  if ($("#browseCount"))
    $("#browseCount").textContent =
      `${filtered.length} quiz${filtered.length === 1 ? "" : "zes"}`;
}
async function loadHistory() {
  const area = $("#historyContent");
  if (!state.user) {
    area.innerHTML = `<div class="history-empty"><strong>Sign in to view your results</strong>Your attempts will be listed here.</div>`;
    return;
  }
  area.innerHTML = `<div class="history-empty">Loading your attempts…</div>`;
  try {
    state.attempts = await api(`/api/users/${state.user.id}/attempts`);
    const quizzes = state.quizzes;
    $("#statAttempts").textContent = state.attempts.length;
    const avg = state.attempts.length
      ? Math.round(
          state.attempts.reduce(
            (sum, item) => sum + (item.score / item.total_questions) * 100,
            0,
          ) / state.attempts.length,
        )
      : 0;
    $("#statAverage").textContent = state.attempts.length ? `${avg}%` : "—";
    if (!state.attempts.length) {
      area.innerHTML = `<div class="history-empty"><strong>No attempts yet</strong>Take a quiz and your score will appear here.</div>`;
      return;
    }
    area.innerHTML = state.attempts
      .map((attempt) => {
        const quiz = quizzes.find((item) => item.id === attempt.quiz_id);
        const date = attempt.attempted_at
          ? new Date(attempt.attempted_at).toLocaleDateString()
          : "Completed";
        return `<div class="history-row"><div><strong>${escapeHTML(quiz?.title || `Quiz #${attempt.quiz_id}`)}</strong><small>${escapeHTML(date)} · Attempt #${attempt.id}</small></div><div class="history-date"><small>${attempt.score} / ${attempt.total_questions} correct</small></div><div class="score-pill">${attempt.total_questions ? Math.round((attempt.score / attempt.total_questions) * 100) : 0}% score</div></div>`;
      })
      .join("");
  } catch (error) {
    area.innerHTML = `<div class="history-empty"><strong>Couldn't load your results</strong>${escapeHTML(error.message)}</div>`;
  }
}

function renderAuthForm(tab = "login") {
  document
    .querySelectorAll(".auth-tab")
    .forEach((button) =>
      button.classList.toggle("active", button.dataset.auth === tab),
    );
  const register = tab === "register";
  $("#authFormArea").innerHTML =
    `<form id="authForm"novalidate="novalidate">${register ? `<label class="field-label" for="authName">Full name</label><input class="field" id="authName" name="full_name" minlength="2" placeholder="Your name">` : ""}<label class="field-label" for="authEmail">Email address</label><input class="field" id="authEmail" name="email" type="email" autocomplete="email" placeholder="you@example.com"><label class="field-label" for="authPassword">Password</label><input class="field" id="authPassword" name="password" type="password" minlength="8"  autocomplete="${register ? "new-password" : "current-password"}" placeholder="At least 8 characters"><button class="button button-primary full-width" type="submit">${register ? "Create account" : "Sign in"} <span>→</span></button><p class="auth-switch">${register ? "Already have an account?" : "New to Quizly?"} <button type="button" data-auth-switch="${register ? "login" : "register"}">${register ? "Sign in" : "Create an account"}</button></p></form>`;
  $("#authForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      if (register) {
        const created = await api("/api/auth/register", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        saveUser(created);
        showNotice(
          "Account created. You're signed in on this device.",
          "success",
        );
      } else {
        const result = await api("/api/auth/login", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        saveUser(result.user);
        showNotice("Welcome back!", "success");
      }
      go("home");
      loadQuizzes();
    } catch (error) {
      errorMessage(error);
    }
  });
}

function resetCreatePageIfNeeded() {
  updateUserHeader();
  if (state.createdQuizId) {
    renderQuestionBuilder();
  }
}
$("#quizForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.user) {
    openAuth();
    return;
  }
  const payload = {
    title: $("#quizTitle").value.trim(),
    description: $("#quizDescription").value.trim() || null,
    creator_id: Number(state.user.id),
  };
  try {
    const quiz = await api("/api/quizzes/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    state.createdQuizId = quiz.id;
    state.createdQuiz = quiz;
    state.questionCount = 0;
    showNotice("Quiz created. Add your first question below.", "success");
    renderQuestionBuilder();
    loadQuizzes();
  } catch (error) {
    errorMessage(error);
  }
});
function renderQuestionBuilder() {
  const area = $("#questionBuilderContent");
  area.innerHTML = `<div class="builder-success"><div class="notice show success">Quiz #${state.createdQuizId} · ${escapeHTML(state.createdQuiz?.title || "New quiz")}</div><div id="questionForms"></div><button class="add-question" id="addQuestionButton">＋ Add another question</button><div class="builder-actions"><button class="button button-primary" id="finishQuizButton">Finish quiz <span>→</span></button></div></div>`;
  addQuestionForm();
  $("#addQuestionButton").addEventListener("click", addQuestionForm);
  $("#finishQuizButton").addEventListener("click", () => {
    state.createdQuizId = null;
    state.createdQuiz = null;
    $("#quizForm").reset();
    $("#questionForms").innerHTML = "";
    go("browse");
    showNotice("Your quiz is ready in the quiz library.", "success");
  });
}
function addQuestionForm() {
  const form = document.createElement("form");
  form.className = "question-form";
  const number = $("#questionForms").children.length + 1;
  const radioGroupName = `correct-answer-${Date.now()}-${number}`;
  form.innerHTML = `<div class="question-form-head"><strong>Question ${number}</strong><button type="button" class="remove-question">Remove</button></div><label class="field-label">Question text</label><textarea class="field q-text" rows="2" required placeholder="Enter your question"></textarea><label class="field-label">Answer options <span>(select the correct answer)</span></label><div class="options-area">${[
    0, 1, 2, 3,
  ]
    .map(
      (i) => `<div class="option-row"><input class="field option-text"
     type="text" ${i < 2 ? "required" : ""} placeholder="Option ${String.fromCharCode(65 + i)}"><label class="correct-choice"><input type="radio" name="${radioGroupName}"  value="${i}"
    ${i === 0 ? "checked" : ""}> Correct</label></div>`,
    )
    .join(
      "",
    )}</div><button class="button button-primary full-width" type="submit">Save question</button>`;
  form
    .querySelector(".remove-question")
    .addEventListener("click", () => form.remove());
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const optionInputs = [...form.querySelectorAll(".option-text")];
    const options = optionInputs
      .map((input) => input.value.trim())
      .filter(Boolean);
    if (options.length < 2) {
      showNotice("Enter at least two answer options.", "error");
      return;
    }
    const checked = form.querySelector("input[type=radio]:checked");
    const originalIndex = Number(checked.value);
    const correctText = optionInputs[originalIndex].value.trim();
    const correctIndex = options.indexOf(correctText);
    if (!correctText || correctIndex < 0) {
      showNotice("Fill in the option marked as correct.", "error");
      return;
    }
    try {
      await api(`/api/quizzes/${state.createdQuizId}/questions`, {
        method: "POST",
        body: JSON.stringify({
          question_text: form.querySelector(".q-text").value.trim(),
          options,
          correct_option_index: correctIndex,
        }),
      });
      state.questionCount++;
      showNotice("Question saved.", "success");
      form.reset();
      form
        .querySelectorAll(".option-text")
        .forEach((input, index) => (input.value = ""));
      form.querySelector("input[type=radio]").checked = true;
    } catch (error) {
      errorMessage(error);
    }
  });
  $("#questionForms").append(form);
}

async function startQuiz(quizId) {
  try {
    const quiz = await api(`/api/quizzes/${quizId}`);
    const questions = await api(`/api/quizzes/${quizId}/questions`);
    if (!questions.length) {
      showNotice("This quiz does not have any questions yet.", "error");
      return;
    }
    state.activeQuiz = quiz;
    state.questions = questions;
    state.answers = {};
    state.questionIndex = 0;
    renderTakeQuiz();
    go("quiz");
  } catch (error) {
    errorMessage(error);
  }
}
function renderTakeQuiz() {
  const quiz = state.activeQuiz;
  const q = state.questions[state.questionIndex];
  const index = state.questionIndex;
  const chosen = state.answers[q.id];
  $("#quizTakeContent").innerHTML =
    `<div class="quiz-page-head"><div><p class="eyebrow">QUIZ IN PROGRESS</p><h1>${escapeHTML(quiz.title)}</h1><p class="lead">${escapeHTML(quiz.description || "Take your time and choose the best answer.")}</p></div><button class="text-button" data-action="go-browse">Exit quiz ×</button></div><div class="question-display panel"><div class="question-number">QUESTION ${index + 1} OF ${state.questions.length}</div><div class="quiz-progress"><span style="width:${((index + 1) / state.questions.length) * 100}%"></span></div><h2>${escapeHTML(q.question_text)}</h2><div class="answers-list">${q.options.map((option) => `<label class="answer-option ${chosen === option.id ? "selected" : ""}"><input type="radio" name="answer" value="${option.id}" ${chosen === option.id ? "checked" : ""}><span>${escapeHTML(option.option_text)}</span></label>`).join("")}</div><div class="quiz-controls"><button class="button" id="previousQuestion" ${index === 0 ? "disabled" : ""} style="background:#f2f1fa;color:#77778e">← Previous</button><button class="button button-primary" id="nextQuestion">${index === state.questions.length - 1 ? "Submit answers" : "Next question →"}</button></div></div>`;
  $("#quizTakeContent")
    .querySelectorAll("input[name=answer]")
    .forEach((input) =>
      input.addEventListener("change", () => {
        state.answers[q.id] = Number(input.value);
        renderTakeQuiz();
      }),
    );
  $("#previousQuestion").addEventListener("click", () => {
    state.questionIndex--;
    renderTakeQuiz();
  });
  $("#nextQuestion").addEventListener("click", async () => {
    if (index < state.questions.length - 1) {
      state.questionIndex++;
      renderTakeQuiz();
      return;
    }
    if (!state.user) {
      showNotice(
        "Sign in before submitting so your result can be saved.",
        "error",
      );
      openAuth("login");
      return;
    }
    const answers = state.questions.map((question) => ({
      question_id: question.id,
      selected_option_id: state.answers[question.id] ?? null,
    }));
    try {
      const result = await api(`/api/quizzes/${quiz.id}/submit`, {
        method: "POST",
        body: JSON.stringify({ user_id: Number(state.user.id), answers }),
      });
      state.lastResult = result;
      renderResult(result);
      go("result");
      loadHistory();
    } catch (error) {
      errorMessage(error);
    }
  });
}
function renderResult(result) {
  const percent = result.total_questions
    ? Math.round((result.score / result.total_questions) * 100)
    : 0;
  $("#resultContent").innerHTML =
    `<div class="panel"><div class="result-hero"><div class="result-ring">${percent}%</div><p class="eyebrow">ASSESSMENT COMPLETE</p><h1>Well done for showing up.</h1><p>Your result has been saved to your quiz history.</p><div class="result-details"><div class="result-detail"><strong>${result.score}</strong><span>Correct answers</span></div><div class="result-detail"><strong>${result.total_questions}</strong><span>Total questions</span></div><div class="result-detail"><strong>${percent}%</strong><span>Your score</span></div></div><div class="result-actions"><button class="button button-primary" data-action="go-browse">Explore more quizzes</button><button class="button" style="background:#f1f0fa;color:#77778f" data-action="go-history">View my results</button></div></div></div>`;
}
async function editQuiz(quizId) {
  const quiz = state.quizzes.find((item) => item.id === Number(quizId));
  if (!quiz) return;
  const title = prompt("Update quiz title:", quiz.title);
  if (title === null) return;
  const description = prompt(
    "Update quiz description:",
    quiz.description || "",
  );
  if (description === null) return;
  if (title.trim().length < 2) {
    showNotice("Quiz title must contain at least two characters.", "error");
    return;
  }
  try {
    await api(`/api/quizzes/${quiz.id}`, {
      method: "PUT",
      body: JSON.stringify({
        title: title.trim(),
        description: description.trim() || null,
      }),
    });
    showNotice("Quiz updated.", "success");
    await loadQuizzes();
  } catch (error) {
    errorMessage(error);
  }
}
async function deleteQuiz(quizId) {
  const quiz = state.quizzes.find((item) => item.id === Number(quizId));
  if (!quiz) return;
  if (
    !confirm(
      `Delete “${quiz.title}”? Its questions and recorded attempts will also be deleted.`,
    )
  )
    return;
  try {
    await api(`/api/quizzes/${quiz.id}`, { method: "DELETE" });
    showNotice("Quiz deleted.", "success");
    await loadQuizzes();
  } catch (error) {
    errorMessage(error);
  }
}

document.addEventListener("click", (event) => {
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    go(viewButton.dataset.view);
    return;
  }
  const action = event.target.closest("[data-action]");
  if (action) {
    const map = {
      "go-create": "create",
      "go-browse": "browse",
      "go-history": "history",
    };
    go(map[action.dataset.action] || "home");
    return;
  }
  const take = event.target.closest("[data-take]");
  if (take) {
    startQuiz(take.dataset.take);
    return;
  }
  const edit = event.target.closest("[data-edit]");
  if (edit) {
    editQuiz(edit.dataset.edit);
    return;
  }
  const del = event.target.closest("[data-delete]");
  if (del) {
    deleteQuiz(del.dataset.delete);
    return;
  }
  const authSwitch = event.target.closest("[data-auth-switch]");
  if (authSwitch) {
    renderAuthForm(authSwitch.dataset.authSwitch);
    return;
  }
  const authTab = event.target.closest("[data-auth]");
  if (authTab) {
    renderAuthForm(authTab.dataset.auth);
    return;
  }
});
$("#accountNav").addEventListener("click", () => {
  if (state.user) {
    if (confirm("Sign out of Quizly on this browser?")) {
      saveUser(null);
      showNotice("You have signed out.", "info");
      go("home");
    }
  } else openAuth("login");
});
$("#quizSearch").addEventListener("input", renderBrowse);
updateUserHeader();
renderAuthForm("login");
loadQuizzes().then(() => {
  if (state.user) {
    loadHistory().catch(() => {});
  }
});

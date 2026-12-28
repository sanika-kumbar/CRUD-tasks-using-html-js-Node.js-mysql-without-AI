const form = document.getElementById("user-form");
const userList = document.getElementById("user-list");
const notice = document.getElementById("notice");
const submitButton = document.getElementById("submit-button");
const cancelButton = document.getElementById("cancel-edit");
const passwordInput = document.getElementById("password");
const passwordHint = document.getElementById("password-hint");
const userCount = document.getElementById("user-count");

let editingId = null;
let noticeTimer;

async function request(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: { "Content-Type": "application/json", ...options.headers },
    });
  } catch {
    throw new Error("Could not reach the server. Make sure node server.js is running.");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(result.message || "The request could not be completed.");
  }
  return result;
}

function showNotice(message, type = "success") {
  window.clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.className = `notice notice-${type}`;
  notice.hidden = false;
  noticeTimer = window.setTimeout(() => {
    notice.hidden = true;
  }, 5000);
}

function addTextElement(parent, tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

function renderUsers(users) {
  userList.replaceChildren();
  userCount.textContent = `${users.length} ${users.length === 1 ? "person" : "people"}`;

  if (users.length === 0) {
    addTextElement(userList, "p", "empty-state", "No accounts yet. Create the first one here.");
    return;
  }

  users.forEach((user) => {
    const card = document.createElement("article");
    card.className = "user-card";

    const identity = document.createElement("div");
    identity.className = "user-identity";
    const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
    addTextElement(identity, "span", "avatar", initials);
    const details = document.createElement("div");
    details.className = "user-details";
    addTextElement(details, "h3", "user-name", `${user.firstName} ${user.lastName}`);
    addTextElement(details, "p", "user-email", user.emailId);
    identity.append(details);
    card.append(identity);

    const actions = document.createElement("div");
    actions.className = "user-actions";
    const editButton = addTextElement(actions, "button", "icon-button", "Edit");
    editButton.type = "button";
    editButton.dataset.action = "edit";
    editButton.dataset.id = user.id;
    editButton.setAttribute("aria-label", `Edit ${user.firstName} ${user.lastName}`);

    const deleteButton = addTextElement(actions, "button", "icon-button icon-button-delete", "Delete");
    deleteButton.type = "button";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.id = user.id;
    deleteButton.setAttribute("aria-label", `Delete ${user.firstName} ${user.lastName}`);
    card.append(actions);
    userList.append(card);
  });
}

async function loadUsers() {
  userList.replaceChildren();
  addTextElement(userList, "p", "empty-state", "Loading accounts…");
  try {
    const result = await request("/api/users");
    renderUsers(result.users);
  } catch (error) {
    userList.replaceChildren();
    addTextElement(userList, "p", "empty-state empty-state-error", error.message);
    showNotice(error.message, "error");
  }
}

function resetForm() {
  form.reset();
  editingId = null;
  form.elements.password.required = true;
  passwordInput.placeholder = "At least 8 characters";
  passwordHint.textContent = "Use 8 or more characters.";
  document.getElementById("form-title").textContent = "Create an account";
  submitButton.textContent = "Create account";
  cancelButton.hidden = true;
}

function startEditing(user) {
  editingId = user.id;
  form.elements.firstName.value = user.firstName;
  form.elements.lastName.value = user.lastName;
  form.elements.emailId.value = user.emailId;
  passwordInput.value = "";
  passwordInput.required = false;
  passwordInput.placeholder = "Leave blank to keep current password";
  passwordHint.textContent = "Leave blank to keep the current password, or enter a new one (8+ characters).";
  document.getElementById("form-title").textContent = "Update account";
  submitButton.textContent = "Save changes";
  cancelButton.hidden = false;
  form.elements.firstName.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const formData = new FormData(form);
  const user = {
    firstName: String(formData.get("firstName")).trim(),
    lastName: String(formData.get("lastName")).trim(),
    emailId: String(formData.get("emailId")).trim(),
  };
  const password = String(formData.get("password"));
  if (password) user.password = password;

  if (!user.firstName || !user.lastName) {
    showNotice("First and last name cannot be blank.", "error");
    return;
  }
  if (!editingId && !password) {
    showNotice("Enter a password to create an account.", "error");
    return;
  }
  if (password && (password.length < 8 || password.length > 128)) {
    showNotice("Password must be between 8 and 128 characters.", "error");
    return;
  }

  submitButton.disabled = true;
  try {
    const result = await request(
      editingId ? `/api/users/${editingId}` : "/api/users",
      {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(user),
      },
    );
    showNotice(result.message);
    resetForm();
    await loadUsers();
  } catch (error) {
    showNotice(error.message, "error");
  } finally {
    submitButton.disabled = false;
  }
});

cancelButton.addEventListener("click", resetForm);

userList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = Number(button.dataset.id);
  if (button.dataset.action === "edit") {
    try {
      const result = await request(`/api/users/${id}`);
      startEditing(result.user);
    } catch (error) {
      showNotice(error.message, "error");
    }
    return;
  }

  if (button.dataset.action === "delete") {
    const card = button.closest(".user-card");
    const name = card.querySelector(".user-name").textContent;
    if (!window.confirm(`Delete the account for ${name}? This cannot be undone.`)) return;

    button.disabled = true;
    try {
      const result = await request(`/api/users/${id}`, { method: "DELETE" });
      showNotice(result.message);
      if (editingId === id) resetForm();
      await loadUsers();
    } catch (error) {
      button.disabled = false;
      showNotice(error.message, "error");
    }
  }
});

loadUsers();

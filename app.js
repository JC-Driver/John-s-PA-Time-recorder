// pasting the google script web app URL here
// use /exec url not /dev
const APPS_SCRIPT_URL = "";

// making variables for the HTML buttons and elements
const recordBtn = document.getElementById("recordBtn");
const clearSheetBtn = document.getElementById("clearSheetBtn");
const undoBtn = document.getElementById("undoBtn");
const statusEl = document.getElementById("status");
const logBody = document.getElementById("logBody");

// making a list that stores times recorded during this page session
// this information is only stored in memory and disappears when the page closes
let sessionTimes = [];

// making a function that changes the status message
function setStatus(message) {
  statusEl.textContent = message;
}

// making a function that prevents HTML code from being inserted into the table
function escapeHtml(value) {
  const characters = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  };

  return String(value).replace(/[&<>"']/g, character => characters[character]);
}

// making a function that adds a zero before numbers below 10
// for example, 7 becomes 07
function pad(number) {
  return number < 10 ? "0" + number : String(number);
}

// making a function that formats the date in the European format
// the final format is DD/MM/YYYY HH:MM:SS
function formatEuropean(date) {
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();

  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());

  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

// making a function that displays all session times in the table
function renderTable() {
  // clearing the current table before rebuilding it
  logBody.innerHTML = "";

  // looping through every recorded time
  sessionTimes.forEach((time, index) => {
    const row = document.createElement("tr");

    // adding the record number and recorded time to the row
    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${escapeHtml(time)}</td>
    `;

    logBody.appendChild(row);
  });

  // disabling the undo button when there are no recorded times
  undoBtn.disabled = sessionTimes.length === 0;
}

// making a function that checks whether the Apps Script URL is valid
function hasValidAppsScriptUrl() {
  return APPS_SCRIPT_URL.includes("/exec");
}

// making a function that sends information to Apps Script
// a hidden form and iframe are used to avoid CORS problems
function postWithoutCors(fields) {
  const iframe = document.getElementById("hidden_iframe");

  // showing an error if the hidden iframe is missing from the HTML
  if (!iframe) {
    throw new Error(
      'Missing <iframe id="hidden_iframe"> in index.html'
    );
  }

  // creating the form that will send the data
  const form = document.createElement("form");
  form.method = "POST";
  form.action = APPS_SCRIPT_URL;
  form.target = iframe.name;

  // looping through the data and adding each value to the form
  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement("input");

    input.type = "hidden";
    input.name = name;
    input.value = value;

    form.appendChild(input);
  });

  // temporarily adding the form to the page
  document.body.appendChild(form);

  // sending the form to Apps Script
  form.submit();

  // removing the form after it has been submitted
  form.remove();
}

// recording a new time when the record button is clicked
recordBtn.addEventListener("click", () => {
  // checking that an Apps Script deployment URL has been entered
  if (!hasValidAppsScriptUrl()) {
    setStatus("Apps Script URL must end with /exec (not /dev).");
    return;
  }

  // temporarily disabling the button to prevent repeated clicks
  recordBtn.disabled = true;

  try {
    // getting and formatting the current date and time
    const time = formatEuropean(new Date());

    // sending the new time to the online Google Sheet
    postWithoutCors({
      action: "log",
      time: time
    });

    // adding the newest time to the beginning of the session list
    sessionTimes.unshift(time);

    // updating the table
    renderTable();

    // showing a successful status message
    setStatus(`Logged online: ${time}`);
  } catch (error) {
    // showing an error if the request cannot be sent
    setStatus(`Failed to send: ${error.message}`);
  } finally {
    // enabling the record button again
    recordBtn.disabled = false;
  }
});

// removing the most recently recorded time when undo is clicked
undoBtn.addEventListener("click", () => {
  // stopping the function when there is nothing to undo
  if (sessionTimes.length === 0) {
    return;
  }

  // selecting the most recent time from this session
  const timeToUndo = sessionTimes[0];

  // asking the user to confirm the undo
  const confirmed = confirm(
    "Undo the last recorded time from THIS session?\n\n" +
    `This will remove: ${timeToUndo}`
  );

  // stopping the function if the user selects cancel
  if (!confirmed) {
    return;
  }

  // temporarily disabling the undo button
  undoBtn.disabled = true;

  try {
    // asking Apps Script to remove the latest online entry
    postWithoutCors({
      action: "undo"
    });

    // removing the latest time from the session list
    sessionTimes.shift();

    // updating the table
    renderTable();

    // showing a successful status message
    setStatus(`Undone: ${timeToUndo}`);
  } catch (error) {
    // showing an error and restoring the correct button state
    setStatus(`Failed to undo: ${error.message}`);
    renderTable();
  }
});

// clearing the online sheet when the clear button is clicked
clearSheetBtn.addEventListener("click", () => {
  // checking that an Apps Script deployment URL has been entered
  if (!hasValidAppsScriptUrl()) {
    setStatus("Apps Script URL must end with /exec (not /dev).");
    return;
  }

  // asking to confirm wether or not that all online records should be removed
  const confirmed = confirm(
    "This will clear ALL logged times in the online Google Sheet.\n\n" +
    "It will keep whatever is in cell A1.\n\n" +
    "Continue?"
  );

  // stopping the function if the user selects cancel
  if (!confirmed) {
    return;
  }

  // temporarily disabling the clear button
  clearSheetBtn.disabled = true;

  try {
    // asking Apps Script to clear the online Google Sheet
    postWithoutCors({
      action: "clear"
    });

    // clearing all times stored during this page session
    sessionTimes = [];

    // updating the table
    renderTable();

    // showing a successful status message
    setStatus("Cleared online sheet (A1 preserved).");
  } catch (error) {
    // showing an error if the request cannot be sent
    setStatus(`Failed to clear: ${error.message}`);
  } finally {
    // enabling the clear button again
    clearSheetBtn.disabled = false;
  }
});

// displaying the empty table when the page first loads
renderTable();

// showing the starting status message
setStatus("Ready.");
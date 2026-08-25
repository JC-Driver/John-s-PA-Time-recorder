// setting the name of the Google Sheet that stores the recorded times
const SHEET_NAME = "PA Times";

// making a function that runs whenever data is sent to the Apps Script using POST
function doPost(e) {
  // getting the correct sheet using the sheet name
  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(SHEET_NAME);

  // showing an error if the sheet cannot be found
  if (!sheet) {
    return text_("error: sheet not found");
  }

  // getting the requested action
  // if no action is provided, log is used by default
  const action = (e && e.parameter && e.parameter.action)
    ? e.parameter.action
    : "log";

  // clearing the sheet if the clear action is requested
  if (action === "clear") {
    clearSheetExceptA1_(sheet);
    return text_("cleared");
  }

  // deleting the most recent recorded row if undo is requested
  if (action === "undo") {
    const ok = deleteLastLogRow_(sheet);

    // returning a message depending on whether a row was deleted
    return text_(ok ? "undone" : "nothing_to_undo");
  }

  // getting the time sent from the webpage
  // if no time was sent, the current time is created instead
  const time = (e && e.parameter && e.parameter.time)
    ? e.parameter.time
    : formatEuropean_(new Date());

  // adding the recorded time to a new row in the sheet
  sheet.appendRow([time]);

  // returning a message showing that the time was logged
  return text_("logged");
}

// making a function that runs when the Apps Script URL is opened normally
function doGet() {
  // showing a message explaining that POST requests should be used
  return text_("OK — use POST (action=log|clear|undo).");
}

// making a function that clears everything except the first row
function clearSheetExceptA1_(sheet) {
  // getting the last row that contains information
  const lastRow = sheet.getLastRow();

  // getting the total number of columns in the sheet
  const lastCol = sheet.getMaxColumns();

  // stopping the function if there is nothing below row 1
  if (lastRow <= 1) {
    return;
  }

  // clearing all content from row 2 downwards
  // this keeps the contents of row 1 unchanged
  sheet
    .getRange(2, 1, lastRow - 1, lastCol)
    .clearContent();
}

// making a function that removes the most recently recorded row
function deleteLastLogRow_(sheet) {
  // finding the last row that contains information
  const lastRow = sheet.getLastRow();

  // stopping if there are no recorded rows below the first row
  if (lastRow <= 1) {
    return false;
  }

  // deleting the final row from the sheet
  sheet.deleteRow(lastRow);

  // returning true to show that a row was successfully deleted
  return true;
}

// making a function that formats a date in the European format
// the final format is DD/MM/YYYY HH:MM:SS
function formatEuropean_(d) {
  return (
    pad_(d.getDate()) + "/" +
    pad_(d.getMonth() + 1) + "/" +
    d.getFullYear() + " " +
    pad_(d.getHours()) + ":" +
    pad_(d.getMinutes()) + ":" +
    pad_(d.getSeconds())
  );
}

// making a function that adds a zero before numbers below 10
// for example, 7 becomes 07
function pad_(n) {
  return n < 10 ? "0" + n : String(n);
}

// making a function that creates a plain text response
// this is used to send simple messages back from Apps Script
function text_(s) {
  return ContentService
    .createTextOutput(String(s))
    .setMimeType(ContentService.MimeType.TEXT);
}
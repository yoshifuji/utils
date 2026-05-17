/**
 * Google Sheets の全シートを TSV に変換し、ZIP で一括ダウンロードする GAS。
 *
 * 使い方:
 * 1. この内容を Apps Script に貼り付ける。
 * 2. スプレッドシートに紐づく Apps Script なら SPREADSHEET_ID は空のままでOK。
 * 3. スタンドアロンの Apps Script で使う場合は SPREADSHEET_ID に対象シートIDを入れる。
 * 4. スプレッドシートを開き直し、メニュー「TSV Export」から実行する。
 */
const SPREADSHEET_ID = '';
const ZIP_FILE_NAME = 'sheets-tsv.zip';
const INCLUDE_UTF8_BOM = false;

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('TSV Export')
    .addItem('全シートをTSVでダウンロード', 'showDownloadDialog')
    .addToUi();
}

function showDownloadDialog() {
  const payload = createAllSheetsTsvZipPayload();
  const html = HtmlService.createHtmlOutput(buildDownloadHtml(payload))
    .setWidth(420)
    .setHeight(180);

  SpreadsheetApp.getUi().showModalDialog(html, 'TSV Download');
}

function createAllSheetsTsvZipPayload() {
  const spreadsheet = getTargetSpreadsheet();
  const blobs = spreadsheet.getSheets().map((sheet) => {
    const tsv = valuesToTsv(sheet.getDataRange().getDisplayValues());
    const fileName = `${sanitizeFileName(sheet.getName())}.tsv`;
    const content = INCLUDE_UTF8_BOM ? `\uFEFF${tsv}` : tsv;

    return Utilities.newBlob(content, 'text/tab-separated-values', fileName);
  });

  const zipBlob = Utilities.zip(blobs, ZIP_FILE_NAME);

  return {
    fileName: ZIP_FILE_NAME,
    mimeType: zipBlob.getContentType(),
    base64: Utilities.base64Encode(zipBlob.getBytes()),
  };
}

function getTargetSpreadsheet() {
  if (SPREADSHEET_ID) {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  }

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error('対象のスプレッドシートが見つかりません。SPREADSHEET_ID を設定してください。');
  }

  return spreadsheet;
}

function valuesToTsv(values) {
  return values
    .map((row) => row.map(escapeTsvField).join('\t'))
    .join('\r\n');
}

function escapeTsvField(value) {
  const text = value == null ? '' : String(value);

  if (!/[\t\r\n"]/.test(text)) {
    return text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function sanitizeFileName(name) {
  const sanitized = String(name)
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/[\u0000-\u001f]/g, '_')
    .trim();

  return sanitized || 'sheet';
}

function buildDownloadHtml(payload) {
  const safeFileName = escapeHtml(payload.fileName);
  const dataUrl = `data:${payload.mimeType};base64,${payload.base64}`;

  return `
<!doctype html>
<html>
  <head>
    <base target="_top">
    <style>
      body {
        font-family: Arial, sans-serif;
        margin: 20px;
      }
      a {
        display: inline-block;
        padding: 10px 14px;
        border-radius: 4px;
        background: #1a73e8;
        color: #fff;
        text-decoration: none;
      }
      p {
        color: #444;
        font-size: 13px;
      }
    </style>
  </head>
  <body>
    <a id="download" href="${dataUrl}" download="${safeFileName}">ZIPをダウンロード</a>
    <p>ダウンロードが始まらない場合は、ボタンをクリックしてください。</p>
    <script>
      document.getElementById('download').click();
    </script>
  </body>
</html>`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

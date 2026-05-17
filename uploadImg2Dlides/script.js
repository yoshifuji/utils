const FOLDER_ID = '画像フォルダIDを入れる';
const PRESENTATION_ID = 'GoogleスライドIDを入れる';

function testDriveOnly() {
  Logger.log('Drive確認開始');
  const folder = DriveApp.getFolderById(FOLDER_ID);
  Logger.log('フォルダ名: ' + folder.getName());
}

function testSlidesOnly() {
  Logger.log('Slides確認開始');
  const presentation = SlidesApp.openById(PRESENTATION_ID);
  Logger.log('スライド名: ' + presentation.getName());
}

function importImagesAsSlidesByDriveApi() {
  Logger.log('処理開始');

  const presentation = SlidesApp.openById(PRESENTATION_ID);
  const pageWidth = presentation.getPageWidth();
  const pageHeight = presentation.getPageHeight();

  const files = listImageFilesByDriveApi_(FOLDER_ID);
  Logger.log(`対象画像数: ${files.length}`);

  if (files.length === 0) {
    Logger.log('対象画像が見つかりませんでした。PNG / JPEG / GIF のみ対象です。');
    return;
  }

  files.forEach((file, index) => {
    try {
      Logger.log(`処理中: ${index + 1} / ${files.length} - ${file.name}`);

      if (file.size && Number(file.size) >= 50 * 1024 * 1024) {
        Logger.log(`スキップ: ${file.name} は50MB以上です`);
        return;
      }

      const blob = fetchDriveFileBlob_(file);
      const slide = presentation.appendSlide(SlidesApp.PredefinedLayout.BLANK);
      const image = slide.insertImage(blob);

      fitImageToSlide_(image, pageWidth, pageHeight);

      Logger.log(`成功: ${file.name}`);

      // Google側の一時エラー対策
      Utilities.sleep(300);
    } catch (e) {
      Logger.log(`失敗: ${file.name}`);
      Logger.log(e.stack || e.message || e);
    }
  });

  Logger.log('処理完了');
}

function listImageFilesByDriveApi_(folderId) {
  const token = ScriptApp.getOAuthToken();
  const files = [];
  let pageToken = '';

  const q = `'${folderId}' in parents and trashed = false and (` +
    `mimeType = 'image/png' or ` +
    `mimeType = 'image/jpeg' or ` +
    `mimeType = 'image/gif'` +
    `)`;

  do {
    const params = {
      q: q,
      fields: 'nextPageToken, files(id, name, mimeType, size)',
      orderBy: 'name_natural',
      pageSize: '100',
      corpora: 'allDrives',
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true'
    };

    if (pageToken) {
      params.pageToken = pageToken;
    }

    const url = 'https://www.googleapis.com/drive/v3/files?' + toQueryString_(params);

    const response = UrlFetchApp.fetch(url, {
      method: 'get',
      headers: {
        Authorization: 'Bearer ' + token
      },
      muteHttpExceptions: true
    });

    const code = response.getResponseCode();
    const text = response.getContentText();

    if (code < 200 || code >= 300) {
      throw new Error(`Drive API files.list 失敗: HTTP ${code}\n${text}`);
    }

    const json = JSON.parse(text);
    files.push(...(json.files || []));
    pageToken = json.nextPageToken || '';
  } while (pageToken);

  return files;
}

function fetchDriveFileBlob_(file) {
  const token = ScriptApp.getOAuthToken();

  const url =
    'https://www.googleapis.com/drive/v3/files/' +
    encodeURIComponent(file.id) +
    '?alt=media&supportsAllDrives=true';

  const response = UrlFetchApp.fetch(url, {
    method: 'get',
    headers: {
      Authorization: 'Bearer ' + token
    },
    muteHttpExceptions: true
  });

  const code = response.getResponseCode();

  if (code < 200 || code >= 300) {
    throw new Error(
      `画像取得失敗: ${file.name} / HTTP ${code}\n${response.getContentText()}`
    );
  }

  return response.getBlob()
    .setName(file.name)
    .setContentType(file.mimeType);
}

function fitImageToSlide_(image, pageWidth, pageHeight) {
  const imgWidth = image.getWidth();
  const imgHeight = image.getHeight();

  const scale = Math.min(pageWidth / imgWidth, pageHeight / imgHeight);

  const newWidth = imgWidth * scale;
  const newHeight = imgHeight * scale;

  image
    .setWidth(newWidth)
    .setHeight(newHeight)
    .setLeft((pageWidth - newWidth) / 2)
    .setTop((pageHeight - newHeight) / 2);
}

function toQueryString_(params) {
  return Object.keys(params)
    .map(key => encodeURIComponent(key) + '=' + encodeURIComponent(params[key]))
    .join('&');
}
# utils

Google Apps Script で使う小さなユーティリティ集です。

## フォルダ一覧

| フォルダ | 機能 |
| --- | --- |
| `downloadTsvFromSheets` | Google スプレッドシート内の全シートを TSV ファイルに変換し、ZIP で一括ダウンロードします。 |
| `uploadImg2Dlides` | Google Drive フォルダ内の画像を Google スライドへ 1 枚ずつ追加します。 |

## `downloadTsvFromSheets`

### 機能

Google スプレッドシートの全シートを対象に、各シートを 1 つの `.tsv` ファイルとして出力し、まとめて `sheets-tsv.zip` としてダウンロードします。

主な処理内容:

- 各シートの表示値を TSV 形式へ変換
- シート名をファイル名に使用
- ファイル名に使えない文字を `_` に置換
- タブ、改行、ダブルクォートを含むセル値を TSV 用にエスケープ
- 必要に応じて UTF-8 BOM を付与可能

### 使い方

1. Google スプレッドシートを開きます。
2. メニューから `拡張機能` > `Apps Script` を開きます。
3. `downloadTsvFromSheets/script.js` の内容を Apps Script エディタに貼り付けます。
4. スプレッドシートに紐づく Apps Script として使う場合は、`SPREADSHEET_ID` を空のままにします。
5. スタンドアロンの Apps Script として使う場合は、`SPREADSHEET_ID` に対象スプレッドシートの ID を設定します。
6. Apps Script を保存します。
7. スプレッドシートを開き直します。
8. 追加されたメニュー `TSV Export` > `全シートをTSVでダウンロード` を実行します。
9. 表示されたダイアログから ZIP ファイルをダウンロードします。

### 設定項目

```js
const SPREADSHEET_ID = '';
const ZIP_FILE_NAME = 'sheets-tsv.zip';
const INCLUDE_UTF8_BOM = false;
```

- `SPREADSHEET_ID`: 対象スプレッドシートの ID。スプレッドシートに紐づく Apps Script では空で使用できます。
- `ZIP_FILE_NAME`: ダウンロードする ZIP ファイル名。
- `INCLUDE_UTF8_BOM`: `true` にすると TSV の先頭に UTF-8 BOM を付与します。Excel で文字化けする場合に有効です。

### 注意点

- 出力される値は `getDisplayValues()` の結果です。数式そのものではなく、シート上に表示されている値が出力されます。
- 空のシートも TSV ファイルとして出力対象になります。
- ブラウザや組織設定によっては、自動ダウンロードがブロックされる場合があります。その場合はダイアログ内のボタンをクリックしてください。

## `uploadImg2Dlides`

### 機能

Google Drive の指定フォルダ内にある画像ファイルを取得し、指定した Google スライドの末尾に 1 画像 1 スライドで追加します。

主な処理内容:

- Google Drive フォルダ内の PNG / JPEG / GIF を取得
- 共有ドライブ内のファイルにも対応
- ファイル名の自然順で画像を取得
- 50 MB 以上の画像をスキップ
- 各画像を空白スライドに挿入
- 画像の縦横比を保ったまま、スライド内に収まるよう中央配置
- 画像ごとの成功、失敗、スキップをログ出力

### 使い方

1. Google Apps Script プロジェクトを作成します。
2. `uploadImg2Dlides/script.js` の内容を Apps Script エディタに貼り付けます。
3. `uploadImg2Dlides/appsscript.json` の `oauthScopes` を Apps Script プロジェクトのマニフェストに反映します。
4. `FOLDER_ID` に画像が入っている Google Drive フォルダ ID を設定します。
5. `PRESENTATION_ID` に画像を追加したい Google スライドの ID を設定します。
6. まず `testDriveOnly` を実行し、Drive フォルダへアクセスできることを確認します。
7. 次に `testSlidesOnly` を実行し、Google スライドへアクセスできることを確認します。
8. 問題がなければ `importImagesAsSlidesByDriveApi` を実行します。
9. 実行ログで処理結果を確認します。

### 設定項目

```js
const FOLDER_ID = '画像フォルダIDを入れる';
const PRESENTATION_ID = 'GoogleスライドIDを入れる';
```

- `FOLDER_ID`: 画像ファイルが保存されている Google Drive フォルダの ID。
- `PRESENTATION_ID`: 画像を追加する Google スライドの ID。

### Apps Script マニフェスト

`appsscript.json` では次の権限を使用します。

```json
{
  "oauthScopes": [
    "https://www.googleapis.com/auth/drive.readonly",
    "https://www.googleapis.com/auth/presentations",
    "https://www.googleapis.com/auth/script.external_request"
  ]
}
```

- `drive.readonly`: Drive フォルダと画像ファイルの読み取りに使用します。
- `presentations`: Google スライドへのスライド追加と画像挿入に使用します。
- `script.external_request`: Drive API への HTTP リクエストに使用します。

### 対象ファイル

対象になる画像形式:

- PNG
- JPEG
- GIF

対象外:

- 50 MB 以上の画像
- 上記以外の MIME type のファイル
- ゴミ箱に入っているファイル

### 注意点

- 画像は既存スライドを置き換えず、プレゼンテーション末尾に追加されます。
- 大量の画像を処理する場合、Apps Script の実行時間上限に達することがあります。その場合は画像数を分けて実行してください。
- 画像の並び順は Drive API の `name_natural` に従います。必要に応じてファイル名に連番を付けてください。
- フォルダ名は `uploadImg2Dlides` ですが、処理内容は Google Slides への画像アップロードです。

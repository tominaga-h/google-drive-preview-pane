# Google Drive Preview Pane

[English](README.md) | 日本語

<img src="icons/icon128.png" width="64" align="right" alt="">

Google ドライブのファイル一覧で項目を選択すると、画面右側のパネルにそのファイルのプレビューを表示する Chrome 拡張機能です。ダブルクリックで開かなくても、選択を移動するだけで中身を次々に確認できます。

![Google ドライブでHTMLファイルを選択し、右側のパネルにページとして描画されている様子](images/screenshot.png)

## 機能

- **選択するだけでプレビュー** — クリックでも ↑↓ キーでの移動でも、選択中のファイルを右側に表示します。フォルダを選んだときはパネルを閉じます。
- **Drive 標準のプレビューに対応する形式** — PDF、画像、動画、Google ドキュメント / スプレッドシート / スライド、Office ファイルなど。
- **HTML ファイルの描画** — Drive 標準のプレビューでは描画されない HTML を、ページとして表示します（後述）。
- **複数アカウント対応** — `drive.google.com/drive/u/1/` のように 2 つ目以降のアカウントで開いていても、そのアカウントでファイルを取得します。
- **パネルの操作** — 左端のドラッグで幅を変更（幅は保存されます）、↗ で新しいタブに開く、✕ で閉じる。
- **ON / OFF** — ツールバーの拡張機能アイコンをクリックすると切り替わります。OFF のときはアイコンに「OFF」と表示されます。

## インストール

Chrome ウェブストアには公開していないため、Releases ページの zip からインストールします。

1. [最新のリリース](https://github.com/tominaga-h/google-drive-preview-pane/releases/latest)から `google-drive-preview-pane-<バージョン>.zip` をダウンロードします。
2. zip を展開し、できた `google-drive-preview-pane` フォルダを置いておく場所に移します。Chrome はこのフォルダから拡張機能を読み込むので、削除しないでください。
3. Chrome で `chrome://extensions` を開き、右上の「デベロッパー モード」をオンにします。
4. 「パッケージ化されていない拡張機能を読み込む」をクリックし、`google-drive-preview-pane` フォルダを選びます。
5. Google ドライブを開き（開いていた場合は再読み込みして）、ファイルを選択します。

### アップデート

1. 新しいバージョンの zip をダウンロードし、展開したファイルで `google-drive-preview-pane` フォルダの中身を置き換えます。
2. `chrome://extensions` でこの拡張機能の更新ボタン（↻）を押してから、ドライブのタブを再読み込みします。

## HTML ファイルのプレビューについて

HTML ファイルは、拡張機能がファイル本体を `drive.usercontent.google.com` から取得し、拡張機能内のサンドボックスページ（`viewer.html`）で描画します。

- サンドボックスページは独立した origin で動くため、HTML 内のスクリプトから Google ドライブのログイン情報や拡張機能の API にはアクセスできません。
- HTML 内のスクリプト（インライン・https の外部スクリプト）は実行されます。
- 相対パスで参照している画像や CSS（例: `./style.css`）は読み込まれません。HTML ファイル単体だけを表示します。
- 10MB を超える HTML は表示しません。

## 権限

| 権限 | 用途 |
| --- | --- |
| `storage` | ON / OFF の状態とパネルの幅を保存 |
| `https://drive.usercontent.google.com/*` | HTML ファイルの本体を取得 |
| `https://drive.google.com/*`（content script） | ファイル一覧の選択を検出し、パネルを表示 |

取得したファイルや閲覧履歴を外部に送信することはありません。

## 注意点

- Google ドライブの画面構造（HTML の属性など）を元に選択を検出しています。Google 側の画面変更で動かなくなることがあります。
- 複数のファイルを選択したときは、フォーカスのあるファイル（なければ最後に選択したファイル）を表示します。
- グリッド表示は動作確認していません。

## ファイル構成

```
manifest.json   拡張機能の設定（Manifest V3）
content.js      選択の検出とプレビューパネル
content.css     パネルの見た目、パネル表示中にドライブ本体の幅を縮める指定
background.js   ON / OFF の切り替え、HTML ファイルの取得
viewer.html     HTML ファイルを描画するサンドボックスページ
icons/          アイコン（icon.svg が元データ）
images/         README 用の画像
```

## ライセンス

[MIT License](LICENSE)

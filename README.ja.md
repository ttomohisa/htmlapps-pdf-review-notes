# PDF Review Notes

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-pdf-review-notes/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-pdf-review-notes/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-16624F)](https://ttomohisa.github.io/htmlapps-pdf-review-notes/)

[English README](README.md)

PDFの文章や図表にコメントを付けて、指摘した箇所に戻れます。元のPDFは変更しません。

[PDF Review Notesを開く](https://ttomohisa.github.io/htmlapps-pdf-review-notes/) · [ダウンロード](https://github.com/ttomohisa/htmlapps-pdf-review-notes/releases/latest)

[![PDFの本文と表にコメントを付けた画面](assets/screenshot.png)](https://ttomohisa.github.io/htmlapps-pdf-review-notes/)

JPEG 2000のスキャン画像や、UniJIS-UCS2の横書き・縦書きの日本語は、元のPDFを含むHTMLレポートでもオフラインで表示できます。スキャン画像にコメントを付けるには、文字選択ではなく矩形レビューを使ってください。

## コメントを付ける

1. **PDFを選択** でファイルを開きます。PCではドラッグ＆ドロップも使えます。
2. 文章を選びます。回転したページでも、文字の向きに沿って選べます。図表やスキャンしたページでは **矩形レビュー** を押し、PDFの上を指やマウスでなぞって囲みます。ふつうにスクロールするときは **矩形を終了** を押します。PCでは Shift キーを押しながらドラッグしても囲めます。
3. **修正 / 質問 / 要確認 / 良い / メモ** から種類を選び、コメントを書いて **追加** を押します。
4. 一覧でコメントを選ぶと、そのページの指摘箇所に戻ります。スマホでは画面下の **レビュー** で一覧を開きます。

状態や種類で絞り込み、ページ順か追加順に確認できます。**前のレビュー / 次のレビュー** もこの順で移動します。対応が済んだら **解決済みにする** を押します。誤って削除した直後は **元に戻す** で復元できます。

ページ番号を入力すると、そのページに移動します。横幅いっぱいで読みたいときは「幅」、大判の図面を一枚で見たいときは「全体表示」を選べます。手動では1〜300%で拡大・縮小できます。PCでは Ctrl＋ホイールでポインターの位置を中心に拡大・縮小できます。

## 保存と再開

レビューを追加・変更すると、すぐに自動保存を始めます。「自動保存済み」と時刻が出てから閉じてください。未保存のまま離れるとブラウザーが警告することがありますが、強制終了には間に合わない場合があります。同じブラウザーで同じPDFを開くと、保存したレビューが戻ります。

保存に失敗したときや別の端末で続けるときは、**全件JSON保存** を選びます。必要に応じてファイル名を変更し、**JSONを保存** を押してください。拡張子 `.json` は自動で付き、絞り込み中も全件が入ります。同じPDFを開いて **JSON読込** を押すと再開できます。読み込めるJSONは50 MiB、レビューは1万件までです。

表示倍率やページ、絞り込みを変えても保存済みのコメントは置き換わりません。別のタブでレビューが変わった場合や、保存済みレビューを読み出せなかった場合は、自動保存が止まります。このタブの変更をJSONに保存してからPDFを開き直してください。開き直すと端末の保存内容が戻ります。両方の変更を自動でまとめることはありません。不正なJSONを読み込んでも、表示中・保存済みのレビューは変わりません。

**保存削除** は、このPDFの保存データを消し、PDFを閉じるまで自動保存を止めます。画面上に残ったコメントは書き出せます。ブラウザーのデータを消した場合も保存データは失われます。

## レビューを共有する

**レビューを書き出す** で件数とファイル名を確認します。最初は **全件** が選ばれています。**表示中のみ** に切り替えると、絞り込みに一致するレビューだけをMarkdown・CSV・HTMLに書き出せます。

- **Markdown** はページごとに引用とコメントをまとめます。
- **CSV** はUTF-8（BOM付き）です。先頭の空白を除いて `=`、`+`、`-`、`@` で始まる値には、数式と解釈されにくいよう先頭に `'` を付けます。
- **HTML** はブラウザーで開けるレポートです。初期設定では原本PDF（64 MiB以下）と矩形レビューの切り抜き画像を含みます。受け取った人は原本を保存できます。**原本PDFと切り抜き画像を含めない** を使うと両方を外せます。片方だけ外すこともできます。引用、コメント、元のファイル名は残るので、共有前に確認してください。

HTMLレポートの圧縮は初期設定ではオフです。圧縮版を開くには、受け取り側のブラウザーが `DecompressionStream` に対応している必要があります。

## 対応環境と制限

- 現行のChrome、Edge、Firefox、Safariを対象にしています。ブラウザーのバージョンや保存設定によっては、自動保存や圧縮が使えません。
- 一度に1つ、250 MiB以下のPDFを開けます。100 MiBを超えると警告します。パスワード付きPDFやOCRには対応していません。
- 文字を選択できないページには矩形レビューを使ってください。フォントや文字コードによっては表示や選択範囲が原本と異なります。表示と切り抜き用のCanvasは最大1,000万画素です。

## オフライン利用とプライバシー

Web版では最初にHTMLを取得します。PDFやコメントは外部に送りません。解析・計測用の通信も行いません（`connect-src 'none'`）。オフラインではダウンロードした通常版または自己展開版のHTMLをブラウザーで開きます。自己展開版が開けないときは通常版を使ってください。

右上の **？** で「使い方と注意事項」を開き、末尾の **アプリ情報** を展開すると、バージョン、ビルド日時（UTC）、ライセンスを確認できます。

## 開発とリリース

Windowsで `build-standalone.bat` を実行します。初回は固定したPDF.jsの配布ファイルを取得し、SHA-256を検証します。`src/index.template.html` から通常版の `dist/index.html` と自己展開版の `dist/index.self-extract.html` を生成し、`pdf-review-notes.html` を同期します。

バージョンを上げた PR をマージすると、[公開ワークフロー](https://github.com/ttomohisa/htmlapps-pdf-review-notes/blob/f74e18dcc1e1b0b349a672e90b4f9d405dcd954c/.github/workflows/deploy-pages.yml)がマージコミットから一度だけビルドし、検証した通常版・圧縮版の HTML を Pages と GitHub Release の両方に公開します。ZIP には同じ HTML、依存関係のマニフェスト、ライセンスを収録します。配布ファイル 3 点は `SHA256SUMS.txt` で照合できます。PR の作成、直接 push、手動実行だけでは公開されません。[公開条件と再実行手順](https://github.com/ttomohisa/htmlapps-pdf-review-notes/blob/f74e18dcc1e1b0b349a672e90b4f9d405dcd954c/docs/RELEASING.md)。

[スマホでA0図面を全体表示した例](https://github.com/ttomohisa/htmlapps-pdf-review-notes/blob/f74e18dcc1e1b0b349a672e90b4f9d405dcd954c/assets/fit-page-320-ja.png)

[仕様](APP_SPEC.md) · [オフライン確認手順](VERIFY_OFFLINE.md) · [変更履歴](CHANGELOG.md) · [開発への参加](CONTRIBUTING.md)

## ライセンス

© 2026 ttomohisa · [MIT License](LICENSE)。PDF.js（`pdfjs-dist` 6.5.438、Apache-2.0）、日本語CMap、OpenJPEGデコーダーを使用しています。[第三者ライセンス](THIRD_PARTY_NOTICES.md)もご確認ください。

## バージョンとライセンス

ヘルプの「アプリ情報」で、オフラインでもソースコードの入手先と、本体のMITライセンス、PDF.js、Adobe CMap、OpenJPEGのライセンス原文を確認できます。「バージョン情報をコピー」には、アプリ名、バージョン、生成日時（UTC）、配布形式（通常版 `readable` または自己展開版 `self-extract`）と、取得できる場合はソースのリビジョンが入ります。ファイル名やレビュー内容は含みません。ブラウザーがコピーを許可しない場合は、選択された文字を手動でコピーできます。

## v1.1.1

通知を操作欄から離し、通知本文がタップやクリックを遮らないようにしました。

## v1.1.2

横向きの画面やタブレットでは、通知をヘッダーの空きに表示します。別のPDFを開くボタンと通知を閉じるボタンを別々に操作できます。

ビルド後、Playwright が使える環境で `node scripts/verify-ux.cjs` を実行すると、今回の操作を日英両方で確認できます。

## v1.1.3

支援技術でレビュー一覧を区別できるよう、まとまりごとに名前を付けました。見出しの階層を画面の構成に合わせ、見出し間を順に移動できるようにしました。TabキーでPDFのプレビューに移動し、キーボードでスクロールできます。

# Claude Tools サイト（土台）

Claudeで作ったツールをまとめて紹介する、静的サイトの土台です。
専門知識がなくても、ファイルを置くだけで公開できます。

## フォルダの中身

| ファイル | 役割 | 編集するか |
|---|---|---|
| index.html | トップページの骨組み | 基本は触らない |
| css/style.css | 色・文字・レイアウト | 好みで変更OK |
| js/tools-data.js | ツール一覧（紹介文・URL・画像） | ★ここを編集 |
| js/app.js | 検索・絞り込みの動き | 基本は触らない |
| images/ | サムネイル画像（今はサンプル） | 差し替えてOK |

## 1. 手元で確認する

index.html をダブルクリックすると、ブラウザで開けます。

## 2. 無料のURLで公開する（GitHub Pages）

1. GitHubのアカウントを作る
2. 新しいリポジトリを「Public」で作る（名前の例: claude-tools）
3. リポジトリ画面の「uploading an existing file」から、このフォルダの中身をすべてドラッグ＆ドロップ
4. Settings → Pages → Source を「Deploy from a branch」、Branch を main / (root) にして Save
5. 数分後に次のURLで公開されます

   https://ユーザー名.github.io/claude-tools/

## 3. 独自ドメインを使う

- 無料で取得できる独自ドメインは、今はほぼ残っていません。取得には年数百円〜数千円程度がかかります（ドメインの種類で変わります）。
- ドメインは「お名前.com」などのドメイン業者で取得します。
- GitHubの Settings → Pages → Custom domain に、取得したドメインを入力して Save。
- 業者側のDNS設定で、`www` を `ユーザー名.github.io` に向けるCNAMEレコードを追加します。
- 反映まで数分〜数時間かかることがあります。反映後、「Enforce HTTPS」にチェックを入れます。
- ドメインだけで使う場合（wwwなし）の設定は、GitHubの公式ドキュメント「Managing a custom domain」を見てください。

> 料金や画面の表示は変わることがあるため、最新情報は各サービスの公式ページで確認してください。

## 4. ツールを追加する

1. 使いたい画像を images/ フォルダに入れる（おすすめ：横3・縦2の比率、例 600×400）
2. js/tools-data.js の `{ ... }` のまとまりを1つコピーして、中身を書き換える
   - name（名前）/ description（紹介文）/ category（カテゴリ）
   - image（画像のパス）/ url（ツールのURL）/ tags（キーワード）
3. 保存して、GitHubに同じファイルをアップロードし直す（上書きでOK）

## 別の公開方法

Netlify や Cloudflare Pages でも、フォルダをドラッグ＆ドロップするだけで公開できます。どちらも独自ドメインを設定できます。

# kiroku-dl-rule34

## 日本語

### 機能

- 🔍 **柔軟な検索設定** - `config.json`を通じて複数の検索を設定
- 🗄️ **データベース統合** - SQLiteデータベースでダウンロード済みファイルを追跡し、重複を防止
- ⚡ **スマート重複検出** - 既にダウンロード済みのファイルを自動的にスキップ
- 🏷️ **グローバルタグブラックリスト** - 不要なコンテンツをグローバルにフィルタリング
- 🔄 **自動URL変換** - Rule34.xxxのURLを自動的にAPIエンドポイントに変換
- ⏱️ **設定可能な遅延** - カスタマイズ可能な遅延でレート制限を尊重
- 📊 **ダウンロード統計** - ダウンロード統計を追跡
- 🛡️ **エラーハンドリング** - オプションのエラー時スキップ機能付きの堅牢なエラーハンドリング

### 前提条件

- Node.js (v16以上)
- npmまたはyarnパッケージマネージャー

### インストール

1. **リポジトリをクローン**
   ```bash
   git clone https://github.com/crypset/kiroku-dl-rule34.git
   cd rule34-downloader
   ```

2. **依存関係をインストール**
   ```bash
   npm install
   ```

3. **環境ファイルを作成**
   
   ルートディレクトリに`.env`ファイルを作成：
   ```env
   RULE34_API_KEY=your_api_key_here
   USER_ID=your_user_id_here
   ```
   
   > **注意：** APIキーとユーザーIDは、Rule34.xxxのプロフィール設定から取得できます。

4. **検索を設定**
   
   `config.json`を編集して、希望する検索を追加します（[設定](#設定-1)セクションを参照）。

5. **アプリケーションを実行**
   ```bash
   npm start
   ```

### 設定

アプリケーションは`config.json`を通じて設定されます。設定オプションの詳細：

#### 基本構造

```json
{
  "app": {
    "download_dir": "downloads"
  },
  "api": {
    "baseUrl": "https://api.rule34.xxx/index.php?page=dapi&s=post&q=index",
    "basePostLimit": 100
  },
  "download": {
    "useDatabase": true,
    "skipDownloaded": true,
    "skipErrors": true,
    "delayTime": 2000
  },
  "tags": {
    "blacklist": ["-ai_generated", "-gore", "-vore", "-guro", "-underage"]
  },
  "searches": [
    {
      "name": "example_search",
      "url": "https://rule34.xxx/index.php?page=post&s=list&tags=your_tags_here",
      "skipDownloaded": false
    }
  ]
}
```

#### 設定オプション

##### アプリ設定
- `download_dir`: ファイルがダウンロードされるディレクトリ（デフォルト: "downloads"）

##### API設定
- `baseUrl`: Rule34 APIベースURL（通常は変更不要）
- `basePostLimit`: APIリクエストあたりに取得する投稿数（最大: 1000）

##### ダウンロード設定
- `useDatabase`: ダウンロード追跡用のSQLiteデータベースを有効にする（推奨: true）
- `skipDownloaded`: 既にダウンロード済みのファイルをスキップ（推奨: true）
- `skipErrors`: 一部のファイルが失敗してもダウンロードを続行（推奨: true）
- `delayTime`: ダウンロード間の遅延時間（ミリ秒）（推奨: 2000）

##### タグ
- `blacklist`: すべての検索から除外するタグの配列（`-`プレフィックス付き）

##### 検索
各検索オブジェクトには以下が必要：
- `name`: 検索の一意識別子（フォルダ名に使用）
- `url`: 直接のRule34.xxx URL（自動的にAPI形式に変換）
- `skipDownloaded`: この検索のグローバルskipDownloaded設定を上書き

### 使用例

#### 新しい検索を追加

1. Rule34.xxxに移動し、希望する検索を実行
2. ブラウザからURLをコピー
3. `config.json`の`searches`配列に追加：

```json
{
  "name": "my_favorite_artist",
  "url": "https://rule34.xxx/index.php?page=post&s=list&tags=artist_name",
  "skipDownloaded": true
}
```

#### グローバルタグフィルタリング

すべての検索から不要なタグをフィルタリングするためにグローバルブラックリストに追加：

```json
"tags": {
  "blacklist": ["-ai_generated", "-gore", "-violence", "-your_unwanted_tag"]
}
```

### ファイル構成

```
project-root/
├── downloads/           # 検索名別に整理されたダウンロードファイル
│   ├── search1/
│   ├── search2/
│   └── ...
├── src                  # ソースコード
├── pot.sqlite           # SQLiteデータベース（有効な場合）
├── config.json          # メイン設定ファイル
├── .env                 # 環境変数（APIキー）
├── .env.sample          # 環境変数のサンプル（.sampleを削除して使用）
├── index.js             # エントリーポイント
└── ...
```

### データベーススキーマ

`useDatabase`が有効な場合、アプリケーションは以下を追跡：
- 投稿IDとハッシュ
- ファイルURLとローカルパス
- 検索名とタグ
- ファイルサイズと拡張子
- ダウンロードタイムスタンプ

### トラブルシューティング

#### よくある問題

1. **APIレート制限**
   - config.jsonの`delayTime`を増やす
   - 有効なAPI認証情報を使用していることを確認

2. **ダウンロード失敗**
   - インターネット接続を確認
   - Rule34.xxx URLにアクセス可能であることを確認
   - `skipErrors`を有効にして他のダウンロードを継続

3. **データベースエラー**
   - `database.sqlite`を削除してデータベースをリセット
   - 問題が持続する場合は`useDatabase`を`false`に設定

#### サポート

問題、機能リクエスト、または質問については：
- 🐛 **バグレポート**: [イシューを作成](../../issues/new?template=bug_report.md)
- 💡 **機能リクエスト**: [イシューを作成](../../issues/new?template=feature_request.md)
- ❓ **質問**: [イシューを作成](../../issues/new?template=question.md)

### 環境変数

以下の変数を含む`.env`ファイルを作成：

```env
# オプション: Rule34.xxx APIキー（レート制限を改善）
RULE34_API_KEY=your_api_key_here

# オプション: Rule34.xxx ユーザーID
USER_ID=your_user_id_here
```

> **API認証情報の取得方法:**
> 1. Rule34.xxxにログイン
> 2. プロフィール設定に移動
> 3. APIセクションを見つける
> 4. APIキーとユーザーIDをコピー

### 貢献

貢献を歓迎します！プルリクエストをお気軽に送信してください。

### ライセンス

このプロジェクトはGNU General Public License v3.0の下でライセンスされています。詳細は[LICENSE](LICENSE)ファイルを参照してください。

このプロジェクトは教育目的でそのまま提供されています。Rule34.xxxの利用規約とレート制限を尊重してください。

---

**Disclaimer:** This tool is for educational purposes only. Users are responsible for complying with all applicable laws and the website's terms of service.
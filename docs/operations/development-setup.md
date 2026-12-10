# OPS-001 開発環境構築手順書

| 文書ID | OPS-001 |
|---|---|

| 項目 | 内容 |
|---|---|
| バージョン | 0.2.0 |
| 作成日 | 2026-12-04 |
| 更新日 | 2026-12-10 |
| 状態 | Draft |
| 基準コミット | `0754a650481d1fc8f47edb45a648e72eb3a0b82e` |

根拠：2026-12-04 11:49 JST取得の operations-source（設定19件、実行環境・環境変数名）、既存SPEC-001～011および2026-12-03品質検証記録。コマンドはWindows PowerShell向け。今回の作成ではコマンド実行・本番接続・復旧試験は行っていない。記載の手順はレビュー用であり、本番変更は承認後に実施する。

## 1. 適用範囲・前提

開発者が独立したローカル環境でFrontend、Backend、PostgreSQLを起動し、基本動作を確認する。既存DBの初期化や本番環境への接続は対象外。Windows PowerShell 5.1での手順を示す。インストール済みのツールの実測バージョンは以下のとおりで、最小対応バージョンを保証するものではない。

| ツール | 確認値 |
|---|---|
| Node.js | 24.9.0（Backend engines: 24.x） |
| npm | 11.6.0 |
| Git | 2.42.0.windows.2 |
| Docker | 29.7.2 |
| Docker Compose | 5.5.0 |
| PowerShell | 5.1.19041.6456 |
| PostgreSQL | Compose image postgres:17（設定値） |

Docker Desktopを起動し、Node.js、Git、Docker CLIが利用できることを確認する。

```powershell
node --version
npm.cmd --version
git --version
docker --version
docker compose version
docker info
```

## 2. リポジトリと依存関係

新規環境では管理者から正規のGit URLとアクセス権を取得し、`git clone <repository-url>` のURL部分を置き換えて実行する。既存環境はclone不要。以下では既存パスを例示する。未コミットの作業を上書きしない。

```powershell
cd C:\Users\user\care-facility-dx
git status --short
git rev-parse HEAD
```

再現性が必要な場合は別の作業コピーで基準コミットをcheckoutする。両方のpackage-lock.jsonが追跡対象であることを確認済み。依存関係は各ディレクトリで `npm.cmd ci` を推奨する。失敗時に無条件でlockfileを再生成しない。

```powershell
cd frontend
npm.cmd ci
cd ..\backend
npm.cmd ci
cd ..
```

| 分類 | package.jsonの宣言値 |
|---|---|
| Frontend | React ^19.2.8、MUI ^9.4.0、Vite ^8.2.2、Axios ^1.20.0、TypeScript ~6.0.2 |
| Backend | NestJS ^11.2.3、TypeORM ^0.3.31、pg ^8.23.0、bcrypt ^6.0.0、TypeScript ^6.0.2 |
| テスト | Vitest ^5.1.0、Jest ^30.0.0 |

宣言範囲と実際のインストール済みバージョンは区別する。

## 3. ローカルDB起動

リポジトリルートから実施する。

```powershell
docker compose up -d postgres
docker compose ps
docker compose logs --tail 50 postgres
docker compose exec postgres pg_isready -U care_dx -d care_facility_dx
```

| 設定 | 値 |
|---|---|
| サービス | postgres |
| コンテナ | care-facility-dx-postgres |
| ポート | 5432:5432 |
| DB名 | care_facility_dx |
| ユーザー | care_dx |
| データ | postgres_data → /var/lib/postgresql/data |
| 再起動 | unless-stopped |

Composeにローカル用の固定パスワードが記載されている。ここでは再掲せず、手元のComposeを参照する。本番への流用は禁止。既存ボリュームの認証情報はComposeの変更だけでは更新されない。`docker compose down -v` はデータを削除するため通常手順に含めない。

## 4. 環境変数

Backendの `.env.example` は存在確認済みだが本文未確認。既存 `.env` を上書きせず、必要ならテンプレートを確認して新規作成する。実値はGitに登録しない。

```dotenv
# backend/.env の構成例（プレースホルダーを実値に変更）
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=care_dx
DB_PASSWORD=<local-compose-password>
DB_DATABASE=care_facility_dx
JWT_SECRET=<strong-random-secret>
FRONTEND_URL=http://localhost:5173
PORT=3000
NODE_ENV=development
```

ローカル構築ではDATABASE_URLを設定しない。シェルに残っている環境変数も確認する（値は表示しない）。

```powershell
Test-Path Env:DATABASE_URL
```

Trueの場合は接続先を管理者と確認し、ローカル専用セッションで不要な変数を解除する。`.env`側にも設定がないことを確認する。JWT_SECRETは環境ごとに十分な乱数を生成し、共有・ログ出力しない。

```dotenv
# frontend/.env.local の例
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

未設定時も同URLが既定値。VITE_変数はブラウザへ配布されるため秘密情報を格納しない。`ADMIN_EMAIL`、`ADMIN_PASSWORD`、`ADMIN_RESET_ALLOWED_DB`、`SEED_PASSWORD`はソースで参照される名前のみ確認済み。各スクリプト本文を確認するまで実行方法・制約を断定しない。

## 5. Migrationと初期データ

CLIはbackend/src/database/data-source.tsを使用し、dotenv/configで環境変数を読み込み、19 Entity、src/database/migrations/*.ts、synchronize:falseを設定する。DATABASE_URLが優先される。DBの名前・ホスト・環境を確認してから実行する。

```powershell
cd C:\Users\user\care-facility-dx\backend
npm.cmd run migration:show
```

新規の空ローカルDBでのみ、適用対象を確認して次を実施する。UUID生成関数の利用可否も確認する。既存DBではバックアップと変更承認が先。

```powershell
npm.cmd run migration:run
npm.cmd run migration:show
```

23 Migrationのうち医療条件マスター初期登録が含まれる。`npm.cmd run seed` は定義されているが、seed.ts本文、再実行時の動作、初期ユーザー・パスワード条件は未確認。実行前にソースをレビューし、開発専用DBでのみ実施する。管理者作成・パスワードリセットも同様。既存の本番データを利用しない。

## 6. アプリケーション起動

別々のPowerShellで起動する。

```powershell
# Backend
cd C:\Users\user\care-facility-dx\backend
npm.cmd run start:dev
```

```powershell
# Frontend
cd C:\Users\user\care-facility-dx\frontend
npm.cmd run dev
```

| 確認先 | 期待結果 |
|---|---|
| http://localhost:3000/api/v1 | Hello World!（API疎通、DB健全性は別） |
| http://localhost:3000/api/docs | Swagger UI |
| http://localhost:5173 | ログイン画面（Viteの表示URLを確認） |
| 開発用アカウント | ロール別ホーム画面へ遷移 |

```powershell
Invoke-WebRequest -UseBasicParsing http://localhost:3000/api/v1
```

Viteの起動ポートが5173以外になった場合はCORS許可設定との一致を確認する。実データを入力せず、開発用のテストデータで施設検索・案件・問い合わせを確認する。

## 7. 品質検証コマンド

| 対象 | コマンド | 注意 |
|---|---|---|
| Frontend | npm.cmd run lint / build / test | 各コマンドを個別実行 |
| Frontend | npm.cmd run test:watch | 対話的監視 |
| Backend | npm.cmd run lint / build / test | Jest単体、VM Modules警告あり得る |
| Backend | npm.cmd run test:cov | カバレッジ取得 |
| Backend | npm.cmd run test:integration | 専用DB・設定の確認後のみ |
| Backend | npm.cmd run test:e2e | 接続先・テスト設定確認後のみ |

各packageディレクトリで実行し、終了コードと出力を保存する。初版時の報告はFrontend 407件、Backend単体148件成功。STEP 43（08db55b対応）ではFrontend437、Backend単体186、専用DB結合89、計712件成功。全業務E2Eは未実施。

STEP 43専用DB安全確認：`.env.test.local` はGit除外、TEST_DB_HOST=127.0.0.1、PORT=5432、DATABASE=care_facility_dx_test、USERNAME=care_dx（パスワードは出力しない）。Docker Desktop context `desktop-linux`、ローカル名前付きパイプ、稼働中の `care-facility-dx-postgres`（postgres:17）の内部IPを取得し、SQLの `current_database()` / `current_user` / `host(inet_server_addr())` / `inet_server_port()` と照合。内部IPは動的であり固定しない。安全確認に失敗したら結合テストを中止する。開発DB `care_facility_dx` と本番DBは対象外。詳細はQA-002。

公開設定5432:5432は全IFに公開されていることを確認（外部到達未検証）。BL-045でループバック限定・データ保持・回帰を評価。今回は設定変更なし。

## 8. 停止・開発ルール

開発サーバーはCtrl+Cで停止し、DBはルートで `docker compose stop postgres`。再開は `docker compose up -d postgres`。データを保持する。Migration生成・revert・seedを安易に実施しない。変更は対象ファイルを確認して個別にstageする。秘密情報、実データ、不要な生成物をコミットしない。

## 9. 構築完了チェック

- [ ] ツール・基準コミット確認
- [ ] lockfileから依存関係導入
- [ ] ローカルDB接続先とMigration確認
- [ ] 開発用アカウント準備
- [ ] API・Swagger・画面疎通
- [ ] Lint・Build・単体テスト結果記録
- [ ] 秘密情報がGit差分に存在しないことを確認

## 10. 関連文書

[構成仕様](../specifications/system-architecture.md) / [DB設計](../specifications/database-design.md) / [デプロイ](deployment-guide.md) / [トラブルシューティング](troubleshooting.md)


## 変更履歴

| 日付 | 版 | 内容 |
|---|---|---|
| 2026-12-04 | 0.1.0 | 初版（Draft） |
| 2026-12-10 | 0.2.0 | STEP 43：専用DB安全確認・公開範囲課題 |

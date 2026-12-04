# OPS-002 デプロイ手順書

| 文書ID | OPS-002 |
|---|---|

| 項目 | 内容 |
|---|---|
| バージョン | 0.1.0 |
| 作成日 | 2026-12-04 |
| 状態 | Draft |
| 基準コミット | `0754a650481d1fc8f47edb45a648e72eb3a0b82e` |

根拠：2026-12-04 11:49 JST取得の operations-source（設定19件、実行環境・環境変数名）、既存SPEC-001～011および2026-12-03品質検証記録。コマンドはWindows PowerShell向け。今回の作成ではコマンド実行・本番接続・復旧試験は行っていない。記載の手順はレビュー用であり、本番変更は承認後に実施する。

## 1. 適用範囲・確認状況

FrontendのVercel向けSPA rewrite、BackendのVercel/Neonを想定した設定、PostgreSQL接続方式を根拠にしたデプロイ手順案。本番のプロジェクト名、URL、契約、Git連携、Backendホスティング方式、デプロイ設定、実際のMigration適用状況は未確認。Vercel管理画面での実操作は未実施。現在の稼働を保証しない。

## 2. 構成

```mermaid
flowchart LR
    U[Browser] --> F[Frontend / Vercel想定]
    U --> B[Backend / HTTPS API]
    B --> D[PostgreSQL / Neon想定]
    M[管理されたMigration実行環境] --> D
```

| コンポーネント | 設定・候補 | 確認区分 |
|---|---|---|
| Frontend | root frontend / build npm run build / output dist | ソースから導出、実設定未確認 |
| Backend | root backend / build npm run build / start npm run start:prod | package.json確認、ホスティング方式未確認 |
| DB | DATABASE_URL / PostgreSQL | 接続分岐確認、実契約未確認 |
| SPA | frontend/vercel.json: /(.*) → /index.html | 確認済み |
| API | /api/v1、Swagger /api/docs | 確認済み |

Backendには今回の取得結果で専用vercel.jsonが見つかっていない。NestJSの起動方式を対象プラットフォームが扱えるか確認し、必要なら別ホストを選択する。Frontendのrewrite設定をBackendに流用しない。

## 3. リリース前チェック

- [ ] リリース対象コミット・差分・担当者・承認確認
- [ ] Lint、Build、単体テスト結果を記録
- [ ] 変更対象Migrationと互換性、停止時間の要否を確認
- [ ] 本番DBのバックアップと復旧可能性を確認
- [ ] Preview/Stagingで検証、実個人情報を使用しない
- [ ] 公開API、Swagger、TLS、JWT失効、監査、個人情報管理のリスクをレビュー
- [ ] ロール別アクセス制御・問い合わせ・既読・通知を確認
- [ ] 復旧手順と中止条件を承認

基準コミットの単体テスト555件成功は過去報告であり、新リリースの合格証跡とはしない。

## 4. 環境変数管理

| 変数 | 設定先 | 内容 |
|---|---|---|
| VITE_API_BASE_URL | Frontend build環境 | HTTPSのBackend URL + /api/v1 |
| DATABASE_URL | BackendおよびMigration実行環境 | 対象DBの接続文字列（秘密） |
| JWT_SECRET | Backend | 環境別の秘密鍵 |
| FRONTEND_URL | Backend | 許可する本番FrontendのOrigin（パスなし） |
| PORT | Backend | ホスト指定、未設定時3000 |
| NODE_ENV | Backend / CLI | 実行環境区分 |

DATABASE_URLを使用する場合、DB_HOST等の個別値は接続先の決定に使われない。CLIのloggingはNODE_ENV=development時のみtrue。本番では開発用seed・管理者リセット用変数を常設しない。値をログ・画面キャプチャ・Gitに残さない。PreviewとProductionのDB、JWT秘密鍵、権限を分離する。VITE_変数変更は再ビルドを要する。

現行コードのクラウドDB SSL設定は `rejectUnauthorized:false`。証明書検証の保証が弱くなるため、本番運用前に接続先の要件と安全な検証設定をレビューする。ここではコード変更しない。

## 5. DB準備・Migration

対象DBの識別情報を権限のある管理画面で確認し、専用の管理セッションで実行する。接続文字列は表示しない。必要なUUID生成機能・権限、Migrationの既適用状態を確認する。

```powershell
# backend ディレクトリ、接続先確認後のみ
npm.cmd run migration:show
```

適用はバックアップ、変更承認、互換性確認後に限る。

```powershell
npm.cmd run migration:run
npm.cmd run migration:show
```

23 Migrationが設計基準。DB管理用のmigration履歴テーブルを含め、実DBの状態は別途確認。部分一意インデックス導入時は既存重複データがあると失敗し得る。失敗時に強制再実行・重複データ削除・revertを行わない。seed.tsは本番適用の安全性未確認のため手順に含めない。

## 6. Backendリリース

対象ホストでNode 24.x、lockfileに基づく依存関係導入、ビルドを設定する。常駐型ホストの場合のローカル確認用コマンドは以下のとおり。Vercel等での実際の実行方式は別途確認する。

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run start:prod
```

環境変数・DB接続、ログ、HTTPS endpointを確認する。起動時にsynchronizeによるDB自動変更は行わない設定。API rootの疎通だけでDB健全性を判定しない。

## 7. Frontendリリース

Frontendプロジェクトのroot、ビルド設定、出力先distを確認。VITE_API_BASE_URLを対象BackendのHTTPS URLに設定する。SPA rewriteを有効にし、詳細URLの直アクセス・再読込を確認する。BackendのFRONTEND_URLとOriginが一致することを確認。現行CORSには特定のVercel Preview URLパターン、localhost、Originなしの許可がある。任意Originの許可に緩和しない。

## 8. リリース後確認

| ID | 確認項目 | 期待結果 |
|---|---|---|
| DEP-001 | API root /api/v1 | 200、疎通 |
| DEP-002 | Swagger | 想定した公開制御 |
| DEP-003 | CORS preflight | 正規Origin、Authorization許可 |
| DEP-004 | Retry-After | 必要時にブラウザから参照可能 |
| DEP-005 | ログイン・ログアウト | 各ロール、未認証アクセス拒否 |
| DEP-006 | 施設検索・案件・問い合わせ | 承認されたテストデータで確認 |
| DEP-007 | 深いURLの再読込 | SPA表示 |
| DEP-008 | 未読通知 | 初回取得、停止・再開 |
| DEP-009 | DB | Migration状態、制約、読書き確認 |

本番で書込みテストする場合は専用アカウント・データ・承認を用意し、実利用者に通知を送らない。実429発行は未検証。

## 9. 中止・ロールバック

重大な認可不備、DB不整合、ログイン不能、主要機能停止時はリリースを中止し、必要に応じてアクセスを制限する。変更前のデプロイ識別子を記録し、DB変更との互換性を確認してから以前のアプリへ戻す。DBを戻す必要がある場合は復旧担当者がバックアップまたは検証済みMigration逆操作を判断する。`migration:revert` は最後のMigrationを戻す操作であり、無条件のロールバックではない。データ損失・新規書込みへの影響を確認する。

## 10. リリース記録テンプレート

| 項目 | 記録 |
|---|---|
| 日時・担当・承認者 | |
| 対象コミット・デプロイID | |
| 対象環境・DB識別子（秘密なし） | |
| Migration前後 | |
| バックアップ識別子 | |
| テスト証跡・結果 | |
| 中止・復旧判断 | |

## 11. 関連文書

[開発環境](development-setup.md) / [運用](operations-manual.md) / [障害対応](troubleshooting.md) / [認証認可](../specifications/authentication-authorization.md) / [非機能要件](../specifications/non-functional-requirements.md)


## 変更履歴

| 日付 | 版 | 内容 |
|---|---|---|
| 2026-12-04 | 0.1.0 | 初版（Draft） |

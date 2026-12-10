# OPS-004 トラブルシューティング

| 文書ID | OPS-004 |
|---|---|

| 項目 | 内容 |
|---|---|
| バージョン | 0.3.0 |
| 作成日 | 2026-12-04 |
| 更新日 | 2026-12-10 |
| 状態 | Draft |
| 基準コミット | `0754a650481d1fc8f47edb45a648e72eb3a0b82e` |

根拠：2026-12-04 11:49 JST取得の operations-source（設定19件、実行環境・環境変数名）、既存SPEC-001～011および2026-12-03品質検証記録。コマンドはWindows PowerShell向け。初版作成時は本番未検証。STEP 42-Bで本番Migration・疎通・バックアップ設定の一部を確認（下記追記）。復元試験は未実施。記載の手順はレビュー用であり、本番変更は承認後に実施する。

## 1. 利用方法

Windowsローカル開発と運用時の一次切り分けを対象とする。現行コードに基づく症状と一般的な調査手順を区別する。初版時点の復旧操作は未実行。STEP 42-Bでは既存Migration適用による本番復旧を確認。本番では運用責任者の承認と証跡保全を優先し、無条件の再起動・データ削除・Migration再実行を行わない。

## 2. 初動確認

対象環境、発生時刻、操作、影響ロール、HTTPステータス、再現性、直前変更を記録。秘密情報や実利用者情報を共有しない。ローカルの場合のみ以下を確認する。

```powershell
cd C:\Users\user\care-facility-dx
git rev-parse HEAD
git status --short
node --version
npm.cmd --version
docker compose ps
```

## 3. 症状別対応台帳

| ID | 症状 | 確認・対応 | 完了条件 |
|---|---|---|---|
| TS-001 | PowerShellで長文貼り付け時にPSReadLine例外 | Ctrl+C、新しい端末、長文は.ps1で実行 | 端末が正常受付 |
| TS-002 | npm.ps1実行制限 | npm.cmdを利用、恒久的なポリシー緩和は不要 | npm.cmd --version成功 |
| TS-003 | npm ci失敗 | Node 24.x、作業ディレクトリ、lockfile、ネットワーク確認 | ci成功、意図しないlock変更なし |
| TS-004 | Docker接続失敗 | Docker Desktop起動、docker info | デーモン接続 |
| TS-005 | 5432ポート競合 | 既存サービスの使用状況を確認 | 正規DB接続 |
| TS-006 | DB認証失敗 | DB名、ユーザー、パスワード、DATABASE_URL優先を確認 | 接続成功 |
| TS-007 | テーブル不存在 | 対象DB確認、migration:show | 正規Migration適用確認 |
| TS-008 | Migration失敗 | エラー・適用状態・既存データ制約確認 | 原因解消後に承認済み対応 |
| TS-009 | API起動失敗 | PORT、JWT_SECRET、DB設定、起動ログ | API疎通 |
| TS-010 | Frontend API通信失敗 | VITE_API_BASE_URL、Backend起動、HTTPS | 正しいAPIへ接続 |
| TS-011 | CORSエラー | Origin、FRONTEND_URL、preflight | 正規Origin許可 |
| TS-012 | 400 | DTO、余分な項目、型・必須条件確認 | 正常入力で成功 |
| TS-013 | 401 | JWT期限・ログイン状態確認 | 再ログイン後に正規操作成功 |
| TS-014 | 403 | ロール・所属・ステータス遷移を確認 | 正規権限で成功 |
| TS-015 | 404 | URL、UUID、存在・所有者を確認 | 正規リソース取得 |
| TS-016 | 409 | 進行中問い合わせの重複確認 | 既存問い合わせへ遷移 |
| TS-017 | 429 | Retry-After、再試行間隔、集中アクセス確認 | 指定待機後に回復 |
| TS-018 | 5xx | Backendログ、DB、変更履歴 | 根本原因特定・復旧 |
| TS-019 | 返信送信エラー | 入力維持、保存済みか履歴で確認 | 二重送信なし |
| TS-020 | 送信成功後の履歴取得失敗 | 再送せず画面再読込 | 履歴確認 |
| TS-021 | ステータス更新失敗 | 許可遷移・権限・最新状態確認 | 更新結果確認 |
| TS-022 | 未読件数が更新されない | タブ可視性、オンライン、401/403、致命的エラー | 正規再取得 |
| TS-023 | マッチング結果なし | 必須条件・候補の現在一致状態確認 | 条件に沿った結果理解 |
| TS-024 | Vercel詳細URL再読込で404 | Frontend rewrite設定、root・デプロイを確認 | 深いURL表示 |
| TS-025 | Build/Lint警告 | 終了コードと警告内容を区別 | 失敗解消、警告記録 |
| TS-026 | テスト失敗 | 対象テスト・環境・接続先確認 | 原因解消と証跡 |
| TS-027 | 施設編集保存後に表示が古い | 更新結果と親画面再取得を区別 | 再取得して一致 |
| TS-028 | ログアウト後に通知が残る | 認証状態、Notifier破棄、タブ差異確認 | 次セッションに情報残留なし |

STEP 43実例（TS-009/010）：ログイン画面に認証情報不一致の文言が出ても、NetworkでHTTP応答なし、`Test-NetConnection -ComputerName localhost -Port 3000` がFalse、curlのHTTP 000なら先にBackend稼働を確認する。`.env` とプロセス環境のDATABASE_URL優先・DB名を秘密値なしで確認し、ローカル開発DBであることを確認後、backendで `npm.cmd run start:dev` を実行。起動ログ・疎通を確認してから再ログインする。今回Backend未起動が原因で、起動後復旧。パスワード変更・Seed・Migrationは不要だった。表示分類改善はBL-025。

専用DB接続の事前確認で `inet_server_addr()` がDocker内部IPになる場合は異常と即断しない。docker inspectの実IPと照合し、DB名・ユーザー・ポート・ホストも確認する。確認失敗時は結合テストを実行しない（OPS-001）。

## 4. 起動・DB詳細

```powershell
# ローカルのみ
docker compose logs --tail 50 postgres
docker compose exec postgres pg_isready -U care_dx -d care_facility_dx
Get-NetTCPConnection -LocalPort 5432,3000,5173 -ErrorAction SilentlyContinue
```

ポート使用中のプロセスを確認せずに停止しない。既存ボリュームのパスワードはCompose変更のみでは変わらない。DB接続文字列をログに出さず、DATABASE_URLが設定されていると個別DB設定より優先されることを確認する。対象DBを確認してからBackendで `npm.cmd run migration:show`。未適用がある場合はOPS-001/002に従い、必要な承認後に適用する。`docker compose down -v` やDB削除を安易に実施しない。

## 5. API・CORS・認証

```powershell
Invoke-WebRequest -UseBasicParsing http://localhost:3000/api/v1
curl.exe -i -X OPTIONS "http://localhost:3000/api/v1/inquiries/unread-summary" -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: GET" -H "Access-Control-Request-Headers: authorization,content-type"
```

期待する許可ヘッダーはContent-Type、Authorization。公開ヘッダーはRetry-After。過去のCORS試験ではOPTIONS 204を確認済みだが今回再実行していない。許可Originはlocalhost:5173、localhost:3000、FRONTEND_URL、特定Previewパターン等。CORSは認証の代替ではない。

401は再ログインを試す。共通401自動ログアウトは未実装。403は利用者の権限・所属を確認し、権限を迂回しない。案件所有者不一致でも404となる場合がある。400ではValidationPipeのwhitelist・forbidNonWhitelistedにより余分な項目も拒否される。ログ・ネットワークタブのスクリーンショットを共有する際はAuthorization、Cookie、本文等を削除する。

## 6. 問い合わせ・通知詳細

返信本文はtrim後1～2,000文字。空白のみは拒否。送信API失敗時は入力が残るが、通信途絶でDB保存結果が不明なことがある。履歴確認後に再操作する。送信成功後の再取得失敗では入力はクリアされ、再読込が案内される。ステータス更新もAPI成功と再取得失敗を区別する。409では進行中の既存問い合わせを確認する。

未読監視の通常間隔30秒、タイムアウト10秒、バックオフ60→120→240→300秒。429は有効なRetry-Afterとの大きい方を使用し、300秒超もあり得る。非表示・オフラインでは中断、復帰時に再取得。401/403では停止・未読クリア、fatalでは停止・最終取得値維持。画面再読込や再ログインは原因を確認して実施し、429待機を意図的に回避しない。実Backendの429発行機構は未確認。

候補施設は現在一致true、null、falseの順で表示される。旧候補が残ることは仕様。スコアや空床だけで入居可能を保証しない。マッチングPOST成功後のGET失敗が同じエラー表示となる場合があるので再実行前に候補を確認する。

### STEP 42-B：案件詳細取得失敗（HTTP 500）

- Networkで詳細・conditions・medical-requirements・candidatesの4 GETを切り分ける。conditions未登録時の404は現行仕様でnullに変換されるため、5xxと区別する。
- candidatesの500では同時刻のBackend例外ログ、接続先、`migration:show`、information_schema.columns、pg_indexesを確認する。秘密・個人情報を記録しない。
- 2026-12-07の実績：candidate_facility.is_current_match欠落、未適用2件、inquiry部分一意索引未作成。承認されたMigration適用でHTTP 200へ回復。例外ログは未取得のため原因は強い推定。
- 復旧はOPS-002の接続先・保護点・重複確認・トランザクション手順に従う。手動ALTER、履歴の直接編集、無条件の再実行・revertは禁止。適用後はDB定義と本番回帰を確認する。

## 7. Build・Test

Frontendで `npm.cmd run lint`、`npm.cmd run build`、`npm.cmd run test`、Backendでも各同名コマンドを実行する。過去報告ではFrontendのチャンクサイズ警告（772.81 kB）、Backendの未使用import警告3件、Jest VM Modules実験的警告があった。警告と失敗は終了コードで区別し、現時点の再現は未検証。統合/E2Eは専用DB・設定を確認するまで実行しない。

## 8. エスカレーション記録

| 項目 | 記録 |
|---|---|
| 障害ID・症状ID | |
| 発生日時・環境・コミット | |
| 操作・影響範囲 | |
| HTTPコード・匿名化ログ | |
| 実施済み確認・結果 | |
| 保存結果不明・データ影響 | |
| 担当・次の対応・承認 | |

重大な障害や個人情報漏えいの懸念はOPS-003に従う。

## 9. 関連文書

[開発環境](development-setup.md) / [デプロイ](deployment-guide.md) / [運用](operations-manual.md) / [エラー処理仕様](../specifications/error-handling.md) / [API仕様](../specifications/api-specification.md)


## 変更履歴

| 日付 | 版 | 内容 |
|---|---|---|
| 2026-12-04 | 0.1.0 | 初版（Draft） |
| 2026-12-07 | 0.2.0 | STEP 42-B：本番Migration適用・復旧実績と再発防止 |
| 2026-12-10 | 0.3.0 | STEP 43：ログイン通信障害とDocker専用DB切り分け |

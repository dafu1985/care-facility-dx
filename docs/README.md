# Care Facility DX ドキュメント管理

## 1. 基本情報

| 項目            | 内容                 |
| --------------- | -------------------- |
| システム名称    | Care Facility DX     |
| 文書名称        | ドキュメント管理台帳 |
| 文書ID          | DOC-INDEX-001        |
| バージョン      | 0.5.0                |
| 作成日          | 2026-12-03           |
| 最終更新日      | 2026-12-10           |
| 文書ステータス  | Draft                |
| 対象Gitコミット | `08db55b` |

## 2. 目的

本ディレクトリは、Care Facility DXのシステム仕様、
設計情報、利用者向け操作手順、開発・運用手順、
品質検証結果を一元管理することを目的とする。

## 3. ドキュメント管理方針

- 現行のソースコードを仕様の根拠とする。
- Markdown形式を正式なドキュメント原本とする。
- ドキュメントをGitでバージョン管理する。
- 実装済み機能と未実装機能を明確に区別する。
- ソースコード変更時は関連ドキュメントも更新する。
- 操作マニュアルには実際の画面キャプチャを使用する。
- 個人情報、認証情報、秘密情報は記載しない。
- PDFは閲覧・配布用の成果物として管理する。
- 未対応の改善事項は改善バックログで管理する。

## 4. 文書ステータス定義

| ステータス | 定義               |
| ---------- | ------------------ |
| Planned    | 作成予定           |
| Draft      | 作成中・内容未確定 |
| Review     | 内容確認中         |
| Approved   | 内容確定           |
| Deprecated | 廃止・旧版         |

## 5. システム仕様・設計書

| 文書ID   | 文書名称                 | ファイル                                       | 状態  |
| -------- | ------------------------ | ---------------------------------------------- | ----- |
| SPEC-001 | システム概要書           | specifications/system-overview.md              | Draft |
| SPEC-002 | システム構成図           | specifications/system-architecture.md          | Draft |
| SPEC-003 | 機能仕様書               | specifications/functional-specification.md     | Draft |
| SPEC-004 | 画面仕様書               | specifications/screen-specification.md         | Draft |
| SPEC-005 | 画面遷移図               | specifications/screen-transition.md            | Draft |
| SPEC-006 | コンポーネント設計書     | specifications/component-specification.md      | Draft |
| SPEC-007 | API仕様書                | specifications/api-specification.md            | Draft |
| SPEC-008 | データベース設計書・ER図 | specifications/database-design.md              | Draft |
| SPEC-009 | 認証・認可仕様書         | specifications/authentication-authorization.md | Draft |
| SPEC-010 | 非機能要件仕様書         | specifications/non-functional-requirements.md  | Draft |
| SPEC-011 | エラー処理仕様書         | specifications/error-handling.md               | Draft |

## 6. 利用者向け操作マニュアル

| 文書ID   | 文書名称                         | ファイル                         | 状態  |
| -------- | -------------------------------- | -------------------------------- | ----- |
| USER-001 | ケアマネジャー向け操作マニュアル | manuals/care-manager-manual.md   | Draft |
| USER-002 | 施設職員向け操作マニュアル       | manuals/facility-staff-manual.md | Draft |
| USER-003 | システム管理者向け操作マニュアル | manuals/administrator-manual.md  | Draft |

## 7. 開発・運用・保守

| 文書ID  | 文書名称             | ファイル                        | 状態  |
| ------- | -------------------- | ------------------------------- | ----- |
| OPS-001 | 開発環境構築手順書   | operations/development-setup.md | Draft |
| OPS-002 | デプロイ手順書       | operations/deployment-guide.md  | Draft |
| OPS-003 | 運用・保守マニュアル | operations/operations-manual.md | Draft |
| OPS-004 | 障害対応マニュアル   | operations/troubleshooting.md   | Draft |

## 8. 品質管理

| 文書ID | 文書名称             | ファイル                      | 状態  |
| ------ | -------------------- | ----------------------------- | ----- |
| QA-001 | テスト仕様書         | quality/test-specification.md | Draft |
| QA-002 | テスト結果報告書     | quality/test-results.md       | Draft |
| QA-003 | 品質評価報告書       | quality/quality-report.md     | Draft |
| QA-004 | 既知の制約・課題一覧 | quality/known-issues.md       | Draft |

## 9. プロジェクト管理

| 文書ID   | 文書名称         | ファイル                          | 状態  |
| -------- | ---------------- | --------------------------------- | ----- |
| MGMT-001 | 改善バックログ   | management/improvement-backlog.md | Draft |
| MGMT-002 | 開発ロードマップ | management/development-roadmap.md | Draft |
| MGMT-003 | 変更履歴         | management/changelog.md           | Draft |

## 10. 品質検証ベースライン

最新検証日：2026-12-10（STEP 43、製品コミット `08db55b` に対応する作業ツリー）。Frontend・Backend単体・PostgreSQL結合をすべて再実行。

| 検証項目                 | 結果                           |
| ------------------------ | ------------------------------ |
| Frontend自動テスト       | 437 / 437 PASS                 |
| Backend単体テスト        | 186 / 186 PASS                 |
| 自動テスト成功実績合計 | 712 / 712 PASS（STEP 43で全領域再実行） |
| STEP 43 開発環境手動 | 17 PASS、1 未確認、2 報告待ち（計20） |
| STEP 43 本番手動 | 20 / 20 PASS（開発者報告） |
| STEP 43 Vercel確認 | 6 / 6 PASS（FE/BE Production / Current、08db55b） |
| STEP 42-A 手動テスト | 18 / 18 PASS（開発環境） |
| STEP 42-B 本番手動回帰 | 17 / 17 PASS（開発者報告） |
| STEP 42-B 本番Migration | 23 / 23 適用済み、未適用0 |
| Frontend Lint            | PASS                           |
| Frontend Build           | PASS（バンドルサイズ警告あり） |
| Backend Lint             | PASS（未使用import警告3件）    |
| Backend Build            | PASS                           |
| CORS実通信検証           | 12/03 PASS                           |
| ログアウト動作検証       | PASS（開発者報告）             |
| ユーザー切り替え動作検証 | PASS（開発者報告）             |
| PostgreSQL結合テスト     | 89 / 89 PASS                     |
| E2Eテスト                | 今回未実施                     |
| 実HTTP 429ブラウザ検証   | 今回未実施                     |

STEP 41は製品 `350d693`、文書 `68e7529` に確定。STEP 42-Aは施設探し案件のロール制御（製品 `7d41465`）。STEP 42-AではSPEC-003〜007・009・010、USER-002・003、QA-001〜004、MGMT-001〜003、管理台帳を更新（SPEC-007は基準コミット確定のみ）。文書コミットは `c96dfd3`。全25文書＋管理台帳、画像38枚（計64ファイル）は維持。既存画像は再撮影していない。STEP 42-Aの全ロール本番確認は未完了。

2026-12-07 STEP 42-B：Neon production / neondbで未適用2件を既存Migrationにより適用（単一トランザクション、COMMIT成功）。履歴21→23件、未適用2→0件、candidate_facility 8→9列、inquiry索引3→4件。候補施設GETは500→200、案件詳細表示が回復。本番手動回帰17/17 PASS（開発者報告）。製品コード変更・再デプロイなし。

障害時のBackend SQL例外ログは未取得。Vercel DATABASE_URLはSecretのため直接照合不可（案件ID一致・DB変更後のAPI回復が接続先の強い裏付け）。デプロイ識別子・稼働コミットの直接照合、復元試験、全ロール本番認可、回帰テストデータの整理は未完了。SSL警告は残る。 STEP 42-B当時は13文書更新。反映後の件数と差分チェックを確認済み。BL-037は文書コミット `25f2137` で確定済み。675件はSTEP 42-B当時の異なる実行日の合計。

STEP 43：新規案件の入居希望日をFrontendとDTOで必須化。既存NULLと利用者条件側の任意仕様を維持。製品 `08db55b`、7ファイル（+425/-15）、Migration変更なし。全自動712/712・本番20/20、Vercel両方のSource Commit照合済み（開発者報告）。DEV-43-18は対象なし、DEV-43-19/20は開発環境個別報告待ち。本番PROD-43-17〜20はPASS。案件番号・検証データ残存状況は未確認。BL-038は文書コミット確定をもってクローズ。BL-025にログイン通信障害を統合し、BL-045をローカルDBポート公開の改善候補として追加。全25文書＋索引、画像38枚を維持し、画像再撮影なし。次はSTEP 44（BL-039）。

## 11. 既存参考資料

- リポジトリ直下 README.md
- backend/README.md
- frontend/README.md
- MANUAL-01-5-1：全画面・コンポーネント仕様の統合.pdf
- MANUAL-01-5-1：全画面・コンポーネント仕様の統合\_02.pdf
- care-facility-dx-quality-report.pptx

## 12. 変更履歴

| バージョン | 更新日     | 変更内容                       |
| ---------- | ---------- | ------------------------------ |
| 0.1.0      | 2026-12-03 | ドキュメント管理台帳の新規作成 |
| 0.2.0 | 2026-12-04 | STEP 41：施設ダッシュボード・未返信検索対応 |
| 0.3.0 | 2026-12-07 | STEP 42-A：ロール制御・品質実績・台帳更新 |
| 0.4.0 | 2026-12-07 | STEP 42-B：本番Migration適用・復旧実績と再発防止 |
| 0.5.0 | 2026-12-10 | STEP 43：入居希望日必須化・品質712件・本番検証 |

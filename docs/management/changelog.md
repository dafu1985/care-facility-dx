# Care Facility DX 変更履歴

| 項目 | 内容 |
|---|---|
| 文書ID | MGMT-003 |
| バージョン | 0.5.0 |
| 作成日 | 2026-12-04 |
| 更新日 | 2026-12-10 |
| 状態 | Draft |
| 基準コミット | `08db55b` |

## 1. 適用範囲

添付の `git log --reverse --date=iso-strict --format="%h | %ad | %s" HEAD` 出力に基づく。コミット件名から確認できる変更の台帳であり、差分の精査やリリースタグ・本番反映の証明ではない。時刻はJST（+09:00）。改行欠落箇所は次のハッシュ・日時を境界として分離した。文字化けしていた13件のコミット件名は、UTF-8で再取得したGitログに基づいて修正済みである。重複件名も別コミットとして保持する。

## 2. Git変更履歴

| ID | Hash | 日時（JST） | 件名（取得原文） | 確認状態 |
|---|---|---|---|---|
| CHG-001 | `5d661e3` | 2026-09-07T10:20:34+09:00 | chore: initialize development environment | 件名確認 |
| CHG-002 | `e372284` | 2026-09-07T14:38:41+09:00 | feat: implement facility search backend | 件名確認 |
| CHG-003 | `0c7fdba` | 2026-09-07T17:12:57+09:00 | feat: implement inquiry management API | 件名確認 |
| CHG-004 | `7c5a27a` | 2026-09-08T13:21:36+09:00 | feat: add JWT auth and facility inquiry authorization | 件名確認 |
| CHG-005 | `b0af551` | 2026-09-08T16:56:40+09:00 | feat: add facility inquiry authorization and tests | 件名確認 |
| CHG-006 | `82b2313` | 2026-09-08T17:10:47+09:00 | feat: add facility inquiry authorization and service tests | 件名確認 |
| CHG-007 | `5424cfc` | 2026-09-08T22:35:21+09:00 | feat: add facility availability update and tests | 件名確認 |
| CHG-008 | `a14d767` | 2026-09-08T23:14:22+09:00 | feat: add facility requirement update and tests | 件名確認 |
| CHG-009 | `ab32ccd` | 2026-09-09T08:24:13+09:00 | feat: add facility pricing update and tests | 件名確認 |
| CHG-010 | `7c2558d` | 2026-09-09T09:28:01+09:00 | feat: add facility basic information update and tests | 件名確認 |
| CHG-011 | `36f853e` | 2026-09-09T10:04:17+09:00 | feat: add facility basic information update and tests | 件名確認 |
| CHG-012 | `b3cce82` | 2026-09-09T10:28:14+09:00 | feat: add facility dashboard API and tests | 件名確認 |
| CHG-013 | `2af6303` | 2026-09-09T10:55:24+09:00 | feat: add inquiry summary to facility dashboard | 件名確認 |
| CHG-014 | `71aaa3c` | 2026-09-09T15:22:17+09:00 | feat: 施設ダッシュボードと問い合わせ機能のバックエンドを拡張 | 件名確認 |
| CHG-015 | `e48d279` | 2026-09-09T15:23:29+09:00 | feat: 施設ダッシュボードと問い合わせ対応画面を実装 | 件名確認 |
| CHG-016 | `22d6e8f` | 2026-09-09T17:54:17+09:00 | feat: 問い合わせ一覧に施設情報を追加 | 件名確認 |
| CHG-017 | `5917575` | 2026-09-09T17:56:44+09:00 | feat: ケアマネ向け施設検索と問い合わせ導線を実装 | 件名確認 |
| CHG-018 | `ba2253e` | 2026-09-09T22:41:15+09:00 | chore: VercelとNeon向けのデプロイ設定を追加 | 件名確認 |
| CHG-019 | `f9b348c` | 2026-09-09T22:44:23+09:00 | chore: Vercel向けフロントエンド設定を追加 | 件名確認 |
| CHG-020 | `d02e8d0` | 2026-09-09T23:22:19+09:00 | fix: VercelのNode実行バージョンを24系に固定 | 件名確認 |
| CHG-021 | `add23f0` | 2026-09-09T23:57:57+09:00 | fix: NestJSを11系へ統一してVercel互換性を改善 | 件名確認 |
| CHG-022 | `5300da5` | 2026-09-10T00:13:04+09:00 | fix: NestJSの本番ビルド出力を修正 | 件名確認 |
| CHG-023 | `9cd15f8` | 2026-09-10T01:25:41+09:00 | fix: フロントエンドの認証ガードとログイン導線を修正 | 件名確認 |
| CHG-024 | `102999f` | 2026-09-10T02:19:18+09:00 | fix: VercelフロントエンドのCORS設定を改善 | 件名確認 |
| CHG-025 | `e85cf49` | 2026-09-10T02:29:10+09:00 | feat: ログアウト機能を追加 | 件名確認 |
| CHG-026 | `a9a15db` | 2026-09-10T02:41:42+09:00 | feat: 施設ダッシュボードにログアウト機能を追加 | 件名確認 |
| CHG-027 | `df460a8` | 2026-09-10T17:18:42+09:00 | feat: add care manager dashboard | 件名確認 |
| CHG-028 | `ebe8183` | 2026-09-10T17:21:53+09:00 | feat: add care manager dashboard frontend | 件名確認 |
| CHG-029 | `7774ffd` | 2026-09-11T11:46:39+09:00 | fix: make care manager seed idempotent | 件名確認 |
| CHG-030 | `863ebb4` | 2026-09-11T11:48:44+09:00 | feat: improve care manager inquiry navigation | 件名確認 |
| CHG-031 | `26c90ba` | 2026-09-11T12:47:59+09:00 | feat: separate care manager inquiry status counts | 件名確認 |
| CHG-032 | `3e83f91` | 2026-09-11T12:48:43+09:00 | feat: separate inquiry status dashboard cards | 件名確認 |
| CHG-033 | `2de0dc4` | 2026-09-11T23:05:23+09:00 | feat: add placement case and medical matching foundation | 件名確認 |
| CHG-034 | `e93dfb9` | 2026-09-11T23:50:14+09:00 | feat: add placement case matching engine | 件名確認 |
| CHG-035 | `3ce0e9f` | 2026-09-12T00:51:58+09:00 | feat: improve placement case matching | 件名確認 |
| CHG-036 | `b270513` | 2026-09-14T13:20:54+09:00 | feat: link inquiries to placement cases | 件名確認 |
| CHG-037 | `ab31c44` | 2026-09-14T13:45:02+09:00 | feat: add placement case matching workflow | 件名確認 |
| CHG-038 | `1471398` | 2026-09-14T14:42:38+09:00 | fix: preserve candidate facilities on rematching | 件名確認 |
| CHG-039 | `7c5776c` | 2026-09-14T15:05:10+09:00 | test: add candidate rematching regression test | 件名確認 |
| CHG-040 | `0805b97` | 2026-09-14T15:32:27+09:00 | fix: prevent duplicate open inquiries | 件名確認 |
| CHG-041 | `7102de7` | 2026-09-14T16:56:57+09:00 | fix: handle duplicate inquiry conflict | 件名確認 |
| CHG-042 | `d5531d7` | 2026-09-14T17:53:45+09:00 | feat: link candidate facilities to open inquiries | 件名確認 |
| CHG-043 | `cc13d51` | 2026-09-15T12:15:07+09:00 | feat: add inquiry status transition rules | 件名確認 |
| CHG-044 | `e0dd49f` | 2026-09-15T16:20:29+09:00 | feat: support active inquiry candidate flow | 件名確認 |
| CHG-045 | `a1ab133` | 2026-09-17T15:13:55+09:00 | fix: add vercel spa rewrite | 件名確認 |
| CHG-046 | `e819eb3` | 2026-09-17T15:20:23+09:00 | fix: remove bom from vercel config | 件名確認 |
| CHG-047 | `ea9d244` | 2026-09-17T15:52:20+09:00 | feat: add placement case creation flow | 件名確認 |
| CHG-048 | `12417aa` | 2026-09-17T16:10:43+09:00 | fix: handle missing client condition | 件名確認 |
| CHG-049 | `da4e3b6` | 2026-09-17T16:58:23+09:00 | feat: add client condition edit flow | 件名確認 |
| CHG-050 | `2e1bb81` | 2026-09-17T23:19:50+09:00 | feat: add medical requirement edit flow | 件名確認 |
| CHG-051 | `d59592e` | 2026-09-17T23:48:50+09:00 | feat: seed medical condition master | 件名確認 |
| CHG-052 | `929e0ff` | 2026-09-18T00:41:51+09:00 | chore: ignore vercel local files | 件名確認 |
| CHG-053 | `9759482` | 2026-09-18T16:07:57+09:00 | feat: add inquiry unread message tracking | 件名確認 |
| CHG-054 | `bd233e3` | 2026-10-02T10:18:22+09:00 | feat: add inquiry unread notifications | 件名確認 |
| CHG-055 | `a4af278` | 2026-10-02T14:03:57+09:00 | feat: redesign care manager dashboard layout | 件名確認 |
| CHG-056 | `f09c09a` | 2026-10-06T10:54:35+09:00 | feat: redesign placement case pages | 件名確認 |
| CHG-057 | `67f2164` | 2026-10-07T16:07:08+09:00 | feat: redesign client condition edit page | 件名確認 |
| CHG-058 | `a0aeb43` | 2026-10-27T16:56:54+09:00 | feat: redesign medical requirements edit page | 件名確認 |
| CHG-059 | `606f8b1` | 2026-10-28T16:54:53+09:00 | feat: redesign facility search page | 件名確認 |
| CHG-060 | `8022877` | 2026-10-29T14:01:47+09:00 | style: redesign facility detail page UI | 件名確認 |
| CHG-061 | `9de3385` | 2026-10-29T14:28:33+09:00 | style: redesign inquiry create page UI | 件名確認 |
| CHG-062 | `aecfe65` | 2026-10-29T15:10:26+09:00 | style: redesign inquiry list page UI | 件名確認 |
| CHG-063 | `4c9050e` | 2026-10-29T15:53:03+09:00 | style: redesign inquiry detail page UI | 件名確認 |
| CHG-064 | `c4b2fa5` | 2026-10-29T16:42:30+09:00 | feat: localize inquiry status messages to Japanese | 件名確認 |
| CHG-065 | `bfa763a` | 2026-10-30T08:35:41+09:00 | refactor: extract inquiry status chip and message list components | 件名確認 |
| CHG-066 | `fb78cb7` | 2026-10-30T15:24:57+09:00 | feat(admin): add facility management and status controls | 件名確認 |
| CHG-067 | `4ef6153` | 2026-10-30T15:32:11+09:00 | feat(admin): add admin APIs and facility visibility controls | 件名確認 |
| CHG-068 | `dc4fe3b` | 2026-10-30T15:49:53+09:00 | refactor(inquiries): improve inquiry detail components and state handling | 件名確認 |
| CHG-069 | `5b5e4f7` | 2026-10-30T15:57:52+09:00 | chore(admin): add admin account management scripts | 件名確認 |
| CHG-070 | `400c23e` | 2026-11-05T13:50:03+09:00 | feat(admin): extend facility details and reset scroll on navigation | 件名確認 |
| CHG-071 | `2bfa628` | 2026-11-05T22:27:36+09:00 | feat: add facility medical capabilities management | 件名確認 |
| CHG-072 | `6ed1c8e` | 2026-11-06T09:55:56+09:00 | fix: preserve candidate workflow status during rematching | 件名確認 |
| CHG-073 | `a984a15` | 2026-11-06T13:11:33+09:00 | feat: track current facility matches independently of workflow status | 件名確認 |
| CHG-074 | `d019b5d` | 2026-11-06T13:44:08+09:00 | fix: clarify historical facility match scores | 件名確認 |
| CHG-075 | `6743525` | 2026-11-06T13:50:14+09:00 | fix: clarify candidate facility sort order description | 件名確認 |
| CHG-076 | `603fad4` | 2026-11-06T15:13:05+09:00 | fix: prevent duplicate active inquiries per candidate facility | 件名確認 |
| CHG-077 | `9e7963d` | 2026-11-06T17:39:55+09:00 | test: add inquiry status form tests with Vitest | 件名確認 |
| CHG-078 | `eab4b67` | 2026-11-06T18:17:38+09:00 | fix: display cancelled inquiry status in Japanese | 件名確認 |
| CHG-079 | `33a8741` | 2026-11-25T09:38:02+09:00 | fix: improve inquiry status update error messages | 件名確認 |
| CHG-080 | `b9597a4` | 2026-11-25T13:12:49+09:00 | feat: improve inquiry message validation and error handling | 件名確認 |
| CHG-081 | `0095d5d` | 2026-11-30T15:55:14+09:00 | feat: improve inquiry unread polling and read status reliability | 件名確認 |
| CHG-082 | `6089a82` | 2026-12-01T00:06:59+09:00 | fix: restore admin facility detail route and add routing tests | 件名確認 |
| CHG-083 | `0754a65` | 2026-12-03T13:24:15+09:00 | fix: expose Retry-After header and extend unread polling tests | 件名確認 |
| CHG-084 | `51cb73a` | 2026-12-04T13:41:50+09:00 | docs: add comprehensive system documentation and user manuals | 件名確認 |
| CHG-085 | `350d693` | 2026-12-04T16:39:36+09:00 | feat: redesign facility dashboard and add unanswered inquiry filtering | 件名確認 |
| CHG-086 | `68e7529` | 2026-12-07T11:11:53+09:00 | docs: update specifications and manuals for facility dashboard redesign | 件名確認 |
| CHG-087 | `7d41465` | 2026-12-07T12:34:58+09:00 | fix: restrict placement case access to care managers | 件名確認 |
| CHG-088 | `c96dfd3` | 2026-12-07T12:44:12+09:00 | docs: update placement case access control specifications and quality records | 件名確認 |
| CHG-089 | `25f2137` | 2026-12-07T17:48:12+09:00 | docs: record production migration recovery and regression verification | 件名・確定ログ確認 |
| CHG-090 | `08db55b` | 2026-12-10T14:17:14+09:00 | feat: require desired move-in date when creating placement cases | 件名・差分統計確認 |

## 3. 履歴取得上の制約

- 取得コミット：90件（既存88件＋STEP 42-B文書・STEP 43製品コミット各1件）。文字化けしていた13件はUTF-8再取得により修正済み。
- 原文確認は2026-12-04、CHG-084〜088は2026-12-07の取得ログ（著者日時）による。PowerShellでは次のようにUTF-8で再取得する。現在のファイルは変更しない。

```powershell
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
git -c i18n.logOutputEncoding=UTF-8 log --reverse --date=iso-strict --format="%h | %ad | %s" HEAD
```

## 4. 主要な品質改善の記録

| コミット | 確認内容 |
|---|---|
| 603fad4 | 進行中問い合わせ重複防止 |
| 9e7963d | ステータスフォームテスト |
| eab4b67 | キャンセル表示の日本語化 |
| 33a8741 | 更新エラー表示改善 |
| b9597a4 | 返信入力検証・エラー処理 |
| 0095d5d | 未読ポーリング・既読信頼性。旧検証568件成功（実DB76件含む） |
| 6089a82 | 管理者施設詳細ルート復旧・ルーティングテスト |
| 0754a65 | Retry-After公開ヘッダーとテスト拡充。報告済み単体/FE計555件成功、実DB再試験なし |
| 350d693 | STEP 41：Frontend407、Backend157、実DB89、計653件成功 |
| 7d41465 | STEP 42-A：Frontend429件、開発環境手動18件成功。Backend・実DB再試験なし |

## 5. 文書整備とSTEP 41・42-A（追記）

STEP 41は製品 `350d693`、文書 `68e7529` が確定し、main/origin/main同期を確認済み。STEP 42-Aは製品 `7d41465` が2026-12-07に確定。STEP 42-A文書コミット `c96dfd3` とmain/origin/mainの一致を2026-12-07の取得ログで確認。著者日時を確認しCHG-088として追加。当時の台帳は当該コミットまでを対象とした。

### STEP 42-B 本番運用変更記録（Gitコミットとは別管理）

2026-12-07 STEP 42-B：Neon production / neondbで未適用2件を既存Migrationにより適用（単一トランザクション、COMMIT成功）。履歴21→23件、未適用2→0件、candidate_facility 8→9列、inquiry索引3→4件。候補施設GETは500→200、案件詳細表示が回復。本番手動回帰17/17 PASS（開発者報告）。製品コード変更・再デプロイなし。

ローカル作業基準：`c96dfd3`（製品 `7d41465`）。Migrationファイル23件はGit一覧とCLI出力で一致。新規Gitコミットではない。STEP 42-Bの文書反映・件数確認・git diff --check（終了コード0）を確認。文書コミット `25f2137` の確定は後続ログで確認済み。

障害時のBackend SQL例外ログは未取得。Vercel DATABASE_URLはSecretのため直接照合不可（案件ID一致・DB変更後のAPI回復が接続先の強い裏付け）。デプロイ識別子・稼働コミットの直接照合、復元試験、全ロール本番認可、回帰テストデータの整理は未完了。SSL警告は残る。

### STEP 43（2026-12-10）

製品 `08db55b` をmainへPush、origin/mainとの差分0/0。7ファイル、+425/-15、Migration23件維持。新規案件の入居希望日を必須化し、Frontend437・Backend単体186・実DB89の計712件成功。本番Vercel両プロジェクトでProduction / Current / ReadyおよびSource Commitを確認。本番手動20/20 PASS。STEP 43文書コミット自身は未確定のため台帳へ未登録。

## 6. 関連文書

[QA-002](../quality/test-results.md) / [QA-003](../quality/quality-report.md) / [MGMT-001](improvement-backlog.md) / [MGMT-002](development-roadmap.md)

## 変更履歴

| バージョン | 日付 | 内容 |
|---|---|---|
| 0.1.0 | 2026-12-04 | 初版。既存資料に基づく整理。 |
| 0.2.0 | 2026-12-04 | STEP 41検証記録追記（コミット台帳は旧基準保持） |
| 0.3.0 | 2026-12-07 | STEP 41確定履歴とSTEP 42-Aを追記、台帳87件 |
| 0.4.0 | 2026-12-07 | STEP 42-B：本番Migration適用・復旧実績と再発防止、台帳88件 |
| 0.5.0 | 2026-12-10 | STEP 43：製品・文書履歴90件と本番受入記録 |

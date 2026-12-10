# Care Facility DX テスト仕様書

| 項目 | 内容 |
|---|---|
| 文書ID | QA-001 |
| バージョン | 0.5.0 |
| 作成日 | 2026-12-04 |
| 更新日 | 2026-12-10 |
| 状態 | Draft |
| 基準コミット | `08db55b` |

## 1. 目的・適用範囲

対象は基準コミットのCare Facility DX。SPEC-004〜011、USER-001〜003、OPS-001〜004と整合する回帰・異常系・境界・認可・実DB・運用試験の計画を定義する。以下のテストケースIDは文書化時に新規採番した観点単位であり、既存の個別it/test関数と1対1に対応しない。実行済みの判定はQA-002を参照する。

## 2. 環境・前提

Windows / PowerShell 5.1、Node 24.x、npm、Docker PostgreSQL 17。FrontendはVitest/jsdom/Testing Library、BackendはJest、結合は専用DB。実行前にGitコミット・依存・接続先を確認する。開発DB・本番DBに対して結合テストのfixture作成や削除を行わない。個人情報を含まないテストデータを使用する。`.env.test.local` の実値や認証情報を証跡へ含めない。接続先確認・実行条件は[開発環境構築手順書](../operations/development-setup.md)参照。

## 3. 判定基準

PASS=期待値と実測が一致、FAIL=不一致、未実施=試験なし、未確認=証跡不足。対象コミット違いは過去実績として別管理。実際のHTTP応答・DB保存値・画面を必要に応じ照合し、テスト件数は自動試験と手動操作を合算しない。全件成功率はコードカバレッジと異なる。重大な認可・データ整合性障害はリリース前に評価する。

## 4. テスト観点管理台帳（計画）

| ID | 観点 | 前提 | 操作 | 期待結果 | 試験種別 |
|---|---|---|---|---|---|
| TC-001 | 認証 | 有効なACTIVEテストユーザー | ログインし /auth/me を確認 | 200、JWT取得、ロール別ホーム | 自動/ブラウザ |
| TC-002 | 認証 | 誤ったパスワード・停止ユーザー・期限切れJWT | login/me を個別に呼ぶ | 401、保護データ非表示 | API/E2E |
| TC-003 | 認可 | 未ログイン・非ADMIN | 保護画面と管理画面に遷移 | RequireAuth/RequireAdminの制御、APIでも拒否 | 自動/API |
| TC-004 | 認可 | 別施設・別案件・別問い合わせのID | 読み取り/更新を試す | 各APIの403/404、データ不変 | API/実DB |
| TC-005 | 施設検索 | テスト施設と複数条件 | 検索・条件クリア・ページ移動 | 条件一致、ページ20件、停止施設非表示 | ブラウザ/API |
| TC-006 | 施設基本情報 | 所属施設・管理者・非所属職員 | 基本情報を変更して再取得 | 許可者のみ保存、必須項目検証 | API/ブラウザ |
| TC-007 | 空床情報 | AVAILABLE/FEW/FULL/UNKNOWN等 | 空き数・入居日を保存 | 正規化・範囲・更新者情報を確認 | API/実DB |
| TC-008 | 施設料金・受入条件 | 境界・逆転・負値・正常値 | 料金/要介護度/対応可否を更新 | 不正を拒否、正常値保存 | API/ブラウザ |
| TC-009 | 施設医療対応 | 医療マスター・既存設定 | 対応可否を全置換、全解除も試す | 定義に従い保存、全解除は現行制約を確認 | API/実DB |
| TC-010 | 管理者 | ACTIVE/INACTIVE施設 | 一覧、詳細、利用停止/再開 | 一覧に両方、一般検索は停止施設除外 | API/ブラウザ |
| TC-011 | 案件新規・一覧 | CARE_MANAGER、有効な入居希望日 | 必須日付のみ、任意項目付きで登録・一覧・詳細・再読込 | 作成成功・日付維持・所有者限定 | API/ブラウザ |
| TC-012 | 利用者条件 | 案件と既存条件 | 年代・要介護度・予算・その他条件保存 | 再表示で保存値と一致 | API/実DB |
| TC-013 | 案件医療条件 | 既存条件あり | 必須/希望、補足を保存、失敗を再現 | 有効項目反映、途中失敗時の原子性評価 | API/実DB |
| TC-014 | マッチング | 適合・不適合施設と条件 | POST matching、GET candidates | 必須条件・加点・履歴保持と並び順を仕様照合 | 自動/API/実DB |
| TC-015 | 問い合わせ作成 | 通常施設・候補施設 | 件名/本文/関連IDを送信 | 関連と初回メッセージ保存、無効入力拒否 | API/実DB |
| TC-016 | 重複問い合わせ | 同一候補施設に進行中問い合わせ | 同時に作成を試行 | 部分一意制約により重複拒否、409 | 自動/実DB |
| TC-017 | ステータス遷移 | 各ロール・5状態 | 許可/禁止遷移を実行 | 許可操作のみ更新、禁止403、履歴生成 | 自動/API |
| TC-018 | 返信境界 | 空白、改行、2000/2001文字、日本語・絵文字 | 返信を入力してAPI送信 | 正規化後1〜2000文字、内部改行保持、範囲外400 | 自動/API |
| TC-019 | 返信異常系 | 通信遮断と再取得失敗 | 送信失敗、送信成功後GET失敗 | 失敗入力保持、成功後クリア・再読込案内 | 自動/ブラウザ |
| TC-020 | 排他・画面切替 | 返信/状態更新中・別問い合わせ | 同時操作と遷移を試す | 排他、古い取得結果で上書きしない | 自動/ブラウザ |
| TC-021 | 既読精度 | 同一ミリ秒の異なるDB時刻 | readを新旧順・同時実行 | マイクロ秒維持、既読時刻後退なし、一意行 | 実DB |
| TC-022 | 未読分離 | 異なるユーザー/施設・自分の送信 | 未読集計とread | 対象範囲のみ集計、他ユーザーに影響なし | 実DB/API |
| TC-023 | 未読通知 | 初回、件数増、同数最新日時変化 | サマリーを順次取得 | 初回通知なし、条件一致で通知、6秒で閉じる | 自動/ブラウザ |
| TC-024 | 未読通信制御 | 非表示、オフライン、復帰、中断 | DevTools/テストで状態変更 | 停止・通信中断・復帰、同時1件 | 自動/ブラウザ |
| TC-025 | 未読再試行 | 一時失敗、429、401/403、致命的エラー | レスポンスを模擬、復帰を試す | 60/120/240/300秒、429指定尊重、停止分類 | 自動/ブラウザ |
| TC-026 | CORS | 許可Origin・許可外Origin | GETとOPTIONS、Retry-After公開確認 | 許可範囲とヘッダーがSPEC-007に一致 | HTTP/ブラウザ |
| TC-027 | セッション切替 | ログアウト、別ユーザー | 再ログイン・Network確認 | 旧ユーザー情報/通信が残らない、再取得 | ブラウザ |
| TC-028 | 回帰 | 対象コミットと依存固定 | FE/BE lint、build、test | エラー0、全テスト成功、警告記録 | 自動 |
| TC-029 | 本番疎通 | 承認済み検証環境・テストデータ | デプロイ後の主要操作・権限確認 | 正常処理・権限拒否・ログ確認 | E2E |
| TC-030 | 負荷・可用性 | NFR暫定条件・隔離環境 | 検索/更新/マッチング/ポーリング測定 | p95・エラー率・稼働率を記録、目標は承認後判定 | 性能 |
| TC-031 | 復旧・セキュリティ | 隔離環境・承認済み手順 | バックアップ復元・権限/秘密/依存監査 | 復元整合性・RTO/RPO実測・リスク記録 | 運用 |
| TC-032 | 互換性・アクセシビリティ | 対象ブラウザ/端末と操作支援 | キーボード、画面幅、読み上げを確認 | 操作可能性・課題記録、適合は別評価 | 手動 |
| TC-033 | 未返信検索 | 最新通常MESSAGEの送信者・状態・日時 | SQL共通判定・返信前後・SYSTEM除外 | 集計と一覧一致 | 実DB |
| TC-034 | 検索条件 | statuses/unanswered・不正値 | DTO検証 | 正常変換・不正拒否 | 単体 |
| TC-035 | 認可・ページ | 他施設・20件超 | 絞り込み後のtotalとページ | 対象範囲と件数一致 | 実DB |
| TC-036 | 案件ナビ | 全ロール・取得待機/失敗 | AppNavigation表示・遷移・破棄 | ケアマネのみ案件メニューを表示、他メニュー維持 | 自動/手動 |
| TC-037 | 案件ガード | 全ロール・取得待機/失敗 | RequireCareManager・履歴置換・破棄 | 許可ロールのみ子画面、他はホームまたはエラー | 自動/手動 |
| TC-038 | 案件ルート | 案件関連5画面 | Routerのガード構成確認 | 5ルートすべてRequireCareManager適用 | 自動 |
| TC-039 | 案件新規の入力異常 | 未入力、NULL、空文字、空白、型不正、形式不正、存在しない日付、日時、年0000 | 画面入力・DTO単体・直接POST | 画面送信抑止、API 400、正常入力で解除 | 自動/API/手動 |
| TC-040 | 日付境界・互換性 | 有効な過去日・閏日・既存NULL案件 | 新規登録または既存閲覧、利用者条件を任意で保存 | 有効日付受付、既存NULL閲覧、利用者条件任意維持 | 自動/手動 |
| TC-041 | STEP 43回帰・本番反映 | 専用アカウント・データ、FE/BE同一Source Commit | ダッシュボード・案件一覧/詳細・利用者条件・マッチング・Console/Network | 正常操作、想定外エラーなし | 手動 |

### STEP 42-B 本番手動回帰観点（PR-42B-01〜17）

承認済み専用アカウント・架空データ・テスト施設で実施し、実利用者への通知を避ける。本番で自動結合テストやfixture削除は行わない。DB定義と対象4 GET（条件未登録時404は仕様）を事前確認する。テストデータの整理は承認済み手順で別途確認する。

| ID | 操作・確認 | 期待値 |
|---|---|---|
| PR-42B-01 | 別の既存案件詳細表示 | 正常表示 |
| PR-42B-02 | 利用者条件登録画面へ遷移 | 登録画面表示 |
| PR-42B-03 | 利用者条件登録・保存 | 保存成功 |
| PR-42B-04 | 利用者条件再読込表示 | 保存値表示 |
| PR-42B-05 | 医療要件登録画面へ遷移 | 登録画面表示 |
| PR-42B-06 | 医療要件登録・保存 | 保存成功 |
| PR-42B-07 | 医療要件表示 | 登録値表示 |
| PR-42B-08 | 施設マッチング実行 | 実行成功 |
| PR-42B-09 | マッチング結果表示 | 結果表示 |
| PR-42B-10 | 候補施設情報表示 | 候補情報表示 |
| PR-42B-11 | 再マッチング実行 | 実行成功 |
| PR-42B-12 | 再読込後候補施設情報維持 | 情報維持 |
| PR-42B-13 | 候補施設から問い合わせ作成 | 作成成功 |
| PR-42B-14 | 同一候補施設への進行中問い合わせ重複防止 | 重複作成されない |
| PR-42B-15 | 既存問い合わせ詳細表示 | 正常表示 |
| PR-42B-16 | HTTP 500なし | 500なし |
| PR-42B-17 | 予期しないアプリケーションエラーなし | 予期しないエラーなし |

実績はQA-002。既存TC/TF IDとは別の手動検証IDであり自動テスト件数に加算しない。

## 5. 既存自動テストファイル台帳

ファイル一覧の確認に基づく。本文を全件精査したものではなく、個別アサーション・実行件数・ケース対応は未確認。STEP 42-A Frontend 15ファイル、Backend単体7ファイル（STEP 41）。STEP 41実DB5スイート（新規1）。STEP 43はFrontend16、Backend単体9、実DB5スイート。実DB4スイートのファイル名はSTEP 43実行ログで確認。

| ID | 区分 | パス |
|---|---|---|
| TF-001 | Frontend | frontend/src/features/admin/components/RequireAdmin.test.tsx |
| TF-002 | Frontend | frontend/src/features/auth/components/RequireAuth.test.tsx |
| TF-003 | Frontend | frontend/src/features/inquiries/api/get-inquiry-unread-summary.test.ts |
| TF-004 | Frontend | frontend/src/features/inquiries/components/InquiryMessageForm.test.tsx |
| TF-005 | Frontend | frontend/src/features/inquiries/components/InquiryStatusForm.test.tsx |
| TF-006 | Frontend | frontend/src/features/inquiries/components/InquiryUnreadNotifier.test.tsx |
| TF-007 | Frontend | frontend/src/features/inquiries/utils/inquiry-message.test.ts |
| TF-008 | Frontend | frontend/src/features/inquiries/utils/inquiry-message-send-error.test.ts |
| TF-009 | Frontend | frontend/src/features/inquiries/utils/inquiry-status-update-error.test.ts |
| TF-010 | Frontend | frontend/src/features/inquiries/utils/inquiry-unread-detection.test.ts |
| TF-011 | Frontend | frontend/src/features/inquiries/utils/inquiry-unread-error.test.ts |
| TF-012 | Frontend | frontend/src/features/inquiries/utils/inquiry-unread-polling.test.ts |
| TF-013 | Frontend | frontend/src/router/index.test.tsx |
| TF-014 | Backend単体 | backend/src/app.controller.spec.ts |
| TF-015 | Backend単体 | backend/src/modules/care-managers/care-managers.service.spec.ts |
| TF-016 | Backend単体 | backend/src/modules/facilities/facilities.service.spec.ts |
| TF-017 | Backend単体 | backend/src/modules/inquiries/inquiries.service.spec.ts |
| TF-018 | Backend単体 | backend/src/modules/inquiries/dto/create-inquiry-message.dto.spec.ts |
| TF-019 | Backend単体 | backend/src/modules/placement-cases/placement-cases.service.spec.ts |
| TF-020 | Backend単体 | backend/src/modules/inquiries/dto/inquiry-search.dto.spec.ts |
| TF-021 | 実DB結合 | backend/test/integration/inquiry-unanswered.integration-spec.ts |
| TF-022 | Frontend | frontend/src/components/layout/AppNavigation.test.tsx |
| TF-023 | Frontend | frontend/src/features/auth/components/RequireCareManager.test.tsx |
| TF-024 | Frontend | frontend/src/features/placement-cases/pages/PlacementCaseCreatePage.test.tsx |
| TF-025 | Backend単体 | backend/src/modules/placement-cases/dto/create-placement-case.dto.spec.ts |
| TF-026 | Backend単体 | backend/src/modules/placement-cases/placement-cases.create.spec.ts |
| TF-027 | 実DB結合 | backend/test/integration/database-connection.integration-spec.ts |
| TF-028 | 実DB結合 | backend/test/integration/database-migration.integration-spec.ts |
| TF-029 | 実DB結合 | backend/test/integration/inquiry-test-fixtures.integration-spec.ts |
| TF-030 | 実DB結合 | backend/test/integration/inquiries-read-status.integration-spec.ts |

| 種別 | 過去の件数 |
|---|---|
| DB接続 | 8 |
| Migration | 6 |
| fixture | 11 |
| 既読 | 51 |

STEP 42-Aの純増22件：TC-036の6件、TC-037の11件、TC-038の5件（既存TF-013は38→43件）。手動受入18項目の実績はQA-002。非許可ロールによる全5ルートの実ブラウザ直接入力は未完了（一覧・新規のみ実施）。

## 6. 実行手順

OPS-001に従い依存導入・環境変数・専用DBを準備。次のコマンドは再試験時に実行するもので、今回実行していない。

```powershell
cd C:\Users\user\care-facility-dx\frontend
npm.cmd run lint
npm.cmd run build
npm.cmd run test
cd ..\backend
npm.cmd run lint
npm.cmd run build
npm.cmd run test -- --runInBand
# 専用テストDBの接続先と設定を確認してからのみ実行
npm.cmd run test:integration
# E2Eは対象環境とfixture安全性を確認して別途実行
# npm.cmd run test:e2e
```

各コマンドの終了コード・実行日時・件数・警告・対象コミットを保存する。既存テストが本番DBへ接続しないことを設定本文で確認してから実行する。単体テスト・結合テストの設定全文は未確認。

STEP 43では結合テスト前に `.env.test.local` の設定とGit除外、Docker Desktop context/endpoint、稼働コンテナの内部IP、実DBの名前・ユーザー・ポート・サーバーIPを照合する。Dockerの内部IPを127.0.0.1に固定判定しない。接続ホストは127.0.0.1固定。安全確認に失敗した場合は実行中止。開発・本番手動はQA-002のDEV-43/PROD-43を参照。既存NULLの対象がなければ未確認とし、実利用者データを書き換えない。

## 7. 証跡テンプレート

```markdown
### TC-xxx 実行記録
- 実行日・担当・コミット：
- 環境・DB接続先（秘密を除く）：
- 前提・入力：
- 操作：
- 期待値：
- 実測値：
- 判定：PASS / FAIL / 未実施 / 未確認
- ログ・画像・関連不具合：
- 再試験：
```

## 8. 関連文書・根拠

[API仕様書](../specifications/api-specification.md)、[非機能要件仕様書](../specifications/non-functional-requirements.md)、[エラー処理仕様書](../specifications/error-handling.md)、[テスト結果報告書](test-results.md)、[既知の課題一覧](known-issues.md)。根拠：2026-12-03 Frontendファイル一覧、2026-12-04 APIソース・運用情報、既存仕様書、2026-11-30品質検証報告書。実行対象の全個別テスト本文と網羅率は未取得。

## 変更履歴

| バージョン | 日付 | 内容 |
|---|---|---|
| 0.1.0 | 2026-12-04 | 初版。既存証跡・静的調査を整理。新規試験なし。 |
| 0.2.0 | 2026-12-04 | STEP 41：施設ダッシュボード・未返信検索対応 |
| 0.3.0 | 2026-12-07 | STEP 42-A：ロール制御の回帰試験観点・ファイル追加 |
| 0.4.0 | 2026-12-07 | STEP 42-B：本番Migration適用・復旧実績と再発防止 |
| 0.5.0 | 2026-12-10 | STEP 43：案件必須日付・互換性・専用DB安全確認 |

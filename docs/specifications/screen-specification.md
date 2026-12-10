# Care Facility DX 画面仕様書

| 項目 | 内容 |
|---|---|
| 文書ID | SPEC-004 |
| バージョン | 0.4.0 |
| 更新日 | 2026-12-10 |
| 対象コミット | `08db55b` |
| 状態 | Draft |

## 1. 対象と確認範囲

ルーター、ページファイル一覧、HomePage、AppNavigation、Controllerのデコレーター抽出結果に基づく。画面項目、ボタン名称、入力制約、実際の操作導線は画面ソース・実画面確認後に確定する。画面のルート保護とAPI認可は別の制御である。

## 2. 画面一覧

| ID | 画面 | URL | コンポーネント | ルート保護 |
|---|---|---|---|---|
| SCR-001 | ログイン | `/login` | LoginPage | なし |
| SCR-002 | ホーム | `/` | HomePage | RequireAuth |
| SCR-003 | 問い合わせ一覧 | `/inquiries` | InquiryListPage | RequireAuth |
| SCR-004 | 問い合わせ詳細 | `/inquiries/:inquiryId` | InquiryDetailRoute / InquiryDetailPage | RequireAuth |
| SCR-005 | 施設検索 | `/facilities` | FacilitySearchPage | RequireAuth |
| SCR-006 | 施設詳細 | `/facilities/:facilityId` | FacilityDetailPage | RequireAuth |
| SCR-007 | 問い合わせ作成 | `/facilities/:facilityId/inquiry` | InquiryCreatePage | RequireAuth |
| SCR-008 | 施設探し案件一覧 | `/placement-cases` | PlacementCaseListPage | RequireAuth + RequireCareManager |
| SCR-009 | 案件作成 | `/placement-cases/new` | PlacementCaseCreatePage | RequireAuth + RequireCareManager |
| SCR-010 | 利用者条件編集 | `/placement-cases/:placementCaseId/conditions` | ClientConditionEditPage | RequireAuth + RequireCareManager |
| SCR-011 | 医療要件編集 | `/placement-cases/:placementCaseId/medical-requirements` | MedicalRequirementsEditPage | RequireAuth + RequireCareManager |
| SCR-012 | 案件詳細 | `/placement-cases/:placementCaseId` | PlacementCaseDetailPage | RequireAuth + RequireCareManager |
| SCR-013 | 管理者用施設一覧 | `/admin/facilities` | AdminFacilitiesPage | RequireAuth + RequireAdmin |
| SCR-014 | 管理者用施設詳細 | `/admin/facilities/:facilityId` | AdminFacilityDetailPage | RequireAuth + RequireAdmin |

画面名称は文書管理上の名称であり、実際の見出しと一致するかは未確認。

## 3. 共通レイアウト

認証後はAuthenticatedLayoutを共有する。共通ナビゲーションは次の項目を持つ。施設探し案件のみCARE_MANAGER限定。

| 表示ラベル | 遷移先 |
|---|---|
| ホーム | `/` |
| 施設探し案件（CARE_MANAGERのみ） | `/placement-cases` |
| 施設検索 | `/facilities` |
| 問い合わせ | `/inquiries` |

ホームは完全一致、その他はpathnameの前方一致で選択状態を判定する。getMe()でCARE_MANAGERを確認した場合だけ案件メニューを表示する。確認中・取得失敗時は非表示。表示されることは操作権限を保証しない。画面幅に応じてボタンの寸法が変化し、折り返し表示する。

未読監視は共通レイアウトで実行する。初回取得時は既存未読の新着通知を抑制する。通常取得は通信完了から30秒後。通知は6秒で自動終了する。

案件5画面（SCR-008〜012）はRequireCareManagerで保護。権限確認中は「権限を確認しています...」、API失敗時は「ユーザー権限を確認できませんでした。」を表示し子画面を描画しない。非CARE_MANAGERは `/` へreplace。

## 4. ホーム画面詳細（SCR-002）

| サブID | ロール | 表示コンポーネント | 条件 |
|---|---|---|---|
| SCR-002-A | CARE_MANAGER | CareManagerDashboardPage | role一致 |
| SCR-002-B | FACILITY | FacilityDashboardPage | role一致かつfacilityIdあり |
| SCR-002-C | ADMIN | AdminDashboardPage | role一致 |

HomePageはgetMe()を呼び出す。非同期処理完了後、ユーザー情報に基づき表示を切り替える。破棄後のstate更新を抑制する。

| 状態 | 表示文言 |
|---|---|
| 読み込み中 | 読み込み中... |
| 取得失敗 | ログインユーザー情報の取得に失敗しました。 |
| ユーザーなし | ユーザー情報を取得できませんでした。 |
| FACILITYで所属施設IDなし | 所属施設情報を取得できませんでした。 |
| 想定外ロール | このアカウントに対応する画面がありません。 |

### SCR-002-B / SCR-003：STEP 41

施設ホームは最大幅xl、グラデーション見出し、空き状況・未完了・未返信・登録状況の4カード、最近の問い合わせ、施設情報2列（狭幅1列）、医療対応・登録状態の順。空き状況カードは編集、未完了・未返信カードは施設ID付き一覧へ、最近の問い合わせは詳細へ遷移。登録状況は空き・料金・受入条件の3項目。ログアウトは共通ヘッダーのみ。一覧は検索総件数、未対応・対応中／未返信のラベル、絞り込み解除、ページ切替を表示。PC実画面で3件／2件の一致確認。狭幅の個別証跡は未確認。

## 5. 画面別機能・関連API（暫定対応）

APIパスは `/api/v1` を省略。対応はルート名・APIファイル名から整理したもので、各画面からの実際の呼び出し箇所は未確認のものを含む。

| 画面 | 機能 | 関連API |
|---|---|---|
| SCR-001 | 認証 | POST /auth/login |
| SCR-002 | ロール判定 | GET /auth/me |
| SCR-002-A | ケアマネジャーダッシュボード | GET /care-managers/dashboard |
| SCR-002-B | 所属施設ダッシュボード | GET /facilities/:facilityId/dashboard |
| SCR-002-C | 管理者ダッシュボード | GET /admin/dashboard |
| SCR-003 | 問い合わせ一覧 | GET /inquiries |
| SCR-004 | 詳細・返信・既読・状態変更 | GET /inquiries/:inquiryId、POST /inquiries/:inquiryId/messages、PUT /inquiries/:inquiryId/read、PATCH /inquiries/:inquiryId/status |
| SCR-005 | 施設検索 | GET /facilities |
| SCR-006 | 施設情報閲覧 | GET /facilities/:facilityId、GET /facilities/:facilityId/medical-capabilities |
| SCR-007 | 問い合わせ登録 | POST /inquiries |
| SCR-008 | 案件一覧 | GET /placement-cases |
| SCR-009 | 案件登録 | POST /placement-cases |
| SCR-010 | 利用者条件 | GET・PUT /placement-cases/:id/conditions |
| SCR-011 | 医療要件 | GET・PUT /placement-cases/:id/medical-requirements、GET /medical-conditions |
| SCR-012 | 案件詳細・候補施設・マッチング | GET /placement-cases/:id、GET /placement-cases/:id/candidates、POST /placement-cases/:id/matching |
| SCR-013 | 管理施設一覧 | GET /admin/facilities |
| SCR-014 | 管理施設詳細・状態変更候補 | GET /admin/facilities/:facilityId、PATCH /admin/facilities/:facilityId/status |
| 共通 | 未読件数取得 | GET /inquiries/unread-summary |

施設情報、空き状況、受入条件、料金、医療対応情報の更新APIも存在する。更新フォームの配置・表示条件は未確認。

### SCR-009：STEP 43 新規案件作成

| 項目 | 入力・表示仕様 |
|---|---|
| 入居希望日 | 必須マーク、初期値空欄、YYYY-MM-DDの実在日（年0000不可、過去日可） |
| 緊急度・メモ | 任意。既存入力制御維持 |
| 作成ボタン | 未入力/不正時は日付欄にエラー表示しPOSTしない。正常日付でエラー解除 |
| 正常登録 | POST成功後、詳細へreplace。詳細・一覧に日付表示 |

既存NULL案件の詳細表示を本番確認済み。SCR-010の入居希望日は任意。新規画面の実画像は今回未更新。

## 6. 詳細画面仕様の確認事項

各画面について、実画面とソースを照合し、見出し、入力欄、必須・任意、選択肢、初期値、操作ボタン、成功・失敗時表示、権限制約、遷移先、スクリーンショットを追記する。

## 7. 参照資料

- frontend/src/router/index.tsx
- frontend/src/components/layout/AppNavigation.tsx
- frontend/src/features/auth/pages/HomePage.tsx
- 2026-12-03 ページ・Controller・APIファイル一覧取得結果

## 8. 変更履歴

| 版 | 日付 | 内容 |
|---|---|---|
| 0.1.0 | 2026-12-03 | ルート・共通ナビゲーション・ホーム詳細の初版 |
| 0.2.0 | 2026-12-04 | STEP 41：施設ダッシュボード・未返信検索対応 |
| 0.3.0 | 2026-12-07 | STEP 42-A：案件5ルートと共通ナビ仕様 |
| 0.4.0 | 2026-12-10 | STEP 43：SCR-009必須表示・入力制御・遷移 |

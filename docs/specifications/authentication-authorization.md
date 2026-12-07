# SPEC-009 認証・認可仕様書

| 項目 | 内容 |
|---|---|
| 文書ID | SPEC-009 |
| バージョン | 0.2.0 |
| 作成日 | 2026-12-04 |
| 更新日 | 2026-12-07 |
| 状態 | Draft |
| 基準コミット | `7d41465` |
| 対象 | Care Facility DX |

## 1. 適用範囲・根拠

現行実装の認証・認可を記録するAs-Is仕様書。2026-12-04取得のAPIソース（上記コミット）、先行Frontend調査、SPEC-006/007/008を根拠とする。Frontend抽出時のコミットは独立確認されていない。新規通信試験、実DB照合、侵入試験、運用環境設定の検証は未実施。改善案は現行仕様と区別する。

## 2. 認証・認可の構造

```mermaid
flowchart TD
  UI[Frontend] --> FE[RequireAuth / RequireAdmin / RequireCareManager]
  FE --> HTTP[Axios Bearer JWT]
  HTTP --> JWT[JwtAuthGuard / JwtStrategy]
  JWT --> ROLE[RolesGuard / Roles metadata]
  ROLE --> SVC[Service resource authorization]
  SVC --> DB[(PostgreSQL)]
```

上図は保護対象APIの概念図。公開APIはGuardを通らない。Frontend画面制御はアクセス制御の代替ではない。JWTの署名・期限の確認と、操作対象リソースの所有・所属確認は別の責務である。

## 3. ユーザー・ロール・状態

| 値 | 意味 |
|---|---|
| CARE_MANAGER | ケアマネジャー |
| FACILITY | 施設職員 |
| ADMIN | 管理者 |

`app_user.status` は ACTIVE / INACTIVE / SUSPENDED。ログインはACTIVEのみ。施設職員の所属状態は `facility_staff.status` で別途管理する。施設自体の利用状態 `facility.status` とも別概念である。施設職員の所属内ロールとJWTのアプリケーションロールを同一視しない。

## 4. ログイン（API-006）

`POST /api/v1/auth/login`。認証不要。LoginDtoはemailをIsEmail、passwordをIsString・IsNotEmptyで検証する。

```mermaid
sequenceDiagram
  participant F as LoginPage
  participant A as AuthService
  participant D as User repository
  F->>A: email, password
  A->>D: findOne(email)
  D-->>A: user or null
  A->>A: user / passwordHash / ACTIVE / bcrypt.compare
  A->>A: JWT signAsync
  A-->>F: accessToken, userId, role, email
  F->>F: save token and navigate to home
```

- ユーザー不存在またはハッシュなし：401 `Invalid email or password`。
- ACTIVE以外：401 `User is not active`。
- bcrypt照合不一致：401 `Invalid email or password`。
- DTO不正：400。成功：200（HttpCode指定）。
- パスワードハッシュをレスポンスに含めない。Frontendのログインエラー表示は例外種別を区別しない。

## 5. JWT発行・検証

| 項目 | 現行仕様 |
|---|---|
| 発行 | AuthService / JwtService.signAsync |
| 署名用設定 | JWT_SECRET（ConfigService.getOrThrow） |
| 有効期限 | 1h |
| Payload | sub=userId, role, email |
| 取得位置 | Authorization: Bearer token |
| 期限検証 | ignoreExpiration=false |
| validate | subがない場合401、userId/role/emailを返却 |
| DB再照会 | JwtStrategyでは行わない |

`JwtAuthGuard` は Passport AuthGuard('jwt')。`CurrentUser` は request.user を取得する。署名アルゴリズムの明示指定や鍵ローテーションの運用は取得ソースからは確認できない。署名済みJWTのroleを認可に使用するため、発行後のユーザー停止やロール変更が直ちに反映される保証はない。リフレッシュ・失効リスト・サーバーログアウトAPIは34業務APIの範囲に存在しない。

## 6. RBAC

`Roles` は `roles` メタデータを付加する。RolesGuardはReflector.getAllAndOverrideでメソッド、クラスの順に取得する。メタデータなし/空配列なら通過、userなしならfalse、ロール不一致なら403 `You do not have the required role`。このGuardはJWT検証そのものではない。全体共通Guardの登録は確認されず、各ControllerのGuard指定が適用範囲を決める。

## 7. API権限マトリクス

共通Prefix `/api/v1`。○はControllerの認可を通過し得ること、×は禁止、公開はJWT不要を示す。○でもServiceの対象リソース確認・入力検証がある。JWTのみのAPIは特定ロールの指定なし。IDはSPEC-007と同じ。

| API-ID | Method | Path | JWT | C | F | A | リソース条件 |
|---|---|---|---|---|---|---|---|
| API-001 | GET | `/` | 不要 | ○ | ○ | ○ | なし |
| API-002 | GET | `/admin/dashboard` | 必須 | × | × | ○ | 全体集計 |
| API-003 | GET | `/admin/facilities` | 必須 | × | × | ○ | ACTIVE/INACTIVE全施設 |
| API-004 | GET | `/admin/facilities/:facilityId` | 必須 | × | × | ○ | 全施設・存在確認 |
| API-005 | PATCH | `/admin/facilities/:facilityId/status` | 必須 | × | × | ○ | 全施設・存在確認 |
| API-006 | POST | `/auth/login` | 不要 | ○ | ○ | ○ | ACTIVEユーザー・資格情報照合 |
| API-007 | GET | `/auth/me` | 必須 | ○ | ○ | ○ | JWT本人、FACILITYはACTIVE所属の1件を取得 |
| API-008 | GET | `/care-managers/dashboard` | 必須 | ○ | × | ○ | 本人のcare_managerレコード必須（ADMINも同様） |
| API-009 | GET | `/facilities/:facilityId/dashboard` | 必須 | × | ○ | ○ | Fは対象施設へのACTIVE所属、Aは任意施設 |
| API-010 | GET | `/facilities` | 不要 | ○ | ○ | ○ | ACTIVE施設のみ |
| API-011 | GET | `/facilities/:facilityId` | 不要 | ○ | ○ | ○ | ACTIVE施設のみ |
| API-012 | PATCH | `/facilities/:facilityId` | 必須 | × | ○ | ○ | Fは対象施設へのACTIVE所属、Aは任意施設 |
| API-013 | PATCH | `/facilities/:facilityId/availability` | 必須 | × | ○ | ○ | Fは対象施設へのACTIVE所属、Aは任意施設 |
| API-014 | PATCH | `/facilities/:facilityId/requirement` | 必須 | × | ○ | ○ | Fは対象施設へのACTIVE所属、Aは任意施設 |
| API-015 | PATCH | `/facilities/:facilityId/pricing` | 必須 | × | ○ | ○ | Fは対象施設へのACTIVE所属、Aは任意施設 |
| API-016 | PUT | `/facilities/:facilityId/medical-capabilities` | 必須 | × | ○ | ○ | Fは対象施設へのACTIVE所属、Aは任意施設 |
| API-017 | GET | `/facilities/:facilityId/medical-capabilities` | 不要 | ○ | ○ | ○ | 施設存在確認、ACTIVE限定なし |
| API-018 | POST | `/inquiries` | 必須 | ○ | × | ○ | Cは指定案件の所有者、Aは所有者制限なし。候補と案件・施設の整合確認 |
| API-019 | GET | `/inquiries` | 必須 | ○ | ○ | ○ | C本人作成、F ACTIVE所属施設宛、A全件 |
| API-020 | GET | `/inquiries/unread-summary` | 必須 | ○ | ○ | ○ | C本人作成、F ACTIVE所属施設宛、A全件。自分以外の通常メッセージ |
| API-021 | GET | `/inquiries/:inquiryId` | 必須 | ○ | ○ | ○ | C本人作成、F ACTIVE所属施設宛、A全件 |
| API-022 | PUT | `/inquiries/:inquiryId/read` | 必須 | ○ | ○ | ○ | 同上＋対象メッセージが問い合わせに属すること |
| API-023 | POST | `/inquiries/:inquiryId/messages` | 必須 | ○ | ○ | ○ | 同上＋本文検証 |
| API-024 | PATCH | `/inquiries/:inquiryId/status` | 必須 | ○ | ○ | ○ | 同上＋ロール別遷移制約 |
| API-025 | GET | `/medical-conditions` | 必須 | ○ | ○ | ○ | JWT認証のみ |
| API-026 | POST | `/placement-cases` | 必須 | ○ | × | × | careManagerIdに本人userIdを使用 |
| API-027 | GET | `/placement-cases` | 必須 | ○ | × | × | 本人所有案件のみ |
| API-028 | GET | `/placement-cases/:id` | 必須 | ○ | × | × | 案件IDと本人careManagerIdで照合、不一致・不存在は404 |
| API-029 | PUT | `/placement-cases/:id/conditions` | 必須 | ○ | × | × | 案件IDと本人careManagerIdで照合、不一致・不存在は404 |
| API-030 | GET | `/placement-cases/:id/conditions` | 必須 | ○ | × | × | 案件IDと本人careManagerIdで照合、不一致・不存在は404 |
| API-031 | PUT | `/placement-cases/:id/medical-requirements` | 必須 | ○ | × | × | 案件IDと本人careManagerIdで照合、不一致・不存在は404 |
| API-032 | GET | `/placement-cases/:id/medical-requirements` | 必須 | ○ | × | × | 案件IDと本人careManagerIdで照合、不一致・不存在は404 |
| API-033 | POST | `/placement-cases/:id/matching` | 必須 | ○ | × | × | 案件IDと本人careManagerIdで照合、不一致・不存在は404 |
| API-034 | GET | `/placement-cases/:id/candidates` | 必須 | ○ | × | × | 案件IDと本人careManagerIdで照合、不一致・不存在は404 |

## 8. リソース単位の認可

### 8.1 施設（FacilitiesService）

- getDashboard：FACILITYは userId・facilityId・ACTIVE所属の一致が必要。ADMINは所属確認不要。その他は403。
- assertFacilityUpdateAccess：基本情報、空床、料金、受入条件、医療対応更新に適用。FACILITYは同じ所属条件、ADMINは所属不要。所属不一致は403。施設利用状態の停止と職員所属停止は別であり、停止施設の全操作禁止を保証しない。
- AdminService：ADMINのみ。施設一覧・詳細はACTIVE/INACTIVE両方、状態更新は削除ではない。
- 公開検索・詳細はACTIVE限定。公開医療対応取得は施設存在確認のみ。公開範囲の是非は要レビュー。

### 8.2 問い合わせ（InquiriesService）

- findAll/getUnreadSummary：CARE_MANAGERはcreatedByUserId本人、FACILITYはACTIVE所属の施設ID集合、ADMINは全件。FACILITYにACTIVE所属がなければ403。
- assertInquiryAccess：ADMINは通過、CARE_MANAGERは作成者本人、FACILITYは問い合わせ先へのACTIVE所属。その他403。詳細、既読、返信、ステータス更新に適用する。存在しない問い合わせは404。
- create：CARE_MANAGER/ADMINのみ。案件指定時は存在確認、CARE_MANAGERは所有者一致。候補施設指定には案件ID必須、候補の案件ID・施設IDを検証。候補施設の進行中問い合わせ重複は409。作成者はJWT本人。施設のACTIVE状態確認は作成処理で明示されない。
- 既読：本人userId単位で管理。対象メッセージと問い合わせの関連を確認し、DB上の日時で単調更新する。別ユーザーの既読状態を指定するリクエストではない。
- 未読：通常メッセージのみ、送信者非nullかつ本人以外、既読日時より後（既読レコードなしも含む）。管理者の全件対象は運用上の情報公開範囲としてレビューする。

### 8.3 問い合わせステータス

| 現在 | CARE_MANAGER | FACILITY | ADMIN |
|---|---|---|---|
| OPEN | CANCELLED | IN_PROGRESS | 全状態 |
| IN_PROGRESS | CANCELLED | ANSWERED | 全状態 |
| ANSWERED | CLOSED / CANCELLED | 変更不可 | 全状態 |
| CLOSED | 変更不可 | 変更不可 | 全状態 |
| CANCELLED | 変更不可 | 変更不可 | 全状態 |

同一状態の送信はBackendでは変更なしとして処理する。Frontendはボタンを無効化する。許可外遷移は403。上表は対象問い合わせへのアクセスが許可された前提。返信可否と状態遷移は別の条件であり、終了状態による返信制限は別途レビューする。

### 8.4 案件（PlacementCasesService）

Controllerの9APIはCARE_MANAGERのみ。createはcareManagerIdにJWT本人ID、findAllは本人で絞り込み、findOneは案件IDと本人IDを同時指定する。別所有者と不存在はともに404。条件取得・更新、医療条件取得・更新、マッチング、候補取得もfindOneで所有確認する。ADMINに通常案件APIの例外権限はない。

### 8.5 ダッシュボード

CARE_MANAGER用APIはC/Aを許可するが、本人userIdに紐づくcare_managerがなければ404。ADMIN用APIと異なる。施設職員向けAPIは第8.1節参照。auth/meはFACILITYの場合ACTIVE所属のfindOne結果を返し、所属なしの場合facilityId=null。複数所属の選択ルール・一意な優先順は明示されない。

## 9. Frontend認証・セッション

| コンポーネント | 現行責務 |
|---|---|
| LoginPage | login、アクセストークン保存、ホームへreplace |
| RequireAuth | 保存トークンの有無を判定、なしなら/loginへreplace。期限・署名の検証はしない |
| RequireAdmin | getMeでADMIN判定、非ADMINはホームへreplace、取得失敗はエラー表示 |
| RequireCareManager | getMeでCARE_MANAGER判定、非CARE_MANAGERはホームへreplace、確認中・失敗時は子画面非表示 |
| AppNavigation | getMeのroleで案件メニューを制御。確認中・失敗・非CARE_MANAGERでは非表示 |
| HomePage | getMe後ロール別ダッシュボード、FACILITYはfacilityId必須 |
| AppHeader / FacilityDashboardPage | removeAccessToken、/loginへreplace |
| AuthenticatedLayout | 共通ナビゲーション・未読通知 |
| api-client.ts | Axios request interceptorで保存JWTをBearerとして追加 |

保存先はlocalStorage（accessToken）。共通の401レスポンスインターセプター、期限による自動更新、タブ間ログアウト同期は現行調査で確認されない。案件関連5ルートはRequireAuthに加えてRequireCareManagerで保護する。画面メニューの表示はAPI権限を意味しない。BackendのJWT・RolesGuard・案件所有者確認を維持する。ログアウトはブラウザ内トークン削除であり、発行済みJWTのサーバー失効ではない。

未読通知は401/403で停止して未読情報をクリアし、アンマウント時は通信とタイマーを解除する。これはシステム全体の自動ログアウトとは異なる。

STEP 42-Aの開発環境でFrontend429件（追加22件）・手動18件成功。全ロール全APIの実HTTP認可試験・本番再確認は未実施。

## 10. エラーと公開範囲

| HTTP | 主な発生条件 |
|---|---|
| 400 | DTO不正、UUID不正（Pipe適用箇所）、候補と案件の関連不一致 |
| 401 | 資格情報不正、非ACTIVEログイン、保護APIのJWT不正・期限切れ・未指定 |
| 403 | ロール・所属・所有・許可遷移の違反 |
| 404 | 対象不存在、案件の所有不一致、公開施設詳細の非ACTIVE |
| 409 | 進行中問い合わせの重複等 |

5公開API：API-001、006、010、011、017。残り29はJWT必須。CORSはブラウザのオリジン制御であり、認証・認可ではない。SwaggerのBearer記載もGuardの代替ではない。Swagger実環境の外部公開制限は未確認。

## 11. 検証計画・証跡

以下は受入確認案であり、今回の実行結果ではない。

| ID | 条件 | 期待結果 |
|---|---|---|
| AUTH-T01 | 正しいACTIVE資格情報 | 200、JWT発行 |
| AUTH-T02 | 不正パスワード、停止ユーザー | 401 |
| AUTH-T03 | 保護APIでトークンなし・不正・期限切れ | 401 |
| AUTH-T04 | C/Fが管理者APIへアクセス | 403 |
| AUTH-T05 | Fが他施設を更新 | 403 |
| AUTH-T06 | Fの所属停止後に対象施設を更新 | 403 |
| AUTH-T07 | Cが他人の案件IDを指定 | 404 |
| AUTH-T08 | C/Fが権限外問い合わせを閲覧・返信・既読・変更 | 403 |
| AUTH-T09 | 許可外ステータス遷移 | 403 |
| AUTH-T10 | 管理者が通常案件APIへアクセス | 403 |
| AUTH-T11 | 公開施設検索・詳細で停止施設 | 非表示・404 |
| AUTH-T12 | 公開医療対応APIの停止施設 | 現行ではACTIVE制限なし、要仕様判断 |
| AUTH-T13 | ログアウト・再ログイン | ローカルトークン削除、通知状態初期化 |
| AUTH-T14 | 発行後ユーザー停止・ロール変更 | 即時失効保証なし、要改善判断 |

既存テストの関連ファイル：RequireAuth.test.tsx、RequireAdmin.test.tsx、inquiries.service.spec.ts、facilities.service.spec.ts、placement-cases.service.spec.ts、InquiryUnreadNotifier.test.tsx。先行品質工程の集計はFrontend 407/407、Backend単体148/148。今回新規実行なし。全34 APIの認可組合せ、実環境JWT失効、実DB・CORS設定の網羅検証を意味しない。

## 12. 改善候補（現行実装とは区別）

| ID | 内容 | 暫定優先度 |
|---|---|---|
| AUTH-R01 | 公開施設・医療対応APIの公開要否、停止施設の扱いを決定 | 高 |
| AUTH-R02 | JWT発行後のユーザー停止・権限変更反映、失効方針 | 高 |
| AUTH-R03 | localStorageのXSS時露出リスク、保存方式とCSP等の評価 | 高 |
| AUTH-R04 | ログイン試行制限・監査・情報漏えいを抑えたエラー設計 | 高 |
| AUTH-R05 | グローバル401処理、期限切れ時の再認証導線 | 中 |
| AUTH-R06 | 施設の複数所属選択、停止施設の職員操作範囲 | 中 |
| AUTH-R07 | 管理者の未読・返信範囲と監査ログ | 中 |
| AUTH-R08 | ロール別アクセス制御の実DB/E2E網羅検証 | 高 |
| AUTH-R09 | Swagger公開制御、TLS証明書検証、環境ごとの秘密管理 | 高 |
| AUTH-R10 | 複数タブ同期・ログアウト後のトークン再利用対策 | 中 |

優先度は設計レビュー用の提案であり、確定した障害一覧ではない。製品コード変更は本工程の対象外。

## 13. 根拠ファイル・関連文書

Backend（backend/src相対）：`modules/auth/auth.controller.ts`、`auth.service.ts`、`auth.module.ts`、`jwt.strategy.ts`、`jwt-auth.guard.ts`、`roles.guard.ts`、`roles.decorator.ts`、`current-user.decorator.ts`（後者7件はmodules/auth配下）、各業務Controller/Service、`modules/users/entities/user.entity.ts`、`main.ts`、`app.module.ts`。Frontend：`src/api/api-client.ts`、`features/auth/utils/token-storage.ts`、SPEC-006記載の関連コンポーネント。根拠は提供された抽出ソースおよび先行調査であり、リポジトリへの直接アクセスはしていない。

- [SPEC-006 コンポーネント設計書](component-specification.md)
- [SPEC-007 API仕様書](api-specification.md)
- [SPEC-008 データベース設計書](database-design.md)
- SPEC-010 非機能要件仕様書・SPEC-011 エラー処理仕様書（後続）

## 14. 変更履歴

| Version | Date | 内容 |
|---|---|---|
| 0.1.0 | 2026-12-04 | 初版Draft、34 APIのロール・リソース認可整理 |
| 0.2.0 | 2026-12-07 | STEP 42-A：案件ルートのFrontend認可仕様 |

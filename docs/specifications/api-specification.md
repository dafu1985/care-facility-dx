# SPEC-007 API仕様書

| 項目 | 内容 |
|---|---|
| 文書ID | SPEC-007 |
| バージョン | 0.5.0 |
| 作成日 | 2026-12-04 |
| 更新日 | 2026-12-10 |
| 状態 | Draft |
| 基準コミット | `350d693` |

## 1. 適用範囲・根拠

2026-12-04取得のソースダンプ（Backend 77件、Frontend 46件）による静的仕様。8 Controller・34 API。初版は静的仕様。STEP 42-Bで対象APIの本番実通信・DB定義を部分検証（§12追記）。Mapper本文、Migration本文、テスト本文は取得対象外のため、DTO宣言と実際のシリアライズ結果の完全一致は未検証。以下のJSON例は架空データであり実測値ではない。

## 2. 共通仕様

- Prefix `/api/v1`、ローカル `http://localhost:3000/api/v1`、Swagger `/api/docs`（1.0）。
- JSONリクエスト、通常JSONレスポンス。ただしルートは文字列、既読更新は空本文。
- JWTは Authorization: Bearer <token>、有効期限1h。署名秘密鍵は環境変数JWT_SECRET。bcryptでログイン照合。
- ValidationPipe: whitelist/transform/forbidNonWhitelisted=true。パスIDはParseUUIDPipe。任意DTO項目のIsOptionalはnullも検証スキップするため、DBのnull許容とは別扱い。
- CORS: Originなし、localhost:5173/3000、FRONTEND_URL、指定のVercel Previewパターンのみ許可。GET/POST/PATCH/PUT/DELETE/OPTIONS、Content-Type/Authorization、公開Retry-After。
- 成功HTTPコードはControllerの指定またはNestJS既定値から記載（実測ではない）。POSTは201、loginは200、その他200。
- 400: DTO・UUID・業務検証、401: JWT/ログイン不正、403: ロール/リソース権限、404: リソースなし、409: 候補の進行中問い合わせ重複。未処理例外の応答は実測要確認。429発行機構は取得ソースで確認できず、FrontendはRetry-After対応済み。

## 3. 認証・認可

A=ADMIN、C=CARE_MANAGER、F=FACILITY、JWT=有効なJWT（ロール指定なし）、public=Guardなし。JWT検証ではDBの現行ユーザー状態・ロールを再確認しない。施設更新はFのACTIVE所属またはA。問い合わせはC本人作成、FのACTIVE所属施設、A全件。入居調整はC本人所有のみ（他人の案件は404）。施設公開GETは3件、うち医療対応GETは施設ACTIVE確認なし。CORSは認可の代替ではない。

## 4. エンドポイント台帳

| ID | Method | Path（共通Prefix省略） | 認可 | 成功 | Frontendファイル（.ts省略） |
|---|---|---|---|---:|---|
| API-001 | GET | `/` | public | 200 | なし |
| API-002 | GET | `/admin/dashboard` | A | 200 | get-admin-dashboard |
| API-003 | GET | `/admin/facilities` | A | 200 | get-admin-facilities |
| API-004 | GET | `/admin/facilities/:facilityId` | A | 200 | get-admin-facility |
| API-005 | PATCH | `/admin/facilities/:facilityId/status` | A | 200 | update-admin-facility-status |
| API-006 | POST | `/auth/login` | public | 200 | login |
| API-007 | GET | `/auth/me` | JWT | 200 | get-me |
| API-008 | GET | `/care-managers/dashboard` | C/A | 200 | get-care-manager-dashboard |
| API-009 | GET | `/facilities/:facilityId/dashboard` | F/A | 200 | get-facility-dashboard |
| API-010 | GET | `/facilities` | public | 200 | search-facilities |
| API-011 | GET | `/facilities/:facilityId` | public | 200 | get-facility |
| API-012 | PATCH | `/facilities/:facilityId` | F/A | 200 | update-facility |
| API-013 | PATCH | `/facilities/:facilityId/availability` | F/A | 200 | update-facility-availability |
| API-014 | PATCH | `/facilities/:facilityId/requirement` | F/A | 200 | update-facility-requirement |
| API-015 | PATCH | `/facilities/:facilityId/pricing` | F/A | 200 | update-facility-pricing |
| API-016 | PUT | `/facilities/:facilityId/medical-capabilities` | F/A | 200 | replace-facility-medical-capabilities |
| API-017 | GET | `/facilities/:facilityId/medical-capabilities` | public | 200 | get-facility-medical-capabilities |
| API-018 | POST | `/inquiries` | C/A | 201 | create-inquiry |
| API-019 | GET | `/inquiries` | C/F/A | 200 | get-inquiries |
| API-020 | GET | `/inquiries/unread-summary` | C/F/A | 200 | get-inquiry-unread-summary |
| API-021 | GET | `/inquiries/:inquiryId` | C/F/A | 200 | get-inquiry |
| API-022 | PUT | `/inquiries/:inquiryId/read` | C/F/A | 200 | mark-inquiry-read |
| API-023 | POST | `/inquiries/:inquiryId/messages` | C/F/A | 201 | add-inquiry-message |
| API-024 | PATCH | `/inquiries/:inquiryId/status` | C/F/A | 200 | update-inquiry-status |
| API-025 | GET | `/medical-conditions` | JWT | 200 | get-medical-conditions |
| API-026 | POST | `/placement-cases` | C | 201 | create-placement-case |
| API-027 | GET | `/placement-cases` | C | 200 | get-placement-cases |
| API-028 | GET | `/placement-cases/:id` | C | 200 | get-placement-case |
| API-029 | PUT | `/placement-cases/:id/conditions` | C | 200 | upsert-client-condition |
| API-030 | GET | `/placement-cases/:id/conditions` | C | 200 | get-client-condition |
| API-031 | PUT | `/placement-cases/:id/medical-requirements` | C | 200 | replace-case-medical-requirements |
| API-032 | GET | `/placement-cases/:id/medical-requirements` | C | 200 | get-case-medical-requirements |
| API-033 | POST | `/placement-cases/:id/matching` | C | 201 | run-placement-matching |
| API-034 | GET | `/placement-cases/:id/candidates` | C | 200 | get-candidate-facilities |

## 5. 個別API仕様

パスの変数はUUID。認証・DTO共通エラーは第2章参照。Requestの型は第6章、Responseの型は第7章。

### API-001 GET /api/v1

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\app.controller.ts` |
| Serviceメソッド | `getHello` |
| 認可 | public |
| Request | — |
| Response | string |
| 成功HTTP | 200 |
| Frontend | なし |
| 主な個別エラー | — |

Hello World! を返す。


### API-002 GET /api/v1/admin/dashboard

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\admin\admin.controller.ts` |
| Serviceメソッド | `getDashboard` |
| 認可 | A |
| Request | — |
| Response | 集計オブジェクト |
| 成功HTTP | 200 |
| Frontend | get-admin-dashboard |
| 主な個別エラー | — |

全施設数・CARE_MANAGERロールユーザー数・全問い合わせ数・OPEN件数。


### API-003 GET /api/v1/admin/facilities

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\admin\admin.controller.ts` |
| Serviceメソッド | `getFacilities` |
| 認可 | A |
| Request | — |
| Response | FacilityListResponseDto |
| 成功HTTP | 200 |
| Frontend | get-admin-facilities |
| 主な個別エラー | — |

全施設（ACTIVE/INACTIVE）、作成日時降順・ID昇順。page=1、pageSize=total=全件数。


### API-004 GET /api/v1/admin/facilities/:facilityId

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\admin\admin.controller.ts` |
| Serviceメソッド | `getFacility` |
| 認可 | A |
| Request | — |
| Response | FacilityResponseDto |
| 成功HTTP | 200 |
| Frontend | get-admin-facility |
| 主な個別エラー | 404 施設なし |

利用状態を問わず詳細取得。


### API-005 PATCH /api/v1/admin/facilities/:facilityId/status

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\admin\admin.controller.ts` |
| Serviceメソッド | `updateFacilityStatus` |
| 認可 | A |
| Request | UpdateFacilityStatusDto |
| Response | FacilityResponseDto |
| 成功HTTP | 200 |
| Frontend | update-admin-facility-status |
| 主な個別エラー | 404 施設なし |

ACTIVE/INACTIVEを切替。同値なら保存せず詳細返却。削除しない。

リクエスト例:
```json
{
  "status": "INACTIVE"
}
```


### API-006 POST /api/v1/auth/login

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\auth\auth.controller.ts` |
| Serviceメソッド | `login` |
| 認可 | public |
| Request | LoginDto |
| Response | LoginResponseDto |
| 成功HTTP | 200 |
| Frontend | login |
| 主な個別エラー | 401 不一致・非ACTIVE |

emailで検索、ACTIVE・bcrypt照合、JWT発行。

リクエスト例:
```json
{
  "email": "sample@example.com",
  "password": "<password>"
}
```


### API-007 GET /api/v1/auth/me

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\auth\auth.controller.ts` |
| Serviceメソッド | `getMe` |
| 認可 | JWT |
| Request | — |
| Response | AuthMeResponseDto |
| 成功HTTP | 200 |
| Frontend | get-me |
| 主な個別エラー | 401 JWT不正 |

JWT情報を返す。FACILITYはACTIVE所属1件のfacilityId、なければnull。他ロールはnull。


### API-008 GET /api/v1/care-managers/dashboard

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\care-managers\care-managers.controller.ts` |
| Serviceメソッド | `getDashboard` |
| 認可 | C/A |
| Request | — |
| Response | CareManagerDashboardResponse |
| 成功HTTP | 200 |
| Frontend | get-care-manager-dashboard |
| 主な個別エラー | 404 ケアマネなし |

本人userIdのケアマネ情報・本人作成問い合わせを取得。最新5件は作成日時降順。ADMINも本人ケアマネ情報が必要。


### API-009 GET /api/v1/facilities/:facilityId/dashboard

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\facilities\facilities.controller.ts` |
| Serviceメソッド | `getDashboard` |
| 認可 | F/A |
| Request | — |
| Response | FacilityDashboardResponseDto |
| 成功HTTP | 200 |
| Frontend | get-facility-dashboard |
| 主な個別エラー | 403 所属なし、404 施設なし |

施設詳細・登録状況・OPEN/IN_PROGRESS件数、最新通常メッセージ送信者がケアマネの未返信件数、最近5件。FはACTIVE所属。


### API-010 GET /api/v1/facilities

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\facilities\facilities.controller.ts` |
| Serviceメソッド | `findAll` |
| 認可 | public |
| Request | FacilitySearchDto |
| Response | FacilityListResponseDto |
| 成功HTTP | 200 |
| Frontend | search-facilities |
| 主な個別エラー | 400 クエリ不正 |

ACTIVE限定。エリア完全一致、種別・空き状況一致、月額最低額<=上限、介護度範囲（null許容）、対応可否一致。作成日時降順・ID昇順、ページング。

クエリ例: `?area=新潟市&page=1&pageSize=20`


### API-011 GET /api/v1/facilities/:facilityId

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\facilities\facilities.controller.ts` |
| Serviceメソッド | `findOnePublic` |
| 認可 | public |
| Request | — |
| Response | FacilityResponseDto |
| 成功HTTP | 200 |
| Frontend | get-facility |
| 主な個別エラー | 404 施設なし・非ACTIVE |

ACTIVE施設のみ。関連情報を取得。


### API-012 PATCH /api/v1/facilities/:facilityId

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\facilities\facilities.controller.ts` |
| Serviceメソッド | `updateFacility` |
| 認可 | F/A |
| Request | UpdateFacilityDto |
| Response | FacilityResponseDto |
| 成功HTTP | 200 |
| Frontend | update-facility |
| 主な個別エラー | 403 所属なし、404 施設なし |

指定されたフィールドのみ更新し詳細返却。FはACTIVE所属。施設自体のACTIVE条件はなし。

リクエスト例:
```json
{
  "name": "サンプル施設",
  "area": "新潟市"
}
```


### API-013 PATCH /api/v1/facilities/:facilityId/availability

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\facilities\facilities.controller.ts` |
| Serviceメソッド | `updateAvailability` |
| 認可 | F/A |
| Request | UpdateFacilityAvailabilityDto |
| Response | FacilityAvailabilityResponseDto |
| 成功HTTP | 200 |
| Frontend | update-facility-availability |
| 主な個別エラー | 400 空床制約、403 所属なし、404 施設なし |

未登録なら生成。FULLは全空床数0、UNKNOWN/SUSPENDEDは全空床数null、AVAILABLE/FEWはavailableCount>=1、CONSULTATIONはnullまたは0以上。updatedByに本人ID。

リクエスト例:
```json
{
  "status": "AVAILABLE",
  "availableCount": 2
}
```


### API-014 PATCH /api/v1/facilities/:facilityId/requirement

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\facilities\facilities.controller.ts` |
| Serviceメソッド | `updateRequirement` |
| 認可 | F/A |
| Request | UpdateFacilityRequirementDto |
| Response | FacilityRequirementResponseDto |
| 成功HTTP | 200 |
| Frontend | update-facility-requirement |
| 主な個別エラー | 400 範囲逆転、403 所属なし、404 施設なし |

未登録なら生成、指定値更新、両介護度が非nullなら下限<=上限。

リクエスト例:
```json
{
  "minCareLevel": 1,
  "maxCareLevel": 5,
  "dementiaAccepted": true
}
```


### API-015 PATCH /api/v1/facilities/:facilityId/pricing

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\facilities\facilities.controller.ts` |
| Serviceメソッド | `updatePricing` |
| 認可 | F/A |
| Request | UpdateFacilityPricingDto |
| Response | FacilityPricingResponseDto |
| 成功HTTP | 200 |
| Frontend | update-facility-pricing |
| 主な個別エラー | 400 範囲逆転、403 所属なし、404 施設なし |

未登録なら料金3項目0、note=null。指定値更新、月額下限<=上限。

リクエスト例:
```json
{
  "monthlyCostMin": 120000,
  "monthlyCostMax": 180000,
  "entranceFee": 0
}
```


### API-016 PUT /api/v1/facilities/:facilityId/medical-capabilities

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\facilities\facilities.controller.ts` |
| Serviceメソッド | `replaceMedicalCapabilities` |
| 認可 | F/A |
| Request | ReplaceMedicalCapabilitiesDto |
| Response | FacilityMedicalCapability[] |
| 成功HTTP | 200 |
| Frontend | replace-facility-medical-capabilities |
| 主な個別エラー | 400 重複、403 所属なし、404 施設/マスターなし |

有効マスター確認、重複コード拒否、トランザクション内で既存全削除・再登録。

リクエスト例:
```json
{
  "capabilities": [
    {
      "code": "GASTROSTOMY",
      "status": "AVAILABLE"
    }
  ]
}
```


### API-017 GET /api/v1/facilities/:facilityId/medical-capabilities

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\facilities\facilities.controller.ts` |
| Serviceメソッド | `getMedicalCapabilities` |
| 認可 | public |
| Request | — |
| Response | FacilityMedicalCapability[] |
| 成功HTTP | 200 |
| Frontend | get-facility-medical-capabilities |
| 主な個別エラー | 404 施設なし |

施設存在確認のみ（INACTIVEも対象になり得る）。医療マスターrelation付き、作成日時昇順。


### API-018 POST /api/v1/inquiries

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\inquiries\inquiries.controller.ts` |
| Serviceメソッド | `create` |
| 認可 | C/A |
| Request | CreateInquiryDto |
| Response | CreateInquiryResponseDto |
| 成功HTTP | 201 |
| Frontend | create-inquiry |
| 主な個別エラー | 400 候補関連不整合、403 案件所有権、404 案件/候補なし、409 進行中重複 |

案件所有権、候補と案件・施設の一致、進行中問い合わせ重複を検査。問い合わせOPEN・初回MESSAGE・案件/候補INQUIRINGを同一トランザクションで保存。

リクエスト例:
```json
{
  "facilityId": "11111111-1111-4111-8111-111111111111",
  "subject": "空き状況",
  "body": "入居相談です。"
}
```


### API-019 GET /api/v1/inquiries

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\inquiries\inquiries.controller.ts` |
| Serviceメソッド | `findAll` |
| 認可 | C/F/A |
| Request | InquirySearchDto |
| Response | InquiryListResponseDto |
| 成功HTTP | 200 |
| Frontend | get-inquiries |
| 主な個別エラー | 403 アクセス不可 |

Cは本人作成、FはACTIVE所属施設群（所属なし403）、Aは全件でcreatedByUserId指定可。facilityId/statusで追加絞込、最終メッセージ降順・作成日時降順・ID昇順。

クエリ例: `?page=1&pageSize=20&status=OPEN`


STEP 41：`statuses`（カンマ区切りEnum配列へ変換）、`unanswered`（true/falseのみ変換・検証）を追加。既存statusを維持。未完了はOPEN・IN_PROGRESS。未返信はそのうち最新の通常MESSAGEの送信者がCARE_MANAGERのもの。SYSTEM・STATUS_CHANGE、通常メッセージなしは対象外。最新判定はcreatedAt降順、同値時messageId降順（SQL）。未読メッセージ件数とは別指標。 `unanswered=true`で共通SQL条件を適用し、認可・facilityId条件を保持したままページ分割前に絞り込む。例：`?statuses=OPEN,IN_PROGRESS&unanswered=true&facilityId=<UUID>&page=1`。DB変更なし。

### API-020 GET /api/v1/inquiries/unread-summary

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\inquiries\inquiries.controller.ts` |
| Serviceメソッド | `getUnreadSummary` |
| 認可 | C/F/A |
| Request | — |
| Response | InquiryUnreadSummaryResponseDto |
| 成功HTTP | 200 |
| Frontend | get-inquiry-unread-summary |
| 主な個別エラー | 403 所属なし等 |

本人以外の通常MESSAGE、送信者非null、既読時刻より新しいものを問い合わせ単位で集計。C本人作成、F所属施設群、A全件。最新未読日時降順。


### API-021 GET /api/v1/inquiries/:inquiryId

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\inquiries\inquiries.controller.ts` |
| Serviceメソッド | `findOne` |
| 認可 | C/F/A |
| Request | — |
| Response | InquiryResponseDto |
| 成功HTTP | 200 |
| Frontend | get-inquiry |
| 主な個別エラー | 403 権限なし、404 問い合わせなし |

所有者/所属/管理者チェック、施設・メッセージ取得、メッセージ作成日時昇順。


### API-022 PUT /api/v1/inquiries/:inquiryId/read

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\inquiries\inquiries.controller.ts` |
| Serviceメソッド | `markAsRead` |
| 認可 | C/F/A |
| Request | MarkInquiryReadDto |
| Response | void（空本文） |
| 成功HTTP | 200 |
| Frontend | mark-inquiry-read |
| 主な個別エラー | 403 権限なし、404 問い合わせ/メッセージなし |

対象問い合わせとメッセージの所属確認。DB上のcreated_atを直接使用し、既読位置を後退させないUPSERT。

リクエスト例:
```json
{
  "messageId": "22222222-2222-4222-8222-222222222222"
}
```


### API-023 POST /api/v1/inquiries/:inquiryId/messages

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\inquiries\inquiries.controller.ts` |
| Serviceメソッド | `addMessage` |
| 認可 | C/F/A |
| Request | CreateInquiryMessageDto |
| Response | InquiryMessageResponseDto |
| 成功HTTP | 201 |
| Frontend | add-inquiry-message |
| 主な個別エラー | 400 本文不正、403 権限なし、404 問い合わせなし |

trim・Unicodeコードポイント2000以下、アクセス確認後MESSAGE保存とlastMessageAt更新をトランザクションで実施。終了状態の返信禁止条件は実装なし。

リクエスト例:
```json
{
  "body": "空きがあります。"
}
```


### API-024 PATCH /api/v1/inquiries/:inquiryId/status

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\inquiries\inquiries.controller.ts` |
| Serviceメソッド | `updateStatus` |
| 認可 | C/F/A |
| Request | UpdateInquiryStatusDto |
| Response | InquiryResponseDto |
| 成功HTTP | 200 |
| Frontend | update-inquiry-status |
| 主な個別エラー | 403 権限/遷移不可、404 問い合わせなし |

アクセスと遷移チェック。同値は変更なし。変更時はSTATUS_CHANGE（senderUserId=null）保存とlastMessageAt更新、詳細再取得。

リクエスト例:
```json
{
  "status": "IN_PROGRESS"
}
```


### API-025 GET /api/v1/medical-conditions

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\medical-conditions\medical-conditions.controller.ts` |
| Serviceメソッド | `findAllActive` |
| 認可 | JWT |
| Request | — |
| Response | MedicalConditionMaster[] |
| 成功HTTP | 200 |
| Frontend | get-medical-conditions |
| 主な個別エラー | 401 JWT不正 |

isActive=trueのみ、displayOrder昇順。


### API-026 POST /api/v1/placement-cases

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\placement-cases\placement-cases.controller.ts` |
| Serviceメソッド | `create` |
| 認可 | C |
| Request | CreatePlacementCaseDto |
| Response | PlacementCase |
| 成功HTTP | 201 |
| Frontend | create-placement-case |
| 主な個別エラー | 400 入居希望日未入力・形式不正・存在しない日付 |

本人をcareManagerIdに設定、NIG-連番生成、SEARCHINGで保存。`desiredMoveInDate` は必須、YYYY-MM-DDの実在日（年0000不可、過去日可）。緊急度・メモは任意。Serviceは日付をそのまま保存しNULLフォールバックを廃止。既存NULLのレスポンス型は維持。

リクエスト例:
```json
{
  "desiredMoveInDate": "2026-12-31",
  "urgency": "HIGH"
}
```


### API-027 GET /api/v1/placement-cases

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\placement-cases\placement-cases.controller.ts` |
| Serviceメソッド | `findAll` |
| 認可 | C |
| Request | — |
| Response | PlacementCase[] |
| 成功HTTP | 200 |
| Frontend | get-placement-cases |
| 主な個別エラー | — |

本人所有のみ、作成日時降順。


### API-028 GET /api/v1/placement-cases/:id

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\placement-cases\placement-cases.controller.ts` |
| Serviceメソッド | `findOne` |
| 認可 | C |
| Request | — |
| Response | PlacementCase |
| 成功HTTP | 200 |
| Frontend | get-placement-case |
| 主な個別エラー | 404 案件なし/他人所有 |

本人所有の案件取得。他人の案件も404。


### API-029 PUT /api/v1/placement-cases/:id/conditions

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\placement-cases\placement-cases.controller.ts` |
| Serviceメソッド | `upsertClientCondition` |
| 認可 | C |
| Request | UpsertClientConditionDto |
| Response | ClientCondition |
| 成功HTTP | 200 |
| Frontend | upsert-client-condition |
| 主な個別エラー | 404 案件なし/他人所有 |

案件所有確認、既存ならmerge、未登録なら未指定値nullで生成。

リクエスト例:
```json
{
  "careLevel": "CARE_3",
  "budgetMax": 150000
}
```


### API-030 GET /api/v1/placement-cases/:id/conditions

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\placement-cases\placement-cases.controller.ts` |
| Serviceメソッド | `getClientCondition` |
| 認可 | C |
| Request | — |
| Response | ClientCondition |
| 成功HTTP | 200 |
| Frontend | get-client-condition |
| 主な個別エラー | 404 案件/条件なし |

案件所有確認、未登録は404。Frontendでnull変換。


### API-031 PUT /api/v1/placement-cases/:id/medical-requirements

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\placement-cases\placement-cases.controller.ts` |
| Serviceメソッド | `replaceMedicalRequirements` |
| 認可 | C |
| Request | ReplaceMedicalRequirementsDto |
| Response | CaseMedicalRequirement[] |
| 成功HTTP | 200 |
| Frontend | replace-case-medical-requirements |
| 主な個別エラー | 404 案件/マスターなし（重複コードも件数不一致） |

案件所有確認、有効マスター照合、既存全削除・再登録。明示トランザクションなし。

リクエスト例:
```json
{
  "requirements": [
    {
      "code": "GASTROSTOMY",
      "requirementLevel": "REQUIRED"
    }
  ]
}
```


### API-032 GET /api/v1/placement-cases/:id/medical-requirements

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\placement-cases\placement-cases.controller.ts` |
| Serviceメソッド | `getMedicalRequirements` |
| 認可 | C |
| Request | — |
| Response | CaseMedicalRequirement[] |
| 成功HTTP | 200 |
| Frontend | get-case-medical-requirements |
| 主な個別エラー | 404 案件なし |

案件所有確認、医療マスターrelation付き、作成日時昇順。


### API-033 POST /api/v1/placement-cases/:id/matching

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\placement-cases\placement-cases.controller.ts` |
| Serviceメソッド | `runMatching` |
| 認可 | C |
| Request | — |
| Response | CandidateFacility[] |
| 成功HTTP | 201 |
| Frontend | run-placement-matching |
| 主な個別エラー | 404 案件なし |

案件所有確認、ACTIVE施設を条件評価。現一致候補を保存、旧候補は不一致フラグ、検討中のみDECLINEDへ。現一致のみ返却。


### API-034 GET /api/v1/placement-cases/:id/candidates

| 項目 | 内容 |
|---|---|
| Controller | `backend\src\modules\placement-cases\placement-cases.controller.ts` |
| Serviceメソッド | `getCandidateFacilities` |
| 認可 | C |
| Request | — |
| Response | CandidateFacilityWithActiveInquiry[] |
| 成功HTTP | 200 |
| Frontend | get-candidate-facilities |
| 主な個別エラー | 404 案件なし |

全既存候補、facility relation、スコア降順・作成日時昇順。OPEN/IN_PROGRESS/ANSWEREDの問い合わせIDをactiveInquiryIdに設定、なければnull。


## 6. リクエスト型・バリデーション

以下はDTOの実装宣言からSwagger装飾とコメント、importを省略した抜粋。型・任意指定・バリデータを原文に従って記載。

### update-facility-status.dto.ts

```typescript
export class UpdateFacilityStatusDto {
  @IsEnum(FacilityStatus)
  status: FacilityStatus;
}
```


### login.dto.ts

```typescript
export class LoginDto {
  @IsEmail()
  email: string;
  @IsString()
  @IsNotEmpty()
  password: string;
}
```


### facility-search.dto.ts

```typescript
export class FacilitySearchDto {
  @IsOptional()
  @IsString()
  area?: string;
  @IsOptional()
  @IsUUID()
  facilityTypeId?: string;
  @IsOptional()
  @IsEnum(AvailabilityStatus)
  availability?: AvailabilityStatus;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxMonthlyCost?: number;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  careLevel?: number;
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  dementiaAccepted?: boolean;
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  medicalCareAccepted?: boolean;
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  wheelchairAccepted?: boolean;
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  endOfLifeCare?: boolean;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;
}
```


### replace-medical-capabilities.dto.ts

```typescript
export class MedicalCapabilityItemDto {
  @IsEnum(MedicalConditionCode)
  code: MedicalConditionCode;
  @IsEnum(FacilityMedicalCapabilityStatus)
  status: FacilityMedicalCapabilityStatus;
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
export class ReplaceMedicalCapabilitiesDto {
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => MedicalCapabilityItemDto)
  capabilities: MedicalCapabilityItemDto[];
}
```


### update-facility.dto.ts

```typescript
export class UpdateFacilityDto {
  @IsOptional()
  @IsUUID()
  facilityTypeId?: string;
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;
  @IsOptional()
  @IsString()
  @MaxLength(20)
  postalCode?: string | null;
  @IsOptional()
  @IsString()
  @MaxLength(500)
  address?: string | null;
  @IsOptional()
  @IsString()
  @MaxLength(100)
  area?: string;
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string | null;
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  description?: string | null;
}
```


### update-facility-availability.dto.ts

```typescript
export class UpdateFacilityAvailabilityDto {
  @IsOptional()
  @IsEnum(AvailabilityStatus)
  status?: AvailabilityStatus;
  @IsOptional()
  @IsInt()
  @Min(0)
  availableCount?: number | null;
  @IsOptional()
  @IsInt()
  @Min(0)
  maleVacancy?: number | null;
  @IsOptional()
  @IsInt()
  @Min(0)
  femaleVacancy?: number | null;
  @IsOptional()
  @IsInt()
  @Min(0)
  privateRoomVacancy?: number | null;
  @IsOptional()
  @IsDateString()
  availableFrom?: string | null;
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string | null;
}
```


### update-facility-pricing.dto.ts

```typescript
export class UpdateFacilityPricingDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  monthlyCostMin?: number;
  @IsOptional()
  @IsInt()
  @Min(0)
  monthlyCostMax?: number;
  @IsOptional()
  @IsInt()
  @Min(0)
  entranceFee?: number;
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string | null;
}
```


### update-facility-requirement.dto.ts

```typescript
export class UpdateFacilityRequirementDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  minCareLevel?: number | null;
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  maxCareLevel?: number | null;
  @IsOptional()
  @IsBoolean()
  dementiaAccepted?: boolean;
  @IsOptional()
  @IsBoolean()
  medicalCareAccepted?: boolean;
  @IsOptional()
  @IsBoolean()
  wheelchairAccepted?: boolean;
  @IsOptional()
  @IsBoolean()
  endOfLifeCare?: boolean;
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string | null;
}
```


### create-inquiry.dto.ts

```typescript
export class CreateInquiryDto {
  @IsUUID()
  facilityId: string;
  @IsOptional()
  @IsUUID()
  placementCaseId?: string;
  @IsOptional()
  @IsUUID()
  candidateFacilityId?: string;
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  subject: string;
  @IsString()
  @IsNotEmpty()
  body: string;
}
```


### create-inquiry-message.dto.ts

```typescript
export const INQUIRY_MESSAGE_MAX_LENGTH = 2000;
export class CreateInquiryMessageDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({
    message: 'Message body must not be empty',
  })
  @MaxLength(INQUIRY_MESSAGE_MAX_LENGTH, {
    message: `Message body must not exceed ${INQUIRY_MESSAGE_MAX_LENGTH} characters`,
  })
  body: string;
}
```


### inquiry-search.dto.ts

```typescript
export class InquirySearchDto {
  @ApiPropertyOptional({
    description: '問い合わせ作成ユーザーID',
    example: '01541a48-ac15-4279-ac45-166b923f14c9',
  })
  @IsOptional()
  @IsUUID()
  createdByUserId?: string;

  @ApiPropertyOptional({
    description: '施設ID',
    example: '5ea06a45-7587-4198-b94c-56e0044399c7',
  })
  @IsOptional()
  @IsUUID()
  facilityId?: string;

  @ApiPropertyOptional({
    description: '問い合わせステータス',
    enum: InquiryStatus,
    example: InquiryStatus.OPEN,
  })
  @IsOptional()
  @IsEnum(InquiryStatus)
  status?: InquiryStatus;

  @ApiPropertyOptional({ description: '複数ステータス（カンマ区切り）', type: String })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.split(',') : value,
  )
  @IsArray()
  @IsEnum(InquiryStatus, { each: true })
  statuses?: InquiryStatus[];

  @ApiPropertyOptional({ description: '施設側の返信待ちのみ', type: Boolean })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  unanswered?: boolean;

  @ApiPropertyOptional({
    description: 'ページ番号',
    example: 1,
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({
    description: '1ページあたりの取得件数',
    example: 20,
    default: 20,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;
}
```


### mark-inquiry-read.dto.ts

```typescript
export class MarkInquiryReadDto {
  @IsUUID()
  messageId: string;
}
```


### update-inquiry-status.dto.ts

```typescript
export class UpdateInquiryStatusDto {
  @IsEnum(InquiryStatus)
  status: InquiryStatus;
}
```


### create-placement-case.dto.ts

```typescript
export class CreatePlacementCaseDto {
  @IsDefined({ message: '入居希望日は必須です。' })
  @Matches(/^(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}$/, {
    message: '入居希望日はYYYY-MM-DD形式で入力してください。',
  })
  @IsDateString({ strict: true }, {
    message: '入居希望日は実在する日付を入力してください。',
  })
  desiredMoveInDate: string;
  @IsOptional()
  @IsString()
  @MaxLength(30)
  urgency?: string;
  @IsOptional()
  @IsString()
  note?: string;
}
```


### replace-medical-requirements.dto.ts

```typescript
export class MedicalRequirementItemDto {
  @IsEnum(MedicalConditionCode)
  code: MedicalConditionCode;
  @IsEnum(MedicalRequirementLevel)
  requirementLevel: MedicalRequirementLevel;
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
export class ReplaceMedicalRequirementsDto {
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => MedicalRequirementItemDto)
  requirements: MedicalRequirementItemDto[];
}
```


### upsert-client-condition.dto.ts

```typescript
export class UpsertClientConditionDto {
  @IsOptional()
  @IsString()
  @MaxLength(30)
  ageGroup?: string;
  @IsOptional()
  @IsEnum(ClientGender)
  gender?: ClientGender;
  @IsOptional()
  @IsString()
  @MaxLength(30)
  careLevel?: string;
  @IsOptional()
  @IsInt()
  @Min(0)
  budgetMax?: number;
  @IsOptional()
  @IsString()
  @MaxLength(255)
  desiredArea?: string;
  @IsOptional()
  @IsBoolean()
  publicAssistance?: boolean;
  @IsOptional()
  @IsBoolean()
  guarantorAvailable?: boolean;
  @IsOptional()
  @IsBoolean()
  dementia?: boolean;
  @IsOptional()
  @IsBoolean()
  endOfLifeCare?: boolean;
  @IsOptional()
  @IsDateString()
  desiredMoveInDate?: string;
}
```


## 7. レスポンス型

以下はDTO/Entityの宣言に基づく構造。Dateは通常JSON日時文字列。Entityのrelationは取得処理に依存し、常に全relationが返るわけではない。施設の詳細内の空き・料金・受入条件DTOは、個別更新APIの同名DTOとフィールドが異なる。Mapper本文未取得のため追加項目の実出力は要確認。

### auth-me-response.dto.ts

```typescript
export class AuthMeResponseDto {
  userId: string;
  email: string;
  role: UserRole;
  facilityId: string | null;
}
```


### login-response.dto.ts

```typescript
export class LoginResponseDto {
  accessToken: string;
  userId: string;
  role: string;
  email: string;
}
```


### care-manager-dashboard-response.dto.ts

```typescript
export interface CareManagerDashboardInquiry {
  inquiryId: string;
  subject: string;
  status: string;
  facilityId: string;
  facilityName: string;
  lastMessageAt: string | null;
  createdAt: string;
}
export interface CareManagerDashboardInquirySummary {
  totalCount: number;
  openCount: number;
  inProgressCount: number;
  answeredCount: number;
  recentInquiries: CareManagerDashboardInquiry[];
}
export interface CareManagerDashboardResponse {
  careManager: {
    userId: string;
    organizationName: string;
    licenseNumber: string | null;
  };
  inquirySummary: CareManagerDashboardInquirySummary;
}
```


### facility-availability-response.dto.ts

```typescript
export class FacilityAvailabilityResponseDto {
  availabilityId: string;
  facilityId: string;
  status: AvailabilityStatus;
  availableCount: number | null;
  maleVacancy: number | null;
  femaleVacancy: number | null;
  privateRoomVacancy: number | null;
  availableFrom: string | null;
  note: string | null;
  updatedBy: string | null;
  updatedAt: Date;
}
```


### facility-dashboard-response.dto.ts

```typescript
export class FacilityDashboardRecentInquiryDto {
  inquiryId: string;
  subject: string;
  status: InquiryStatus;
  lastMessageAt: Date | null;
}
export class FacilityDashboardInquirySummaryDto {
  openCount: number;
  unansweredCount: number;
  recentInquiries: FacilityDashboardRecentInquiryDto[];
}
export class FacilityDashboardResponseDto {
  facility: FacilityResponseDto;
  completion: {
    availability: boolean;
    pricing: boolean;
    requirement: boolean;
  };
  inquirySummary: FacilityDashboardInquirySummaryDto;
}
```


### facility-pricing-response.dto.ts

```typescript
export class FacilityPricingResponseDto {
  pricingId: string;
  facilityId: string;
  monthlyCostMin: number;
  monthlyCostMax: number;
  entranceFee: number;
  note: string | null;
  updatedAt: Date;
}
```


### facility-requirement-response.dto.ts

```typescript
export class FacilityRequirementResponseDto {
  requirementId: string;
  facilityId: string;
  minCareLevel: number | null;
  maxCareLevel: number | null;
  dementiaAccepted: boolean;
  medicalCareAccepted: boolean;
  wheelchairAccepted: boolean;
  endOfLifeCare: boolean;
  note: string | null;
  updatedAt: Date;
}
```


### facility-response.dto.ts

```typescript
export class FacilityTypeResponseDto {
  facilityTypeId: string;
  name: string;
}
export class FacilityAvailabilityResponseDto {
  status: string;
  availableCount: number | null;
  availableFrom: string | null;
  updatedAt: Date;
}
export class FacilityPricingResponseDto {
  monthlyCostMin: number;
  monthlyCostMax: number;
  entranceFee: number;
  note: string | null;
}
export class FacilityRequirementResponseDto {
  minCareLevel: number | null;
  maxCareLevel: number | null;
  dementiaAccepted: boolean;
  medicalCareAccepted: boolean;
  wheelchairAccepted: boolean;
  endOfLifeCare: boolean;
  note: string | null;
}
export class FacilityResponseDto {
  facilityId: string;
  name: string;
  postalCode: string | null;
  address: string | null;
  area: string;
  phone: string | null;
  description: string | null;
  status: string;
  facilityType: FacilityTypeResponseDto | null;
  availability: FacilityAvailabilityResponseDto | null;
  pricing: FacilityPricingResponseDto | null;
  requirement: FacilityRequirementResponseDto | null;
}
export class FacilityListResponseDto {
  items: FacilityResponseDto[];
  page: number;
  pageSize: number;
  total: number;
}
```


### inquiry-response.dto.ts

```typescript
export class InquiryMessageResponseDto {
  messageId: string;
  senderUserId: string | null;
  type: string;
  body: string;
  createdAt: Date;
}
export class CreateInquiryResponseDto {
  inquiryId: string;
  facilityId: string;
  placementCaseId: string | null;
  candidateFacilityId: string | null;
  createdByUserId: string;
  subject: string;
  status: string;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
export class InquiryResponseDto {
  inquiryId: string;
  facilityId: string;
  placementCaseId: string | null;
  candidateFacilityId: string | null;
  createdByUserId: string;
  subject: string;
  status: string;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  messages: InquiryMessageResponseDto[];
}
export class InquiryListItemResponseDto {
  inquiryId: string;
  facilityId: string;
  placementCaseId: string | null;
  candidateFacilityId: string | null;
  createdByUserId: string;
  subject: string;
  status: string;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  facilityName: string;
}
export class InquiryListResponseDto {
  items: InquiryListItemResponseDto[];
  page: number;
  pageSize: number;
  total: number;
}
export class InquiryUnreadItemResponseDto {
  inquiryId: string;
  unreadCount: number;
  latestUnreadMessageAt: Date;
}
export class InquiryUnreadSummaryResponseDto {
  totalUnreadCount: number;
  unreadInquiryCount: number;
  inquiries: InquiryUnreadItemResponseDto[];
}
```


### 管理者集計例
```json
{"facilityCount":3,"careManagerCount":2,"inquiryCount":9,"openInquiryCount":1}
```

### 未読サマリー例
```json
{"totalUnreadCount":2,"unreadInquiryCount":1,"inquiries":[{"inquiryId":"33333333-3333-4333-8333-333333333333","unreadCount":2,"latestUnreadMessageAt":"2026-12-04T00:00:00.000Z"}]}
```

### Entity返却型（プロパティ宣言）

**facility.entity.ts**

```typescript
facilityId: string;
facilityTypeId: string;
name: string;
postalCode: string | null;
address: string | null;
area: string;
phone: string | null;
description: string | null;
status: FacilityStatus;
createdAt: Date;
updatedAt: Date;
facilityType: Relation<FacilityType>;
availability: Relation<FacilityAvailability>;
pricing: Relation<FacilityPricing>;
requirement: Relation<FacilityRequirement>;
```


**facility-medical-capability.entity.ts**

```typescript
facilityMedicalCapabilityId: string;
facilityId: string;
medicalConditionId: string;
status: FacilityMedicalCapabilityStatus;
note: string | null;
createdAt: Date;
updatedAt: Date;
facility: Relation<Facility>;
medicalCondition: Relation<MedicalConditionMaster>;
```


**medical-condition-master.entity.ts**

```typescript
medicalConditionId: string;
code: MedicalConditionCode;
name: string;
displayOrder: number;
isActive: boolean;
createdAt: Date;
updatedAt: Date;
```


**candidate-facility.entity.ts**

```typescript
candidateFacilityId: string;
placementCaseId: string;
facilityId: string;
matchScore: number | null;
isCurrentMatch: boolean | null;
status: CandidateFacilityStatus;
note: string | null;
createdAt: Date;
updatedAt: Date;
placementCase: Relation<PlacementCase>;
facility: Relation<Facility>;
```


**case-medical-requirement.entity.ts**

```typescript
caseMedicalRequirementId: string;
placementCaseId: string;
medicalConditionId: string;
requirementLevel: MedicalRequirementLevel;
note: string | null;
createdAt: Date;
updatedAt: Date;
placementCase: Relation<PlacementCase>;
medicalCondition: Relation<MedicalConditionMaster>;
```


**client-condition.entity.ts**

```typescript
clientConditionId: string;
placementCaseId: string;
ageGroup: string | null;
gender: ClientGender | null;
careLevel: string | null;
budgetMax: number | null;
desiredArea: string | null;
publicAssistance: boolean | null;
guarantorAvailable: boolean | null;
dementia: boolean | null;
endOfLifeCare: boolean | null;
desiredMoveInDate: string | null;
createdAt: Date;
updatedAt: Date;
placementCase: Relation<PlacementCase>;
```


**placement-case.entity.ts**

```typescript
placementCaseId: string;
careManagerId: string;
caseCode: string;
status: PlacementCaseStatus;
desiredMoveInDate: string | null;
urgency: string | null;
note: string | null;
createdAt: Date;
updatedAt: Date;
careManager: Relation<CareManager>;
```


## 8. Enum定義

Entityの実装宣言から抽出。
```typescript
export enum CareManagerOfficeStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}
```

```typescript
export enum FacilityStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}
```

```typescript
export enum AvailabilityStatus {
  /**
   * 空床あり。
   */
  AVAILABLE = 'AVAILABLE',

  /**
   * 空床残りわずか。
   *
   * 既存機能との互換性維持のため残す。
   */
  FEW = 'FEW',

  /**
   * 条件次第で受入可能。
   */
  CONSULTATION = 'CONSULTATION',

  /**
   * 満床。
   */
  FULL = 'FULL',

  /**
   * 一時的に受入停止。
   */
  SUSPENDED = 'SUSPENDED',

  /**
   * 空床状況不明。
   *
   * 既存機能との互換性維持のため残す。
   */
  UNKNOWN = 'UNKNOWN',
}
```

```typescript
export enum FacilityMedicalCapabilityStatus {
  AVAILABLE = 'AVAILABLE',
  CONSULTATION = 'CONSULTATION',
  UNAVAILABLE = 'UNAVAILABLE',
}
```

```typescript
export enum FacilityStaffRole {
  MANAGER = 'MANAGER',
  STAFF = 'STAFF',
}
```

```typescript
export enum FacilityStaffStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}
```

```typescript
export enum InquiryStatus {
  OPEN = 'OPEN',

  IN_PROGRESS = 'IN_PROGRESS',

  ANSWERED = 'ANSWERED',

  CLOSED = 'CLOSED',

  CANCELLED = 'CANCELLED',
}
```

```typescript
export enum InquiryMessageType {
  MESSAGE = 'MESSAGE',
  STATUS_CHANGE = 'STATUS_CHANGE',
  SYSTEM = 'SYSTEM',
}
```

```typescript
export enum MedicalConditionCode {
  GASTROSTOMY = 'GASTROSTOMY',
  NASOGASTRIC_FEEDING = 'NASOGASTRIC_FEEDING',
  IVH = 'IVH',
  INSULIN = 'INSULIN',
  HOME_OXYGEN = 'HOME_OXYGEN',
  SUCTION = 'SUCTION',
  DIALYSIS = 'DIALYSIS',
  STOMA = 'STOMA',
  URINARY_CATHETER = 'URINARY_CATHETER',
  TRACHEOSTOMY = 'TRACHEOSTOMY',
  VENTILATOR = 'VENTILATOR',
  PRESSURE_ULCER = 'PRESSURE_ULCER',
  TERMINAL_CARE = 'TERMINAL_CARE',
}
```

```typescript
export enum OrganizationType {
  SOCIAL_WELFARE = 'SOCIAL_WELFARE',
  MEDICAL = 'MEDICAL',
  COMPANY = 'COMPANY',
  NPO = 'NPO',
  OTHER = 'OTHER',
}
```

```typescript
export enum OrganizationStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}
```

```typescript
export enum CandidateFacilityStatus {
  CONSIDERING = 'CONSIDERING',
  INQUIRING = 'INQUIRING',
  AVAILABLE = 'AVAILABLE',
  VISIT_SCHEDULED = 'VISIT_SCHEDULED',
  APPLIED = 'APPLIED',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
  DECLINED = 'DECLINED',
}
```

```typescript
export enum MedicalRequirementLevel {
  REQUIRED = 'REQUIRED',
  PREFERRED = 'PREFERRED',
  NONE = 'NONE',
}
```

```typescript
export enum ClientGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
  UNKNOWN = 'UNKNOWN',
}
```

```typescript
export enum PlacementCaseStatus {
  /**
   * 施設候補を検索・検討中。
   */
  SEARCHING = 'SEARCHING',

  /**
   * 施設へ問い合わせ中。
   */
  INQUIRING = 'INQUIRING',

  /**
   * 見学調整・見学中。
   */
  VISITING = 'VISITING',

  /**
   * 入所申込中。
   */
  APPLYING = 'APPLYING',

  /**
   * 入所調整完了。
   */
  COMPLETED = 'COMPLETED',

  /**
   * 案件中止。
   */
  CANCELLED = 'CANCELLED',
}
```

```typescript
export enum UserRole {
  CARE_MANAGER = 'CARE_MANAGER',
  FACILITY = 'FACILITY',
  ADMIN = 'ADMIN',
}
```

```typescript
export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
}
```

## 9. 問い合わせの横断仕様

| 現在 | C | F | A |
|---|---|---|---|
| OPEN | CANCELLED | IN_PROGRESS | 任意 |
| IN_PROGRESS | CANCELLED | ANSWERED | 任意 |
| ANSWERED | CLOSED/CANCELLED | なし | 任意 |
| CLOSED | なし | なし | 任意 |
| CANCELLED | なし | なし | 任意 |

同値は全許可ロールで変更なし。ステータス更新時、案件・候補の状態を同期する処理は当該Serviceにはない。新規作成時のみ関連する案件・候補をINQUIRINGへ変更。候補の進行中ステータスはOPEN/IN_PROGRESS/ANSWERED。重複は事前確認と特定のDB一意制約違反（23505）の409変換。通常問い合わせの施設存在・ACTIVEを明示検証する処理は確認できない（FK実態はMigration確認対象）。

既読は指定メッセージのDB時刻で更新し、既読時刻が古くならない。未読は他ユーザーの通常MESSAGEのみ。初回本文にはtrim・最大長の明示制約なし、返信はtrim後2000コードポイント以下。返信の終了状態制限はService上にない。

## 10. マッチング仕様

ACTIVE施設のみ評価。要介護度（CARE_n形式、範囲内）、月額最低料金、認知症、看取り、必須医療条件をフィルタ。未指定条件は原則通過。必須医療は登録なし・UNAVAILABLEを除外し、CONSULTATIONを許容。自立・要支援の形式は要介護条件の評価で不一致となる。生活保護、身元保証人、性別、年代は当該評価処理に使用されない。

| 評価 | 加点 |
|---|---:|
| 必須医療 AVAILABLE / CONSULTATION | 20 / 10 |
| 希望医療 AVAILABLE / CONSULTATION | 10 / 5 |
| エリア完全一致 / 相互部分一致 | 10 / 5 |
| 空き AVAILABLE / FEW / CONSULTATION | 10 / 7 / 3 |
| 利用者条件の入居希望日までに入居可能 | 5 |

それ以外は0。空きなし自体は除外条件ではない。スコアは入居保証ではない。既存一致候補は状態を維持しスコア・一致フラグ更新。新規はCONSIDERING。旧不一致候補は残し、CONSIDERINGのみDECLINEDへ。再一致時も既存状態を維持。POST matchingは現一致候補のみ、GET candidatesは旧候補含む。案件基本情報の入居希望日と利用者条件の入居希望日は別フィールド。

## 11. Frontend連携・エラー

Axiosの共通baseURLはVITE_API_BASE_URLまたはlocalhost既定値。JWT付与はリクエストInterceptor。getClientConditionは404をnullへ変換。未読取得は専用タイムアウト・AbortSignal対応。通常ポーリング30秒、通信失敗時バックオフ、401/403停止はSPEC-006参照。実際の429発生は未確認。

## 12. テスト・確認範囲

STEP 41：Frontend407件、Backend単体157件、実DB89件、合計653件成功。API別テスト網羅率はテスト本文未取得のため断定しない。ソース台帳には care-managers/facilities/inquiries/placement-cases Service spec、create-inquiry-message DTO spec、app controller spec が存在。実DB試験と最新コミットのE2Eは別管理。

### STEP 42-B 本番実通信確認（2026-12-07）

| GET（/api/v1配下） | HTTP実測 |
|---|---|
| /placement-cases/:id | 200 |
| /placement-cases/:id/conditions | 404（未登録表示、現行仕様） |
| /placement-cases/:id/medical-requirements | 200 |
| /placement-cases/:id/candidates | 500→200（Migration適用後） |

案件詳細は4 APIをPromise.allで取得するため、候補施設取得失敗時に全体取得失敗となった。条件未登録404はgetClientConditionでnull変換される。API契約・製品コードの変更なし。詳細表示・関連手動回帰17/17 PASS（開発者報告）。個別APIの部分失敗対策はBL-044、リリース時のDB/API照合はBL-035で管理。全APIの実JSON・認可・異常系は未照合。

### STEP 43 本番実通信確認（2026-12-10、08db55b）

CARE_MANAGERのPOST /api/v1/placement-cases：日付省略・2026-02-30はいずれもHTTP 400。省略時は必須・形式・実在日の複数メッセージを返す。正常な日付での案件作成・詳細/一覧での日付保持を本番画面で確認（QA-002）。開発直接POSTでは省略、NULL、空文字、不実在日、不正形式の5件が400。UpsertClientConditionDtoの日付は任意のまま、既存レスポンスの `string | null` は維持。全APIの再照合ではない。

## 13. レビュー・改善候補

| ID | 確認事項 |
|---|---|
| API-R01 | 公開施設APIと認証必須画面の設計意図、非ACTIVE施設の医療対応取得 |
| API-R02 | 発行済みJWTへのユーザー停止・ロール変更反映 |
| API-R03 | 新規問い合わせ本文の上限・空白検証、施設ACTIVE検証 |
| API-R04 | 案件医療条件の全置換に明示トランザクションなし |
| API-R05 | 空き状況6値とFrontendの選択肢/ラベル差異 |
| API-R06 | マッチング未使用条件・要支援等・再一致時の候補状態 |
| API-R07 | 連番案件コード生成の競合時挙動 |
| API-R08 | Mapper本文とレスポンスDTOの整合、Entityの実際のJSON |
| API-R09 | 429発行・エラー応答実測、実DB制約とMigration照合 |
| API-R10 | 医療条件全解除不可の業務要件、返信終了状態制限の要否 |
| API-R11 | 一覧ページングとFrontend側の表示範囲 |
| API-R12 | クエリboolean変換が文字列true以外をfalseとする仕様 |

改善候補は今回修正しない。正式承認前に公開範囲と実装仕様の整合性を確認する。

## 14. 関連文書

- SPEC-006 [コンポーネント仕様書](component-specification.md)
- SPEC-008 データベース設計書（予定）
- SPEC-009 認証・認可仕様書（予定）
- SPEC-010 非機能要件仕様書（予定）
- SPEC-011 エラー処理仕様書（予定）
- [管理台帳](../README.md)

## 15. 変更履歴

| 版 | 日付 | 内容 |
|---|---|---|
| 0.1.0 | 2026-12-04 | 34 APIの静的仕様、DTO・認可・業務処理を初版整理 |
| 0.2.0 | 2026-12-04 | STEP 41：施設ダッシュボード・未返信検索対応 |
| 0.3.0 | 2026-12-07 | STEP 41製品コミット確定を反映（API契約変更なし） |
| 0.4.0 | 2026-12-07 | STEP 42-B：本番Migration適用・復旧実績と再発防止 |
| 0.5.0 | 2026-12-10 | STEP 43：API-026・作成DTO必須化と実HTTP結果 |

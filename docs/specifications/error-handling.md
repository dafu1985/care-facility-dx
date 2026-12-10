# SPEC-011 エラー処理仕様書

| 項目 | 内容 |
|---|---|
| 文書ID | SPEC-011 |
| バージョン | 0.2.0 |
| 作成日 | 2026-12-04 |
| 更新日 | 2026-12-10 |
| 状態 | Draft |
| 基準コミット | 0754a650481d1fc8f47edb45a648e72eb3a0b82e |

## 1. 適用範囲・根拠

Care Facility DX の Frontend・Backend における入力検証、通信、認証、認可、業務例外、表示、復旧を対象とする。既存ソースの静的確認に基づく現行仕様と運用提案を区別する。新規テスト・本番応答実測は未実施。APIソースは基準コミット一致確認済み、画面ソースは抽出時コミット未確認。

根拠：20261204-013606（APIソース）、20261204-020743（Migration）、20261203-074316（問い合わせ画面）、20261203-074857（案件画面）、20261202-134743（未読ポーリング・検知）、20261203-070533/070912（管理・施設画面）、SPEC-006～010。エラー変換ユーティリティ3本の全文は今回再取得できていないため、呼び出し側から確認できる契約のみ記載する。

## 2. エラー管理台帳

ERR-IDは本書で新規採番した文書管理用IDであり、APIが返すエラーコードではない。復旧欄は利用者・運用者への推奨対応を含む。

| ID | 分類 | HTTP | 発生条件 | 処理主体 | 復旧・対応 | 確認区分 |
|---|---|---|---|---|---|---|
| ERR-001 | 共通 | 400 | DTO・UUID等の入力不正 | ValidationPipe / ParseUUIDPipe | 入力を修正 | 現行 |
| ERR-002 | 認証 | 401 | メールアドレス・パスワード不一致、非ACTIVE | AuthService.login | 認証情報を確認 | 現行 |
| ERR-003 | 認証 | 401 | JWT欠落・署名不正・期限切れ・sub欠落 | JwtAuthGuard / JwtStrategy | 再ログイン | 現行 |
| ERR-004 | 認可 | 403 | 許可ロール外 | RolesGuard | 権限確認 | 現行 |
| ERR-005 | 認可 | 403 | 施設所属・問い合わせアクセス違反 | 各Service | 所属・権限確認 | 現行 |
| ERR-006 | 参照 | 404 | 施設・問い合わせ・案件・医療条件等の不存在 | 各Service | 対象を確認 | 現行 |
| ERR-007 | 案件 | 404 | 案件所有者不一致 | PlacementCasesService | 自分の案件を選択 | 現行 |
| ERR-008 | 施設 | 400 | 空床数と空床ステータスの不整合 | FacilitiesService | 空床数を修正 | 現行 |
| ERR-009 | 施設 | 400 | 要介護度・料金の上下限逆転 | FacilitiesService | 範囲を修正 | 現行 |
| ERR-010 | 施設 | 400/404 | 医療条件の重複・不存在 | FacilitiesService | 医療条件を確認 | 現行 |
| ERR-011 | 問い合わせ | 400 | 案件・候補施設・施設IDの組み合わせ不整合 | InquiriesService | 候補施設を選び直す | 現行 |
| ERR-012 | 問い合わせ | 409 | 進行中問い合わせ重複 | InquiriesService | 既存問い合わせ確認 | 現行 |
| ERR-013 | 問い合わせ | 400 | 返信本文の型・空白・長さ不正 | CreateInquiryMessageDto / InquiriesService | 本文修正 | 現行 |
| ERR-014 | 問い合わせ | 403 | 許可されないステータス遷移 | InquiriesService | 最新状態と権限確認 | 現行 |
| ERR-015 | 問い合わせ | — | 返信送信API失敗 | InquiryDetailPage | 入力維持・履歴確認 | 現行 |
| ERR-016 | 問い合わせ | — | 返信成功後の再取得失敗 | InquiryDetailPage | 再読込・再送しない | 現行 |
| ERR-017 | 問い合わせ | — | ステータス更新API失敗 | InquiryDetailPage | 選択・権限・最新状態確認 | 現行 |
| ERR-018 | 問い合わせ | — | ステータス更新成功後の再取得失敗 | InquiryDetailPage | 再読込 | 現行 |
| ERR-019 | 問い合わせ | — | 既読更新失敗 | InquiryDetailPage | 表示継続・ログ確認 | 現行 |
| ERR-020 | 未読通知 | 401/403 | 認証・認可エラー | InquiryUnreadNotifier | 監視停止・件数クリア | 現行 |
| ERR-021 | 未読通知 | 429 | レート制限応答 | InquiryUnreadNotifier | Retry-After考慮 | 受信時の処理のみ確認 |
| ERR-022 | 未読通知 | — | 一時的な通信失敗 | InquiryUnreadNotifier | 指数バックオフ | 現行 |
| ERR-023 | 未読通知 | — | 致命的エラーと分類 | InquiryUnreadNotifier | 監視停止 | 現行 |
| ERR-024 | 未読通知 | — | 非表示・オフライン・破棄・中断 | InquiryUnreadNotifier | 通信中断・タイマー解除 | 現行 |
| ERR-025 | 共通 | 500系 | 未処理例外・インフラ障害等 | NestJS / 配備環境 | 管理者調査 | 一般的想定・応答未実測 |
| ERR-026 | 案件 | — | マッチングまたは候補再取得失敗 | PlacementCaseDetailPage | 候補最新状態を確認 | 現行 |
| ERR-027 | 共通 | — | 初期データ取得失敗 | 各Page | 再読込・通信確認 | 現行 |
| ERR-028 | 共通 | — | 登録・更新API失敗 | 各Form / Page | 入力・保存結果確認 | 現行 |

## 3. 共通エラー処理

- `backend/src/main.ts`：ValidationPipe の whitelist、transform、forbidNonWhitelisted は全て true。DTOにないプロパティは拒否する。各ControllerのParseUUIDPipe適用箇所ではUUID不正を400とする。全ルートにUUID検証があるという意味ではない。
- NestJS例外の標準応答は一般に `statusCode`、`message`、場合により `error` を含む。ValidationPipeのmessageは文字列配列となり得る。次のJSONは説明用で実測値ではない。独自の共通業務エラーコード体系は確認できない。

```json
{"statusCode":400,"message":["email must be an email"],"error":"Bad Request"}
```

```json
{"statusCode":403,"message":"You do not have the required role","error":"Forbidden"}
```

- Axios共通クライアントはJWTをリクエスト時に付与する。共通レスポンスインターセプターによる401ログアウト、全API共通のタイムアウト・再試行は確認されていない。未読取得の個別制御と混同しない。
- CORSで許可されないOriginはコールバックにエラーを返す。ブラウザではHTTP応答内容が取得できず通信エラーに見える場合がある。特定HTTPコードを保証しない。
- ログにJWT・パスワード・問い合わせ本文・医療条件等を残さないことは運用上の推奨。現行console.errorの出力内容に対するマスキング実装・監査ログは未検証。

## 4. Backend例外台帳（ソース抽出）

以下は取得済みServiceの明示的な `throw new ...Exception` を重複排除して掲載する。DTO・Guard・DB・フレームワーク由来の例外を網羅する一覧ではない。メッセージはAPI内部の文言であり、画面表示文言とは異なる。

### admin.service.ts

| 例外 | メッセージ・式 |
|---|---|
| NotFoundException | 'Facility not found' |

### auth.service.ts

| 例外 | メッセージ・式 |
|---|---|
| UnauthorizedException | 'Invalid email or password' |
| UnauthorizedException | 'User is not active' |

### jwt.strategy.ts

| 例外 | メッセージ・式 |
|---|---|
| UnauthorizedException | 'Invalid token' |

### roles.guard.ts

| 例外 | メッセージ・式 |
|---|---|
| ForbiddenException | 'You do not have the required role', |

### care-managers.service.ts

| 例外 | メッセージ・式 |
|---|---|
| NotFoundException | 'Care manager not found.' |

### facilities.service.ts

| 例外 | メッセージ・式 |
|---|---|
| NotFoundException | 'Facility not found' |
| ForbiddenException | 'You do not have permission to access this facility dashboard', |
| ForbiddenException | 'You are not allowed to access facility dashboard', |
| BadRequestException | 'availableCount must be at least 1 when status is AVAILABLE or FEW', |
| BadRequestException | 'availableCount must be 0 or greater when status is CONSULTATION', |
| BadRequestException | 'minCareLevel must be less than or equal to maxCareLevel', |
| BadRequestException | 'monthlyCostMin must be less than or equal to monthlyCostMax', |
| BadRequestException | '同じ医療条件が複数指定されています。' |
| NotFoundException | '存在しない医療条件が含まれています。' |
| ForbiddenException | 'You do not have permission to update this facility', |
| ForbiddenException | 'You are not allowed to update facility availability', |
| ForbiddenException | 'You are not allowed to update facility requirements', |
| ForbiddenException | 'You are not allowed to update facility pricing', |
| ForbiddenException | 'You are not allowed to update facility medical capabilities', |
| ForbiddenException | 'You are not allowed to update facility information', |

### inquiries.service.ts

| 例外 | メッセージ・式 |
|---|---|
| BadRequestException | 'Message body must be a string' |
| BadRequestException | 'Message body must not be empty' |
| BadRequestException | `Message body must not exceed ${INQUIRY_MESSAGE_MAX_LENGTH} characters`, |
| ForbiddenException | 'You are not allowed to create inquiries' |
| NotFoundException | 'Placement case not found' |
| ForbiddenException | 'You do not have permission to use this placement case', |
| BadRequestException | 'placementCaseId is required when candidateFacilityId is specified', |
| NotFoundException | 'Candidate facility not found' |
| BadRequestException | 'Candidate facility does not belong to the specified placement case', |
| BadRequestException | 'Candidate facility does not match the specified facility', |
| ConflictException | 'An active inquiry already exists for this candidate facility', |
| ForbiddenException | 'No active facility assignment found' |
| ForbiddenException | 'You are not allowed to access inquiries' |
| NotFoundException | 'Inquiry not found' |
| ForbiddenException | 'This status transition is not allowed for facility users', |
| ForbiddenException | 'This status transition is not allowed for care manager users', |
| ForbiddenException | 'You are not allowed to update inquiry status', |
| NotFoundException | 'Inquiry message not found' |
| ForbiddenException | 'You do not have permission to access this inquiry', |

### placement-cases.service.ts

| 例外 | メッセージ・式 |
|---|---|
| NotFoundException | '施設探し案件が見つかりません。' |
| NotFoundException | '利用者条件が見つかりません。' |
| NotFoundException | '存在しない医療条件が含まれています。' |

## 5. API単位のエラー対応

詳細な入力制約・認可はSPEC-007/009を参照。次表はSPEC-007の個別API記載から抽出した主要個別エラーであり、認証・DTO・予期しない例外等の共通エラーは別途適用される。

| API | 個別エラー |
|---|---|
| API-001 GET /api/v1 | — |
| API-002 GET /api/v1/admin/dashboard | — |
| API-003 GET /api/v1/admin/facilities | — |
| API-004 GET /api/v1/admin/facilities/:facilityId | 404 施設なし |
| API-005 PATCH /api/v1/admin/facilities/:facilityId/status | 404 施設なし |
| API-006 POST /api/v1/auth/login | 401 不一致・非ACTIVE |
| API-007 GET /api/v1/auth/me | 401 JWT不正 |
| API-008 GET /api/v1/care-managers/dashboard | 404 ケアマネなし |
| API-009 GET /api/v1/facilities/:facilityId/dashboard | 403 所属なし、404 施設なし |
| API-010 GET /api/v1/facilities | 400 クエリ不正 |
| API-011 GET /api/v1/facilities/:facilityId | 404 施設なし・非ACTIVE |
| API-012 PATCH /api/v1/facilities/:facilityId | 403 所属なし、404 施設なし |
| API-013 PATCH /api/v1/facilities/:facilityId/availability | 400 空床制約、403 所属なし、404 施設なし |
| API-014 PATCH /api/v1/facilities/:facilityId/requirement | 400 範囲逆転、403 所属なし、404 施設なし |
| API-015 PATCH /api/v1/facilities/:facilityId/pricing | 400 範囲逆転、403 所属なし、404 施設なし |
| API-016 PUT /api/v1/facilities/:facilityId/medical-capabilities | 400 重複、403 所属なし、404 施設/マスターなし |
| API-017 GET /api/v1/facilities/:facilityId/medical-capabilities | 404 施設なし |
| API-018 POST /api/v1/inquiries | 400 候補関連不整合、403 案件所有権、404 案件/候補なし、409 進行中重複 |
| API-019 GET /api/v1/inquiries | 403 アクセス不可 |
| API-020 GET /api/v1/inquiries/unread-summary | 403 所属なし等 |
| API-021 GET /api/v1/inquiries/:inquiryId | 403 権限なし、404 問い合わせなし |
| API-022 PUT /api/v1/inquiries/:inquiryId/read | 403 権限なし、404 問い合わせ/メッセージなし |
| API-023 POST /api/v1/inquiries/:inquiryId/messages | 400 本文不正、403 権限なし、404 問い合わせなし |
| API-024 PATCH /api/v1/inquiries/:inquiryId/status | 403 権限/遷移不可、404 問い合わせなし |
| API-025 GET /api/v1/medical-conditions | 401 JWT不正 |
| API-026 POST /api/v1/placement-cases | 400 入居希望日未入力・形式不正・存在しない日付 |
| API-027 GET /api/v1/placement-cases | — |
| API-028 GET /api/v1/placement-cases/:id | 404 案件なし/他人所有 |
| API-029 PUT /api/v1/placement-cases/:id/conditions | 404 案件なし/他人所有 |
| API-030 GET /api/v1/placement-cases/:id/conditions | 404 案件/条件なし |
| API-031 PUT /api/v1/placement-cases/:id/medical-requirements | 404 案件/マスターなし（重複コードも件数不一致） |
| API-032 GET /api/v1/placement-cases/:id/medical-requirements | 404 案件なし |
| API-033 POST /api/v1/placement-cases/:id/matching | 404 案件なし |
| API-034 GET /api/v1/placement-cases/:id/candidates | 404 案件なし |

## 6. Frontend表示仕様

画面内Alert、入力欄helperText、処理中ボタンの無効化を利用する。Snackbarは未読の新着通知であり、未読取得失敗を通知する用途ではない。以下はSPEC-006の画面調査から抽出した代表的な文言。動的文字列は個別仕様を参照。

| コンポーネント | エラー文言（代表・抽出） |
|---|---|
| CMP-006 AdminDashboardPage | 管理者ダッシュボードの取得に失敗しました。 |
| CMP-007 AdminFacilitiesPage | 施設一覧の取得に失敗しました。 |
| CMP-008 AdminFacilityDetailPage | 施設詳細の取得に失敗しました。／施設ステータスの変更に失敗しました。 |
| CMP-010 HomePage | ログインユーザー情報の取得に失敗しました。 |
| CMP-011 LoginPage | メールアドレスまたはパスワードが正しくありません。 |
| CMP-012 CareManagerDashboardPage | ケアマネジャーダッシュボードの取得に失敗しました。 |
| CMP-013 AvailabilityEditDialog | 空きあり・残りわずかの場合は、空き数を1床以上入力してください。／空き状況の更新に失敗しました。 |
| CMP-014 FacilityEditDialog | 施設名を入力してください。／エリアを入力してください。／施設基本情報の更新に失敗しました。 |
| CMP-015 MedicalCapabilitiesEditDialog | 医療対応情報の取得に失敗しました。／少なくとも1つの医療条件の対応状況を設定してください。／補足メモは1000文字以内で入力してください。／医療対応情報の保存に失敗しました。 |
| CMP-016 PricingEditDialog | 月額料金の下限・上限を入力してください。／料金は0円以上で入力してください。／月額料金の下限は上限以下にしてください。／料金情報の更新に失敗しました。 |
| CMP-017 RequirementEditDialog | 要介護度は1〜5の範囲で指定してください。／要介護度の下限は上限以下にしてください。／受入条件の更新に失敗しました。 |
| CMP-018 FacilityDashboardPage | 施設ダッシュボードの取得に失敗しました。／医療対応情報の取得に失敗しました。／施設ダッシュボードの再取得に失敗しました。／医療対応情報の再取得に失敗しました。 |
| CMP-019 FacilityDetailPage | 施設詳細の取得に失敗しました。 |
| CMP-020 FacilitySearchPage | 施設検索に失敗しました。 |
| CMP-027 InquiryCreatePage | 施設情報の取得に失敗しました。時間をおいて再度お試しください。／件名を入力してください。／件名は255文字以内で入力してください。／問い合わせ内容を入力してください。／この候補施設には、すでに進行中の問い合わせがあります。／問い合わせの作成に失敗しました。時間をおいて再度お試しください。 |
| CMP-028 InquiryDetailPage | 問い合わせ詳細の取得に失敗しました。／メッセージを入力してください。 |
| CMP-029 InquiryListPage | 問い合わせ一覧の取得に失敗しました。 |
| CMP-030 ClientConditionEditPage | 利用者条件の取得に失敗しました。／利用者条件の保存に失敗しました。入力内容を確認して再度お試しください。 |
| CMP-031 MedicalRequirementsEditPage | 医療条件の取得に失敗しました。／医療条件を1件以上選択してください。／医療条件の保存に失敗しました。入力内容を確認して再度お試しください。 |
| CMP-032 PlacementCaseCreatePage | 施設探し案件の作成に失敗しました。入力内容を確認して再度お試しください。 |
| CMP-033 PlacementCaseDetailPage | 施設探し案件詳細の取得に失敗しました。時間をおいて再度お試しください。／施設の検索に失敗しました。時間をおいて再度お試しください。 |
| CMP-034 PlacementCaseListPage | 施設探し案件一覧の取得に失敗しました。時間をおいて再度お試しください。 |

## 7. 問い合わせの詳細異常系

### 7.1 新規作成

件名・本文はtrim後必須、件名255文字以内。本文の明示上限は現行新規作成DTO・画面に確認されない。返信の2,000文字制約とは区別する。候補施設ID指定時は案件IDが必要。候補と案件・施設の対応不一致は400、案件利用権限違反は403、不存在は404。進行中（OPEN/IN_PROGRESS/ANSWERED）の重複は409。特定部分一意インデックス違反（23505）も409へ変換する。実DB適用状況は未確認。

409時の画面表示：この候補施設には、すでに進行中の問い合わせがあります。

### 7.2 返信・ステータス更新

返信本文は正規化後1～2,000文字、内部改行を保持。送信中とステータス更新中は相互に操作を抑止。送信エラーと更新エラーは別Stateで管理し、Alertを閉じる操作がある。返信API失敗時は本文を保持。成功時は本文を消去し詳細再取得。ステータス更新成功時はローカル状態を反映し詳細再取得。古い取得結果の上書きをリクエスト番号で抑止する。ルートのkeyにより問い合わせID切替時に再マウントする。

| 条件 | 画面文言・処理 |
|---|---|
| 返信空白 | メッセージを入力してください。 |
| 返信上限超過 | メッセージは2,000文字以内で入力してください。 |
| 返信API失敗 | getInquiryMessageSendErrorMessage(error)の結果を表示 |
| 返信成功・再取得失敗 | メッセージは送信されましたが、履歴の更新に失敗しました。画面を再読み込みしてください。 |
| 状態更新API失敗 | getInquiryStatusUpdateErrorMessage(error)の結果を表示 |
| 状態更新成功・再取得失敗 | ステータスは更新されましたが、最新情報の取得に失敗しました。画面を再読み込みしてください。 |

変換関数のHTTP別メッセージ全文、文字列配列の優先順位等は未再確認。既存テストファイル名はSPEC-006参照。未確認の文言を仕様として補完しない。

```mermaid
flowchart TD
 A[送信または状態更新] --> B{API成功}
 B -->|No| C[エラー表示・操作解除]
 B -->|Yes| D[本文クリアまたは状態反映]
 D --> E{詳細再取得成功}
 E -->|Yes| F[最新情報反映]
 E -->|No| G[更新済み・再読込案内]
 F --> H[操作解除]
 G --> H
```

タイムアウトや切断で応答を失った場合、保存結果は不明となり得る。再送前に履歴・状態を確認する。サーバー側の一般的な冪等性キーは確認できない。

### 7.3 既読管理

詳細反映時に末尾メッセージIDを用いてmarkInquiryReadを非同期実行。履歴なしなら送信しない。失敗はconsole.errorに記録し、画面表示・返信を妨げない。メッセージID不存在は404。既読の精度・競合についてはSPEC-008参照。

## 8. 未読通知のエラー分類と復旧

対象：InquiryUnreadNotifier、get-inquiry-unread-summary、inquiry-unread-polling、inquiry-unread-detection、inquiry-unread-error。

| 分類関数の結果 | Notifierの処理 | 件数表示 |
|---|---|---|
| cancelled | 中断扱い。エラーログ・失敗加算なし。環境に応じfinallyでスケジュール | 保持 |
| unauthorized / forbidden | pollingStopped=true、前回・現行サマリーnull、Snackbar閉鎖 | 0 |
| fatal | pollingStopped=true | 最終成功値を保持 |
| rate-limited | バックオフとRetry-Afterを考慮し再試行禁止期限を記録 | 保持 |
| その他の再試行対象分類 | 連続失敗回数を加算してバックオフ | 保持 |

分類関数内部の全HTTPコード・Axios code対応表は未再確認。401/403/429は既存調査と呼び出し側の仕様に基づく。500系の全コードや非Axios例外の分類を本書で断定しない。

通常は通信完了後30秒、個別タイムアウト10秒。失敗1～4回以降は60/120/240/300秒。429の有効なRetry-Afterが長ければその時間を優先し300秒を超え得る。期限は環境復帰でも遵守。ブラウザタイマーの最大値2,147,483,647msを超える待機は分割する。通信成功で連続失敗・再試行禁止期限をリセット。オンラインかつvisibleの場合に取得し、非表示・オフライン・アンマウント時は通信中断とタイマー解除。復帰時は重複通信を避けて再取得する。401/403による停止はログアウト処理ではない。fatal停止時も未読数が最新とは限らない。

CORSでRetry-Afterを公開済み。実際にBackendが429を生成するレート制限機構や本番の429応答は未確認。Retry-Afterパーサーの全境界条件は今回未再確認。

## 9. 施設・案件・管理者操作

施設編集は入力検証後に更新APIを実行。失敗時は各ダイアログのエラーStateを更新し、成功時はonUpdatedとonCloseで親画面の再取得を開始する。親の再取得完了を待つ構造ではない。管理者の施設停止・再開では確認ダイアログを介し、更新中は操作を制限する。

案件詳細は基本情報・利用者条件・医療条件・候補施設をPromise.allで取得し、取得失敗時は一覧へ戻る導線を表示。マッチングはPOST成功後GET candidatesを実行し、いずれの失敗も同じmatchingErrorとなる。POSTのみ成功したケースを区別できないため、再実行前に候補最新状態を確認することを推奨する。医療条件の全置換におけるトランザクション確認は既存API-R04に引き継ぐ。

## 10. 障害時の運用対応（提案）

| 事象 | 初動 | エスカレーション |
|---|---|---|
| 400 | 入力・ID・条件確認 | 再現条件とDTOを照合 |
| 401 | 再ログイン | JWT設定・期限・利用状態確認 |
| 403 | ロール・所属・対象権限確認 | Guard・Serviceの認可確認 |
| 404 | 最新一覧から対象を選択 | 存在・所有者・公開状態確認 |
| 409 | 既存進行中問い合わせ確認 | DB制約と状態確認 |
| 429 | 指定待機時間を尊重 | 発行元と頻度を確認 |
| 500系・通信障害 | 接続確認、更新済みか確認 | サーバーログ・DB接続・配備状態確認 |

調査時は時刻、画面、API-ID、HTTPコード、再現手順、匿名化したログを記録。秘密情報や利用者情報を共有しない。更新系APIの無条件自動再試行は推奨しない。

## 11. テスト・検証計画

2026-12-03の既存報告：Frontend 407件、Backend単体148件、合計555件成功。最新コミットでの実DB統合試験・E2E・実429発行確認は未実施。本書作成時の再実行なし。

| ID | 確認内容 | 期待結果 | 状態 |
|---|---|---|---|
| EVT-01 | DTO不正・余分な項目 | 400 | 計画・個別証跡要照合 |
| EVT-02 | JWT不正・期限切れ・他ロール | 401/403 | 計画 |
| EVT-03 | 他人の案件ID | 404 | 計画 |
| EVT-04 | 進行中問い合わせ重複・競合 | 409、重複なし | 実DB要確認 |
| EVT-05 | 返信空白・上限超過 | 拒否、入力維持 | 既存テスト対象・個別証跡要照合 |
| EVT-06 | 送信成功後GET失敗 | 送信済み案内、本文クリア | 既存テスト対象・個別証跡要照合 |
| EVT-07 | 状態更新と返信の排他 | 同時実行抑止 | 既存テスト対象・個別証跡要照合 |
| EVT-08 | 既読更新失敗 | 詳細表示継続 | 計画 |
| EVT-09 | 未読401/403、fatal、429 | 停止・クリア・待機の各仕様 | 既存テスト対象、実429未確認 |
| EVT-10 | オフライン・非表示・復帰・ログアウト | 中断、重複なし、期限遵守 | 既存テスト対象・個別証跡要照合 |
| EVT-11 | 施設保存・再取得失敗 | 結果区別と復旧手順確認 | 計画 |
| EVT-12 | 本番障害・ログの機密情報 | 安全なエラー表示と調査 | 計画 |

### STEP 43 入居希望日とログイン通信障害（2026-12-10、08db55b）

新規案件：未入力は日付欄に「入居希望日は必須です。」、形式不正・実在しない日付も検証し、画面からPOSTしない。正常入力でエラー解除。API-026はDTO検証でHTTP 400を返す。本番の省略時は必須・実在日・YYYY-MM-DD形式の3文言、不実在日では実在日文言を確認。既存API失敗時の画面文言は維持。

ローカルログイン時にBackend未起動でHTTP応答がないにもかかわらず「メールアドレスまたはパスワードが正しくありません。」と表示されることを再現。Backend起動で復旧。認証失敗と通信障害の区別はBL-025/KI-025に統合し、今回は修正しない。

## 12. 残課題・改善候補

| ID | 内容 | 優先度案 |
|---|---|---|
| ERR-R01 | 共通401・セッション終了制御 | 高 |
| ERR-R02 | エラーコードと日本語メッセージの共通管理 | 中 |
| ERR-R03 | 更新結果不明時の冪等性・重複防止 | 高 |
| ERR-R04 | マッチングPOST成功後GET失敗の区別 | 中 |
| ERR-R05 | 未読停止・最終更新時刻の画面表示検討 | 中 |
| ERR-R06 | 実429・5xx・CORS異常系の実測 | 中 |
| ERR-R07 | ログ匿名化・監視・相関ID | 高 |
| ERR-R08 | 新規問い合わせ本文の入力検証統一 | 中 |
| ERR-R09 | エラー変換ユーティリティ全文と個別テストの再照合 | 中 |

改善候補は未承認。MGMT-001で既存API・AUTH・NFR・DB改善候補との重複を統合する。今回は製品コードを変更しない。

## 13. 関連文書・変更履歴

- [SPEC-006 コンポーネント設計書](component-specification.md)
- [SPEC-007 API仕様書](api-specification.md)
- [SPEC-008 データベース設計書](database-design.md)
- [SPEC-009 認証・認可仕様書](authentication-authorization.md)
- [SPEC-010 非機能要件仕様書](non-functional-requirements.md)
- OPS-004 トラブルシューティング（作成予定）
- QA-001/002 テスト仕様・結果（作成予定）

| バージョン | 日付 | 内容 |
|---|---|---|
| 0.1.0 | 2026-12-04 | 初版・静的調査に基づくDraft |
| 0.2.0 | 2026-12-10 | STEP 43：案件入力エラー・ログイン通信障害再現 |

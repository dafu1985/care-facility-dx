# Care Facility DX コンポーネント仕様書（詳細設計）

| 項目 | 内容 |
|---|---|
| 文書ID | SPEC-006 |
| バージョン | 0.4.0 |
| 更新日 | 2026-12-10 |
| 状態 | Draft |
| 基準コミット | `08db55b` |

## 1. 対象・根拠
非テストTSXの既存36ファイルとRequireCareManagerを台帳化する（計37）。うち33ファイルは今回または先行抽出の本文を確認。App.tsx、main.tsx、router/index.tsxは台帳・先行ルート調査に基づく概要のみ。API/型の本文、Backend認可、DB制約、実行結果は本書で新規検証していない。Props/Stateはソースの宣言を記録し、型推論を無理に確定しない。

根拠：2026-12-03の抽出ログ 065732（台帳）、070533（6ファイル）、070912（8）、074316（9）、074857（5）、031932・045609（共通5）。先行SPEC-004/005および品質検証を補助資料とする。

## 2. 構成
React / TypeScript / Material UI。Feature単位で pages、components、api、types、utilsを分離。API共通クライアントはAxios。専用hooks配下のファイルは検出されず。

```mermaid
flowchart TD
  R[Router] --> A[RequireAuth]
  R --> L[LoginPage]
  A --> B[AuthenticatedLayout]
  B --> N[InquiryUnreadNotifier]
  N --> H[AppHeader]
  N --> V[AppNavigation]
  N --> O[Outlet]
  O --> P[HomePage / その他業務画面]
  O --> C[RequireCareManager]
  C --> Q[案件5画面]
  Q --> API
  O --> G[RequireAdmin]
  G --> M[管理者施設画面]
  P --> API[Feature API / Axios]
  M --> API
```

## 3. コンポーネント台帳
| ID | ファイル（frontend/src相対） | 分類 | 関連画面 | 根拠 |
|---|---|---|---|---|
| CMP-001 | `App.tsx` | Entry/Router | 共通 | 一覧・先行調査 |
| CMP-002 | `components/layout/AppHeader.tsx` | Layout | 共通 | 本文 |
| CMP-003 | `components/layout/AppNavigation.tsx` | Layout | 共通 | 本文 |
| CMP-004 | `components/layout/AuthenticatedLayout.tsx` | Layout | 共通 | 本文 |
| CMP-005 | `features/admin/components/RequireAdmin.tsx` | Guard | 共通 | 本文 |
| CMP-006 | `features/admin/pages/AdminDashboardPage.tsx` | Page | SCR-002 | 本文 |
| CMP-007 | `features/admin/pages/AdminFacilitiesPage.tsx` | Page | SCR-013 | 本文 |
| CMP-008 | `features/admin/pages/AdminFacilityDetailPage.tsx` | Page | SCR-014 | 本文 |
| CMP-009 | `features/auth/components/RequireAuth.tsx` | Guard | 共通 | 本文 |
| CMP-010 | `features/auth/pages/HomePage.tsx` | Page | SCR-002 | 本文 |
| CMP-011 | `features/auth/pages/LoginPage.tsx` | Page | SCR-001 | 本文 |
| CMP-012 | `features/care-managers/pages/CareManagerDashboardPage.tsx` | Page | SCR-002 | 本文 |
| CMP-013 | `features/facilities/components/AvailabilityEditDialog.tsx` | Component | SCR-002 | 本文 |
| CMP-014 | `features/facilities/components/FacilityEditDialog.tsx` | Component | SCR-002 | 本文 |
| CMP-015 | `features/facilities/components/MedicalCapabilitiesEditDialog.tsx` | Component | SCR-002 | 本文 |
| CMP-016 | `features/facilities/components/PricingEditDialog.tsx` | Component | SCR-002 | 本文 |
| CMP-017 | `features/facilities/components/RequirementEditDialog.tsx` | Component | SCR-002 | 本文 |
| CMP-018 | `features/facilities/pages/FacilityDashboardPage.tsx` | Page | SCR-002 | 本文 |
| CMP-019 | `features/facilities/pages/FacilityDetailPage.tsx` | Page | SCR-006 | 本文 |
| CMP-020 | `features/facilities/pages/FacilitySearchPage.tsx` | Page | SCR-005 | 本文 |
| CMP-021 | `features/inquiries/components/InquiryDetailRoute.tsx` | Component | SCR-004 | 本文 |
| CMP-022 | `features/inquiries/components/InquiryMessageForm.tsx` | Component | SCR-004 | 本文 |
| CMP-023 | `features/inquiries/components/InquiryMessageList.tsx` | Component | SCR-004 | 本文 |
| CMP-024 | `features/inquiries/components/InquiryStatusChip.tsx` | Component | SCR-004 | 本文 |
| CMP-025 | `features/inquiries/components/InquiryStatusForm.tsx` | Component | SCR-004 | 本文 |
| CMP-026 | `features/inquiries/components/InquiryUnreadNotifier.tsx` | Component | 共通 | 本文 |
| CMP-027 | `features/inquiries/pages/InquiryCreatePage.tsx` | Page | SCR-007 | 本文 |
| CMP-028 | `features/inquiries/pages/InquiryDetailPage.tsx` | Page | SCR-004 | 本文 |
| CMP-029 | `features/inquiries/pages/InquiryListPage.tsx` | Page | SCR-003 | 本文 |
| CMP-030 | `features/placement-cases/pages/ClientConditionEditPage.tsx` | Page | SCR-010 | 本文 |
| CMP-031 | `features/placement-cases/pages/MedicalRequirementsEditPage.tsx` | Page | SCR-011 | 本文 |
| CMP-032 | `features/placement-cases/pages/PlacementCaseCreatePage.tsx` | Page | SCR-009 | 本文 |
| CMP-033 | `features/placement-cases/pages/PlacementCaseDetailPage.tsx` | Page | SCR-012 | 本文 |
| CMP-034 | `features/placement-cases/pages/PlacementCaseListPage.tsx` | Page | SCR-008 | 本文 |
| CMP-035 | `main.tsx` | Entry/Router | 共通 | 一覧・先行調査 |
| CMP-036 | `router/index.tsx` | Entry/Router | 共通 | 一覧・先行調査 |
| CMP-037 | `features/auth/components/RequireCareManager.tsx` | Guard | SCR-008〜012 | STEP 42-A修正ソース |

## 4. 個別コンポーネント設計
以下のState/Props/イベント宣言はソース抽出値。ローカル関数一覧には表示補助・内部コンポーネントも含む。専用テストなしは網羅的なテスト不在を意味しない。

### CMP-001 App

アプリケーションルート。詳細なProvider構成は今回未取得。

- パス：`frontend/src/App.tsx`
- Props・State・イベント・直接依存：今回本文未取得。

### CMP-002 AppHeader

ブランド・未読バッジ・ログアウト。バッジ0非表示、最大99。ブランドはEnter/Space対応、JWT削除後/loginへreplace。

- パス：`frontend/src/components/layout/AppHeader.tsx`
- Hooks：useNavigate
- API直接依存：なし

**AppHeaderProps**
```ts
/**
   * 問い合わせの未読メッセージ件数。
   */
  unreadCount: number;
```
- State/Ref：宣言なし。
- 関数・イベント（抽出）：handleLogout
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-003 AppNavigation

ホーム、施設検索、問い合わせは共通表示。施設探し案件はgetMe()でCARE_MANAGERを確認した場合のみ表示し、取得中・失敗時は非表示とする。

- パス：`frontend/src/components/layout/AppNavigation.tsx`
- Hooks：useLocation、useNavigate、useEffect、useState
- API直接依存：getMe（GET /auth/me）
- Props：なし。State：role（UserRole | null、初期null）。
- 関数・イベント：isActive、navigate、非同期取得（破棄後のstate更新抑制）。
- 同名テスト：AppNavigation.test.tsx（6件）。

### CMP-004 AuthenticatedLayout

通知をrender propsで受けHeaderへ渡す。Outletで子画面表示、pathname変更でスクロール先頭。

- パス：`frontend/src/components/layout/AuthenticatedLayout.tsx`
- Hooks：useEffect、useLocation
- API直接依存：なし
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。
- State/Ref：宣言なし。
- 関数・イベント（抽出）：インライン処理またはなし
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-005 RequireAdmin

getMeでADMINを確認。取得中・失敗を表示し非ADMINは/へreplace。

- パス：`frontend/src/features/admin/components/RequireAdmin.tsx`
- Hooks：useEffect、useState
- API直接依存：getMe

**RequireAdminProps**
```ts
children: ReactNode;
```

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `user` | `useState<AuthMeResponse \| null>(null)` |
| `isLoading` | `useState(true)` |
| `hasError` | `useState(false)` |
- 関数・イベント（抽出）：インライン処理またはなし
- 同名テスト：frontend/src/features/admin/components/RequireAdmin.test.tsx

### CMP-006 AdminDashboardPage

4集計値を初回取得、施設管理へ遷移。ユーザー・問い合わせ管理専用メニューは未実装表示。

- パス：`frontend/src/features/admin/pages/AdminDashboardPage.tsx`
- Hooks：useEffect、useNavigate、useState
- API直接依存：getAdminDashboard
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `dashboard` | `useState<AdminDashboardResponse \| null>( null, )` |
| `isLoading` | `useState(true)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：インライン処理またはなし
- エラー表示（抽出）：管理者ダッシュボードの取得に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-007 AdminFacilitiesPage

初回一覧取得、利用中・停止を表示。0件表示、詳細・ホームへ遷移。

- パス：`frontend/src/features/admin/pages/AdminFacilitiesPage.tsx`
- Hooks：useEffect、useNavigate、useState
- API直接依存：getAdminFacilities
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `facilities` | `useState<AdminFacility[]>([])` |
| `total` | `useState(0)` |
| `isLoading` | `useState(true)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：handleOpenDetail
- エラー表示（抽出）：施設一覧の取得に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-008 AdminFacilityDetailPage

facilityIdで詳細取得、ACTIVE/INACTIVEを相互変更。確認ダイアログ、更新中閉鎖不可、成功レスポンス反映・成功表示、失敗表示。

- パス：`frontend/src/features/admin/pages/AdminFacilityDetailPage.tsx`
- Hooks：useEffect、useNavigate、useParams、useState
- API直接依存：getAdminFacility、updateAdminFacilityStatus
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `facility` | `useState<AdminFacility \| null>(null)` |
| `isLoading` | `useState(true)` |
| `isUpdating` | `useState(false)` |
| `dialogOpen` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
| `success` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：formatCurrency、formatDate、formatAvailabilityStatus、formatAcceptance、handleUpdateStatus
- エラー表示（抽出）：施設詳細の取得に失敗しました。／施設ステータスの変更に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-009 RequireAuth

保存トークンの有無のみ判定し、なしなら/loginへreplace。サーバー認可の代替ではない。

- パス：`frontend/src/features/auth/components/RequireAuth.tsx`
- Hooks：該当する呼び出しなし
- API直接依存：なし

**RequireAuthProps**
```ts
children: ReactNode;
```
- State/Ref：宣言なし。
- 関数・イベント（抽出）：インライン処理またはなし
- 同名テスト：frontend/src/features/auth/components/RequireAuth.test.tsx

### CMP-010 HomePage

getMe後、ADMIN、FACILITY（facilityId必須）、CARE_MANAGERでダッシュボード切替。取得失敗・所属欠落・未知ロールを表示。

- パス：`frontend/src/features/auth/pages/HomePage.tsx`
- Hooks：useEffect、useState
- API直接依存：getMe
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `user` | `useState<AuthMeResponse \| null>(null)` |
| `isLoading` | `useState(true)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：インライン処理またはなし
- エラー表示（抽出）：ログインユーザー情報の取得に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-011 LoginPage

メール・パスワード必須、email型。login成功でJWT保存し/へreplace。例外は共通認証エラー。

- パス：`frontend/src/features/auth/pages/LoginPage.tsx`
- Hooks：useNavigate、useState
- API直接依存：login
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `email` | `useState("")` |
| `password` | `useState("")` |
| `error` | `useState<string \| null>(null)` |
| `loading` | `useState(false)` |
- 関数・イベント（抽出）：handleSubmit
- エラー表示（抽出）：メールアドレスまたはパスワードが正しくありません。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-012 CareManagerDashboardPage

初回取得、事業所・資格番号・問い合わせ集計・最近の問い合わせ・案件/施設検索導線。集計カードはstatusクエリ付き一覧へ。

- パス：`frontend/src/features/care-managers/pages/CareManagerDashboardPage.tsx`
- Hooks：useEffect、useNavigate、useState
- API直接依存：getCareManagerDashboard
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `dashboard` | `useState<CareManagerDashboardResponse \| null>(null)` |
| `isLoading` | `useState(true)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：getInquiryStatusLabel、getInquiryStatusColor、formatDateTime
- エラー表示（抽出）：ケアマネジャーダッシュボードの取得に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-013 AvailabilityEditDialog

open時のみ内部Formをマウント。FULL=0、UNKNOWN=null、AVAILABLE/FEWは1床以上、日付・備考空文字はnull。

- パス：`frontend/src/features/facilities/components/AvailabilityEditDialog.tsx`
- Hooks：useState
- API直接依存：updateFacilityAvailability

**AvailabilityEditDialogProps**
```ts
open: boolean;

  facilityId: string;

  availability: FacilityAvailability | null;

  onClose: () => void;

  /**
   * 更新成功後に親画面へ通知する。
   */
  onUpdated: () => void;
```

**AvailabilityEditFormProps**
```ts
facilityId: string;

  availability: FacilityAvailability | null;

  onClose: () => void;

  onUpdated: () => void;
```

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `status` | `useState(availability?.status ?? "AVAILABLE")` |
| `availableCount` | `useState( availability?.availableCount !== null && availability?.availableCount !== undefined ? String(availability.availableCount) : "", )` |
| `availableFrom` | `useState( availability?.availableFrom ?? "", )` |
| `note` | `useState(availability?.note ?? "")` |
| `isSaving` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：AvailabilityEditForm、handleSave
- エラー表示（抽出）：空きあり・残りわずかの場合は、空き数を1床以上入力してください。／空き状況の更新に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-014 FacilityEditDialog

open時のみ内部Form。施設名とエリア必須、全項目trim、任意空欄null。

- パス：`frontend/src/features/facilities/components/FacilityEditDialog.tsx`
- Hooks：useState
- API直接依存：updateFacility

**FacilityEditDialogProps**
```ts
open: boolean;

  facilityId: string;

  facility: Facility;

  onClose: () => void;

  onUpdated: () => void;
```

**FacilityEditFormProps**
```ts
facilityId: string;

  facility: Facility;

  onClose: () => void;

  onUpdated: () => void;
```

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `name` | `useState(facility.name)` |
| `postalCode` | `useState(facility.postalCode ?? "")` |
| `address` | `useState(facility.address ?? "")` |
| `area` | `useState(facility.area)` |
| `phone` | `useState(facility.phone ?? "")` |
| `description` | `useState(facility.description ?? "")` |
| `isSaving` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：FacilityEditForm、handleSave
- エラー表示（抽出）：施設名を入力してください。／エリアを入力してください。／施設基本情報の更新に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-015 MedicalCapabilitiesEditDialog

open/facilityId変更でマスターと既存対応を並列取得。未設定除外、AVAILABLE/CONSULTATION/UNAVAILABLE、1件以上、trim後メモ1000文字以内、空欄null。

- パス：`frontend/src/features/facilities/components/MedicalCapabilitiesEditDialog.tsx`
- Hooks：useEffect、useState
- API直接依存：getMedicalConditions、getFacilityMedicalCapabilities、replaceFacilityMedicalCapabilities

**MedicalCapabilitiesEditDialogProps**
```ts
open: boolean;
  facilityId: string;
  onClose: () => void;
  onUpdated: () => void;
```

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `conditions` | `useState<MedicalCondition[]>([])` |
| `formValues` | `useState<CapabilityFormValues>({})` |
| `isLoading` | `useState(false)` |
| `isSaving` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：loadData、updateValue、handleSave
- エラー表示（抽出）：医療対応情報の取得に失敗しました。／少なくとも1つの医療条件の対応状況を設定してください。／補足メモは1000文字以内で入力してください。／医療対応情報の保存に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-016 PricingEditDialog

open時のみ内部Form。月額上下限必須、負数不可、下限<=上限、入居一時金はNumber変換、備考空欄null。

- パス：`frontend/src/features/facilities/components/PricingEditDialog.tsx`
- Hooks：useState
- API直接依存：updateFacilityPricing

**PricingEditDialogProps**
```ts
open: boolean;

  facilityId: string;

  pricing: FacilityPricing | null;

  onClose: () => void;

  onUpdated: () => void;
```

**PricingEditFormProps**
```ts
facilityId: string;

  pricing: FacilityPricing | null;

  onClose: () => void;

  onUpdated: () => void;
```

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `monthlyCostMin` | `useState( pricing?.monthlyCostMin !== null && pricing?.monthlyCostMin !== undefined ? String(pricing.monthlyCostMin) : "", )` |
| `monthlyCostMax` | `useState( pricing?.monthlyCostMax !== null && pricing?.monthlyCostMax !== undefined ? String(pricing.monthlyCostMax) : "", )` |
| `entranceFee` | `useState( pricing?.entranceFee !== null && pricing?.entranceFee !== undefined ? String(pricing.entranceFee) : "0", )` |
| `note` | `useState(pricing?.note ?? "")` |
| `isSaving` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：PricingEditForm、handleSave
- エラー表示（抽出）：月額料金の下限・上限を入力してください。／料金は0円以上で入力してください。／月額料金の下限は上限以下にしてください。／料金情報の更新に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-017 RequirementEditDialog

open時のみ内部Form。要介護度1〜5、下限<=上限、4対応フラグ、備考空欄null。

- パス：`frontend/src/features/facilities/components/RequirementEditDialog.tsx`
- Hooks：useState
- API直接依存：updateFacilityRequirement

**RequirementEditDialogProps**
```ts
open: boolean;

  facilityId: string;

  requirement: FacilityRequirement | null;

  onClose: () => void;

  onUpdated: () => void;
```

**RequirementEditFormProps**
```ts
facilityId: string;

  requirement: FacilityRequirement | null;

  onClose: () => void;

  onUpdated: () => void;
```

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `minCareLevel` | `useState( requirement?.minCareLevel !== null && requirement?.minCareLevel !== undefined ? String(requirement.minCareLevel) : "1", )` |
| `maxCareLevel` | `useState( requirement?.maxCareLevel !== null && requirement?.maxCareLevel !== undefined ? String(requirement.maxCareLevel) : "5", )` |
| `dementiaAccepted` | `useState( requirement?.dementiaAccepted ?? false, )` |
| `medicalCareAccepted` | `useState( requirement?.medicalCareAccepted ?? false, )` |
| `wheelchairAccepted` | `useState( requirement?.wheelchairAccepted ?? false, )` |
| `endOfLifeCare` | `useState( requirement?.endOfLifeCare ?? false, )` |
| `note` | `useState(requirement?.note ?? "")` |
| `isSaving` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：RequirementEditForm、handleSave
- エラー表示（抽出）：要介護度は1〜5の範囲で指定してください。／要介護度の下限は上限以下にしてください。／受入条件の更新に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-018 FacilityDashboardPage

facilityIdでダッシュボードと医療対応を別々に取得。5編集ダイアログを制御し成功後該当データを再取得。共通ヘッダーのログアウトを利用。4サマリーカード、最近の問い合わせ、施設情報管理を表示。未完了・未返信は施設ID付き一覧へ遷移。

- パス：`frontend/src/features/facilities/pages/FacilityDashboardPage.tsx`
- Hooks：useEffect、useNavigate、useState
- API直接依存：getFacilityDashboard、getFacilityMedicalCapabilities

**FacilityDashboardPageProps**
```ts
facilityId: string;
```

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `dashboard` | `useState<FacilityDashboardResponse \| null>( null, )` |
| `isLoading` | `useState(true)` |
| `error` | `useState<string \| null>(null)` |
| `isAvailabilityDialogOpen` | `useState(false)` |
| `isPricingDialogOpen` | `useState(false)` |
| `isRequirementDialogOpen` | `useState(false)` |
| `isFacilityDialogOpen` | `useState(false)` |
| `isMedicalCapabilitiesDialogOpen` | `useState(false)` |
| `medicalCapabilities` | `useState< FacilityMedicalCapability[] >([])` |
| `isMedicalCapabilitiesLoading` | `useState(true)` |
| `medicalCapabilitiesError` | `useState< string \| null >(null)` |
- 関数・イベント（抽出）：refreshDashboard、refreshMedicalCapabilities
- エラー表示（抽出）：施設ダッシュボードの取得に失敗しました。／医療対応情報の取得に失敗しました。／施設ダッシュボードの再取得に失敗しました。／医療対応情報の再取得に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-019 FacilityDetailPage

facilityIdで施設詳細取得。空き・料金・受入条件表示、検索へ戻る、問い合わせ作成へ。

- パス：`frontend/src/features/facilities/pages/FacilityDetailPage.tsx`
- Hooks：useEffect、useNavigate、useState
- API直接依存：getFacility
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `facility` | `useState<FacilitySearchItem \| null>(null)` |
| `isLoading` | `useState(true)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：getAvailabilityLabel、getAcceptedLabel
- エラー表示（抽出）：施設詳細の取得に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-020 FacilitySearchPage

初期検索なし。検索条件・ページ番号とpageSize=20を送信、ONのbooleanのみtrue、検索クリアで条件/結果/エラー初期化。

- パス：`frontend/src/features/facilities/pages/FacilitySearchPage.tsx`
- Hooks：useNavigate、useState
- API直接依存：searchFacilities
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `area` | `useState("")` |
| `availability` | `useState<AvailabilityStatus \| "">("")` |
| `maxMonthlyCost` | `useState("")` |
| `careLevel` | `useState("")` |
| `dementiaAccepted` | `useState(false)` |
| `medicalCareAccepted` | `useState(false)` |
| `wheelchairAccepted` | `useState(false)` |
| `endOfLifeCare` | `useState(false)` |
| `result` | `useState<FacilitySearchResponse \| null>(null)` |
| `isLoading` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：getAvailabilityLabel、createSearchParams、handleSearch、handleClear
- エラー表示（抽出）：施設検索に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-021 InquiryDetailRoute

inquiryIdをkeyに詳細ページ再マウントし状態を初期化。

- パス：`frontend/src/features/inquiries/components/InquiryDetailRoute.tsx`
- Hooks：該当する呼び出しなし
- API直接依存：なし
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。
- State/Ref：宣言なし。
- 関数・イベント（抽出）：インライン処理またはなし
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-022 InquiryMessageForm

制御コンポーネント。文字数表示、2000文字上限、空白のみ禁止、送信中入力/ボタン無効。APIは親。

- パス：`frontend/src/features/inquiries/components/InquiryMessageForm.tsx`
- Hooks：該当する呼び出しなし
- API直接依存：なし

**InquiryMessageFormProps**
```ts
messageBody: string;
  onMessageBodyChange: (value: string) => void;
  onSendMessage: () => void;
  isSending: boolean;
```
- State/Ref：宣言なし。
- 関数・イベント（抽出）：インライン処理またはなし
- 同名テスト：frontend/src/features/inquiries/components/InquiryMessageForm.test.tsx

### CMP-023 InquiryMessageList

メッセージ表示専用。自分右・他者左・SYSTEM/STATUS_CHANGE中央。旧英語履歴のみ正規表現で日本語変換、DB変更なし。

- パス：`frontend/src/features/inquiries/components/InquiryMessageList.tsx`
- Hooks：該当する呼び出しなし
- API直接依存：なし

**InquiryMessageListProps**
```ts
messages: InquiryMessage[];
  currentUser: AuthMeResponse | null;
```
- State/Ref：宣言なし。
- 関数・イベント（抽出）：formatDateTime、isSystemMessage、getSystemMessageBody
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-024 InquiryStatusChip

ステータスの日本語ラベルと色を表示。

- パス：`frontend/src/features/inquiries/components/InquiryStatusChip.tsx`
- Hooks：該当する呼び出しなし
- API直接依存：なし

**InquiryStatusChipProps**
```ts
status: InquiryStatus;
```
- State/Ref：宣言なし。
- 関数・イベント（抽出）：インライン処理またはなし
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-025 InquiryStatusForm

現在状態とロールで選択肢を生成、同一状態/更新中は無効、変更不可なら案内。

- パス：`frontend/src/features/inquiries/components/InquiryStatusForm.tsx`
- Hooks：該当する呼び出しなし
- API直接依存：なし

**InquiryStatusFormProps**
```ts
status: InquiryStatus;
  currentStatus: InquiryStatus;
  role: UserRole;
  onStatusChange: (status: InquiryStatus) => void;
  onUpdateStatus: () => void;
  isUpdatingStatus: boolean;
```
- State/Ref：宣言なし。
- 関数・イベント（抽出）：getAllowedStatuses
- 同名テスト：frontend/src/features/inquiries/components/InquiryStatusForm.test.tsx

### CMP-026 InquiryUnreadNotifier

未読サマリーをポーリング、render propsへ件数、新着Snackbar。環境変化・中断・429再試行期限・401/403停止を制御。

- パス：`frontend/src/features/inquiries/components/InquiryUnreadNotifier.tsx`
- Hooks：useEffect、useRef、useState
- API直接依存：getInquiryUnreadSummary

**InquiryUnreadNotifierProps**
```ts
children: (unreadCount: number) => React.ReactNode;
```

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `unreadSummary` | `useState<InquiryUnreadSummary \| null>(null)` |
| `isSnackbarOpen` | `useState(false)` |
| `previousUnreadSummaryRef` | `useRef<InquiryUnreadSummary \| null>(null)` |
- 関数・イベント（抽出）：isEnvironmentAvailable、canPoll、clearPollingTimer、scheduleNextPoll、scheduleRemainingTime、fetchUnreadSummary、handleEnvironmentChange
- 同名テスト：frontend/src/features/inquiries/components/InquiryUnreadNotifier.test.tsx

### CMP-027 InquiryCreatePage

facilityIdと任意案件/候補ID。件名trim後必須255文字以内、本文trim後必須（明示的上限なし）。409専用表示、成功詳細へ。

- パス：`frontend/src/features/inquiries/pages/InquiryCreatePage.tsx`
- Hooks：useEffect、useNavigate、useSearchParams、useState
- API直接依存：getFacility、createInquiry
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `facility` | `useState<FacilitySearchItem \| null>(null)` |
| `subject` | `useState("")` |
| `body` | `useState("")` |
| `isLoading` | `useState(Boolean(facilityId))` |
| `isSubmitting` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：handleSubmit
- エラー表示（抽出）：施設情報の取得に失敗しました。時間をおいて再度お試しください。／件名を入力してください。／件名は255文字以内で入力してください。／問い合わせ内容を入力してください。／この候補施設には、すでに進行中の問い合わせがあります。／問い合わせの作成に失敗しました。時間をおいて再度お試しください。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-028 InquiryDetailPage

詳細とgetMe並列取得、最新リクエストのみ反映、末尾メッセージ既読を非同期更新。返信・ステータス更新と再取得エラーを分離。

- パス：`frontend/src/features/inquiries/pages/InquiryDetailPage.tsx`
- Hooks：useEffect、useNavigate、useRef、useState
- API直接依存：getMe、addInquiryMessage、getInquiry、markInquiryRead、updateInquiryStatus
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `inquiry` | `useState<Inquiry \| null>(null)` |
| `currentUser` | `useState<AuthMeResponse \| null>(null)` |
| `messageBody` | `useState("")` |
| `status` | `useState<InquiryStatus>("OPEN")` |
| `isLoading` | `useState(true)` |
| `isSending` | `useState(false)` |
| `isUpdatingStatus` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
| `statusError` | `useState<string \| null>(null)` |
| `messageError` | `useState<string \| null>(null)` |
| `refreshRequestIdRef` | `useRef(0)` |
- 関数・イベント（抽出）：applyInquiry、refreshInquiry、loadInquiry、handleSendMessage、handleUpdateStatus
- エラー表示（抽出）：問い合わせ詳細の取得に失敗しました。／メッセージを入力してください。／メッセージは${INQUIRY_MESSAGE_MAX_LENGTH.toLocaleString(／メッセージは送信されましたが、履歴の更新に失敗しました。画面を再読み込みしてください。／ステータスは更新されましたが、最新情報の取得に失敗しました。画面を再読み込みしてください。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-029 InquiryListPage

URLのstatus（複数可）、unanswered、facilityId、pageを解析してBackend検索。response.itemsとtotalで表示し、ページ切替・絞り込み解除・詳細遷移を提供。loadedKeyで取得済み条件を識別。

- パス：`frontend/src/features/inquiries/pages/InquiryListPage.tsx`
- Hooks：useEffect、useMemo、useNavigate、useSearchParams、useState
- API直接依存：getInquiries
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `response` | `useState<InquiryListResponse \| null>(null)` |
| `isLoading` | `useState(true)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：getStatusLabel、getStatusColor、formatDateTime、parseStatuses、getFilterLabel、InquiryCard
- エラー表示（抽出）：問い合わせ一覧の取得に失敗しました。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-030 ClientConditionEditPage

既存条件取得、10項目編集。任意値空欄undefined、予算Number、地域trim、boolean4項目送信。保存成功詳細へreplace。

- パス：`frontend/src/features/placement-cases/pages/ClientConditionEditPage.tsx`
- Hooks：useEffect、useNavigate、useParams、useState
- API直接依存：getClientCondition、upsertClientCondition
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `ageGroup` | `useState("")` |
| `gender` | `useState("")` |
| `careLevel` | `useState("")` |
| `budgetMax` | `useState("")` |
| `desiredArea` | `useState("")` |
| `publicAssistance` | `useState(false)` |
| `guarantorAvailable` | `useState(false)` |
| `dementia` | `useState(false)` |
| `endOfLifeCare` | `useState(false)` |
| `desiredMoveInDate` | `useState("")` |
| `isLoading` | `useState(true)` |
| `isSubmitting` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：handleSubmit
- エラー表示（抽出）：利用者条件の取得に失敗しました。／利用者条件の保存に失敗しました。入力内容を確認して再度お試しください。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-031 MedicalRequirementsEditPage

マスター/既存条件並列取得、codeで統合。未登録はdisabled/REQUIRED/空メモ。選択1件以上、メモtrim空欄undefined、入力maxLength1000。

- パス：`frontend/src/features/placement-cases/pages/MedicalRequirementsEditPage.tsx`
- Hooks：useEffect、useNavigate、useParams、useState
- API直接依存：getCaseMedicalRequirements、getMedicalConditions、replaceCaseMedicalRequirements
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `items` | `useState<MedicalRequirementFormItem[]>([])` |
| `isLoading` | `useState(true)` |
| `isSubmitting` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：updateItem、handleSubmit
- エラー表示（抽出）：医療条件の取得に失敗しました。／医療条件を1件以上選択してください。／医療条件の保存に失敗しました。入力内容を確認して再度お試しください。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-032 PlacementCaseCreatePage

入居希望日は必須、緊急度・メモ任意。日付のみYYYY-MM-DD・実在日を検証（年0000不可、過去日可）。MUI TextField required/error/helperText。未入力・不正日付ではPOSTしない。入力修正でエラー解除。日付を文字列として送信、任意項目の空欄undefined、メモtrim、成功詳細へreplace。

- パス：`frontend/src/features/placement-cases/pages/PlacementCaseCreatePage.tsx`
- Hooks：useNavigate、useState
- API直接依存：createPlacementCase
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `desiredMoveInDate` | `useState("")` |
| `urgency` | `useState("")` |
| `note` | `useState("")` |
| `isSubmitting` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
- 日付専用エラー状態を追加。`getDesiredMoveInDateError` で空欄・形式・UTC日付の往復一致を検証し、handleSubmitで異常時に中断。入力変更時は既存の日付エラーを再検証。
- エラー表示：日付欄のhelperText、既存のAPI失敗メッセージを維持。
- 同名テスト：`PlacementCaseCreatePage.test.tsx`（8件PASS）。

### CMP-033 PlacementCaseDetailPage

案件/利用者条件/医療条件/候補4 API並列取得。医療条件displayOrder順、候補は一致/不明/不一致順、同群スコア降順。マッチング後候補再取得、一致件数表示。既存activeInquiryIdなら詳細へ、なければ候補ID付き作成へ。

- パス：`frontend/src/features/placement-cases/pages/PlacementCaseDetailPage.tsx`
- Hooks：useEffect、useNavigate、useState
- API直接依存：getCandidateFacilities、getCaseMedicalRequirements、getClientCondition、getPlacementCase、runPlacementMatching
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `placementCase` | `useState<PlacementCase \| null>( null, )` |
| `clientCondition` | `useState<ClientCondition \| null>(null)` |
| `medicalRequirements` | `useState< CaseMedicalRequirement[] >([])` |
| `candidateFacilities` | `useState< CandidateFacility[] >([])` |
| `isLoading` | `useState(true)` |
| `isMatching` | `useState(false)` |
| `error` | `useState<string \| null>(null)` |
| `matchingError` | `useState<string \| null>(null)` |
| `matchingMessage` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：getPlacementCaseStatusLabel、getPlacementCaseStatusColor、getCandidateFacilityStatusLabel、getCandidateFacilityStatusColor、formatDate、formatCurrency、getUrgencyLabel、getAgeGroupLabel、getGenderLabel、getCareLevelLabel、getMedicalRequirementLevelLabel、getMedicalRequirementLevelColor、handleRunMatching、sortCandidateFacilities、getMatchPriority
- エラー表示（抽出）：施設探し案件詳細の取得に失敗しました。時間をおいて再度お試しください。／施設の検索に失敗しました。時間をおいて再度お試しください。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-034 PlacementCaseListPage

案件初回取得、件数・0件案内・カード表示。新規作成または詳細へ。

- パス：`frontend/src/features/placement-cases/pages/PlacementCaseListPage.tsx`
- Hooks：useEffect、useNavigate、useState
- API直接依存：getPlacementCases
- Props：明示的なProps型宣言なし（内部のインラインPropsは後述）。

| State / Ref | 初期化式（原文を整形） |
|---|---|
| `placementCases` | `useState<PlacementCase[]>([])` |
| `isLoading` | `useState(true)` |
| `error` | `useState<string \| null>(null)` |
- 関数・イベント（抽出）：getPlacementCaseStatusLabel、getPlacementCaseStatusColor、getUrgencyLabel、getUrgencyColor、formatDate
- エラー表示（抽出）：施設探し案件一覧の取得に失敗しました。時間をおいて再度お試しください。
- 同名テスト：一覧上なし。関連テストは第7章参照。

### CMP-035 main

ブラウザ起動エントリ。起動処理の本文は今回未取得。

- パス：`frontend/src/main.tsx`
- Props・State・イベント・直接依存：今回本文未取得。

### CMP-036 index

createBrowserRouterによるルート定義。詳細はSPEC-004/005参照。

- パス：`frontend/src/router/index.tsx`
- Props・State・イベント・直接依存：今回本文未取得。

## 5. 横断仕様

### 5.1 施設編集
4フォームはopen時マウント、既存Propsから初期化。更新成功→onUpdated→onClose。親の再取得はawaitされない。医療対応のみ開くたびマスターと登録内容を取得。4フォームの保存中はボタン無効だがDialog onCloseは渡されたまま。医療対応は保存中onClose無効。

### 5.2 問い合わせ状態遷移（Frontend）
| 現在 | CARE_MANAGER | FACILITY | ADMIN |
|---|---|---|---|
| OPEN | CANCELLED | IN_PROGRESS | 全状態（同一除外） |
| IN_PROGRESS | CANCELLED | ANSWERED | 同上 |
| ANSWERED | CLOSED / CANCELLED | なし | 同上 |
| CLOSED | なし | なし | 同上 |
| CANCELLED | なし | なし | 同上 |
Backendの許可範囲・所有権を別途照合する。返信送信とステータス更新を相互に無効化。送信失敗は入力維持、送信成功後再取得失敗は入力クリアし送信済みを表示。ステータス更新成功後はローカル状態を更新し、再取得失敗は再読込を案内。

### 5.3 未読通知
先行ユーティリティ/API調査とNotifier本文より、通常30秒（通信完了後）、タイムアウト10秒、失敗時60/120/240/300秒、429はRetry-After考慮（300秒超可）。オンラインかつvisibleのみ、環境離脱で中断、復帰時は再試行期限を遵守。401/403は停止し件数/通知をクリア、fatalは停止。初回取得を基準に新着判定。Snackbar右下6秒。アンマウントでタイマー、通信、リスナー解除。未読件数は問い合わせ数ではなくメッセージ数。リアルタイム配信ではない。

### 5.4 入居調整
案件詳細は4 APIをPromise.all。医療条件はdisplayOrder昇順。候補はisCurrentMatch=true/null/false順、同群matchScore降順（nullは0）。POST matching後にGET candidates。一致件数のみ成功メッセージに使用。候補から除外はDECLINEDの表示ラベルであり、専用操作ボタンとは扱わない。既存activeInquiryIdがあれば詳細へ、それ以外は案件・候補ID付き問い合わせ作成へ（施設情報がある場合）。マッチングスコアの計算はBackend責務。

## 6. API・型定義ファイル台帳
APIファイル 34件（共通クライアント含む）。型定義 12件。API契約・型フィールドの詳細はSPEC-007/008で扱う。

### API

- `frontend/src/api/api-client.ts`
- `frontend/src/features/admin/api/get-admin-dashboard.ts`
- `frontend/src/features/admin/api/get-admin-facilities.ts`
- `frontend/src/features/admin/api/get-admin-facility.ts`
- `frontend/src/features/admin/api/update-admin-facility-status.ts`
- `frontend/src/features/auth/api/get-me.ts`
- `frontend/src/features/auth/api/login.ts`
- `frontend/src/features/care-managers/api/get-care-manager-dashboard.ts`
- `frontend/src/features/facilities/api/get-facility.ts`
- `frontend/src/features/facilities/api/get-facility-dashboard.ts`
- `frontend/src/features/facilities/api/get-facility-medical-capabilities.ts`
- `frontend/src/features/facilities/api/replace-facility-medical-capabilities.ts`
- `frontend/src/features/facilities/api/search-facilities.ts`
- `frontend/src/features/facilities/api/update-facility.ts`
- `frontend/src/features/facilities/api/update-facility-availability.ts`
- `frontend/src/features/facilities/api/update-facility-pricing.ts`
- `frontend/src/features/facilities/api/update-facility-requirement.ts`
- `frontend/src/features/inquiries/api/add-inquiry-message.ts`
- `frontend/src/features/inquiries/api/create-inquiry.ts`
- `frontend/src/features/inquiries/api/get-inquiries.ts`
- `frontend/src/features/inquiries/api/get-inquiry.ts`
- `frontend/src/features/inquiries/api/get-inquiry-unread-summary.ts`
- `frontend/src/features/inquiries/api/mark-inquiry-read.ts`
- `frontend/src/features/inquiries/api/update-inquiry-status.ts`
- `frontend/src/features/placement-cases/api/create-placement-case.ts`
- `frontend/src/features/placement-cases/api/get-candidate-facilities.ts`
- `frontend/src/features/placement-cases/api/get-case-medical-requirements.ts`
- `frontend/src/features/placement-cases/api/get-client-condition.ts`
- `frontend/src/features/placement-cases/api/get-medical-conditions.ts`
- `frontend/src/features/placement-cases/api/get-placement-case.ts`
- `frontend/src/features/placement-cases/api/get-placement-cases.ts`
- `frontend/src/features/placement-cases/api/replace-case-medical-requirements.ts`
- `frontend/src/features/placement-cases/api/run-placement-matching.ts`
- `frontend/src/features/placement-cases/api/upsert-client-condition.ts`

### 型定義

- `frontend/src/features/admin/types/admin-dashboard.ts`
- `frontend/src/features/admin/types/admin-facility.ts`
- `frontend/src/features/auth/types/auth.ts`
- `frontend/src/features/care-managers/types/care-manager-dashboard.ts`
- `frontend/src/features/facilities/types/facility.ts`
- `frontend/src/features/facilities/types/facility-medical-capability.ts`
- `frontend/src/features/facilities/types/facility-search.ts`
- `frontend/src/features/inquiries/types/inquiry.ts`
- `frontend/src/features/placement-cases/types/candidate-facility.ts`
- `frontend/src/features/placement-cases/types/case-medical-requirement.ts`
- `frontend/src/features/placement-cases/types/client-condition.ts`
- `frontend/src/features/placement-cases/types/placement-case.ts`

### STEP 42-A追加：CMP-037 RequireCareManager

`frontend/src/features/auth/components/RequireCareManager.tsx`。Propsはchildren: ReactNode。useStateでuser（AuthMeResponse | null）、isLoading、hasErrorを保持。useEffectでgetMe()を実行し、cancelledフラグで破棄後のstate更新を抑止する（通信自体の中断ではない）。確認中・取得失敗時はメッセージのみ表示。非CARE_MANAGERはNavigate to="/" replace、CARE_MANAGERのみchildrenを返す。Routerの案件5画面に適用。RequireAuthとBackend認可は維持する。ナビ・ガードで個別にgetMe()を呼ぶため通信が追加される。共通認証Context化は未実施。

## 7. テスト対応
STEP 41最終Frontend 407件/13ファイルPASS。STEP 42-Aは429件/15ファイルPASS（純増22）。施設ホーム・一覧専用のFrontend自動テストは未追加。STEP 43は437件/16ファイルPASS（純増8、PlacementCaseCreatePage.test.tsx）。

- `frontend/src/features/admin/components/RequireAdmin.test.tsx`
- `frontend/src/features/auth/components/RequireAuth.test.tsx`
- `frontend/src/features/inquiries/api/get-inquiry-unread-summary.test.ts`
- `frontend/src/features/inquiries/components/InquiryMessageForm.test.tsx`
- `frontend/src/features/inquiries/components/InquiryStatusForm.test.tsx`
- `frontend/src/features/inquiries/components/InquiryUnreadNotifier.test.tsx`
- `frontend/src/features/inquiries/utils/inquiry-message.test.ts`
- `frontend/src/features/inquiries/utils/inquiry-message-send-error.test.ts`
- `frontend/src/features/inquiries/utils/inquiry-status-update-error.test.ts`
- `frontend/src/features/inquiries/utils/inquiry-unread-detection.test.ts`
- `frontend/src/features/inquiries/utils/inquiry-unread-error.test.ts`
- `frontend/src/features/inquiries/utils/inquiry-unread-polling.test.ts`
- `frontend/src/router/index.test.tsx`（43件、案件5ルートのガード確認を追加）
- `frontend/src/components/layout/AppNavigation.test.tsx`（6件）
- `frontend/src/features/auth/components/RequireCareManager.test.tsx`（11件）
- `frontend/src/features/placement-cases/pages/PlacementCaseCreatePage.test.tsx`（8件）

## 8. 既知の確認事項・改善候補
| ID | 内容 |
|---|---|
| AUTH-06 | ログインの認証失敗と通信障害の表示区別 |
| API-04 | cancelledフラグは通信中断ではない。必要に応じてAbortControllerを検討 |
| DATE-01 | 日時表示のタイムゾーン統一 |
| FAC-01 | 施設編集保存中のダイアログ閉鎖制御統一 |
| FAC-03 | 数値の有限性・整数・範囲のBackend照合 |
| FAC-04 | 検索リクエスト競合制御 |
| FAC-06 | 医療対応全解除の仕様確認 |
| FAC-07 | 管理者表示LIMITEDと施設側FEWの差異 |
| INQ-01 | 初回問い合わせ本文上限のBackend照合 |
| INQ-02 | ADMIN閲覧時の送信者表示 |
| INQ-04 | 通信結果不明時の重複送信対策 |
| PLC-01 | 医療条件全解除不可の業務要件確認 |
| PLC-02 | 利用者予算の数値検証と任意値解除のAPI仕様照合 |
| PLC-03 | 案件詳細マッチング成功・候補再取得失敗の区別 |
| QA-01 | 施設・管理者・入居調整の画面自動テスト追加検討 |

上記は静的調査の候補であり、重大障害の確定や修正要求ではない。製品コード変更は行わない。

## 9. 関連文書・レビュー
SPEC-004 画面仕様書、SPEC-005 画面遷移、SPEC-007 API仕様書（予定）、SPEC-009 認証認可（予定）、USER-001/002/003、QA-001/002/003（予定）、MGMT-001（予定）。レビュー時に基準コミット、本文未取得3ファイル、Backend契約との整合性を確認する。

## 10. 変更履歴
| バージョン | 日付 | 内容 |
|---|---|---|
| 0.1.0 | 2026-12-03 | 初版Draft。36ファイル台帳、33ファイル本文に基づく詳細、横断仕様、関連API・型・テスト一覧。 |
| 0.2.0 | 2026-12-04 | STEP 41：施設ダッシュボード・未返信検索対応 |
| 0.3.0 | 2026-12-07 | STEP 42-A：AppNavigationとRequireCareManager設計・テスト |
| 0.4.0 | 2026-12-10 | STEP 43：CMP-032入力制御・画面自動試験8件 |

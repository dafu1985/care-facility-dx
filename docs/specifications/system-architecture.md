# Care Facility DX システム構成仕様書

## 1. 文書基本情報

| 項目           | 内容               |
| -------------- | ------------------ |
| システム名称   | Care Facility DX   |
| 文書名称       | システム構成仕様書 |
| 文書ID         | SPEC-002           |
| バージョン     | 0.1.0              |
| 作成日         | 2026-12-03         |
| 最終更新日     | 2026-12-03         |
| 文書ステータス | Draft              |
| 対象ブランチ   | main               |
| 対象コミット   | 0754a65            |

## 2. 目的

本書はCare Facility DXのシステム構成、
アプリケーション構成、通信方式、
開発環境および各構成要素の責務を定義する。

機能単位の詳細仕様については機能仕様書、
API仕様書およびデータベース設計書を参照する。

## 3. アーキテクチャ概要

本システムはFrontend、Backend、Databaseから構成される
Webクライアント・サーバー型アプリケーションである。

FrontendとBackendを分離し、REST APIを介して
業務データの取得および更新を行う。

Backendでは認証、認可、入力検証、業務ルール、
データベース操作を行う。

Databaseは業務データの永続化を担う。

## 4. システム論理構成図

```mermaid
flowchart TB
    subgraph USERS["利用者"]
        CM["ケアマネジャー"]
        FS["施設職員"]
        AD["システム管理者"]
    end

    subgraph FE["Frontend / Web Browser"]
        ROUTER["React Router"]
        UI["React / Material UI"]
        AUTH["認証状態管理"]
        NOTIFY["未読通知・ポーリング"]
        API["Axios API Client"]

        ROUTER --> UI
        AUTH --> ROUTER
        UI --> API
        NOTIFY --> API
        AUTH --> API
    end

    subgraph BE["Backend / NestJS"]
        CONTROLLER["Controller"]
        SECURITY["認証・認可・入力検証"]
        SERVICE["Service / 業務ロジック"]
        ORM["TypeORM / Repository"]

        CONTROLLER --> SECURITY
        SECURITY --> SERVICE
        SERVICE --> ORM
    end

    DB[("PostgreSQL")]

    CM --> ROUTER
    FS --> ROUTER
    AD --> ROUTER

    API <-->|"HTTP / REST API / JSON / JWT"| CONTROLLER
    ORM <--> DB
```

本図は各機能の論理的な関係を示す。
NestJS内部のGuard、Pipe、Controller等の厳密な
実行順序を定義するものではない。

## 5. 構成要素一覧

| ID       | 構成要素        | 使用技術            | 主な責務               |
| -------- | --------------- | ------------------- | ---------------------- |
| ARCH-001 | Frontend        | React / TypeScript  | UI表示・操作受付       |
| ARCH-002 | UIライブラリ    | Material UI         | UIコンポーネント       |
| ARCH-003 | ルーティング    | React Router        | 画面遷移・アクセス制御 |
| ARCH-004 | API Client      | Axios               | Backendとの通信        |
| ARCH-005 | Backend         | NestJS / TypeScript | API・業務処理          |
| ARCH-006 | 認証            | JWT                 | 利用者認証             |
| ARCH-007 | ORM             | TypeORM             | DBアクセス             |
| ARCH-008 | Database        | PostgreSQL          | データ永続化           |
| ARCH-009 | APIドキュメント | Swagger             | API仕様の確認          |
| ARCH-010 | コンテナ環境    | Docker Compose      | ローカル環境構築       |
| ARCH-011 | 構成管理        | Git / GitHub        | ソースコード管理       |
| ARCH-012 | Frontendテスト  | Vitest / RTL        | UI・ロジック検証       |
| ARCH-013 | Backendテスト   | Jest                | API・業務処理検証      |

## 6. Frontend構成

### 6.1 主な責務

- 画面表示
- 画面遷移
- 入力フォーム管理
- 入力値検証
- APIリクエスト送信
- レスポンスの画面反映
- 認証状態に応じた画面制御
- 未読通知およびポーリング制御
- エラー表示

### 6.2 APIクライアント

共通APIクライアントとしてAxiosを使用する。

| 項目                           | 内容                                     |
| ------------------------------ | ---------------------------------------- |
| 実装ファイル                   | frontend/src/api/api-client.ts           |
| API Base URL環境変数           | VITE_API_BASE_URL                        |
| デフォルトBase URL             | http://localhost:3000/api/v1             |
| Content-Type                   | application/json                         |
| 認証方式                       | Authorization: Bearer JWT                |
| JWT取得方式                    | リクエスト送信時に保存済みトークンを取得 |
| 共通タイムアウト               | 現行確認範囲では設定なし                 |
| 共通レスポンスインターセプター | 現行確認範囲では設定なし                 |

API固有の通信タイムアウトについては、
個別のAPI関数で設定する場合がある。

### 6.3 認証状態管理

JWTをブラウザのlocalStorageに保存する。

認証が必要なルートはRequireAuthを介して表示する。

現行のRequireAuthは保存済みトークンの存在を確認する。

トークンの存在確認のみでは有効性を保証できないため、
Backend側の認証・認可処理を必要とする。

### 6.4 未読通知

InquiryUnreadNotifierによって、
認証後の画面における未読情報の監視を行う。

通常ポーリング、通信中断、指数バックオフ、
Retry-Afterによる待機制御を実装する。

未読通知の詳細仕様は機能仕様書および
エラー処理仕様書に定義する。

## 7. Backend構成

### 7.1 主な責務

- REST APIの公開
- 利用者認証
- アクセス権限確認
- リクエストデータ検証
- 業務ルールの適用
- データベースアクセス
- エラーレスポンス生成

### 7.2 レイヤー構成

| レイヤー   | 主な責務                           |
| ---------- | ---------------------------------- |
| Module     | 機能単位の構成・依存関係管理       |
| Controller | HTTPリクエスト受付・レスポンス返却 |
| Guard      | 認証・認可処理                     |
| DTO        | リクエストデータの定義             |
| Service    | 業務ロジック                       |
| Entity     | DBテーブルに対応するデータ構造     |
| Repository | データベースアクセス               |
| Migration  | DBスキーマ変更管理                 |

### 7.3 確認済み業務モジュール

| モジュール      | 主な責務               |
| --------------- | ---------------------- |
| inquiries       | 問い合わせ関連業務     |
| facilities      | 施設情報関連業務       |
| care-managers   | ケアマネジャー関連業務 |
| placement-cases | 入居調整案件関連業務   |

上記は既存ソースコードおよびテストファイルから
確認できた主要モジュールである。

認証、管理者機能、その他のモジュールを含む
完全な構成一覧はソースコードと照合して確定する。

## 8. Database構成

データベースにはPostgreSQLを使用する。

BackendからTypeORMを経由してアクセスする。

### 8.1 主な責務

- 業務データの永続化
- データ整合性の維持
- 主キー・外部キーによる関連付け
- 制約による不正データ登録防止
- トランザクションによる更新処理の管理

### 8.2 スキーマ管理

TypeORM Migrationを使用して
データベース構造の変更を管理する。

詳細なテーブル構成およびER図は
データベース設計書（SPEC-008）に定義する。

PostgreSQLのバージョンは初期READMEでは17とされている。
現行Docker Compose設定との照合後に確定する。

## 9. ローカル開発環境

### 9.1 構成図

```mermaid
flowchart TB
    DEV["開発者"]

    subgraph PC["Windows開発端末"]
        BROWSER["Web Browser"]
        VITE["Vite開発サーバー :5173"]
        NEST["NestJS APIサーバー :3000"]

        subgraph DOCKER["Docker開発環境"]
            DB[("PostgreSQL")]
        end

        BROWSER -->|"画面取得"| VITE
        BROWSER <-->|"REST API"| NEST
        NEST <--> DB
    end

    DEV --> BROWSER
```

本図は確認済みのローカルHTTP通信と
既存READMEの開発環境情報に基づく論理構成である。

Dockerコンテナの実際のサービス名、
DB公開ポートおよびボリューム構成は別途確認する。

### 9.2 接続先

| 構成要素          | 接続先                         |
| ----------------- | ------------------------------ |
| Frontend          | http://localhost:5173          |
| Backend           | http://localhost:3000          |
| REST API Base URL | http://localhost:3000/api/v1   |
| Database          | Docker Compose設定確認後に確定 |
| Swagger           | main.tsの設定確認後に確定      |

### 9.3 開発サーバー起動

Frontend：

```powershell
cd frontend
npm run dev
```

Backend：

```powershell
cd backend
npm run start:dev
```

上記はリポジトリルートを起点とする。

依存パッケージの導入、DB起動、環境変数設定等の
前提条件は開発環境構築手順書に定義する。

## 10. API通信構成

### 10.1 基本通信方式

| 項目          | 内容                  |
| ------------- | --------------------- |
| 通信方式      | HTTPベースのREST API  |
| データ形式    | JSON                  |
| APIバージョン | v1                    |
| 認証情報      | Authorizationヘッダー |
| トークン方式  | Bearer JWT            |
| HTTP Client   | Axios                 |

### 10.2 認証済みAPI通信

```mermaid
sequenceDiagram
    participant UI as Frontend
    participant CLIENT as Axios
    participant TOKEN as Token Storage
    participant API as Backend
    participant DB as PostgreSQL

    UI->>CLIENT: API呼び出し
    CLIENT->>TOKEN: JWT取得
    TOKEN-->>CLIENT: 保存済みJWT
    CLIENT->>API: HTTP Request + Bearer JWT
    API->>API: 認証・認可・入力検証
    API->>DB: データ取得・更新
    DB-->>API: 処理結果
    API-->>CLIENT: HTTP Response
    CLIENT-->>UI: レスポンスまたはエラー
```

本図はデータベースアクセスを伴う
認証済みAPIの代表的な通信フローである。

## 11. CORS構成

BackendではFrontendからのクロスオリジン通信を
許可するためにCORS設定を行う。

### 11.1 確認済み設定

| 項目               | 設定値                                       |
| ------------------ | -------------------------------------------- |
| ローカル許可Origin | http://localhost:5173、http://localhost:3000 |
| HTTP Methods       | GET, POST, PATCH, PUT, DELETE, OPTIONS       |
| Allowed Headers    | Content-Type, Authorization                  |
| Exposed Headers    | Retry-After                                  |
| 設定ファイル       | backend/src/main.ts                          |

上記以外の許可Originについては、
環境変数およびOrigin判定処理の詳細を参照する。

### 11.2 Retry-After公開設定

HTTP 429レスポンスにRetry-Afterヘッダーが含まれる場合、
FrontendのJavaScriptから参照できるように
以下のCORS設定を行う。

```typescript
exposedHeaders: ['Retry-After'],
```

2026-12-03にローカル実通信で
Access-Control-Expose-Headersの反映を確認した。

Backendのレート制限および実際のRetry-After発行処理は
現時点では実装確認できていない。

## 12. 認証・認可構成

### 12.1 Frontend

- JWTの保存・取得・削除
- 認証必須画面へのアクセス制御
- 管理者専用画面のアクセス制御
- ログアウト時の認証状態破棄

### 12.2 Backend

- JWTの検証
- 利用者ロールの確認
- 操作対象データへのアクセス権限確認
- 許可されない操作の拒否

機能単位の認可条件については、
認証・認可仕様書（SPEC-009）で定義する。

### 12.3 既知の制約

- 共通的なHTTP 401時のセッション終了処理は未整備
- 複数ブラウザタブ間の認証状態同期は未整備
- JWT保存方式に関するセキュリティ評価は今後の課題

## 13. 本番環境構成

本番環境の物理構成については現時点で確定しない。

以下の項目をデプロイ設定および
実際の稼働環境と照合して記載する。

| 確認項目                 | 状態   |
| ------------------------ | ------ |
| Frontendホスティング先   | 要確認 |
| Backendホスティング先    | 要確認 |
| PostgreSQLホスティング先 | 要確認 |
| 本番ドメイン             | 要確認 |
| TLS・HTTPS構成           | 要確認 |
| 環境変数管理             | 要確認 |
| ログ管理・監視           | 要確認 |
| バックアップ             | 要確認 |

本番環境の未確認事項については、
推測による構成情報を正式仕様として記載しない。

## 14. 品質管理構成

| 対象     | 使用ツール            | 検証内容                 |
| -------- | --------------------- | ------------------------ |
| Frontend | Vitest                | ロジック・画面テスト     |
| Frontend | React Testing Library | コンポーネント動作       |
| Frontend | ESLint                | 静的解析                 |
| Frontend | TypeScript / Vite     | 型検証・ビルド           |
| Backend  | Jest                  | 単体・結合テスト         |
| Backend  | Oxlint                | 静的解析                 |
| Backend  | Nest CLI              | ビルド                   |
| Database | PostgreSQL結合テスト  | 実DBでの処理検証         |
| HTTP通信 | curl                  | レスポンス・ヘッダー検証 |
| Browser  | Developer Tools       | 実画面・通信検証         |

## 15. 構成管理

ソースコードおよび正式ドキュメントをGitで管理する。

Markdownをドキュメントの正式原本とする。

仕様書には対象Gitコミットを記載し、
ソースコードとの対応関係を管理する。

認証情報、接続パスワード、JWT秘密鍵、
実際の利用者情報等はGitおよびドキュメントに含めない。

## 16. 関連ドキュメント

| 文書ID   | 文書名称             |
| -------- | -------------------- |
| SPEC-001 | システム概要書       |
| SPEC-003 | 機能仕様書           |
| SPEC-006 | コンポーネント設計書 |
| SPEC-007 | API仕様書            |
| SPEC-008 | データベース設計書   |
| SPEC-009 | 認証・認可仕様書     |
| SPEC-010 | 非機能要件仕様書     |
| OPS-001  | 開発環境構築手順書   |
| OPS-002  | デプロイ手順書       |

## 17. 変更履歴

| バージョン | 更新日     | 変更内容                   |
| ---------- | ---------- | -------------------------- |
| 0.1.0      | 2026-12-03 | システム構成仕様書初版作成 |

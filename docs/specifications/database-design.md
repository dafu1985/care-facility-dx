# SPEC-008 データベース設計書・ER図

| 項目 | 内容 |
|---|---|
| 文書ID | SPEC-008 |
| バージョン | 0.3.0 |
| 作成日 | 2026-12-04 |
| 更新日 | 2026-12-10 |
| 状態 | Draft |
| 基準コミット | `0754a650481d1fc8f47edb45a648e72eb3a0b82e` |

## 1. 適用範囲
Migration 23本の up SQL を順に静的に統合した物理スキーマ設計。前回のAPIソースのEntity・AppModule・Serviceを補助根拠とする。初版では実DB未確認。STEP 42-Bで対象カタログ・全Migration履歴・CLI設定を確認し、既存2件を本番適用した。全カタログ・Mapper本文は未照合。TypeORM管理テーブルは業務19テーブルの集計対象外。

## 2. DB構成
PostgreSQL / TypeORM。AppModuleでは DATABASE_URL がある場合にSSL（rejectUnauthorized: false）を使用し、それ以外は DB_HOST、DB_PORT、DB_USERNAME、DB_PASSWORD、DB_DATABASE を使用。autoLoadEntities: true、synchronize: false。実際の接続先・秘密値は記載しない。UUID既定値の uuid_generate_v4() は対応するDB関数が必要。拡張の導入状況は未確認。

## 3. テーブル管理台帳
| ID | 物理テーブル | カラム数 | Entityファイル |
|---|---|---:|---|
| DB-001 | `app_user` | 7 | `user.entity.ts` |
| DB-002 | `care_manager` | 5 | `care-manager.entity.ts` |
| DB-003 | `facility_type` | 5 | `facility-type.entity.ts` |
| DB-004 | `facility` | 11 | `facility.entity.ts` |
| DB-005 | `facility_availability` | 12 | `facility-availability.entity.ts` |
| DB-006 | `facility_pricing` | 8 | `facility-pricing.entity.ts` |
| DB-007 | `facility_requirement` | 11 | `facility-requirement.entity.ts` |
| DB-008 | `inquiry` | 10 | `inquiry.entity.ts` |
| DB-009 | `inquiry_message` | 6 | `inquiry-message.entity.ts` |
| DB-010 | `facility_staff` | 7 | `facility-staff.entity.ts` |
| DB-011 | `organization` | 6 | `organization.entity.ts` |
| DB-012 | `care_manager_office` | 7 | `care-manager-office.entity.ts` |
| DB-013 | `placement_case` | 9 | `placement-case.entity.ts` |
| DB-014 | `client_condition` | 14 | `client-condition.entity.ts` |
| DB-015 | `medical_condition_master` | 7 | `medical-condition-master.entity.ts` |
| DB-016 | `case_medical_requirement` | 7 | `case-medical-requirement.entity.ts` |
| DB-017 | `facility_medical_capability` | 7 | `facility-medical-capability.entity.ts` |
| DB-018 | `candidate_facility` | 9 | `candidate-facility.entity.ts` |
| DB-019 | `inquiry_read_status` | 6 | `inquiry-read-status.entity.ts` |

## 4. 全体ER図
FKの方向は親→子。親側の任意性は子FKのNULL可否、子側の最大1件はFK単独のUNIQUE/PKで判定。
```mermaid
erDiagram
    app_user ||--o| care_manager : "user_id"
    facility_type ||..o{ facility : "facility_type_id"
    facility ||..o| facility_availability : "facility_id"
    app_user o|..o{ facility_availability : "updated_by"
    facility ||..o| facility_pricing : "facility_id"
    facility ||..o| facility_requirement : "facility_id"
    facility ||..o{ inquiry : "facility_id"
    app_user ||..o{ inquiry : "created_by_user_id"
    placement_case o|..o{ inquiry : "placement_case_id"
    candidate_facility o|..o{ inquiry : "candidate_facility_id"
    inquiry ||..o{ inquiry_message : "inquiry_id"
    app_user o|..o{ inquiry_message : "sender_user_id"
    app_user ||..o{ facility_staff : "user_id"
    facility ||..o{ facility_staff : "facility_id"
    organization o|..o{ care_manager_office : "organization_id"
    care_manager ||..o{ placement_case : "care_manager_id"
    placement_case ||..o| client_condition : "placement_case_id"
    placement_case ||..o{ case_medical_requirement : "placement_case_id"
    medical_condition_master ||..o{ case_medical_requirement : "medical_condition_id"
    facility ||..o{ facility_medical_capability : "facility_id"
    medical_condition_master ||..o{ facility_medical_capability : "medical_condition_id"
    placement_case ||..o{ candidate_facility : "placement_case_id"
    facility ||..o{ candidate_facility : "facility_id"
    inquiry ||..o{ inquiry_read_status : "inquiry_id"
    app_user ||..o{ inquiry_read_status : "user_id"
```

## 5. 個別テーブル定義
NULL可否・既定値はMigration SQLを基準とする。既定値なしは「—」。PK、FK、UNIQUE等は各テーブルの制約欄に原文を記載する。

### DB-001 app_user
Entity: `backend\src\modules\users\entities\user.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `user_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `role` | `character varying(30)` | 不可 | `—` |
| `email` | `character varying(255)` | 不可 | `—` |
| `password_hash` | `character varying(255)` | 可 | `—` |
| `status` | `character varying(30)` | 不可 | `'ACTIVE'` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "UQ_3fa909d0e37c531ebc237703391" UNIQUE ("email")
CONSTRAINT "PK_c261da74fc0ff6d9437b9a26a8f" PRIMARY KEY ("user_id")
```

### DB-002 care_manager
Entity: `backend\src\modules\care-managers\entities\care-manager.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `user_id` | `uuid` | 不可 | `—` |
| `organization_name` | `character varying(255)` | 不可 | `—` |
| `license_number` | `character varying(100)` | 可 | `—` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "PK_a7c3ca8d7df37e8341048f8b123" PRIMARY KEY ("user_id")
CONSTRAINT "FK_a7c3ca8d7df37e8341048f8b123" FOREIGN KEY ("user_id") REFERENCES "app_user"("user_id") ON DELETE RESTRICT ON UPDATE NO ACTION
```

### DB-003 facility_type
Entity: `backend\src\modules\facilities\entities\facility-type.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `facility_type_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `name` | `character varying(100)` | 不可 | `—` |
| `description` | `text` | 可 | `—` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "UQ_903841da08f30fad8c084a3fe5c" UNIQUE ("name")
CONSTRAINT "PK_935bf9f110b22cbabf71d38f7ec" PRIMARY KEY ("facility_type_id")
```

### DB-004 facility
Entity: `backend\src\modules\facilities\entities\facility.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `facility_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `facility_type_id` | `uuid` | 不可 | `—` |
| `name` | `character varying(255)` | 不可 | `—` |
| `postal_code` | `character varying(20)` | 可 | `—` |
| `address` | `character varying(500)` | 可 | `—` |
| `area` | `character varying(100)` | 不可 | `—` |
| `phone` | `character varying(30)` | 可 | `—` |
| `description` | `text` | 可 | `—` |
| `status` | `character varying(30)` | 不可 | `'ACTIVE'` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "PK_3c7d400e55116f7417ac50dbe04" PRIMARY KEY ("facility_id")
CONSTRAINT "FK_4b018ded9a9c271b1b21ca35dda" FOREIGN KEY ("facility_type_id") REFERENCES "facility_type"("facility_type_id") ON DELETE RESTRICT ON UPDATE NO ACTION
```

### DB-005 facility_availability
Entity: `backend\src\modules\facilities\entities\facility-availability.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `availability_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `facility_id` | `uuid` | 不可 | `—` |
| `status` | `character varying(30)` | 不可 | `'UNKNOWN'` |
| `available_count` | `integer` | 可 | `—` |
| `available_from` | `date` | 可 | `—` |
| `note` | `text` | 可 | `—` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `male_vacancy` | `integer` | 可 | `—` |
| `female_vacancy` | `integer` | 可 | `—` |
| `private_room_vacancy` | `integer` | 可 | `—` |
| `updated_by` | `uuid` | 可 | `—` |

**制約**
```sql
CONSTRAINT "REL_7c03f1309752569594202eacf3" UNIQUE ("facility_id")
CONSTRAINT "PK_941b5750e0fd75aba2e42bba3d6" PRIMARY KEY ("availability_id")
CONSTRAINT "FK_7c03f1309752569594202eacf33" FOREIGN KEY ("facility_id") REFERENCES "facility"("facility_id") ON DELETE RESTRICT ON UPDATE NO ACTION
CONSTRAINT "FK_329c0827d39f560bf0396a4c2aa" FOREIGN KEY ("updated_by") REFERENCES "app_user"("user_id") ON DELETE SET NULL ON UPDATE NO ACTION
```

### DB-006 facility_pricing
Entity: `backend\src\modules\facilities\entities\facility-pricing.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `pricing_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `facility_id` | `uuid` | 不可 | `—` |
| `monthly_cost_min` | `integer` | 不可 | `—` |
| `monthly_cost_max` | `integer` | 不可 | `—` |
| `entrance_fee` | `integer` | 不可 | `—` |
| `note` | `text` | 可 | `—` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "REL_df357b76c6beebd895a06ed84c" UNIQUE ("facility_id")
CONSTRAINT "PK_f26962ad946581a5ee4c1bde4eb" PRIMARY KEY ("pricing_id")
CONSTRAINT "FK_df357b76c6beebd895a06ed84c0" FOREIGN KEY ("facility_id") REFERENCES "facility"("facility_id") ON DELETE RESTRICT ON UPDATE NO ACTION
```

### DB-007 facility_requirement
Entity: `backend\src\modules\facilities\entities\facility-requirement.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `requirement_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `facility_id` | `uuid` | 不可 | `—` |
| `min_care_level` | `integer` | 可 | `—` |
| `max_care_level` | `integer` | 可 | `—` |
| `dementia_accepted` | `boolean` | 不可 | `false` |
| `medical_care_accepted` | `boolean` | 不可 | `false` |
| `wheelchair_accepted` | `boolean` | 不可 | `true` |
| `end_of_life_care` | `boolean` | 不可 | `false` |
| `note` | `text` | 可 | `—` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "REL_e0cfc5637e2f824df19575022b" UNIQUE ("facility_id")
CONSTRAINT "PK_69d78db49d5668938fa7931e866" PRIMARY KEY ("requirement_id")
CONSTRAINT "FK_e0cfc5637e2f824df19575022ba" FOREIGN KEY ("facility_id") REFERENCES "facility"("facility_id") ON DELETE RESTRICT ON UPDATE NO ACTION
```

### DB-008 inquiry
Entity: `backend\src\modules\inquiries\entities\inquiry.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `inquiry_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `facility_id` | `uuid` | 不可 | `—` |
| `created_by_user_id` | `uuid` | 不可 | `—` |
| `subject` | `character varying(255)` | 不可 | `—` |
| `status` | `character varying(30)` | 不可 | `'OPEN'` |
| `last_message_at` | `TIMESTAMP WITH TIME ZONE` | 可 | `—` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `placement_case_id` | `uuid` | 可 | `—` |
| `candidate_facility_id` | `uuid` | 可 | `—` |

**制約**
```sql
CONSTRAINT "PK_1aa6f4901dfbf47ebd61ffa8644" PRIMARY KEY ("inquiry_id")
CONSTRAINT "FK_89183c9b198524cfd358f9e5f4f" FOREIGN KEY ("facility_id") REFERENCES "facility"("facility_id") ON DELETE RESTRICT ON UPDATE NO ACTION
CONSTRAINT "FK_1d61f330583b1a480c6b9578005" FOREIGN KEY ("created_by_user_id") REFERENCES "app_user"("user_id") ON DELETE RESTRICT ON UPDATE NO ACTION
CONSTRAINT "FK_9864e7876d95952aa933c758cb2" FOREIGN KEY ("placement_case_id") REFERENCES "placement_case"("placement_case_id") ON DELETE SET NULL ON UPDATE NO ACTION
CONSTRAINT "FK_6aebdb5977c894dea0146a0764e" FOREIGN KEY ("candidate_facility_id") REFERENCES "candidate_facility"("candidate_facility_id") ON DELETE SET NULL ON UPDATE NO ACTION
```

**明示インデックス**
```sql
CREATE INDEX "idx_inquiry_candidate_facility_id" ON "inquiry" ("candidate_facility_id");
CREATE INDEX "idx_inquiry_placement_case_id" ON "inquiry" ("placement_case_id");
CREATE UNIQUE INDEX "UQ_inquiry_active_candidate_facility" ON "inquiry" ("candidate_facility_id") WHERE "candidate_facility_id" IS NOT NULL AND "status" IN ('OPEN', 'IN_PROGRESS', 'ANSWERED');
```

### DB-009 inquiry_message
Entity: `backend\src\modules\inquiries\entities\inquiry-message.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `message_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `inquiry_id` | `uuid` | 不可 | `—` |
| `sender_user_id` | `uuid` | 可 | `—` |
| `type` | `character varying(30)` | 不可 | `'MESSAGE'` |
| `body` | `text` | 不可 | `—` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "PK_e3729f44c3f6a625338b792231e" PRIMARY KEY ("message_id")
CONSTRAINT "FK_1790d452bec7f7e97c1b470cd8e" FOREIGN KEY ("inquiry_id") REFERENCES "inquiry"("inquiry_id") ON DELETE CASCADE ON UPDATE NO ACTION
CONSTRAINT "FK_d726937ee83825b737b6c2028f5" FOREIGN KEY ("sender_user_id") REFERENCES "app_user"("user_id") ON DELETE RESTRICT ON UPDATE NO ACTION
```

### DB-010 facility_staff
Entity: `backend\src\modules\facilities\entities\facility-staff.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `facility_staff_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `user_id` | `uuid` | 不可 | `—` |
| `facility_id` | `uuid` | 不可 | `—` |
| `role` | `character varying(30)` | 不可 | `'STAFF'` |
| `status` | `character varying(30)` | 不可 | `'ACTIVE'` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "PK_735a1f032f26857a74780abe5c4" PRIMARY KEY ("facility_staff_id")
CONSTRAINT "FK_c7564c2f516783305c40b5a3135" FOREIGN KEY ("user_id") REFERENCES "app_user"("user_id") ON DELETE RESTRICT ON UPDATE NO ACTION
CONSTRAINT "FK_cb1ae89e523b669e3edd7e6c2ec" FOREIGN KEY ("facility_id") REFERENCES "facility"("facility_id") ON DELETE RESTRICT ON UPDATE NO ACTION
```

**明示インデックス**
```sql
CREATE UNIQUE INDEX "UQ_facility_staff_user_facility" ON "facility_staff" ("user_id", "facility_id");
```

### DB-011 organization
Entity: `backend\src\modules\organizations\entities\organization.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `organization_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `name` | `character varying(255)` | 不可 | `—` |
| `organization_type` | `character varying(50)` | 可 | `—` |
| `status` | `character varying(30)` | 不可 | `'ACTIVE'` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "PK_ed1251fa3856cd1a6c98d7bcaa3" PRIMARY KEY ("organization_id")
```

**明示インデックス**
```sql
CREATE INDEX "idx_organization_name" ON "organization" ("name");
```

### DB-012 care_manager_office
Entity: `backend\src\modules\care-managers\entities\care-manager-office.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `care_manager_office_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `organization_id` | `uuid` | 可 | `—` |
| `name` | `character varying(255)` | 不可 | `—` |
| `office_number` | `character varying(100)` | 可 | `—` |
| `status` | `character varying(30)` | 不可 | `'ACTIVE'` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "PK_46bba56cd966d81cd8c7925ff6f" PRIMARY KEY ("care_manager_office_id")
CONSTRAINT "FK_25fb7dbbdcbbae5df3206316c50" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE RESTRICT ON UPDATE NO ACTION
```

**明示インデックス**
```sql
CREATE INDEX "idx_care_manager_office_organization_id" ON "care_manager_office" ("organization_id");
CREATE INDEX "idx_care_manager_office_name" ON "care_manager_office" ("name");
```

### DB-013 placement_case
Entity: `backend\src\modules\placement-cases\entities\placement-case.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `placement_case_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `care_manager_id` | `uuid` | 不可 | `—` |
| `case_code` | `character varying(50)` | 不可 | `—` |
| `status` | `character varying(30)` | 不可 | `'SEARCHING'` |
| `desired_move_in_date` | `date` | 可 | `—` |
| `urgency` | `character varying(30)` | 可 | `—` |
| `note` | `text` | 可 | `—` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

STEP 43（08db55b）：新規案件の `desired_move_in_date` はFrontend・API DTOで必須とし、DB列およびEntityはNULL許容を維持する。既存NULLを変更せず閲覧可能。DBのNOT NULL制約追加ではなくアプリケーション入力制約である。client_condition側の日付は別項目で任意のまま。Migration23本・スキーマ変更なし。

**制約**
```sql
CONSTRAINT "PK_28ada5caa127e7435c767a55556" PRIMARY KEY ("placement_case_id")
CONSTRAINT "FK_772748c69d1c88daf615676aa41" FOREIGN KEY ("care_manager_id") REFERENCES "care_manager"("user_id") ON DELETE RESTRICT ON UPDATE NO ACTION
```

**明示インデックス**
```sql
CREATE INDEX "idx_placement_case_status" ON "placement_case" ("status");
CREATE INDEX "idx_placement_case_care_manager_id" ON "placement_case" ("care_manager_id");
CREATE UNIQUE INDEX "uq_placement_case_case_code" ON "placement_case" ("case_code");
```

### DB-014 client_condition
Entity: `backend\src\modules\placement-cases\entities\client-condition.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `client_condition_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `placement_case_id` | `uuid` | 不可 | `—` |
| `age_group` | `character varying(30)` | 可 | `—` |
| `gender` | `character varying(20)` | 可 | `—` |
| `care_level` | `character varying(30)` | 可 | `—` |
| `budget_max` | `integer` | 可 | `—` |
| `desired_area` | `character varying(255)` | 可 | `—` |
| `public_assistance` | `boolean` | 可 | `—` |
| `guarantor_available` | `boolean` | 可 | `—` |
| `dementia` | `boolean` | 可 | `—` |
| `end_of_life_care` | `boolean` | 可 | `—` |
| `desired_move_in_date` | `date` | 可 | `—` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "REL_ff456957d1fe0c8a0a0a5d8dbe" UNIQUE ("placement_case_id")
CONSTRAINT "PK_b5ae6d976280336951af3a2d49e" PRIMARY KEY ("client_condition_id")
CONSTRAINT "FK_ff456957d1fe0c8a0a0a5d8dbe4" FOREIGN KEY ("placement_case_id") REFERENCES "placement_case"("placement_case_id") ON DELETE CASCADE ON UPDATE NO ACTION
```

### DB-015 medical_condition_master
Entity: `backend\src\modules\medical-conditions\entities\medical-condition-master.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `medical_condition_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `code` | `character varying(50)` | 不可 | `—` |
| `name` | `character varying(100)` | 不可 | `—` |
| `display_order` | `integer` | 不可 | `'0'` |
| `is_active` | `boolean` | 不可 | `true` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "PK_53fb1328771711b4dbf7e84808e" PRIMARY KEY ("medical_condition_id")
```

**明示インデックス**
```sql
CREATE UNIQUE INDEX "uq_medical_condition_master_code" ON "medical_condition_master" ("code");
```

### DB-016 case_medical_requirement
Entity: `backend\src\modules\placement-cases\entities\case-medical-requirement.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `case_medical_requirement_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `placement_case_id` | `uuid` | 不可 | `—` |
| `medical_condition_id` | `uuid` | 不可 | `—` |
| `requirement_level` | `character varying(30)` | 不可 | `'NONE'` |
| `note` | `text` | 可 | `—` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "PK_9184da77b803eb2307676064314" PRIMARY KEY ("case_medical_requirement_id")
CONSTRAINT "FK_2d6d38d69e8ae558254589ceec0" FOREIGN KEY ("placement_case_id") REFERENCES "placement_case"("placement_case_id") ON DELETE CASCADE ON UPDATE NO ACTION
CONSTRAINT "FK_5e8084b2d408b8dc772e5c6246b" FOREIGN KEY ("medical_condition_id") REFERENCES "medical_condition_master"("medical_condition_id") ON DELETE RESTRICT ON UPDATE NO ACTION
```

**明示インデックス**
```sql
CREATE INDEX "idx_case_medical_requirement_medical_condition_id" ON "case_medical_requirement" ("medical_condition_id");
CREATE INDEX "idx_case_medical_requirement_placement_case_id" ON "case_medical_requirement" ("placement_case_id");
CREATE UNIQUE INDEX "uq_case_medical_requirement_case_condition" ON "case_medical_requirement" ("placement_case_id", "medical_condition_id");
```

### DB-017 facility_medical_capability
Entity: `backend\src\modules\facilities\entities\facility-medical-capability.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `facility_medical_capability_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `facility_id` | `uuid` | 不可 | `—` |
| `medical_condition_id` | `uuid` | 不可 | `—` |
| `status` | `character varying(30)` | 不可 | `'CONSULTATION'` |
| `note` | `text` | 可 | `—` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "PK_2894b09f86956f9f4f3b06d5487" PRIMARY KEY ("facility_medical_capability_id")
CONSTRAINT "FK_14df80bef50b1389c016f057051" FOREIGN KEY ("facility_id") REFERENCES "facility"("facility_id") ON DELETE CASCADE ON UPDATE NO ACTION
CONSTRAINT "FK_24b5b0ec96f00b61bacbafae010" FOREIGN KEY ("medical_condition_id") REFERENCES "medical_condition_master"("medical_condition_id") ON DELETE RESTRICT ON UPDATE NO ACTION
```

**明示インデックス**
```sql
CREATE INDEX "idx_facility_medical_capability_medical_condition_id" ON "facility_medical_capability" ("medical_condition_id");
CREATE INDEX "idx_facility_medical_capability_facility_id" ON "facility_medical_capability" ("facility_id");
CREATE UNIQUE INDEX "uq_facility_medical_capability_facility_condition" ON "facility_medical_capability" ("facility_id", "medical_condition_id");
```

### DB-018 candidate_facility
Entity: `backend\src\modules\placement-cases\entities\candidate-facility.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `candidate_facility_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `placement_case_id` | `uuid` | 不可 | `—` |
| `facility_id` | `uuid` | 不可 | `—` |
| `match_score` | `integer` | 可 | `—` |
| `status` | `character varying(30)` | 不可 | `'CONSIDERING'` |
| `note` | `text` | 可 | `—` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | 不可 | `now()` |
| `is_current_match` | `boolean` | 可 | `—` |

**制約**
```sql
CONSTRAINT "PK_85eba218290778f5ecebdcd9be6" PRIMARY KEY ("candidate_facility_id")
CONSTRAINT "FK_f34480b77893f33de099e96b6e1" FOREIGN KEY ("placement_case_id") REFERENCES "placement_case"("placement_case_id") ON DELETE CASCADE ON UPDATE NO ACTION
CONSTRAINT "FK_a259406114e4c6c60f60a19d0de" FOREIGN KEY ("facility_id") REFERENCES "facility"("facility_id") ON DELETE RESTRICT ON UPDATE NO ACTION
```

**明示インデックス**
```sql
CREATE INDEX "idx_candidate_facility_status" ON "candidate_facility" ("status");
CREATE INDEX "idx_candidate_facility_facility_id" ON "candidate_facility" ("facility_id");
CREATE INDEX "idx_candidate_facility_placement_case_id" ON "candidate_facility" ("placement_case_id");
CREATE UNIQUE INDEX "uq_candidate_facility_case_facility" ON "candidate_facility" ("placement_case_id", "facility_id");
```

### DB-019 inquiry_read_status
Entity: `backend\src\modules\inquiries\entities\inquiry-read-status.entity.ts`

| カラム | SQL型 | NULL可 | DEFAULT |
|---|---|---|---|
| `inquiry_read_status_id` | `uuid` | 不可 | `uuid_generate_v4()` |
| `inquiry_id` | `uuid` | 不可 | `—` |
| `user_id` | `uuid` | 不可 | `—` |
| `last_read_at` | `timestamptz` | 不可 | `—` |
| `created_at` | `timestamptz` | 不可 | `now()` |
| `updated_at` | `timestamptz` | 不可 | `now()` |

**制約**
```sql
CONSTRAINT "PK_inquiry_read_status" PRIMARY KEY ("inquiry_read_status_id")
CONSTRAINT "UQ_inquiry_read_status_inquiry_user" UNIQUE ("inquiry_id", "user_id")
CONSTRAINT "FK_inquiry_read_status_inquiry" FOREIGN KEY ("inquiry_id") REFERENCES "inquiry"("inquiry_id") ON DELETE CASCADE
CONSTRAINT "FK_inquiry_read_status_user" FOREIGN KEY ("user_id") REFERENCES "app_user"("user_id") ON DELETE RESTRICT
```

**明示インデックス**
```sql
CREATE INDEX "idx_inquiry_read_status_user_id" ON "inquiry_read_status" ("user_id");
CREATE INDEX "idx_inquiry_read_status_inquiry_id" ON "inquiry_read_status" ("inquiry_id");
```

## 6. 外部キー・削除規則
| 子テーブル | FK | 親テーブル | 親キー | ON DELETE |
|---|---|---|---|---|
| care_manager | user_id | app_user | user_id | RESTRICT |
| facility | facility_type_id | facility_type | facility_type_id | RESTRICT |
| facility_availability | facility_id | facility | facility_id | RESTRICT |
| facility_availability | updated_by | app_user | user_id | SET NULL |
| facility_pricing | facility_id | facility | facility_id | RESTRICT |
| facility_requirement | facility_id | facility | facility_id | RESTRICT |
| inquiry | facility_id | facility | facility_id | RESTRICT |
| inquiry | created_by_user_id | app_user | user_id | RESTRICT |
| inquiry | placement_case_id | placement_case | placement_case_id | SET NULL |
| inquiry | candidate_facility_id | candidate_facility | candidate_facility_id | SET NULL |
| inquiry_message | inquiry_id | inquiry | inquiry_id | CASCADE |
| inquiry_message | sender_user_id | app_user | user_id | RESTRICT |
| facility_staff | user_id | app_user | user_id | RESTRICT |
| facility_staff | facility_id | facility | facility_id | RESTRICT |
| care_manager_office | organization_id | organization | organization_id | RESTRICT |
| placement_case | care_manager_id | care_manager | user_id | RESTRICT |
| client_condition | placement_case_id | placement_case | placement_case_id | CASCADE |
| case_medical_requirement | placement_case_id | placement_case | placement_case_id | CASCADE |
| case_medical_requirement | medical_condition_id | medical_condition_master | medical_condition_id | RESTRICT |
| facility_medical_capability | facility_id | facility | facility_id | CASCADE |
| facility_medical_capability | medical_condition_id | medical_condition_master | medical_condition_id | RESTRICT |
| candidate_facility | placement_case_id | placement_case | placement_case_id | CASCADE |
| candidate_facility | facility_id | facility | facility_id | RESTRICT |
| inquiry_read_status | inquiry_id | inquiry | inquiry_id | CASCADE |
| inquiry_read_status | user_id | app_user | user_id | RESTRICT |

RESTRICTは参照中の親削除を阻止、CASCADEは子も削除、SET NULLは関連のみ解除する。利用停止は物理削除ではない。

## 7. インデックス管理台帳
PK・UNIQUE制約に付随するインデックスとは別に、明示CREATE INDEXを列挙する。
| テーブル | 名称 | UNIQUE | 対象・条件 |
|---|---|---|---|
| facility_staff | `UQ_facility_staff_user_facility` | Yes | `("user_id", "facility_id")` |
| organization | `idx_organization_name` | No | `("name")` |
| care_manager_office | `idx_care_manager_office_organization_id` | No | `("organization_id")` |
| care_manager_office | `idx_care_manager_office_name` | No | `("name")` |
| placement_case | `idx_placement_case_status` | No | `("status")` |
| placement_case | `idx_placement_case_care_manager_id` | No | `("care_manager_id")` |
| placement_case | `uq_placement_case_case_code` | Yes | `("case_code")` |
| medical_condition_master | `uq_medical_condition_master_code` | Yes | `("code")` |
| case_medical_requirement | `idx_case_medical_requirement_medical_condition_id` | No | `("medical_condition_id")` |
| case_medical_requirement | `idx_case_medical_requirement_placement_case_id` | No | `("placement_case_id")` |
| case_medical_requirement | `uq_case_medical_requirement_case_condition` | Yes | `("placement_case_id", "medical_condition_id")` |
| facility_medical_capability | `idx_facility_medical_capability_medical_condition_id` | No | `("medical_condition_id")` |
| facility_medical_capability | `idx_facility_medical_capability_facility_id` | No | `("facility_id")` |
| facility_medical_capability | `uq_facility_medical_capability_facility_condition` | Yes | `("facility_id", "medical_condition_id")` |
| candidate_facility | `idx_candidate_facility_status` | No | `("status")` |
| candidate_facility | `idx_candidate_facility_facility_id` | No | `("facility_id")` |
| candidate_facility | `idx_candidate_facility_placement_case_id` | No | `("placement_case_id")` |
| candidate_facility | `uq_candidate_facility_case_facility` | Yes | `("placement_case_id", "facility_id")` |
| inquiry | `idx_inquiry_candidate_facility_id` | No | `("candidate_facility_id")` |
| inquiry | `idx_inquiry_placement_case_id` | No | `("placement_case_id")` |
| inquiry | `UQ_inquiry_active_candidate_facility` | Yes | `("candidate_facility_id") WHERE "candidate_facility_id" IS NOT NULL AND "status" IN ('OPEN', 'IN_PROGRESS', 'ANSWERED')` |
| inquiry_read_status | `idx_inquiry_read_status_user_id` | No | `("user_id")` |
| inquiry_read_status | `idx_inquiry_read_status_inquiry_id` | No | `("inquiry_id")` |

## 8. Enum（Entity定義）
DBのvarchar定義とは別のアプリケーション型。MigrationにCHECK制約がない場合、列型だけではEnum値域は強制されない。
| Enum | 値 |
|---|---|
| CareManagerOfficeStatus | ACTIVE, INACTIVE |
| FacilityStatus | ACTIVE, INACTIVE |
| AvailabilityStatus | AVAILABLE, FEW, CONSULTATION, FULL, SUSPENDED, UNKNOWN |
| FacilityMedicalCapabilityStatus | AVAILABLE, CONSULTATION, UNAVAILABLE |
| FacilityStaffRole | MANAGER, STAFF |
| FacilityStaffStatus | ACTIVE, INACTIVE |
| InquiryStatus | OPEN, IN_PROGRESS, ANSWERED, CLOSED, CANCELLED |
| InquiryMessageType | MESSAGE, STATUS_CHANGE, SYSTEM |
| MedicalConditionCode | GASTROSTOMY, NASOGASTRIC_FEEDING, IVH, INSULIN, HOME_OXYGEN, SUCTION, DIALYSIS, STOMA, URINARY_CATHETER, TRACHEOSTOMY, VENTILATOR, PRESSURE_ULCER, TERMINAL_CARE |
| OrganizationType | SOCIAL_WELFARE, MEDICAL, COMPANY, NPO, OTHER |
| OrganizationStatus | ACTIVE, INACTIVE |
| CandidateFacilityStatus | CONSIDERING, INQUIRING, AVAILABLE, VISIT_SCHEDULED, APPLIED, ACCEPTED, REJECTED, DECLINED |
| MedicalRequirementLevel | REQUIRED, PREFERRED, NONE |
| ClientGender | MALE, FEMALE, OTHER, UNKNOWN |
| PlacementCaseStatus | SEARCHING, INQUIRING, VISITING, APPLYING, COMPLETED, CANCELLED |
| UserRole | CARE_MANAGER, FACILITY, ADMIN |
| UserStatus | ACTIVE, INACTIVE, SUSPENDED |

## 9. 医療条件初期マスター
| 表示順 | code | 名称 | is_active |
|---:|---|---|---|
| 1 | GASTROSTOMY | 胃ろう | true |
| 2 | NASOGASTRIC_FEEDING | 経鼻経管栄養 | true |
| 3 | IVH | 中心静脈栄養（IVH） | true |
| 4 | INSULIN | インスリン | true |
| 5 | HOME_OXYGEN | 在宅酸素 | true |
| 6 | SUCTION | たん吸引 | true |
| 7 | DIALYSIS | 人工透析 | true |
| 8 | STOMA | ストーマ | true |
| 9 | URINARY_CATHETER | 尿道カテーテル | true |
| 10 | TRACHEOSTOMY | 気管切開 | true |
| 11 | VENTILATOR | 人工呼吸器 | true |
| 12 | PRESSURE_ULCER | 褥瘡 | true |
| 13 | TERMINAL_CARE | 終末期ケア | true |

Seed Migrationはcodeを競合キーに名称・表示順・有効状態・更新日時を更新する。downは対象コードを削除するため、参照FKがある状態では失敗し得る。

## 10. データ整合性・運用上の注意
- inquiry の候補施設部分一意インデックスは OPEN / IN_PROGRESS / ANSWERED のみ対象。candidate_facility_id がNULLの場合は対象外。
- inquiry_read_status は inquiry_id と user_id の組み合わせが一意。last_read_at は timestamptz NOT NULL。既読日時比較の精度を維持すること。
- candidate_facility.is_current_match は nullable boolean。true/false/nullを区別する。
- facility_availability.updated_by はユーザー削除時SET NULL。
- 料金・空床数・要介護度の範囲や大小関係はMigrationの列型だけでは保証されない。API入力制約と区別する。
- 案件コードは一意インデックスで重複を防止するが、連番生成の競合対策はService側で別途確認。
- 医療条件の全置換などのトランザクション境界はSPEC-007の確認事項を継承する。

## 11. Migration管理台帳
| ID | ファイル | up SQL件数 |
|---|---|---:|
| MIG-001 | `1788749931875-InitialSchema.ts` | 1 |
| MIG-002 | `1788751122307-AddCareManagerAndFacilityType.ts` | 3 |
| MIG-003 | `1788752097405-AddFacility.ts` | 2 |
| MIG-004 | `1788752892918-AddFacilityAvailability.ts` | 2 |
| MIG-005 | `1788753989464-AddFacilityPricing.ts` | 2 |
| MIG-006 | `1788754337107-AddFacilityRequirement.ts` | 2 |
| MIG-007 | `1788761036098-AddInquiryAndInquiryMessage.ts` | 6 |
| MIG-008 | `1788835703488-AddFacilityStaff.ts` | 4 |
| MIG-009 | `1789105543396-AddOrganization.ts` | 2 |
| MIG-010 | `1789106626309-AddCareManagerOffice.ts` | 4 |
| MIG-011 | `1789107529167-AddPlacementCase.ts` | 5 |
| MIG-012 | `1789108541690-AddClientCondition.ts` | 2 |
| MIG-013 | `1789109196000-AddMedicalConditionMaster.ts` | 2 |
| MIG-014 | `1789110190991-AddCaseMedicalRequirement.ts` | 6 |
| MIG-015 | `1789110707337-AddFacilityMedicalCapability.ts` | 6 |
| MIG-016 | `1789111155327-AddCandidateFacility.ts` | 7 |
| MIG-017 | `1789111624224-LinkInquiryToPlacementCase.ts` | 6 |
| MIG-018 | `1789113309842-ExtendFacilityAvailability.ts` | 3 |
| MIG-019 | `1789114315405-AddFacilityAvailabilityUpdatedBy.ts` | 2 |
| MIG-020 | `1789650000000-SeedMedicalConditionMaster.ts` | 1 |
| MIG-021 | `1789736400000-AddInquiryReadStatus.ts` | 3 |
| MIG-022 | `1793930400000-AddCandidateCurrentMatch.ts` | 1 |
| MIG-023 | `1793930400001-AddUniqueActiveInquiryPerCandidate.ts` | 1 |

## 12. Entity・Migration整合性
テーブル名称の対応を照合した。カラム単位のEntity属性とMigrationの差異については下記の静的抽出結果を確認する。自動抽出は完全なTypeScriptパーサではなく、実DB照合ではない。
| テーブル | Migrationカラム | Entityの明示name（列デコレータ） |
|---|---:|---|
| app_user | 7 | user_id, password_hash, created_at, updated_at |
| care_manager | 5 | user_id, organization_name, license_number, created_at, updated_at |
| facility_type | 5 | facility_type_id, created_at, updated_at |
| facility | 11 | facility_id, facility_type_id, postal_code, created_at, updated_at |
| facility_availability | 12 | availability_id, facility_id, available_count, male_vacancy, female_vacancy, private_room_vacancy, available_from, updated_by, created_at, updated_at |
| facility_pricing | 8 | pricing_id, facility_id, monthly_cost_min, monthly_cost_max, entrance_fee, created_at, updated_at |
| facility_requirement | 11 | requirement_id, facility_id, min_care_level, max_care_level, dementia_accepted, medical_care_accepted, wheelchair_accepted, end_of_life_care, created_at, updated_at |
| inquiry | 10 | inquiry_id, facility_id, created_by_user_id, placement_case_id, candidate_facility_id, last_message_at, created_at, updated_at |
| inquiry_message | 6 | message_id, inquiry_id, sender_user_id, created_at |
| facility_staff | 7 | facility_staff_id, user_id, facility_id, created_at, updated_at |
| organization | 6 | organization_id, organization_type, created_at, updated_at |
| care_manager_office | 7 | care_manager_office_id, organization_id, office_number, created_at, updated_at |
| placement_case | 9 | placement_case_id, care_manager_id, case_code, desired_move_in_date, created_at, updated_at |
| client_condition | 14 | client_condition_id, placement_case_id, age_group, care_level, budget_max, desired_area, public_assistance, guarantor_available, end_of_life_care, desired_move_in_date, created_at, updated_at |
| medical_condition_master | 7 | medical_condition_id, display_order, is_active, created_at, updated_at |
| case_medical_requirement | 7 | case_medical_requirement_id, placement_case_id, medical_condition_id, requirement_level, created_at, updated_at |
| facility_medical_capability | 7 | facility_medical_capability_id, facility_id, medical_condition_id, created_at, updated_at |
| candidate_facility | 9 | candidate_facility_id, placement_case_id, facility_id, match_score, is_current_match, created_at, updated_at |
| inquiry_read_status | 6 | inquiry_read_status_id, inquiry_id, user_id, last_read_at, created_at, updated_at |

### STEP 42-B 本番物理定義の照合（2026-12-07）

2026-12-07 STEP 42-B：Neon production / neondbで未適用2件を既存Migrationにより適用（単一トランザクション、COMMIT成功）。履歴21→23件、未適用2→0件、candidate_facility 8→9列、inquiry索引3→4件。候補施設GETは500→200、案件詳細表示が回復。本番手動回帰17/17 PASS（開発者報告）。製品コード変更・再デプロイなし。

| 対象 | 確認結果 |
|---|---|
| candidate_facility.is_current_match | boolean、NULL許容、9列目 |
| inquiry.UQ_inquiry_active_candidate_facility | UNIQUE、candidate_facility_id IS NOT NULL、status OPEN/IN_PROGRESS/ANSWERED、既存索引3件維持 |
| migrations | ID22 AddCandidateCurrentMatch1793930400000、ID23 AddUniqueActiveInquiryPerCandidate1793930400001 |
| CLI | DATABASE_URL優先、synchronize:false、23ソース認識、transaction allでCOMMIT |

全19業務テーブルの物理定義・UUID生成の実行試験は今回の対象外。

## 13. レビュー・改善候補
| ID | 確認事項 | 状態 |
|---|---|---|
| DB-R01 | 実DBの全Migration適用状況・部分一意インデックス | 本番23件適用・対象索引確認済み（2026-12-07） |
| DB-R02 | Entityの全列型・NULL・DEFAULT・索引と実DBの照合 | 未確認 |
| DB-R03 | UUID関数の導入手順・CLI data-source.ts設定 | CLI設定・uuid-ossp作成SQL成功確認、UUID生成試験は未実施 |
| DB-R04 | Mapperの応答変換とカラムの対応 | 未確認 |
| DB-R05 | TLS証明書検証設定の妥当性 | 要レビュー |
| DB-R06 | 業務数値のCHECK制約・Enum値域のDB強制の要否 | 要レビュー |
| DB-R07 | 既読時刻精度・競合時の整合性 | 過去のテスト結果をQAで整理 |
| DB-R08 | 個人情報の保持期間・アクセス権・バックアップ復旧 | 要レビュー |

## 14. 関連文書・変更履歴
- [システム構成仕様書](system-architecture.md)
- [API仕様書](api-specification.md)
- [コンポーネント設計書](component-specification.md)

| 版 | 日付 | 内容 |
|---|---|---|
| 0.1.0 | 2026-12-04 | Migration 23本とEntityの静的調査に基づく初版 |
| 0.2.0 | 2026-12-07 | STEP 42-B：本番Migration適用・復旧実績と再発防止 |
| 0.3.0 | 2026-12-10 | STEP 43：DB-013のNULL許容とアプリ必須制約の区別 |

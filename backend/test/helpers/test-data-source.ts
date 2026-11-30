import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'dotenv';
import { DataSource } from 'typeorm';

import { User } from '../../src/modules/users/entities/user.entity';
import { CareManager } from '../../src/modules/care-managers/entities/care-manager.entity';
import { CareManagerOffice } from '../../src/modules/care-managers/entities/care-manager-office.entity';
import { Organization } from '../../src/modules/organizations/entities/organization.entity';

import { Facility } from '../../src/modules/facilities/entities/facility.entity';
import { FacilityType } from '../../src/modules/facilities/entities/facility-type.entity';
import { FacilityAvailability } from '../../src/modules/facilities/entities/facility-availability.entity';
import { FacilityPricing } from '../../src/modules/facilities/entities/facility-pricing.entity';
import { FacilityRequirement } from '../../src/modules/facilities/entities/facility-requirement.entity';
import { FacilityStaff } from '../../src/modules/facilities/entities/facility-staff.entity';
import { FacilityMedicalCapability } from '../../src/modules/facilities/entities/facility-medical-capability.entity';

import { Inquiry } from '../../src/modules/inquiries/entities/inquiry.entity';
import { InquiryMessage } from '../../src/modules/inquiries/entities/inquiry-message.entity';
import { InquiryReadStatus } from '../../src/modules/inquiries/entities/inquiry-read-status.entity';

import { PlacementCase } from '../../src/modules/placement-cases/entities/placement-case.entity';
import { ClientCondition } from '../../src/modules/placement-cases/entities/client-condition.entity';
import { CaseMedicalRequirement } from '../../src/modules/placement-cases/entities/case-medical-requirement.entity';
import { CandidateFacility } from '../../src/modules/placement-cases/entities/candidate-facility.entity';

import { MedicalConditionMaster } from '../../src/modules/medical-conditions/entities/medical-condition-master.entity';

const TEST_DATABASE_HOST = '127.0.0.1';
const TEST_DATABASE_PORT = 5432;
const TEST_DATABASE_NAME = 'care_facility_dx_test';
const TEST_DATABASE_USERNAME = 'care_dx';

export function createTestDataSource(): DataSource {
  const envPath = resolve(__dirname, '../../.env.test.local');
  const env = parse(readFileSync(envPath));

  // 開発用DB・クラウドDBへの誤接続防止
  if (
    env.TEST_DB_HOST !== TEST_DATABASE_HOST ||
    env.TEST_DB_PORT !== String(TEST_DATABASE_PORT) ||
    env.TEST_DB_DATABASE !== TEST_DATABASE_NAME ||
    env.TEST_DB_USERNAME !== TEST_DATABASE_USERNAME
  ) {
    throw new Error('Invalid integration test database configuration.');
  }

  const password = env.TEST_DB_PASSWORD;

  if (!password || password === 'YOUR_LOCAL_DB_PASSWORD') {
    throw new Error('TEST_DB_PASSWORD is not configured.');
  }

  return new DataSource({
    type: 'postgres',
    host: TEST_DATABASE_HOST,
    port: TEST_DATABASE_PORT,
    username: TEST_DATABASE_USERNAME,
    password,
    database: TEST_DATABASE_NAME,

    ssl: false,
    synchronize: false,
    dropSchema: false,
    migrationsRun: false,
    logging: false,

    entities: [
      User,
      CareManager,
      CareManagerOffice,
      Organization,

      Facility,
      FacilityType,
      FacilityAvailability,
      FacilityPricing,
      FacilityRequirement,
      FacilityStaff,
      FacilityMedicalCapability,

      Inquiry,
      InquiryMessage,
      InquiryReadStatus,

      PlacementCase,
      ClientCondition,
      CaseMedicalRequirement,
      CandidateFacility,

      MedicalConditionMaster,
    ],

    migrations: [resolve(__dirname, '../../src/database/migrations/*.ts')],
  });
}

export async function initializeTestDataSource(): Promise<DataSource> {
  const dataSource = createTestDataSource();

  try {
    await dataSource.initialize();

    const result = await dataSource.query<Array<{ database_name: string }>>(
      'SELECT current_database() AS database_name',
    );

    if (result.length !== 1 || result[0].database_name !== TEST_DATABASE_NAME) {
      throw new Error('Integration test database safety check failed.');
    }

    return dataSource;
  } catch (error) {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }

    throw error;
  }
}

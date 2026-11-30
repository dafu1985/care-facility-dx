import { DataSource } from 'typeorm';
import { initializeTestDataSource } from '../helpers/test-data-source';

import { Inquiry } from '../../src/modules/inquiries/entities/inquiry.entity';
import { InquiryMessage } from '../../src/modules/inquiries/entities/inquiry-message.entity';
import { InquiryReadStatus } from '../../src/modules/inquiries/entities/inquiry-read-status.entity';
import { CandidateFacility } from '../../src/modules/placement-cases/entities/candidate-facility.entity';

describe('Integration test database connection', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = await initializeTestDataSource();
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('should initialize the test data source', () => {
    expect(dataSource.isInitialized).toBe(true);
  });

  it('should connect only to the test database', async () => {
    const result = await dataSource.query<Array<{ database_name: string }>>(
      'SELECT current_database() AS database_name',
    );

    expect(result).toEqual([
      {
        database_name: 'care_facility_dx_test',
      },
    ]);
  });

  it('should connect using the expected database user', async () => {
    const result = await dataSource.query<Array<{ database_user: string }>>(
      'SELECT current_user AS database_user',
    );

    expect(result).toEqual([
      {
        database_user: 'care_dx',
      },
    ]);
  });

  it('should register all 19 entity metadata definitions', () => {
    expect(dataSource.entityMetadatas).toHaveLength(19);
  });

  it('should register inquiry-related entities', () => {
    expect(dataSource.hasMetadata(Inquiry)).toBe(true);
    expect(dataSource.hasMetadata(InquiryMessage)).toBe(true);
    expect(dataSource.hasMetadata(InquiryReadStatus)).toBe(true);
  });

  it('should register the candidate facility entity', () => {
    expect(dataSource.hasMetadata(CandidateFacility)).toBe(true);
  });

  it('should disable automatic schema modifications', () => {
    expect(dataSource.options.synchronize).toBe(false);
    expect(dataSource.options.dropSchema).toBe(false);
    expect(dataSource.options.migrationsRun).toBe(false);
  });

  it('should load the existing 23 migrations', () => {
    expect(dataSource.migrations).toHaveLength(23);
  });
});

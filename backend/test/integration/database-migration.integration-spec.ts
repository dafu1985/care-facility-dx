import { DataSource } from 'typeorm';
import { initializeTestDataSource } from '../helpers/test-data-source';

describe('Integration test database migrations', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = await initializeTestDataSource();

    // Migration実行直前に接続先を再確認する
    const result = await dataSource.query<
      Array<{
        database_name: string;
        database_user: string;
      }>
    >(
      `SELECT
        current_database() AS database_name,
        current_user AS database_user`,
    );

    if (
      result.length !== 1 ||
      result[0].database_name !== 'care_facility_dx_test' ||
      result[0].database_user !== 'care_dx'
    ) {
      throw new Error('Unsafe database connection. Migration aborted.');
    }

    await dataSource.runMigrations({
      transaction: 'all',
    });
  }, 120_000);

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('should apply all registered migrations', async () => {
    const result = await dataSource.query<Array<{ migration_count: number }>>(
      'SELECT COUNT(*)::int AS migration_count FROM migrations',
    );

    expect(result[0].migration_count).toBe(dataSource.migrations.length);
  });

  it('should have no pending migrations', async () => {
    const hasPendingMigrations = await dataSource.showMigrations();

    expect(hasPendingMigrations).toBe(false);
  });

  it('should create the inquiry table', async () => {
    const result = await dataSource.query<Array<{ table_exists: boolean }>>(
      `SELECT
        to_regclass('public.inquiry') IS NOT NULL
        AS table_exists`,
    );

    expect(result[0].table_exists).toBe(true);
  });

  it('should create the inquiry_message table', async () => {
    const result = await dataSource.query<Array<{ table_exists: boolean }>>(
      `SELECT
        to_regclass('public.inquiry_message') IS NOT NULL
        AS table_exists`,
    );

    expect(result[0].table_exists).toBe(true);
  });

  it('should create the inquiry_read_status table', async () => {
    const result = await dataSource.query<Array<{ table_exists: boolean }>>(
      `SELECT
        to_regclass('public.inquiry_read_status') IS NOT NULL
        AS table_exists`,
    );

    expect(result[0].table_exists).toBe(true);
  });

  it('should create the candidate_facility table', async () => {
    const result = await dataSource.query<Array<{ table_exists: boolean }>>(
      `SELECT
        to_regclass('public.candidate_facility') IS NOT NULL
        AS table_exists`,
    );

    expect(result[0].table_exists).toBe(true);
  });
});

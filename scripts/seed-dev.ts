import dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config();

async function seed() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  const pool = new Pool({ connectionString: databaseUrl });

  try {
    await pool.query("BEGIN");

    await pool.query(
      `
      INSERT INTO users (id, cognito_id, email, role)
      VALUES
        ('00000000-0000-0000-0000-000000000001', 'dev-talent-sub', 'talent@imfired.local', 'talent'),
        ('00000000-0000-0000-0000-000000000002', 'dev-recruiter-sub', 'recruiter@imfired.local', 'recruiter'),
        ('00000000-0000-0000-0000-000000000003', 'dev-admin-sub', 'admin@imfired.local', 'admin')
      ON CONFLICT (cognito_id) DO NOTHING
      `,
    );

    await pool.query(
      `
      INSERT INTO talent_profiles (id, user_id, full_name, headline, is_published, verification_stars)
      VALUES ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Dev Talent', 'Backend Engineer', true, 3)
      ON CONFLICT (id) DO NOTHING
      `,
    );

    await pool.query(
      `
      INSERT INTO recruiter_profiles (id, user_id, full_name, is_verified_recruiter)
      VALUES ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'Dev Recruiter', true)
      ON CONFLICT (id) DO NOTHING
      `,
    );

    await pool.query("COMMIT");
    // eslint-disable-next-line no-console
    console.log("Seed data inserted successfully.");
  } catch (error) {
    await pool.query("ROLLBACK");
    throw error;
  } finally {
    await pool.end();
  }
}

seed().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Failed to seed dev data:", error);
  process.exit(1);
});

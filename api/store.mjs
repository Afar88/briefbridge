import crypto from "node:crypto";
import pg from "pg";

const { Pool } = pg;
const randomId = bytes => crypto.randomBytes(bytes).toString("base64url");
const hashToken = token => crypto.createHash("sha256").update(String(token)).digest("hex");

export class MemoryStore {
  constructor() {
    this.mode = "memory";
    this.briefs = new Map();
    this.shares = new Map();
    this.partnerEvents = [];
  }
  async init() {}
  async close() {}
  async createBrief({ brief, publicOptIn = false, teamTest = false }) {
    const id = crypto.randomUUID();
    const row = {
      id,
      created_at: new Date().toISOString(),
      team_test: !!teamTest,
      public_opt_in: !!publicOptIn,
      title: brief.title,
      project_type: brief.projectType,
      brief,
    };
    this.briefs.set(id, row);
    return row;
  }
  async createShare({ brief, briefId = null, teamTest = false }) {
    const id = randomId(24);
    const ownerToken = randomId(32);
    const row = {
      id,
      brief_id: briefId || null,
      owner_token_hash: hashToken(ownerToken),
      team_test: !!teamTest,
      active: true,
      brief,
      created_at: new Date().toISOString(),
      disabled_at: null,
    };
    this.shares.set(id, row);
    return { ...row, ownerToken };
  }
  async getShare(id) {
    const row = this.shares.get(String(id || ""));
    return row && row.active ? row : null;
  }
  async disableShare(id, ownerToken) {
    const row = this.shares.get(String(id || ""));
    if (!row || row.owner_token_hash !== hashToken(ownerToken)) return false;
    row.active = false;
    row.disabled_at = new Date().toISOString();
    return true;
  }
  async recordPartnerSend({ partner, briefId = null, shareId = null, teamTest = false }) {
    this.partnerEvents.push({
      id: this.partnerEvents.length + 1,
      created_at: new Date().toISOString(),
      partner,
      brief_id: briefId || null,
      share_id: shareId || null,
      team_test: !!teamTest,
    });
  }
  async proof() {
    const briefs = [...this.briefs.values()];
    const shares = [...this.shares.values()];
    const events = this.partnerEvents;
    return {
      real: {
        briefsMade: briefs.filter(row => !row.team_test).length,
        shared: shares.filter(row => !row.team_test).length,
        sentToPartners: events.filter(row => !row.team_test).length,
        optedInBriefs: briefs.filter(row => !row.team_test && row.public_opt_in).sort(sortNewest).slice(0, 20),
      },
      teamTests: {
        count: briefs.filter(row => row.team_test).length,
        briefs: briefs.filter(row => row.team_test).sort(sortNewest).slice(0, 20),
      },
    };
  }
}

const sortNewest = (a, b) => String(b.created_at).localeCompare(String(a.created_at));

export class PostgresStore {
  constructor(connectionString) {
    this.mode = "postgres";
    this.pool = new Pool({
      connectionString,
      max: 2,
      ssl: /localhost|127\.0\.0\.1/.test(connectionString) ? false : { rejectUnauthorized: false },
    });
  }
  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS briefs (
        id uuid PRIMARY KEY,
        created_at timestamptz NOT NULL DEFAULT now(),
        team_test boolean NOT NULL DEFAULT false,
        public_opt_in boolean NOT NULL DEFAULT false,
        title text NOT NULL,
        project_type text NOT NULL,
        brief jsonb NOT NULL
      );
      CREATE TABLE IF NOT EXISTS shares (
        id text PRIMARY KEY,
        brief_id uuid REFERENCES briefs(id) ON DELETE SET NULL,
        owner_token_hash text NOT NULL,
        team_test boolean NOT NULL DEFAULT false,
        active boolean NOT NULL DEFAULT true,
        brief jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        disabled_at timestamptz
      );
      CREATE TABLE IF NOT EXISTS partner_events (
        id bigserial PRIMARY KEY,
        created_at timestamptz NOT NULL DEFAULT now(),
        partner text NOT NULL,
        brief_id uuid,
        share_id text,
        team_test boolean NOT NULL DEFAULT false
      );
      CREATE INDEX IF NOT EXISTS briefs_team_created_idx ON briefs(team_test, created_at DESC);
      CREATE INDEX IF NOT EXISTS partner_events_team_idx ON partner_events(team_test);
    `);
  }
  async close() { await this.pool.end(); }
  async createBrief({ brief, publicOptIn = false, teamTest = false }) {
    const id = crypto.randomUUID();
    const { rows } = await this.pool.query(
      `INSERT INTO briefs (id, team_test, public_opt_in, title, project_type, brief)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [id, !!teamTest, !!publicOptIn, brief.title, brief.projectType, brief],
    );
    return rows[0];
  }
  async createShare({ brief, briefId = null, teamTest = false }) {
    const id = randomId(24);
    const ownerToken = randomId(32);
    const { rows } = await this.pool.query(
      `INSERT INTO shares (id, brief_id, owner_token_hash, team_test, brief)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [id, briefId || null, hashToken(ownerToken), !!teamTest, brief],
    );
    return { ...rows[0], ownerToken };
  }
  async getShare(id) {
    const { rows } = await this.pool.query(
      `SELECT id, brief_id, team_test, active, brief, created_at, disabled_at FROM shares WHERE id=$1 AND active=true`,
      [String(id || "")],
    );
    return rows[0] || null;
  }
  async disableShare(id, ownerToken) {
    const { rowCount } = await this.pool.query(
      `UPDATE shares SET active=false, disabled_at=now() WHERE id=$1 AND owner_token_hash=$2 AND active=true`,
      [String(id || ""), hashToken(ownerToken)],
    );
    return rowCount === 1;
  }
  async recordPartnerSend({ partner, briefId = null, shareId = null, teamTest = false }) {
    await this.pool.query(
      `INSERT INTO partner_events (partner, brief_id, share_id, team_test) VALUES ($1,$2,$3,$4)`,
      [partner, briefId || null, shareId || null, !!teamTest],
    );
  }
  async proof() {
    const [counts, opted, tests] = await Promise.all([
      this.pool.query(`SELECT
        (SELECT count(*)::int FROM briefs WHERE NOT team_test) AS "briefsMade",
        (SELECT count(*)::int FROM shares WHERE NOT team_test) AS "shared",
        (SELECT count(*)::int FROM partner_events WHERE NOT team_test) AS "sentToPartners",
        (SELECT count(*)::int FROM briefs WHERE team_test) AS "teamTestCount"`),
      this.pool.query(`SELECT * FROM briefs WHERE NOT team_test AND public_opt_in ORDER BY created_at DESC LIMIT 20`),
      this.pool.query(`SELECT * FROM briefs WHERE team_test ORDER BY created_at DESC LIMIT 20`),
    ]);
    return {
      real: {
        briefsMade: counts.rows[0].briefsMade,
        shared: counts.rows[0].shared,
        sentToPartners: counts.rows[0].sentToPartners,
        optedInBriefs: opted.rows,
      },
      teamTests: {
        count: counts.rows[0].teamTestCount,
        briefs: tests.rows,
      },
    };
  }
}

export function createStore(env = process.env) {
  return env.DATABASE_URL ? new PostgresStore(env.DATABASE_URL) : new MemoryStore();
}

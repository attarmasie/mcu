package database

import (
	"os"
	"testing"

	"github.com/google/uuid"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

// All fixtures live in a new schema inside a rolled-back transaction.
func testSchema(t *testing.T) *gorm.DB {
	t.Helper()
	dsn := os.Getenv("MCU_TEST_POSTGRES_DSN")
	if dsn == "" {
		t.Skip("set MCU_TEST_POSTGRES_DSN to run PostgreSQL integration tests")
	}
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		t.Fatal(err)
	}
	pool, err := db.DB()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { pool.Close() })
	tx := db.Begin()
	t.Cleanup(func() { tx.Rollback() })
	schema := `"test_` + uuid.NewString() + `"`
	for _, sql := range []string{"CREATE SCHEMA " + schema, "SET LOCAL search_path TO " + schema} {
		if err := tx.Exec(sql).Error; err != nil {
			t.Fatal(err)
		}
	}
	return tx
}

func TestFreshDatabase(t *testing.T) {
	tx := testSchema(t)
	if err := Migrate(tx); err != nil {
		t.Fatal(err)
	}
	if err := Migrate(tx); err != nil {
		t.Fatal(err)
	}
	var count int64
	if err := tx.Table("mcu_schema_migrations").Count(&count).Error; err != nil || count != int64(len(migrations)) {
		t.Fatalf("migration count %d: %v", count, err)
	}
}

func TestPreserveLegacyPatients(t *testing.T) {
	tx := testSchema(t)
	if err := tx.Exec(`CREATE TABLE patients (
		id uuid PRIMARY KEY, full_name varchar(500), date_of_birth date, gender text,
		patient_type text, phone_number text, email text, address text, medical_record_number text,
		emergency_contact_name text, emergency_contact_phone text, blood_type text, allergies text,
		created_at timestamptz, updated_at timestamptz, deleted_at timestamptz, legacy_note text
	)`).Error; err != nil {
		t.Fatal(err)
	}
	if err := tx.Exec("INSERT INTO patients(id,full_name,legacy_note) VALUES (?, repeat('A',300),'lama')", uuid.New()).Error; err != nil {
		t.Fatal(err)
	}
	if err := Migrate(tx); err != nil {
		t.Fatal(err)
	}
	var ok bool
	if err := tx.Raw("SELECT length(full_name)=300 AND legacy_note='lama' AND hostel IS NULL FROM patients").Scan(&ok).Error; err != nil || !ok {
		t.Fatalf("legacy data changed: %v", err)
	}
	if err := tx.Exec("UPDATE patients SET hostel='A'").Error; err != nil {
		t.Fatal(err)
	}
	if err := Migrate(tx); err != nil {
		t.Fatal(err)
	}
	if err := tx.Raw("SELECT hostel='A' FROM patients").Scan(&ok).Error; err != nil || !ok {
		t.Fatalf("hostel changed: %v", err)
	}
}

func TestRollbackIncompatibleSchema(t *testing.T) {
	tx := testSchema(t)
	if err := tx.Exec("CREATE TABLE patients (id uuid PRIMARY KEY, legacy_note text)").Error; err != nil {
		t.Fatal(err)
	}
	if err := Migrate(tx); err == nil {
		t.Fatal("expected incompatible legacy schema to stop startup")
	}
	if tx.Migrator().HasTable("mcu_schema_migrations") || tx.Migrator().HasTable("users") || tx.Migrator().HasColumn("patients", "hostel") {
		t.Fatal("partial migration persisted")
	}
}

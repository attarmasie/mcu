package database

import (
	"fmt"

	"backend/internal/models"
	"gorm.io/gorm"
)

// Append new steps. Never use AutoMigrate on existing tables.
var migrations = []struct {
	name  string
	apply func(*gorm.DB) error
}{
	{"001_initial_tables", createMissingTables},
	{"002_patient_hostel", func(tx *gorm.DB) error {
		return tx.Exec("ALTER TABLE patients ADD COLUMN IF NOT EXISTS hostel text").Error
	}},
}

var tables = []any{
	&models.User{}, &models.Patient{}, &models.PatientCheckup{},
	&models.Medicine{}, &models.MedicineBatch{}, &models.MedicineStockActivity{},
}

func createMissingTables(tx *gorm.DB) error {
	for _, model := range tables {
		if !tx.Migrator().HasTable(model) {
			if err := tx.Migrator().CreateTable(model); err != nil {
				return err
			}
		}
	}
	return nil
}

func Migrate(db *gorm.DB) error {
	return db.Transaction(func(tx *gorm.DB) error {
		// Serialize concurrent API starts and bound waits for busy production tables.
		if err := tx.Exec("SET LOCAL lock_timeout = '5s'").Error; err != nil {
			return err
		}
		if err := tx.Exec("SELECT pg_advisory_xact_lock(724510231)").Error; err != nil {
			return err
		}
		if err := tx.Exec(`CREATE TABLE IF NOT EXISTS mcu_schema_migrations (
			version integer PRIMARY KEY, name text NOT NULL UNIQUE,
			applied_at timestamptz NOT NULL DEFAULT now()
		)`).Error; err != nil {
			return err
		}
		var history []struct {
			Version int
			Name    string
		}
		if err := tx.Raw("SELECT version, name FROM mcu_schema_migrations ORDER BY version").Scan(&history).Error; err != nil {
			return err
		}
		for i, entry := range history {
			if i >= len(migrations) || entry.Version != i+1 || entry.Name != migrations[i].name {
				return fmt.Errorf("unrecognized migration %d (%s), check deployed version", entry.Version, entry.Name)
			}
		}
		for i := len(history); i < len(migrations); i++ {
			step := migrations[i]
			if err := step.apply(tx); err != nil {
				return fmt.Errorf("%s: %w", step.name, err)
			}
			if err := tx.Exec("INSERT INTO mcu_schema_migrations(version, name) VALUES (?, ?)", i+1, step.name).Error; err != nil {
				return err
			}
		}
		return validateColumns(tx)
	})
}

// Missing columns require a reviewed migration. Extra legacy columns stay intact.
func validateColumns(tx *gorm.DB) error {
	for _, model := range tables {
		stmt := &gorm.Statement{DB: tx}
		if err := stmt.Parse(model); err != nil {
			return err
		}
		var fields []struct{ ColumnName, DataType string }
		if err := tx.Raw(`SELECT column_name, data_type FROM information_schema.columns
			WHERE table_schema = current_schema() AND table_name = ?`, stmt.Table).Scan(&fields).Error; err != nil {
			return err
		}
		columns := make(map[string]string)
		for _, field := range fields {
			columns[field.ColumnName] = field.DataType
		}
		for _, name := range stmt.Schema.DBNames {
			if _, ok := columns[name]; !ok {
				return fmt.Errorf("missing %s.%s: explicit migration required", stmt.Table, name)
			}
		}
		if stmt.Table == "patients" && columns["hostel"] != "text" && columns["hostel"] != "character varying" {
			return fmt.Errorf("incompatible patients.hostel type %q: explicit migration required", columns["hostel"])
		}
	}
	return nil
}
